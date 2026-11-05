import { useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  SlidersHorizontal,
  Coffee,
  Timer,
} from "lucide-react";
import { usePomodoro } from "../store/pomodoro";
import { useStudy, localDay } from "../store/study";
import { Button } from "./Button";
import { Input } from "./Input";

export function FocusPanel() {
  const p = usePomodoro();
  const study = useStudy();
  const [settings, setSettings] = useState(false);
  const [focus, setFocus] = useState(p.focusMinutes),
    [brk, setBrk] = useState(p.breakMinutes);
  const completed = study.sessions
    .filter((s) => s.date === localDay())
    .reduce((sum, s) => sum + s.minutes, 0);
  const total = (p.mode === "focus" ? p.focusMinutes : p.breakMinutes) * 60;
  const progress = 1 - p.secondsLeft / total;
  return (
    <section
      aria-label="Focus timer"
      className="rounded-3xl bg-[#e8eddc] p-6 text-[#304936] dark:bg-[#263b2e] dark:text-sage-100"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold">
          {p.mode === "focus" ? <Timer size={18} /> : <Coffee size={18} />}
          {p.mode === "focus"
            ? "A little focus goes a long way"
            : "Time for a little breather"}
        </div>
        <button
          className="icon-button"
          aria-label="Timer settings"
          aria-expanded={settings}
          onClick={() => setSettings(!settings)}
        >
          <SlidersHorizontal size={16} />
        </button>
      </div>
      <div className="relative mx-auto my-5 grid h-52 w-52 place-items-center">
        <svg
          viewBox="0 0 200 200"
          className="absolute inset-0 -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="100"
            cy="100"
            r="91"
            fill="none"
            stroke="currentColor"
            opacity=".1"
            strokeWidth="5"
          />
          <circle
            cx="100"
            cy="100"
            r="91"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="572"
            strokeDashoffset={572 * (1 - progress)}
            className="transition-all duration-500"
          />
        </svg>
        <div className="text-center">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-60">
            {p.mode === "focus" ? "ONE THING AT A TIME" : "YOU EARNED THIS"}
          </span>
          <div
            role="timer"
            aria-label={`${Math.floor(p.secondsLeft / 60)} minutes ${p.secondsLeft % 60} seconds remaining`}
            className="my-2 text-5xl font-semibold tabular-nums tracking-tighter"
          >
            {String(Math.floor(p.secondsLeft / 60)).padStart(2, "0")}:
            {String(p.secondsLeft % 60).padStart(2, "0")}
          </div>
          <span className="text-xs opacity-70">
            {p.running ? "You’re in your flow." : "Ready when you are."}
          </span>
        </div>
      </div>
      <div className="flex justify-center gap-2">
        <Button onClick={p.running ? p.pause : p.start}>
          {p.running ? <Pause size={16} /> : <Play size={16} />}{" "}
          {p.running
            ? "Pause"
            : p.mode === "focus"
              ? "Let’s focus"
              : "Start break"}
        </Button>
        <button
          onClick={p.reset}
          className="icon-button"
          aria-label="Reset focus timer"
        >
          <RotateCcw size={17} />
        </button>
      </div>
      <button
        onClick={p.switchMode}
        className="mx-auto mt-3 block text-xs underline underline-offset-4"
      >
        Switch to {p.mode === "focus" ? "break" : "focus"}
      </button>
      {settings && (
        <form
          className="mt-5 grid grid-cols-2 gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            p.setMinutes(focus, brk);
            setSettings(false);
          }}
        >
          <label className="text-xs">
            Focus minutes
            <Input
              type="number"
              min={5}
              max={90}
              value={focus}
              onChange={(e) => setFocus(Number(e.target.value))}
            />
          </label>
          <label className="text-xs">
            Break minutes
            <Input
              type="number"
              min={1}
              max={30}
              value={brk}
              onChange={(e) => setBrk(Number(e.target.value))}
            />
          </label>
          <Button className="col-span-2" type="submit">
            Save & reset timer
          </Button>
        </form>
      )}
      <div className="mt-6 border-t border-sage-300/50 pt-4">
        <div className="flex items-center justify-between text-xs">
          <span>
            {completed} / {study.dailyGoal} focus minutes today
          </span>
          <label>
            <span className="sr-only">Daily focus goal</span>
            <select
              className="rounded-lg bg-transparent text-xs"
              value={study.dailyGoal}
              onChange={(e) => study.setGoal(Number(e.target.value))}
            >
              {[25, 50, 90, 120].map((n) => (
                <option key={n} value={n}>
                  {n} min goal
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sage-300/50">
          <div
            className="h-full rounded-full bg-sage-600 transition-all"
            style={{
              width: `${Math.min(100, (completed / study.dailyGoal) * 100)}%`,
            }}
          />
        </div>
      </div>
    </section>
  );
}
