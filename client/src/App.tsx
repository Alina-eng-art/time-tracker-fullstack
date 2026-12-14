import { useCallback, useState } from "react";
import { useTracker } from "./hooks/useTracker";
import { useNow } from "./hooks/useNow";
import { api, tokenStore } from "./lib/api";
import { dailyTotals, formatClock, taskTotal } from "./lib/time";
import type { AuthResponse } from "./types";
import AuthForm from "./components/AuthForm";
import TaskForm from "./components/TaskForm";
import TaskItem from "./components/TaskItem";
import Report from "./components/Report";

const EMAIL_KEY = "time-tracker:email";
const readEmail = () => {
  try {
    return localStorage.getItem(EMAIL_KEY) ?? "";
  } catch {
    return "";
  }
};

export default function App() {
  const [authed, setAuthed] = useState(() => tokenStore.get() !== null);
  const [email, setEmail] = useState(readEmail);

  const handleAuth = (res: AuthResponse) => {
    tokenStore.set(res.accessToken);
    try {
      localStorage.setItem(EMAIL_KEY, res.user.email);
    } catch {
      /* не критично */
    }
    setEmail(res.user.email);
    setAuthed(true);
  };

  const logout = useCallback(() => {
    tokenStore.clear();
    setAuthed(false);
  }, []);

  if (!authed) return <AuthForm onAuth={handleAuth} />;
  return <Tracker email={email} onLogout={logout} />;
}

function Tracker({ email, onLogout }: { email: string; onLogout: () => void }) {
  const { state, loading, error, activeEntry, addTask, deleteTask, toggleDone, start, stop } =
    useTracker(onLogout);
  const now = useNow(activeEntry !== null);

  const activeTask = activeEntry
    ? state.tasks.find((t) => t.id === activeEntry.taskId)
    : undefined;
  const today = dailyTotals(state.entries, now, 1)[0].total;

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-10">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold">⏱ Time Tracker</h1>
          <p className="text-sm text-slate-500">
            {email}{" · "}
            <button onClick={onLogout} className="text-teal-700 hover:underline">
              Вийти
            </button>
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs uppercase tracking-wide text-slate-400">Сьогодні</p>
          <p className="font-mono text-xl font-semibold tabular-nums">
            {formatClock(today)}
          </p>
        </div>
      </header>

      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-4 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      {activeTask && activeEntry && (
        <div className="flex items-center justify-between rounded-xl bg-teal-600 px-4 py-3 text-white shadow">
          <span className="truncate pr-3">
            Зараз у роботі: <b>{activeTask.title}</b>
          </span>
          <span className="font-mono text-lg tabular-nums">
            {formatClock(now - activeEntry.start)}
          </span>
        </div>
      )}

      <TaskForm onAdd={addTask} />

      {loading ? (
        <p className="p-8 text-center text-slate-400">Завантаження…</p>
      ) : state.tasks.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-400">
          Додай першу задачу й натисни «Старт» 👆
        </p>
      ) : (
        <ul className="space-y-2">
          {state.tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              total={taskTotal(state.entries, task.id, now)}
              running={activeEntry?.taskId === task.id}
              onStart={() => start(task.id)}
              onStop={stop}
              onToggleDone={() => toggleDone(task.id, !task.done)}
              onDelete={() => deleteTask(task.id)}
            />
          ))}
        </ul>
      )}

      <Report state={state} now={now} onExport={() => api.downloadReport()} />
    </div>
  );
}
