import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { matchesListing } from "../src/filter.mjs";
import { template, render, validate } from "../src/render.mjs";

const rows = JSON.parse(
  await readFile(new URL("./fixtures/legacy-opportunities.json", import.meta.url), "utf8"),
);
test("all fixtures have complete records and unique stable IDs", () =>
  validate(rows));
test("duplicate IDs and missing fields fail the build validation", () => {
  assert.throws(() => validate([rows[0], rows[0]]), /duplicate/);
  assert.throws(() => validate([{ ...rows[0], title: " " }]), /Incomplete/);
});
test("search supports keywords in different fields and mixed case", () => {
  assert.equal(
    matchesListing(rows[1], " HYBRID   design ", "Internship"),
    true,
  );
});
test("search and category must both match", () => {
  assert.equal(matchesListing(rows[1], "design", "Scholarship"), false);
  assert.equal(matchesListing(rows[1], "marine", "Internship"), false);
});
test("cleared filters include every listing", () => {
  assert.ok(rows.every((row) => matchesListing(row, " ", "")));
});
test("exported directory and detail pages are readable before JavaScript", async () => {
  const html = template("explore", rows);
  for (const row of rows) {
    assert.ok(html.includes('data-id="' + row.id + '"'));
    const page = template("opportunity", rows, row.id);
    assert.ok(page.includes(row.details));
  }
  assert.ok(rows.length >= 40);
  assert.match(html, /Academic demonstration/);
});
