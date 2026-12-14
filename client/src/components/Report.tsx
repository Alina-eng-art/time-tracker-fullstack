import type { State } from "../types";
import { dailyTotals, formatHuman, taskTotal } from "../lib/time";

interface Props {
  state: State;
  now: number;
  onExport: () => void;
}

const WEEKDAYS = ["Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

export default function Report({ state, now, onExport }: Props) {
  const rows = state.tasks
    .map((t) => ({ task: t, total: taskTotal(state.entries, t.id, now) }))
    .sort((a, b) => b.total - a.total);
  const grand = rows.reduce((s, r) => s + r.total, 0);

  const days = dailyTotals(state.entries, now, 7);
  const maxDay = Math.max(...days.map((d) => d.total), 1);

  return (
    <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Звіт</h2>
        <button
          onClick={onExport}
          disabled={state.tasks.length === 0}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-40"
        >
          Завантажити CSV
        </button>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-medium text-slate-500">
          Останні 7 днів
        </h3>
        <div className="flex h-32 items-end gap-2">
          {days.map((d) => (
            <div key={d.dayStart} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-xs text-slate-500">
                {d.total > 0 ? formatHuman(d.total) : ""}
              </span>
              <div
                className="w-full rounded-t bg-teal-500"
                style={{ height: `${(d.total / maxDay) * 80}px`, minHeight: d.total > 0 ? 4 : 0 }}
              />
              <span className="text-xs text-slate-400">
                {WEEKDAYS[new Date(d.dayStart).getDay()]}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-medium text-slate-500">
          Час за задачами
        </h3>
        {rows.length === 0 ? (
          <p className="text-sm text-slate-400">Поки немає даних.</p>
        ) : (
          <ul className="space-y-3">
            {rows.map(({ task, total }) => (
              <li key={task.id}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="truncate pr-2">{task.title}</span>
                  <span className="font-medium tabular-nums">
                    {formatHuman(total)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-teal-500"
                    style={{ width: `${grand ? (total / grand) * 100 : 0}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-right text-sm text-slate-500">
          Разом: <b className="text-slate-800">{formatHuman(grand)}</b>
        </p>
      </div>
    </section>
  );
}
