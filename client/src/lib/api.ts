import type { AuthResponse, Entry, Task } from "../types";

// В разработке запросы на /api проксирует Vite (см. vite.config.ts).
// В продакшене адрес сервера задаётся переменной VITE_API_URL.
const BASE = import.meta.env.VITE_API_URL ?? "/api";
const TOKEN_KEY = "time-tracker:token";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (t: string) => {
    try {
      localStorage.setItem(TOKEN_KEY, t);
    } catch {
      /* хранилище недоступно */
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* хранилище недоступно */
    }
  },
};

/** Достаёт понятное сообщение об ошибке из ответа сервера. */
async function toError(res: Response): Promise<ApiError> {
  let message = `Помилка ${res.status}`;
  try {
    const body = await res.json();
    if (body.errors) {
      message = Object.values(body.errors as Record<string, string[]>)
        .flat()
        .join(". ");
    } else if (typeof body.message === "string") {
      message = body.message;
    }
  } catch {
    /* тело не JSON */
  }
  return new ApiError(res.status, message);
}

async function raw(path: string, init: RequestInit = {}): Promise<Response> {
  const token = tokenStore.get();
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: {
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(0, "Не вдалося зʼєднатися із сервером");
  }
  if (!res.ok) throw await toError(res);
  return res;
}

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await raw(path, init);
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

const body = (data: unknown) => JSON.stringify(data);

export const api = {
  register: (email: string, password: string) =>
    json<AuthResponse>("/auth/register", { method: "POST", body: body({ email, password }) }),
  login: (email: string, password: string) =>
    json<AuthResponse>("/auth/login", { method: "POST", body: body({ email, password }) }),

  tasks: () => json<Task[]>("/tasks"),
  entries: () => json<Entry[]>("/entries"),
  createTask: (title: string) =>
    json<Task>("/tasks", { method: "POST", body: body({ title }) }),
  setDone: (id: string, done: boolean) =>
    json<Task>(`/tasks/${id}`, { method: "PATCH", body: body({ done }) }),
  deleteTask: (id: string) => json<void>(`/tasks/${id}`, { method: "DELETE" }),
  start: (id: string) => json<Entry>(`/tasks/${id}/start`, { method: "POST" }),
  stop: () => json<void>("/timer/stop", { method: "POST" }),

  /** Скачивает CSV-отчёт, который формирует сервер (SQL JOIN + GROUP BY). */
  async downloadReport() {
    const res = await raw("/reports/export");
    const blob = new Blob(["﻿" + (await res.text())], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "time-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  },
};
