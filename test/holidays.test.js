import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getHolidays,
  getHolidaysOn,
  isHoliday,
  isBusinessDay,
  addBusinessDays,
  addCustomHoliday,
  toISODate,
} from "../src/index.js";

const dates = (year, type) =>
  getHolidays(year)
    .filter((h) => !type || h.type === type)
    .map((h) => h.date);

test("lunar holidays match known dates", () => {
  assert.deepEqual(
    getHolidays(2024).filter((h) => h.name === "설날" || h.name === "추석" || h.name === "부처님오신날").map((h) => h.date),
    ["2024-02-10", "2024-05-15", "2024-09-17"],
  );
  assert.ok(isHoliday("2025-01-29")); // 설날
  assert.ok(isHoliday("2025-10-06")); // 추석
  assert.ok(isHoliday("2026-02-17")); // 설날
  assert.ok(isHoliday("2026-09-25")); // 추석
});

test("substitute holidays: 설날/추석 on Sunday", () => {
  assert.ok(dates(2023, "substitute").includes("2023-01-24")); // 설날 1/22 Sunday
  assert.ok(dates(2024, "substitute").includes("2024-02-12")); // 설날 2/11 Sunday
  assert.ok(dates(2025, "substitute").includes("2025-10-08")); // 추석 10/5 Sunday
});

test("substitute holidays: 추석 overlapping 개천절", () => {
  assert.ok(dates(2017, "substitute").includes("2017-10-06"));
  assert.ok(dates(2028, "substitute").includes("2028-10-05"));
});

test("substitute holidays: 어린이날", () => {
  assert.ok(dates(2024, "substitute").includes("2024-05-06")); // Sunday
  // 2025-05-05: 어린이날 + 부처님오신날 on the same day → only one substitute
  assert.deepEqual(dates(2025, "substitute").filter((d) => d.startsWith("2025-05")), ["2025-05-06"]);
});

test("substitute holidays: rules extended in 2021 and 2023", () => {
  assert.ok(dates(2021, "substitute").includes("2021-08-16")); // 광복절 Sunday
  assert.ok(dates(2021, "substitute").includes("2021-10-04")); // 개천절 Sunday
  assert.ok(dates(2021, "substitute").includes("2021-10-11")); // 한글날 Saturday
  assert.ok(dates(2023, "substitute").includes("2023-05-29")); // 부처님오신날 Saturday
  assert.ok(dates(2025, "substitute").includes("2025-03-03")); // 삼일절 Saturday
  // Before the 2021 extension: 2020 한글날 was Friday, 2015 광복절 Saturday → no substitute
  assert.ok(!dates(2015, "substitute").includes("2015-08-17"));
  // Before the 2023 extension: 2022 성탄절 Sunday → no substitute
  assert.ok(!dates(2022, "substitute").includes("2022-12-26"));
});

test("2026 substitute holidays", () => {
  assert.deepEqual(dates(2026, "substitute"), [
    "2026-03-02", // 삼일절 Sunday
    "2026-05-25", // 부처님오신날 Sunday
    "2026-08-17", // 광복절 Saturday
    "2026-10-05", // 개천절 Saturday
  ]);
});

test("no substitute for 설날/추석 falling only on Saturday", () => {
  // 2026 추석 연휴 9/24(목)~9/26(토)
  assert.ok(!dates(2026, "substitute").includes("2026-09-28"));
});

test("temporary holidays and elections", () => {
  assert.ok(isHoliday("2024-10-01"));
  assert.ok(isHoliday("2025-01-27"));
  assert.ok(isHoliday("2025-06-03"));
});

test("isBusinessDay", () => {
  assert.equal(isBusinessDay("2026-12-18"), true); // Friday
  assert.equal(isBusinessDay("2026-12-19"), false); // Saturday
  assert.equal(isBusinessDay("2026-12-25"), false); // 기독탄신일
  assert.equal(isBusinessDay(new Date(2026, 0, 1)), false); // 신정
});

test("addBusinessDays", () => {
  // Friday 2024-02-08 + 1 → skips 설날 연휴 (2/9~2/11) and substitute (2/12)
  assert.equal(addBusinessDays("2024-02-08", 1), "2024-02-13");
  assert.equal(addBusinessDays("2024-02-13", -1), "2024-02-08");
  assert.equal(addBusinessDays("2024-02-10", 0), "2024-02-13");
  assert.equal(addBusinessDays("2026-12-18", 0), "2026-12-18");
});

test("getHolidaysOn returns every holiday on a date", () => {
  assert.deepEqual(
    getHolidaysOn("2025-05-05").map((h) => h.name).sort(),
    ["부처님오신날", "어린이날"],
  );
  assert.deepEqual(getHolidaysOn("2025-05-07"), []);
});

test("every year in range has 15 regular holidays", () => {
  for (let y = 2014; y <= 2050; y++) {
    assert.equal(getHolidays(y).filter((h) => h.type === "public").length, 15, `year ${y}`);
  }
});

test("addCustomHoliday", () => {
  assert.equal(isHoliday("2030-07-01"), false);
  addCustomHoliday({ date: "2030-07-01", name: "임시공휴일" });
  assert.equal(isHoliday("2030-07-01"), true);
});

test("input validation", () => {
  assert.throws(() => getHolidays(2013), RangeError);
  assert.throws(() => getHolidays(2051), RangeError);
  assert.throws(() => toISODate("2024-02-30"), RangeError);
  assert.throws(() => toISODate("20240210"), TypeError);
});
