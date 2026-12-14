import { FormEvent, useState } from "react";
import { api } from "../lib/api";
import type { AuthResponse } from "../types";

interface Props {
  onAuth: (res: AuthResponse) => void;
}

export default function AuthForm({ onAuth }: Props) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res =
        mode === "login"
          ? await api.login(email, password)
          : await api.register(email, password);
      onAuth(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Щось пішло не так");
    } finally {
      setBusy(false);
    }
  };

  const input =
    "w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200";

  return (
    <div className="mx-auto max-w-sm px-4 py-20">
      <h1 className="mb-1 text-2xl font-bold">⏱ Time Tracker</h1>
      <p className="mb-6 text-sm text-slate-500">
        {mode === "login" ? "Увійди, щоб побачити свої задачі" : "Створи акаунт"}
      </p>

      <form onSubmit={submit} className="space-y-3">
        <input
          type="email"
          required
          autoComplete="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={input}
        />
        <input
          type="password"
          required
          minLength={8}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          placeholder="Пароль (мінімум 8 символів)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={input}
        />
        {error && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-teal-600 py-2.5 font-medium text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {busy ? "Зачекай…" : mode === "login" ? "Увійти" : "Зареєструватися"}
        </button>
      </form>

      <button
        onClick={() => {
          setMode(mode === "login" ? "register" : "login");
          setError(null);
        }}
        className="mt-4 text-sm text-teal-700 hover:underline"
      >
        {mode === "login" ? "Немає акаунта? Зареєструватися" : "Вже є акаунт? Увійти"}
      </button>
    </div>
  );
}
