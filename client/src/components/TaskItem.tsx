import type { Task } from "../types";
import { formatClock } from "../lib/time";

interface Props {
  task: Task;
  total: number; // мс
  running: boolean;
  onStart: () => void;
  onStop: () => void;
  onToggleDone: () => void;
  onDelete: () => void;
}

export default function TaskItem({
  task,
  total,
  running,
  onStart,
  onStop,
  onToggleDone,
  onDelete,
}: Props) {
  return (
    <li
      className={`flex items-center gap-3 rounded-xl border bg-white p-3 shadow-sm transition ${
        running ? "border-teal-400 ring-2 ring-teal-100" : "border-slate-200"
      }`}
    >
      <input
        type="checkbox"
        checked={task.done}
        onChange={onToggleDone}
        aria-label={`Позначити «${task.title}» виконаною`}
        className="h-5 w-5 cursor-pointer accent-teal-600"
      />

      <span
        className={`flex-1 break-words ${
          task.done ? "text-slate-400 line-through" : "text-slate-800"
        }`}
      >
        {task.title}
      </span>

      <span
        className={`font-mono text-sm tabular-nums ${
          running ? "font-semibold text-teal-700" : "text-slate-500"
        }`}
      >
        {formatClock(total)}
      </span>

      {running ? (
        <button
          onClick={onStop}
          className="w-24 rounded-lg bg-rose-500 py-1.5 text-sm font-medium text-white hover:bg-rose-600"
        >
          ■ Стоп
        </button>
      ) : (
        <button
          onClick={onStart}
          disabled={task.done}
          className="w-24 rounded-lg bg-teal-600 py-1.5 text-sm font-medium text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-30"
        >
          ▶ Старт
        </button>
      )}

      <button
        onClick={onDelete}
        aria-label={`Видалити «${task.title}»`}
        className="rounded-lg px-2 py-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
      >
        ✕
      </button>
    </li>
  );
}
