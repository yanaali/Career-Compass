import { z } from "zod";
const id = z.string().min(1).max(100);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const task = z.object({
  id,
  title: z.string().min(1).max(300),
  done: z.boolean(),
  createdAt: z.string().datetime({ offset: true }),
  dueDate: date.optional(),
  priority: z.enum(["normal", "high"]).optional(),
});
const card = z.object({
  id,
  question: z.string().min(1).max(500),
  answer: z.string().min(1).max(2000),
});
export const workspaceSchema = z.object({
  tasks: z.array(task).max(500).default([]),
  decks: z
    .array(
      z.object({
        id,
        title: z.string().min(1).max(100),
        cards: z.array(card).min(1).max(100),
        createdAt: z.string().datetime({ offset: true }),
      }),
    )
    .max(30)
    .default([]),
  sessions: z
    .array(z.object({ id, minutes: z.number().int().min(1).max(90), date }))
    .max(500)
    .default([]),
  dailyGoal: z.number().int().min(10).max(240).default(50),
});
export type StudyWorkspace = z.infer<typeof workspaceSchema>;
export function mergeGuestData(
  account: StudyWorkspace,
  guest: StudyWorkspace,
): StudyWorkspace {
  const merge = <T extends { id: string }>(a: T[], b: T[]) => [
    ...a,
    ...b.filter((item) => !a.some((old) => old.id === item.id)),
  ];
  return workspaceSchema.parse({
    ...account,
    tasks: merge(account.tasks, guest.tasks),
    decks: merge(account.decks, guest.decks),
    sessions: merge(account.sessions, guest.sessions).slice(-500),
  });
}
