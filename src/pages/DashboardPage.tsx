import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Plus,
  Trash2,
  Flag,
  BookOpen,
  BriefcaseBusiness,
  Timer,
  Cloud,
  CircleCheck,
} from "lucide-react";
import { useTasks } from "../store/tasks";
import { useStudy, localDay } from "../store/study";
import { useApplications } from "../store/applications";
import { useAccount } from "../store/account";
import { useStudySync } from "../ui/StudySync";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { FocusPanel } from "../ui/FocusPanel";
import { CompyMascot } from "../ui/CompyMascot";

export function DashboardPage() {
  const tasks = useTasks();
  const study = useStudy();
  const applications = useApplications((s) => s.items);
  const user = useAccount((s) => s.user);
  const sync = useStudySync();
  const [title, setTitle] = useState(""),
    [dueDate, setDueDate] = useState(""),
    [priority, setPriority] = useState<"normal" | "high">("normal"),
    [filter, setFilter] = useState("open");
  const today = localDay();
  const remaining = tasks.tasks.filter((t) => !t.done);
  const done = tasks.tasks.length - remaining.length;
  const minutes = study.sessions
    .filter((s) => s.date === today)
    .reduce((n, s) => n + s.minutes, 0);
  const followups = applications.filter(
    (a) =>
      a.nextFollowUp &&
      a.nextFollowUp.slice(0, 10) <= today &&
      !["Rejected", "Offer"].includes(a.status),
  );
  const visible = tasks.tasks
    .filter((t) => filter === "all" || (filter === "done" ? t.done : !t.done))
    .sort(
      (a, b) =>
        Number(b.priority === "high") - Number(a.priority === "high") ||
        (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"),
    );
  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
          <h1 className="page-title mt-3">
            Let’s make a little progress
            {user ? `, ${user.displayName.split(" ")[0]}` : ""}.
          </h1>
          <p className="muted mt-2 text-sm">
            You don’t need to do it all. Just find your next step.
          </p>
        </div>
        <Link to="/account" className="pill">
          <Cloud size={13} />
          {!user
            ? "Guest workspace"
            : sync.status === "saved"
              ? "Saved to your account"
              : sync.status === "saving"
                ? "Saving…"
                : sync.status === "loading"
                  ? "Loading your workspace…"
                  : "Check account sync"}
        </Link>
      </div>
      {user && sync.status === "error" && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-200 p-4 text-sm"
        >
          {sync.error}{" "}
          <Link to="/account" className="underline">
            Manage sync
          </Link>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Tasks to go",
            value: remaining.length,
            icon: CircleCheck,
            color: "bg-sage-100 text-sage-700",
          },
          {
            label: "Focus minutes today",
            value: minutes,
            icon: Timer,
            color: "bg-[#eee9f7] text-[#776093]",
          },
          {
            label: "Study sets",
            value: study.decks.length,
            icon: BookOpen,
            color: "bg-[#f7efda] text-[#8c754b]",
          },
          {
            label: "Active opportunities",
            value: applications.filter(
              (a) => !["Offer", "Rejected"].includes(a.status),
            ).length,
            icon: BriefcaseBusiness,
            color: "bg-[#faeadd] text-[#986642]",
          },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <div className={`mb-3 inline-flex rounded-xl p-2 ${color}`}>
              <Icon size={18} />
            </div>
            <div className="text-3xl font-semibold tracking-tight">{value}</div>
            <p className="muted mt-1 text-xs">{label}</p>
          </Card>
        ))}
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">
                A little plan for today
              </h2>
              <p className="muted mt-1 text-xs">
                {done
                  ? `${done} checked off. Look at you go.`
                  : "Start with the one thing that matters most."}
              </p>
            </div>
            {done > 0 && (
              <button
                className="muted text-xs underline"
                onClick={tasks.clearDone}
              >
                Clear completed
              </button>
            )}
          </div>
          <form
            className="mt-5 space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim()) return;
              tasks.addTask(title, { dueDate: dueDate || undefined, priority });
              setTitle("");
              setDueDate("");
              setPriority("normal");
            }}
          >
            <div className="flex gap-2">
              <Input
                aria-label="New task"
                placeholder="What’s your next small step?"
                value={title}
                maxLength={300}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <Button
                type="submit"
                disabled={!title.trim() || tasks.tasks.length >= 500}
              >
                <Plus size={17} />
                <span className="hidden sm:inline">Add</span>
              </Button>
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="muted flex items-center gap-2 text-xs">
                Due
                <input
                  aria-label="Task due date"
                  type="date"
                  className="rounded-lg border border-sage-200 bg-transparent p-1 text-xs dark:border-slate-600"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </label>
              <label className="muted flex items-center gap-1 text-xs">
                <input
                  type="checkbox"
                  checked={priority === "high"}
                  onChange={(e) =>
                    setPriority(e.target.checked ? "high" : "normal")
                  }
                  className="accent-sage-600"
                />
                <Flag size={12} />
                Make this a priority
              </label>
            </div>
          </form>
          <div
            className="my-5 flex gap-2"
            role="group"
            aria-label="Filter tasks"
          >
            {["open", "done", "all"].map((f) => (
              <button
                key={f}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1.5 text-xs capitalize ${filter === f ? "bg-sage-100 font-semibold text-sage-700 dark:bg-slate-700 dark:text-sage-200" : "muted"}`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {!visible.length && (
              <div className="empty-state py-10">
                <Check size={24} className="mx-auto mb-3 text-sage-500" />
                {remaining.length === 0 && tasks.tasks.length
                  ? "All clear. Take a breath—you’ve earned it."
                  : "A blank page is a good place to start."}
              </div>
            )}
            {visible.map((t) => (
              <div
                key={t.id}
                className="group flex items-center gap-3 rounded-2xl border border-sage-100 px-3 py-3 dark:border-slate-700"
              >
                <input
                  aria-label={`Complete ${t.title}`}
                  type="checkbox"
                  className="h-4 w-4 shrink-0 accent-sage-600"
                  checked={t.done}
                  onChange={() => tasks.toggle(t.id)}
                />
                <div className="min-w-0 flex-1">
                  <span
                    className={`break-words text-sm ${t.done ? "muted line-through" : ""}`}
                  >
                    {t.title}
                  </span>
                  {t.dueDate && (
                    <p
                      className={`mt-1 text-[10px] ${!t.done && t.dueDate < today ? "text-red-600 dark:text-red-300" : "muted"}`}
                    >
                      {t.dueDate < today && !t.done ? "Overdue · " : "Due "}
                      {new Date(t.dueDate + "T12:00:00").toLocaleDateString(
                        undefined,
                        { month: "short", day: "numeric" },
                      )}
                    </p>
                  )}
                </div>
                {t.priority === "high" && (
                  <Flag size={13} className="text-amber-600" />
                )}
                <button
                  aria-label={`Delete ${t.title}`}
                  className="icon-button muted"
                  onClick={() => tasks.remove(t.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </Card>
        <FocusPanel />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Link
          to="/applications"
          className="flex items-center justify-between gap-3 rounded-3xl border border-sage-200 p-6 dark:border-slate-700"
        >
          <div>
            <p className="eyebrow">Keep the conversation going</p>
            <h2 className="mt-2 text-lg font-semibold">
              {followups.length
                ? `${followups.length} follow-up${followups.length === 1 ? "" : "s"} to check in on`
                : "Your next opportunity is out there."}
            </h2>
            <p className="muted mt-2 text-xs">
              Open your career board{" "}
              <ArrowRight size={13} className="ml-1 inline" />
            </p>
          </div>
          <BriefcaseBusiness size={28} className="shrink-0 text-sage-500" />
        </Link>
        <div className="flex items-center gap-4 rounded-3xl bg-[#eeeaf5] p-5 dark:bg-[#302b3f]">
          <CompyMascot size={80} />
          <div>
            <h2 className="font-semibold">Learning something new?</h2>
            <p className="muted mt-1 text-xs leading-5">
              Make a small set of flashcards. Your future self will thank you.
            </p>
            <Link
              to="/study"
              className="mt-3 inline-flex items-center gap-2 text-xs font-semibold"
            >
              Head to the study room <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
