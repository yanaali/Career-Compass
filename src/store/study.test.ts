import { beforeEach, afterEach, expect, it, vi } from "vitest";
let storage: Map<string, string>;
beforeEach(() => {
  vi.resetModules();
  storage = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it("parses flashcards and rejects malformed lines rather than silently losing notes", async () => {
  const { parseCards } = await import("./study");
  expect(parseCards("What? :: Answer\n\nWhy? :: Because :: reason")).toEqual([
    { question: "What?", answer: "Answer" },
    { question: "Why?", answer: "Because :: reason" },
  ]);
  expect(() => parseCards("No separator")).toThrow("Line 1");
  expect(() => parseCards("What? :: ")).toThrow();
});
it("keeps guest and account study data separate", async () => {
  const { useStudy, setStudyScope } = await import("./study");
  useStudy.getState().addDeck("Guest", [{ question: "Q", answer: "A" }]);
  setStudyScope("one");
  expect(useStudy.getState().decks).toHaveLength(0);
  useStudy.getState().addDeck("Private", [{ question: "Q", answer: "A" }]);
  setStudyScope("two");
  expect(useStudy.getState().decks).toHaveLength(0);
  setStudyScope(null);
  expect(useStudy.getState().decks[0].title).toBe("Guest");
  setStudyScope("one");
  expect(useStudy.getState().decks[0].title).toBe("Private");
});
it("uses elapsed wall time and records a completed focus session only once", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-04T12:00:00Z"));
  const { usePomodoro } = await import("./pomodoro");
  const { useStudy } = await import("./study");
  usePomodoro.getState().setMinutes(5, 1);
  usePomodoro.getState().start();
  vi.setSystemTime(new Date("2026-11-04T12:02:00Z"));
  usePomodoro.getState().tick();
  expect(usePomodoro.getState().secondsLeft).toBe(180);
  vi.setSystemTime(new Date("2026-11-04T12:06:00Z"));
  usePomodoro.getState().tick();
  usePomodoro.getState().tick();
  expect(useStudy.getState().sessions).toHaveLength(1);
  expect(useStudy.getState().sessions[0].minutes).toBe(5);
  expect(usePomodoro.getState().mode).toBe("break");
  expect(usePomodoro.getState().running).toBe(false);
});
it("pausing preserves the remaining time and manually switching earns no focus minutes", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(100000);
  const { usePomodoro } = await import("./pomodoro");
  const { useStudy } = await import("./study");
  usePomodoro.getState().start();
  vi.setSystemTime(160000);
  usePomodoro.getState().pause();
  expect(usePomodoro.getState().secondsLeft).toBe(1440);
  vi.setSystemTime(500000);
  usePomodoro.getState().tick();
  expect(usePomodoro.getState().secondsLeft).toBe(1440);
  usePomodoro.getState().switchMode();
  expect(useStudy.getState().sessions).toHaveLength(0);
});
