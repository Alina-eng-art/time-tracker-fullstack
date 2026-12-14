import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../lib/api";
import type { State } from "../types";

const empty: State = { tasks: [], entries: [] };

/**
 * Состояние хранится на сервере. После каждого действия мы заново
 * загружаем задачи и записи времени — так клиент всегда показывает правду из БД.
 */
export function useTracker(onUnauthorized: () => void) {
  const [state, setState] = useState<State>(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleError = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) return onUnauthorized();
      setError(e instanceof Error ? e.message : "Щось пішло не так");
    },
    [onUnauthorized]
  );

  const refresh = useCallback(async () => {
    try {
      const [tasks, entries] = await Promise.all([api.tasks(), api.entries()]);
      setState({ tasks, entries });
      setError(null);
    } catch (e) {
      handleError(e);
    } finally {
      setLoading(false);
    }
  }, [handleError]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  /** Выполняет действие на сервере и обновляет данные. */
  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      try {
        await action();
        await refresh();
      } catch (e) {
        handleError(e);
      }
    },
    [refresh, handleError]
  );

  const activeEntry = state.entries.find((e) => e.end === null) ?? null;

  return {
    state,
    loading,
    error,
    activeEntry,
    addTask: (title: string) => run(() => api.createTask(title)),
    deleteTask: (id: string) => run(() => api.deleteTask(id)),
    toggleDone: (id: string, done: boolean) => run(() => api.setDone(id, done)),
    start: (id: string) => run(() => api.start(id)),
    stop: () => run(() => api.stop()),
  };
}
