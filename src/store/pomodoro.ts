import { create } from "zustand";
import { loadJSON, saveJSON } from "../lib/storage";
import { useStudy } from "./study";

type Mode = "focus" | "break";
type Persist = {
  mode: Mode;
  secondsLeft: number;
  running: boolean;
  focusMinutes: number;
  breakMinutes: number;
  endsAt: number | null;
};
type State = Persist & {
  setMinutes: (focus: number, brk: number) => void;
  start: () => void;
  pause: () => void;
  reset: () => void;
  tick: () => void;
  switchMode: () => void;
};
const KEY = "cc_pomodoro_v1";
const saved = loadJSON<Partial<Persist>>(KEY, {});
const initial: Persist = {
  mode: saved.mode ?? "focus",
  secondsLeft: saved.secondsLeft ?? 1500,
  focusMinutes: saved.focusMinutes ?? 25,
  breakMinutes: saved.breakMinutes ?? 5,
  running: false,
  endsAt: null,
};
// Restore paused: focus time is never attributed to another account after a reload.
export const usePomodoro = create<State>((set, get) => {
  function commit(patch: Partial<Persist>) {
    const { mode, secondsLeft, running, focusMinutes, breakMinutes, endsAt } = {
      ...get(),
      ...patch,
    };
    const next = {
      mode,
      secondsLeft,
      running,
      focusMinutes,
      breakMinutes,
      endsAt,
    };
    saveJSON(KEY, next);
    set(next);
  }
  return {
    ...initial,
    setMinutes: (focus, brk) => {
      const focusMinutes = Math.max(5, Math.min(90, Math.round(focus) || 25));
      const breakMinutes = Math.max(1, Math.min(30, Math.round(brk) || 5));
      commit({
        focusMinutes,
        breakMinutes,
        secondsLeft: focusMinutes * 60,
        mode: "focus",
        running: false,
        endsAt: null,
      });
    },
    start: () => {
      if (!get().running)
        commit({
          running: true,
          endsAt: Date.now() + get().secondsLeft * 1000,
        });
    },
    pause: () => {
      get().tick();
      commit({ running: false, endsAt: null });
    },
    reset: () =>
      commit({
        running: false,
        endsAt: null,
        secondsLeft: get().focusMinutes * 60,
        mode: "focus",
      }),
    tick: () => {
      const { running, endsAt, mode, focusMinutes } = get();
      if (!running || endsAt === null) return;
      const secondsLeft = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      if (secondsLeft === 0) {
        get().switchMode();
        if (mode === "focus") useStudy.getState().recordFocus(focusMinutes);
      } else if (secondsLeft !== get().secondsLeft) set({ secondsLeft });
    },
    switchMode: () => {
      const mode = get().mode === "focus" ? "break" : "focus";
      commit({
        mode,
        secondsLeft:
          (mode === "focus" ? get().focusMinutes : get().breakMinutes) * 60,
        running: false,
        endsAt: null,
      });
    },
  };
});
