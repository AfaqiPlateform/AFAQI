import test from "node:test";
import assert from "node:assert/strict";
import { required, latestThresholds } from "../src/lib/orientation.ts";
test("zero is a grade", () => assert.equal(required(10, 0, 0), 20));
test("missing and invalid values", () => {
  for (const n of [null, undefined, NaN, 21, -1, ""])
    assert.equal(required(10, n, 0), null);
});
test("minimum bounded below, impossible target preserved", () => {
  assert.equal(required(7, 18, 18), 0);
  assert.equal(required(18, 10, 10), 26);
});
test("round minimum upward", () =>
  assert.equal(required(14, 13.99, 14), 14.01));
const row = (bac_type, year, threshold) => ({ bac_type, year, threshold });
test("latest per series regardless of order", () => {
  const data = [row("PC", 2026, 15), row("PC", 2025, 12), row("SM", 2025, 13)];
  for (const rows of [data, [...data].reverse()])
    assert.deepEqual(
      Object.fromEntries(
        latestThresholds(rows).map((r) => [r.bac_type, r.threshold]),
      ),
      { PC: 15, SM: 13 },
    );
});
test("conflicts, undated and missing thresholds", () => {
  assert.deepEqual(latestThresholds([row("PC", null, 12)]), []);
  assert.equal(
    latestThresholds([row("PC", 2026, 15), row("PC", 2026, 13)])[0].threshold,
    null,
  );
  assert.equal(
    latestThresholds([row("PC", 2025, 15), row("PC", 2026, null)])[0].threshold,
    null,
  );
});
