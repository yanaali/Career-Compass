import { create } from "zustand";
import { loadJSON, saveJSON } from "../lib/storage";

export type Task = {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
  dueDate?: string;
  priority?: "normal" | "high";
};

type State = {
  tasks: Task[];
  addTask: (
    title: string,
    options?: Pick<Task, "dueDate" | "priority">,
  ) => void;
  toggle: (id: string) => void;
  remove: (id: string) => void;
  clearDone: () => void;
};

let KEY = "cc_tasks_v1";
export function setTasksScope(userId: string | null, tasks?: Task[]) {
  KEY = userId ? `cc_tasks_account_${userId}` : "cc_tasks_v1";
  useTasks.setState({ tasks: tasks ?? loadJSON<Task[]>(KEY, []) });
}

export const useTasks = create<State>((set, get) => ({
  tasks: loadJSON<Task[]>(KEY, []),
  addTask: (title, options = {}) => {
    const t = title.trim();
    if (!t || t.length > 300 || get().tasks.length >= 500) return;
    const next = [
      {
        id: crypto.randomUUID(),
        title: t,
        done: false,
        createdAt: new Date().toISOString(),
        ...options,
      },
      ...get().tasks,
    ];
    saveJSON(KEY, next);
    set({ tasks: next });
  },
  toggle: (id) => {
    const next = get().tasks.map((t) =>
      t.id === id ? { ...t, done: !t.done } : t,
    );
    saveJSON(KEY, next);
    set({ tasks: next });
  },
  remove: (id) => {
    const next = get().tasks.filter((t) => t.id !== id);
    saveJSON(KEY, next);
    set({ tasks: next });
  },
  clearDone: () => {
    const next = get().tasks.filter((t) => !t.done);
    saveJSON(KEY, next);
    set({ tasks: next });
  },
}));
