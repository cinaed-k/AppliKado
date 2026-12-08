import test from 'node:test';
import assert from 'node:assert/strict';
import { hydrateOpportunityContent } from '../src/opportunity-content.mjs';

const seeded = { id: 'real-benilde-honors-2027', title: 'Seeded title' };
const live = { id: seeded.id, title: 'Live title' };

test('successful live data replaces the seeded opportunity with the matching current row', async () => {
  let content = seeded.title;
  const result = await hydrateOpportunityContent({
    id: seeded.id,
    hasSeededContent: true,
    load: async () => [live],
    apply: update => {
      if (update.kind === 'live' && 'title' in update.row && typeof update.row.title === 'string') content = update.row.title;
    },
  });

  assert.equal(result.kind, 'live');
  assert.equal(content, live.title);
});

test('delayed live data leaves seeded content unchanged until the request resolves', async () => {
  let content = seeded.title;
  /** @type {(rows: typeof live[]) => void} */
  let resolveRows = () => {};
  const pending = hydrateOpportunityContent({
    id: seeded.id,
    hasSeededContent: true,
    load: () => new Promise(resolve => { resolveRows = resolve; }),
    apply: update => {
      if (update.kind === 'live' && 'title' in update.row && typeof update.row.title === 'string') content = update.row.title;
    },
  });

  assert.equal(content, seeded.title);
  resolveRows([live]);
  const result = await pending;

  assert.equal(result.kind, 'live');
  assert.equal(content, live.title);
});

test('a failed live request leaves seeded content intact and does not apply a replacement', async () => {
  let content = seeded.title;
  let updates = 0;
  const result = await hydrateOpportunityContent({
    id: seeded.id,
    hasSeededContent: true,
    load: async () => { throw new Error('network unavailable'); },
    apply: () => { updates++; content = 'replaced'; },
  });

  assert.equal(result.kind, 'seeded');
  assert.ok(result.error instanceof Error);
  assert.equal(result.error.message, 'network unavailable');
  assert.equal(content, seeded.title);
  assert.equal(updates, 0);
});

test('a successful empty response reports the listing as unavailable', async () => {
  let content = seeded.title;
  const result = await hydrateOpportunityContent({
    id: seeded.id,
    hasSeededContent: true,
    load: async () => [],
    apply: update => {
      if (update.kind === 'unavailable') content = 'Listing unavailable';
    },
  });

  assert.equal(result.kind, 'unavailable');
  assert.equal(content, 'Listing unavailable');
});

test('without seeded or live content, a failed request applies an unavailable result', async () => {
  let content = 'Loading content…';
  const result = await hydrateOpportunityContent({
    id: seeded.id,
    hasSeededContent: false,
    load: async () => { throw new Error('network unavailable'); },
    apply: update => {
      if (update.kind === 'failed') content = 'Content unavailable';
    },
  });

  assert.equal(result.kind, 'failed');
  assert.equal(content, 'Content unavailable');
});

test('a response without the requested valid row does not replace the seeded page', async () => {
  let content = seeded.title;
  const result = await hydrateOpportunityContent({
    id: seeded.id,
    hasSeededContent: true,
    load: async () => [{ id: 'another-listing', title: 'Other row' }],
    apply: update => {
      if (update.kind === 'unavailable') content = 'Listing unavailable';
    },
  });

  assert.equal(result.kind, 'unavailable');
  assert.equal(content, 'Listing unavailable');
});
