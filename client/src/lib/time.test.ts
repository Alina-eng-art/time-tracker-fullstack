import { describe, expect, it } from "vitest";
import {
  dailyTotals,
  entryDuration,
  formatClock,
  formatHuman,
  taskTotal,
} from "./time";
import type { Entry } from "../types";

const H = 3600_000;
const M = 60_000;

describe("formatClock", () => {
  it("форматирует чч:мм:сс", () => {
    expect(formatClock(0)).toBe("00:00:00");
    expect(formatClock(3725_000)).toBe("01:02:05");
    expect(formatClock(100 * H)).toBe("100:00:00");
  });
});

describe("formatHuman", () => {
  it("показывает часы и минуты", () => {
    expect(formatHuman(0)).toBe("0 хв");
    expect(formatHuman(20_000)).toBe("< 1 хв");
    expect(formatHuman(90_000)).toBe("1 хв");
    expect(formatHuman(H + 2 * M)).toBe("1 г 02 хв");
  });
});

describe("entryDuration / taskTotal", () => {
  const entries: Entry[] = [
    { id: "1", taskId: "a", start: 0, end: H },
    { id: "2", taskId: "a", start: 2 * H, end: null }, // идёт сейчас
    { id: "3", taskId: "b", start: 0, end: 30 * M },
  ];

  it("для идущего таймера считает до now", () => {
    expect(entryDuration(entries[1], 3 * H)).toBe(H);
  });

  it("суммирует время по задаче", () => {
    expect(taskTotal(entries, "a", 3 * H)).toBe(2 * H);
    expect(taskTotal(entries, "b", 3 * H)).toBe(30 * M);
    expect(taskTotal(entries, "x", 3 * H)).toBe(0);
  });
});

describe("dailyTotals", () => {
  it("делит отрезок через полночь между днями", () => {
    const now = new Date(2026, 0, 10, 12, 0, 0).getTime();
    const start = new Date(2026, 0, 9, 23, 0, 0).getTime();
    const end = new Date(2026, 0, 10, 1, 0, 0).getTime();
    const days = dailyTotals([{ id: "1", taskId: "a", start, end }], now, 7);
    expect(days).toHaveLength(7);
    expect(days[6].total).toBe(H); // сегодня: 00:00–01:00
    expect(days[5].total).toBe(H); // вчера: 23:00–00:00
    expect(days[0].total).toBe(0);
  });
});
