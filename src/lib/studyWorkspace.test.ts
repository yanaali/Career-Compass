import { expect, it } from "vitest";
import { workspaceSchema, mergeGuestData } from "./studyWorkspace";
it("accepts a new empty account workspace", () => {
  expect(workspaceSchema.parse({})).toEqual({
    tasks: [],
    decks: [],
    sessions: [],
    dailyGoal: 50,
  });
});
it("imports guest records once and preserves existing account edits", () => {
  const task = {
    id: "one",
    title: "Study",
    done: false,
    createdAt: "2026-11-04T12:00:00Z",
  };
  const guest = workspaceSchema.parse({ tasks: [task] });
  const account = workspaceSchema.parse({
    tasks: [{ ...task, done: true }],
    dailyGoal: 90,
  });
  expect(mergeGuestData(account, guest).tasks).toEqual(account.tasks);
  expect(mergeGuestData(account, guest).dailyGoal).toBe(90);
});
it("rejects malformed persisted study data before replacing local records", () => {
  expect(() =>
    workspaceSchema.parse({
      decks: [{ id: "one", title: "Empty", cards: [] }],
    }),
  ).toThrow();
  expect(() =>
    workspaceSchema.parse({ tasks: [{ id: "one", title: "Private" }] }),
  ).toThrow();
});
