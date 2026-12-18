import { LUNAR_HOLIDAYS, MIN_YEAR, MAX_YEAR } from "./lunar-data.js";

export { MIN_YEAR, MAX_YEAR };

/**
 * @typedef {Object} Holiday
 * @property {string} date    "YYYY-MM-DD"
 * @property {string} name    Korean name, e.g. "설날"
 * @property {string} nameEn  English name, e.g. "Seollal (Korean New Year)"
 * @property {"public"|"substitute"|"temporary"} type
 */

// Temporary holidays (임시공휴일) and election days (선거일) already designated.
// Future ones are announced by the government; add them with addCustomHoliday().
const TEMPORARY = [
  ["2014-06-04", "전국동시지방선거", "Local Elections Day"],
  ["2015-08-14", "임시공휴일", "Temporary Holiday"],
  ["2016-04-13", "국회의원선거", "National Assembly Election Day"],
  ["2016-05-06", "임시공휴일", "Temporary Holiday"],
  ["2017-05-09", "대통령선거", "Presidential Election Day"],
  ["2017-10-02", "임시공휴일", "Temporary Holiday"],
  ["2018-06-13", "전국동시지방선거", "Local Elections Day"],
  ["2020-04-15", "국회의원선거", "National Assembly Election Day"],
  ["2020-08-17", "임시공휴일", "Temporary Holiday"],
  ["2022-03-09", "대통령선거", "Presidential Election Day"],
  ["2022-06-01", "전국동시지방선거", "Local Elections Day"],
  ["2023-10-02", "임시공휴일", "Temporary Holiday"],
  ["2024-04-10", "국회의원선거", "National Assembly Election Day"],
  ["2024-10-01", "임시공휴일 (국군의 날)", "Temporary Holiday (Armed Forces Day)"],
  ["2025-01-27", "임시공휴일", "Temporary Holiday"],
  ["2025-06-03", "대통령선거", "Presidential Election Day"],
  ["2026-06-03", "전국동시지방선거", "Local Elections Day"],
];

const custom = [];
const cache = new Map();

// ---------- date helpers (all calendar math in UTC to avoid timezone bugs) ----------

const pad = (n) => String(n).padStart(2, "0");
const fmt = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const utc = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
const parseIso = (s) => utc(+s.slice(0, 4), +s.slice(5, 7), +s.slice(8, 10));
const addDays = (iso, n) => {
  const d = parseIso(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return fmt(d);
};
const weekday = (iso) => parseIso(iso).getUTCDay(); // 0 = Sun, 6 = Sat

/**
 * Normalizes a Date (local calendar date) or "YYYY-MM-DD" string to "YYYY-MM-DD".
 * @param {Date|string} input
 * @returns {string}
 */
export function toISODate(input) {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) throw new TypeError("Invalid Date");
    return `${input.getFullYear()}-${pad(input.getMonth() + 1)}-${pad(input.getDate())}`;
  }
  if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    if (fmt(parseIso(input)) !== input) throw new RangeError(`Invalid date: ${input}`);
    return input;
  }
  throw new TypeError(`Expected a Date or "YYYY-MM-DD" string, got: ${input}`);
}

function assertYear(year) {
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    throw new RangeError(`Year must be an integer between ${MIN_YEAR} and ${MAX_YEAR}, got: ${year}`);
  }
}

// ---------- holiday computation ----------

function computeYear(year) {
  const [seollal, buddha, chuseok] = LUNAR_HOLIDAYS[year].map(
    (mmdd) => `${year}-${mmdd.slice(0, 2)}-${mmdd.slice(2)}`,
  );

  /** @type {Holiday[]} */
  const list = [];
  const add = (date, name, nameEn, type = "public") => list.push({ date, name, nameEn, type });

  add(`${year}-01-01`, "신정", "New Year's Day");
  add(addDays(seollal, -1), "설날 연휴", "Seollal Holiday");
  add(seollal, "설날", "Seollal (Korean New Year)");
  add(addDays(seollal, 1), "설날 연휴", "Seollal Holiday");
  add(`${year}-03-01`, "삼일절", "Independence Movement Day");
  add(`${year}-05-05`, "어린이날", "Children's Day");
  add(buddha, "부처님오신날", "Buddha's Birthday");
  add(`${year}-06-06`, "현충일", "Memorial Day");
  add(`${year}-08-15`, "광복절", "Liberation Day");
  add(addDays(chuseok, -1), "추석 연휴", "Chuseok Holiday");
  add(chuseok, "추석", "Chuseok (Korean Thanksgiving)");
  add(addDays(chuseok, 1), "추석 연휴", "Chuseok Holiday");
  add(`${year}-10-03`, "개천절", "National Foundation Day");
  add(`${year}-10-09`, "한글날", "Hangeul Day");
  add(`${year}-12-25`, "기독탄신일", "Christmas Day");

  for (const [date, name, nameEn] of TEMPORARY) {
    if (date.startsWith(`${year}-`)) add(date, name, nameEn, "temporary");
  }

  // Count how many holidays fall on each date, to detect overlaps.
  const countOn = new Map();
  for (const h of list) countOn.set(h.date, (countOn.get(h.date) || 0) + 1);
  const overlaps = (date) => countOn.get(date) > 1;

  // ---- 대체공휴일 (substitute holidays), 관공서의 공휴일에 관한 규정 제3조 ----
  // Each qualifying date yields one substitute day, placed on the first day after
  // the holiday (or after the whole 설/추석 block) that is neither a weekend nor a holiday.
  const triggers = []; // { date, after, name, nameEn }

  // 설날·추석 연휴 (2014~): the block overlaps a Sunday or another holiday.
  for (const [center, name, nameEn] of [
    [seollal, "설날", "Seollal"],
    [chuseok, "추석", "Chuseok"],
  ]) {
    const block = [addDays(center, -1), center, addDays(center, 1)];
    for (const day of block) {
      if (weekday(day) === 0 || overlaps(day)) {
        triggers.push({ date: day, after: block[2], name, nameEn });
      }
    }
  }

  // Single-day holidays: falls on Saturday, Sunday or overlaps another holiday.
  const singles = [
    [`${year}-05-05`, "어린이날", "Children's Day", "2014-01-01"],
    [`${year}-03-01`, "삼일절", "Independence Movement Day", "2021-08-04"],
    [`${year}-08-15`, "광복절", "Liberation Day", "2021-08-04"],
    [`${year}-10-03`, "개천절", "National Foundation Day", "2021-08-04"],
    [`${year}-10-09`, "한글날", "Hangeul Day", "2021-08-04"],
    [buddha, "부처님오신날", "Buddha's Birthday", "2023-05-04"],
    [`${year}-12-25`, "기독탄신일", "Christmas Day", "2023-05-04"],
  ];
  for (const [date, name, nameEn, since] of singles) {
    if (date < since) continue;
    const wd = weekday(date);
    if (wd === 0 || wd === 6 || overlaps(date)) triggers.push({ date, after: date, name, nameEn });
  }

  // One substitute per distinct date (e.g. 2025-05-05 어린이날 + 부처님오신날 → one day).
  const seen = new Set();
  const holidayDates = new Set(list.map((h) => h.date));
  triggers.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  for (const t of triggers) {
    if (seen.has(t.date)) continue;
    seen.add(t.date);
    let day = addDays(t.after, 1);
    while (holidayDates.has(day) || weekday(day) === 0 || weekday(day) === 6) day = addDays(day, 1);
    holidayDates.add(day);
    list.push({
      date: day,
      name: `대체공휴일 (${t.name})`,
      nameEn: `Substitute Holiday (${t.nameEn})`,
      type: "substitute",
    });
  }

  return list;
}

// ---------- public API ----------

/**
 * All public holidays of a year, sorted by date.
 * The same date can appear more than once (e.g. 2025-05-05 is both
 * 어린이날 and 부처님오신날).
 * @param {number} year 2014–2050
 * @returns {Holiday[]}
 */
export function getHolidays(year) {
  assertYear(year);
  if (!cache.has(year)) cache.set(year, computeYear(year));
  const extra = custom.filter((h) => h.date.startsWith(`${year}-`));
  return [...cache.get(year), ...extra]
    .map((h) => ({ ...h }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/**
 * Holidays falling on the given date (empty array if none).
 * @param {Date|string} date
 * @returns {Holiday[]}
 */
export function getHolidaysOn(date) {
  const iso = toISODate(date);
  return getHolidays(+iso.slice(0, 4)).filter((h) => h.date === iso);
}

/**
 * Whether the date is a public holiday (weekends alone do not count).
 * @param {Date|string} date
 * @returns {boolean}
 */
export function isHoliday(date) {
  return getHolidaysOn(date).length > 0;
}

/**
 * Whether the date is a business day: not Saturday, Sunday or a public holiday.
 * @param {Date|string} date
 * @returns {boolean}
 */
export function isBusinessDay(date) {
  const iso = toISODate(date);
  const wd = weekday(iso);
  return wd !== 0 && wd !== 6 && !isHoliday(iso);
}

/**
 * Moves `n` business days from `date` (negative `n` goes backwards).
 * With n = 0, returns the date itself if it is a business day, otherwise the next one.
 * @param {Date|string} date
 * @param {number} n
 * @returns {string} "YYYY-MM-DD"
 */
export function addBusinessDays(date, n) {
  if (!Number.isInteger(n)) throw new TypeError(`n must be an integer, got: ${n}`);
  let iso = toISODate(date);
  if (n === 0) {
    while (!isBusinessDay(iso)) iso = addDays(iso, 1);
    return iso;
  }
  const step = n > 0 ? 1 : -1;
  let left = Math.abs(n);
  while (left > 0) {
    iso = addDays(iso, step);
    if (isBusinessDay(iso)) left--;
  }
  return iso;
}

/**
 * Adds a holiday not built into the library, such as a newly announced
 * 임시공휴일 or election day.
 * @param {{date: Date|string, name: string, nameEn?: string}} holiday
 */
export function addCustomHoliday({ date, name, nameEn = name }) {
  const iso = toISODate(date);
  assertYear(+iso.slice(0, 4));
  if (!name) throw new TypeError("name is required");
  custom.push({ date: iso, name, nameEn, type: "temporary" });
}
