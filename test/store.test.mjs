import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { snapshot } from "../src/store.mjs";
import { validate } from "../src/catalog.mjs";
import { filtered } from "../src/public.mjs";
const seed = JSON.parse(
  await readFile(new URL("./fixtures/legacy-opportunities.json", import.meta.url), "utf8"),
);
function storage(entries) {
  const map = new Map(
    Object.entries(entries).map(([k, v]) => ["applikado.v2." + k, v]),
  );
  return {
    length: map.size,
    key: (i) => [...map.keys()][i],
    getItem: (k) => map.get(k),
  };
}
test("local drafts, deleted records and a saved flag merge without changing fixtures", () => {
  const draft = { ...seed[0], status: "draft" };
  const state = snapshot(
    seed,
    storage({
      ["row:" + draft.id]: JSON.stringify(draft),
      ["row:" + seed[1].id]: "null",
      ["saved:student/" + draft.id]: "true",
      "session:": JSON.stringify("student"),
    }),
  );
  assert.equal(state.rows.find((r) => r.id === draft.id).status, "draft");
  assert.ok(!state.rows.some((r) => r.id === seed[1].id));
  assert.deepEqual(state.saved, [draft.id]);
  assert.equal(seed[0].status, "published");
});
test("invalid local overrides are isolated from the seed catalog", () => {
  const state = snapshot(seed, storage({ ["row:" + seed[0].id]: "{bad" }));
  assert.equal(state.rows.length, seed.length);
  assert.match(state.warning, /damaged/);
});
test("an inactive demo persona cannot access the editor experience", () => {
  const state = snapshot(
    seed,
    storage({
      "session:": JSON.stringify("reader"),
      "user:reader": JSON.stringify({
        id: "reader",
        name: "Reader",
        role: "editor",
        active: false,
      }),
    }),
  );
  assert.equal(state.session, "");
});
test("an impossible calendar date fails validation", () => {
  assert.throws(
    () => validate([{ ...seed[0], deadline: "2027-02-30" }]),
    /metadata/,
  );
});
test("location, category and search combine with a stable date ordering", () => {
  const rows = filtered(seed, {
    query: "design",
    category: "Internship",
    location: "Pasig",
    sort: "latest",
  });
  assert.deepEqual(
    rows.map((r) => r.id),
    ["design-internship"],
  );
  assert.ok(
    filtered(seed, {}).every(
      (r, i, a) => i === 0 || r.deadline >= a[i - 1].deadline,
    ),
  );
});
