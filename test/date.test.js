import assert from "node:assert/strict";
import { test } from "node:test";
import { getSaoPauloDayRange } from "../src/utils/date.js";

test("date range covers one Sao Paulo calendar day", () => {
  const range = getSaoPauloDayRange("2026-10-28");

  assert.equal(range.$gte.toISOString(), "2026-10-28T03:00:00.000Z");
  assert.equal(range.$lt.toISOString(), "2026-10-29T03:00:00.000Z");
});

test("date range rejects invalid calendar dates and formats", () => {
  assert.throws(() => getSaoPauloDayRange("2026-02-30"), {
    statusCode: 400,
    message: "Date must be a valid calendar date in YYYY-MM-DD format",
  });
  assert.throws(() => getSaoPauloDayRange("28-10-2026"), {
    statusCode: 400,
  });
});
