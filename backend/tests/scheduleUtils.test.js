import test from "node:test";
import assert from "node:assert/strict";
import {
  computeNextRunAt,
  normalizeTimeOfDay,
  sanitizeSchedulePayload,
} from "../utils/scheduleUtils.js";

test("normalizeTimeOfDay validates HH:MM and falls back safely", () => {
  assert.equal(normalizeTimeOfDay("09:30"), "09:30");
  assert.equal(normalizeTimeOfDay("23:59"), "23:59");
  assert.equal(normalizeTimeOfDay("25:00", "08:00"), "08:00");
  assert.equal(normalizeTimeOfDay("bad", "08:00"), "08:00");
});

test("computeNextRunAt handles interval and hourly schedules", () => {
  const base = new Date("2027-01-01T10:15:00.000Z");

  const intervalNext = computeNextRunAt(
    { frequency: "interval", intervalMinutes: 30 },
    base,
  );
  assert.equal(intervalNext.getTime(), base.getTime() + 30 * 60 * 1000);

  const hourlyNext = computeNextRunAt({ frequency: "hourly" }, base);
  assert.equal(hourlyNext.toISOString(), "2027-01-01T11:00:00.000Z");
});

test("computeNextRunAt schedules daily run in Asia/Kolkata correctly", () => {
  // 2027-01-01T02:00:00Z = 07:30 IST -> 09:00 IST is 2027-01-01T03:30:00Z
  const morningBase = new Date("2027-01-01T02:00:00.000Z");
  const sameDay = computeNextRunAt(
    { frequency: "daily", timeOfDay: "09:00", timezone: "Asia/Kolkata" },
    morningBase,
  );
  assert.equal(sameDay.toISOString(), "2027-01-01T03:30:00.000Z");

  // 2027-01-01T05:00:00Z = 10:30 IST -> next 09:00 IST is 2027-01-02T03:30:00Z
  const laterBase = new Date("2027-01-01T05:00:00.000Z");
  const nextDay = computeNextRunAt(
    { frequency: "daily", timeOfDay: "09:00", timezone: "Asia/Kolkata" },
    laterBase,
  );
  assert.equal(nextDay.toISOString(), "2027-01-02T03:30:00.000Z");
});

test("sanitizeSchedulePayload validates required fields and clamps interval", () => {
  assert.ok(sanitizeSchedulePayload({ name: "", prompt: "Do stuff" }).error);
  assert.ok(sanitizeSchedulePayload({ name: "Brief", prompt: "" }).error);

  const valid = sanitizeSchedulePayload({
    name: "  Daily Brief  ",
    prompt: "  Summarize my emails  ",
    frequency: "interval",
    intervalMinutes: 1,
  });
  assert.equal(valid.error, undefined);
  assert.equal(valid.data.name, "Daily Brief");
  assert.equal(valid.data.prompt, "Summarize my emails");
  assert.equal(valid.data.intervalMinutes, 5);
});
