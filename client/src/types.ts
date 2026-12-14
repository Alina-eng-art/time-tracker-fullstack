export interface Task {
  id: string;
  title: string;
  createdAt: number;
  done: boolean;
}

/** Один отрезок работы над задачей. Если end === null — таймер сейчас идёт. */
export interface Entry {
  id: string;
  taskId: string;
  start: number;
  end: number | null;
}

export interface State {
  tasks: Task[];
  entries: Entry[];
}

export interface AuthResponse {
  accessToken: string;
  user: { id: string; email: string };
}
