import type { Entry } from "../types";


/** Длительность одного отрезка в мс (если таймер идёт — считаем до now). */
export function entryDuration(entry: Entry, now: number): number {
  return Math.max(0, (entry.end ?? now) - entry.start);
}

/** Суммарное время по задаче в мс. */
export function taskTotal(entries: Entry[], taskId: string, now: number): number {
  return entries
    .filter((e) => e.taskId === taskId)
    .reduce((sum, e) => sum + entryDuration(e, now), 0);
}

/** 3725000 -> "01:02:05" */
export function formatClock(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/** 3725000 -> "1 г 02 хв", 90000 -> "1 хв", 20000 -> "< 1 хв" */
export function formatHuman(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return ms > 0 ? "< 1 хв" : "0 хв";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} хв`;
  return `${h} г ${String(m).padStart(2, "0")} хв`;
}

export function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export interface DayTotal {
  dayStart: number;
  total: number;
}

/**
 * Время по дням за последние `days` дней (последний элемент — сегодня).
 * Если отрезок перешёл через полночь, он честно делится между днями.
 */
export function dailyTotals(entries: Entry[], now: number, days = 7): DayTotal[] {
  const today = startOfDay(now);
  const result: DayTotal[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const dayStart = new Date(today);
    dayStart.setDate(dayStart.getDate() - i);
    const from = dayStart.getTime();
    const dayEnd = new Date(from);
    dayEnd.setDate(dayEnd.getDate() + 1);
    const to = dayEnd.getTime();
    const total = entries.reduce((sum, e) => {
      const start = Math.max(e.start, from);
      const end = Math.min(e.end ?? now, to);
      return sum + Math.max(0, end - start);
    }, 0);
    result.push({ dayStart: from, total });
  }
  return result;
}
