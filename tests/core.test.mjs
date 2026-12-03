import test from "node:test";
import assert from "node:assert/strict";
import { prayerTimes, getTimes } from "../src/data/prayerTimes.js";
import { translations } from "../src/data/translations.js";
import { villages } from "../src/data/villages.js";
import { getTimesFor, getMonthTimes } from "../src/utils/times.js";
import { getPeriods, getCurrent } from "../src/utils/periods.js";
import { toMinutes } from "../src/utils/toMinutes.js";
import { formatTime } from "../src/utils/formatTime.js";
import { hijriFormat, hijriIsEstimated, hijriParts } from "../src/utils/hijri.js";

test("prayerTimes has valid Osmanabad 365-day schedule", () => {
    const expectedDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    for (let m = 1; m <= 12; m++) {
        const rows = prayerTimes[m];
        assert.equal(rows.length, expectedDays[m - 1], `month ${m} length`);
        for (let d = 0; d < rows.length; d++) {
            assert.equal(rows[d].length, 6, `month ${m} day ${d + 1} columns`);
            const mins = rows[d].map((t) => {
                assert.match(t, /^\d{2}:\d{2}$/);
                const [hh, mm] = t.split(":").map(Number);
                assert.ok(hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59, `valid time ${t}`);
                return toMinutes(t);
            });
            for (let i = 1; i < mins.length; i++) {
                assert.ok(mins[i] > mins[i - 1], `month ${m} day ${d + 1} strictly increasing`);
            }
        }
    }
});

test("getTimes and getMonthTimes handle leap year Feb 29", () => {
    assert.deepEqual(getTimes(2, 29), getTimes(2, 28));
    assert.equal(getMonthTimes(2, 2024).length, 29);
    assert.equal(getMonthTimes(2, 2026).length, 28);
});

test("getTimesFor defaults cleanly and applies village offsets", () => {
    assert.deepEqual(getTimesFor(1, 1), getTimes(1, 1));
    assert.equal(getTimesFor(1, 1, -2).fajr, "05:38");
    assert.equal(getTimesFor(1, 1, 2).isha, "19:21");
    assert.ok(villages.every((v) => Math.abs(v.offset) <= 2));
});

test("getPeriods and getCurrent track all 9 periods including midnight wrap", () => {
    const times = getTimes(1, 1);
    const periods = getPeriods(times, 0, false);
    assert.equal(periods.length, 9);
    assert.equal(getCurrent(periods, 10).key, "ishaTahajjud");
    assert.equal(getCurrent(periods, toMinutes(times.fajr)).key, "fajr");
    assert.equal(getCurrent(periods, toMinutes(times.sunrise)).key, "sunrise");
    assert.equal(getCurrent(periods, toMinutes(times.sunrise) + 20).key, "ishraq");
    assert.equal(getCurrent(periods, toMinutes(times.zuhr) - 5).key, "zawal");
    assert.equal(getCurrent(periods, toMinutes(times.zuhr)).key, "zuhr");
    assert.equal(getCurrent(periods, toMinutes(times.maghrib) - 10).key, "sunset");

    const fridayPeriods = getPeriods(times, 0, true);
    assert.equal(getCurrent(fridayPeriods, toMinutes(times.zuhr)).key, "jumuah");
});

test("formatTime isolates LTR 12h output", () => {
    assert.equal(formatTime("05:40"), "\u20665:40 AM\u2069");
    assert.equal(formatTime("12:34"), "\u206612:34 PM\u2069");
    assert.equal(formatTime("18:06", false), "\u20666:06\u2069");
});

test("hijriParts handles local month starts and fallback boundaries", () => {
    const ramadan1 = new Date(2026, 1, 19, 12);
    assert.deepEqual(hijriParts(ramadan1), { day: 1, month: 9, year: 1447, estimated: false });
    assert.equal(hijriIsEstimated(ramadan1), false);
    assert.equal(hijriFormat(ramadan1, { day: "numeric", month: "long", year: "numeric" }), "1 Ramadan 1447");

    const future = new Date(2027, 0, 15, 12);
    assert.equal(hijriIsEstimated(future), true);
});

test("translations have complete key parity across en, hi, ur", () => {
    const enKeys = Object.keys(translations.en).sort();
    assert.deepEqual(Object.keys(translations.hi).sort(), enKeys);
    assert.deepEqual(Object.keys(translations.ur).sort(), enKeys);
});
