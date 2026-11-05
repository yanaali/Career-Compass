import { useMemo, useState } from "react";
import {
  Plus,
  Search,
  ArrowUpRight,
  Trash2,
  CalendarClock,
  BriefcaseBusiness,
  Pencil,
  X,
  Sparkles,
} from "lucide-react";
import {
  useApplications,
  type Application,
  type Status,
} from "../store/applications";
import { localDay } from "../store/study";
import { useCompy } from "../store/compy";
import { ApplicationConnection } from "../ui/ApplicationConnection";
import { DocumentsPanel } from "../ui/DocumentsPanel";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Input, Textarea } from "../ui/Input";

const statuses: Status[] = [
  "Interested",
  "Applied",
  "Interview",
  "Offer",
  "Rejected",
];
const badge: Record<Status, string> = {
  Interested: "bg-slate-100 text-slate-600",
  Applied: "bg-[#eee9f7] text-[#776093]",
  Interview: "bg-[#f7efda] text-[#8c754b]",
  Offer: "bg-sage-100 text-sage-700",
  Rejected: "bg-[#f7e8e3] text-[#986642]",
};
const blank = {
  company: "",
  role: "",
  status: "Interested" as Status,
  link: "",
  nextFollowUp: "",
  notes: "",
};
export function ApplicationsPage() {
  const { items, add, update, remove, busy, sessionId } = useApplications();
  const [query, setQuery] = useState(""),
    [status, setStatus] = useState("All"),
    [dueOnly, setDueOnly] = useState(false),
    [showForm, setShowForm] = useState(false),
    [editId, setEditId] = useState<string | null>(null),
    [form, setForm] = useState(blank),
    [formError, setFormError] = useState("");
  const today = localDay();
  const due = (a: Application) =>
    Boolean(
      a.nextFollowUp &&
      a.nextFollowUp.slice(0, 10) <= today &&
      !["Rejected", "Offer"].includes(a.status),
    );
  const visible = useMemo(
    () =>
      items
        .filter(
          (a) =>
            (status === "All" || a.status === status) &&
            (!dueOnly || due(a)) &&
            `${a.company} ${a.role} ${a.notes ?? ""}`
              .toLowerCase()
              .includes(query.toLowerCase()),
        )
        .sort(
          (a, b) =>
            Number(due(b)) - Number(due(a)) ||
            b.createdAt.localeCompare(a.createdAt),
        ),
    [items, status, dueOnly, query, today],
  );
  function edit(a: Application) {
    setEditId(a.id);
    setForm({
      company: a.company,
      role: a.role,
      status: a.status,
      link: a.link ?? "",
      nextFollowUp: a.nextFollowUp?.slice(0, 10) ?? "",
      notes: a.notes ?? "",
    });
    setShowForm(true);
    setFormError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">GOOD THINGS TAKE A NEXT STEP</p>
          <h1 className="page-title mt-3">Your career, in motion.</h1>
          <p className="muted mt-2 text-sm">
            Keep your opportunities, conversations, and next steps together.
          </p>
        </div>
        <Button
          onClick={() => {
            setShowForm(!showForm);
            setEditId(null);
            setForm(blank);
            setFormError("");
          }}
        >
          <Plus size={16} />
          Add an opportunity
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <span className="muted text-xs">Applications</span>
          <p className="mt-2 text-3xl font-semibold">{items.length}</p>
        </Card>
        <Card>
          <span className="muted text-xs">Interviews</span>
          <p className="mt-2 text-3xl font-semibold">
            {items.filter((a) => a.status === "Interview").length}
          </p>
        </Card>
        <button
          className={`rounded-3xl border p-5 text-left ${dueOnly ? "border-amber-400 bg-amber-50 dark:bg-slate-800" : "border-sage-200 bg-white dark:border-slate-700 dark:bg-slate-900"}`}
          onClick={() => setDueOnly(!dueOnly)}
          aria-pressed={dueOnly}
        >
          <span className="muted flex items-center gap-1 text-xs">
            <CalendarClock size={13} />
            Follow-ups due
          </span>
          <p className="mt-2 text-3xl font-semibold">
            {items.filter(due).length}
          </p>
        </button>
      </div>
      <details className="rounded-2xl border border-sage-200 bg-white px-5 py-4 dark:border-slate-700 dark:bg-slate-900">
        <summary className="cursor-pointer text-sm font-semibold">
          Career workspace connection{" "}
          <span className="muted ml-1 text-xs font-normal">
            · Résumés & saved applications
          </span>
        </summary>
        <p className="muted mt-3 text-xs leading-5">
          This secure connection is separate from your personal study account.
          Connect here for cloud applications, document uploads, and answers
          grounded in your career documents.
        </p>
        <ApplicationConnection />
      </details>
      {showForm && (
        <Card>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setFormError("");
              if (form.link && !/^https?:\/\//i.test(form.link)) {
                setFormError("Use an http:// or https:// link.");
                return;
              }
              const data = {
                company: form.company.trim(),
                role: form.role.trim(),
                status: form.status,
                link: form.link.trim() || undefined,
                nextFollowUp: form.nextFollowUp
                  ? `${form.nextFollowUp}T12:00:00.000Z`
                  : undefined,
                notes: form.notes.trim() || undefined,
              };
              const ok = editId ? await update(editId, data) : await add(data);
              if (ok) {
                setShowForm(false);
                setEditId(null);
                setForm(blank);
              } else
                setFormError(
                  "Your changes weren’t saved. Check the workspace connection above and try again.",
                );
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">
                {editId ? "A little update" : "Where could this take you?"}
              </h2>
              <button
                type="button"
                className="icon-button"
                aria-label="Close application form"
                onClick={() => setShowForm(false)}
              >
                <X size={17} />
              </button>
            </div>
            <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="field-label">Company</span>
                <Input
                  required
                  maxLength={200}
                  value={form.company}
                  onChange={(e) =>
                    setForm({ ...form, company: e.target.value })
                  }
                  placeholder="A place you’d love to work"
                />
              </label>
              <label>
                <span className="field-label">Role</span>
                <Input
                  required
                  maxLength={200}
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  placeholder="Your next chapter"
                />
              </label>
              <label>
                <span className="field-label">Stage</span>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as Status })
                  }
                >
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className="field-label">Follow up on (optional)</span>
                <Input
                  type="date"
                  value={form.nextFollowUp}
                  onChange={(e) =>
                    setForm({ ...form, nextFollowUp: e.target.value })
                  }
                />
              </label>
              <label className="sm:col-span-2">
                <span className="field-label">Job link (optional)</span>
                <Input
                  type="url"
                  maxLength={2048}
                  value={form.link}
                  onChange={(e) => setForm({ ...form, link: e.target.value })}
                  placeholder="https://…"
                />
              </label>
              <label className="sm:col-span-2">
                <span className="field-label">Notes & next steps</span>
                <Textarea
                  rows={3}
                  maxLength={20000}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="People you talked to, things to prepare, or a small next step."
                />
              </label>
            </fieldset>
            {formError && (
              <p
                role="alert"
                className="text-sm text-red-600 dark:text-red-300"
              >
                {formError}
              </p>
            )}
            <Button
              disabled={busy || !form.company.trim() || !form.role.trim()}
              type="submit"
            >
              {busy ? "Saving…" : editId ? "Save changes" : "Save opportunity"}
            </Button>
          </form>
        </Card>
      )}
      <section>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div className="relative min-w-48 flex-1">
            <Search
              className="absolute left-3 top-3 text-slate-400"
              size={16}
            />
            <Input
              aria-label="Search applications"
              className="pl-10"
              placeholder="Search companies, roles, or notes"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select
            className="form-select !w-auto"
            aria-label="Filter by application status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option>All</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {dueOnly && (
            <button className="pill" onClick={() => setDueOnly(false)}>
              Follow-ups due <X size={13} />
            </button>
          )}
        </div>
        {!visible.length ? (
          <div className="empty-state py-12">
            <BriefcaseBusiness
              size={30}
              className="mx-auto mb-4 text-sage-400"
            />
            <h2 className="font-semibold">
              {items.length
                ? "No matches just yet."
                : "Every next chapter starts with a possibility."}
            </h2>
            <p className="mt-2 text-xs">
              {items.length
                ? "Try another search or clear your filters."
                : "Save a role you’re curious about. You don’t have to be ready to apply."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {visible.map((a) => (
              <Card key={a.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span
                      className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-bold ${badge[a.status]}`}
                    >
                      {a.status}
                    </span>
                    <h3 className="mt-3 break-words text-xl font-semibold">
                      {a.company}
                    </h3>
                    <p className="muted mt-1 break-words text-sm">{a.role}</p>
                  </div>
                  <button
                    aria-label={`Edit ${a.company} application`}
                    className="icon-button muted"
                    onClick={() => edit(a)}
                    disabled={busy}
                  >
                    <Pencil size={15} />
                  </button>
                </div>
                {a.nextFollowUp && (
                  <p
                    className={`mt-4 flex items-center gap-2 text-xs ${due(a) ? "text-amber-700 dark:text-amber-300" : "muted"}`}
                  >
                    <CalendarClock size={14} />
                    {due(a) ? "Check in · " : "Follow up · "}
                    {new Date(a.nextFollowUp).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                )}
                {a.notes && (
                  <p className="muted mt-3 line-clamp-3 whitespace-pre-wrap break-words text-xs leading-5">
                    {a.notes}
                  </p>
                )}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-sage-100 pt-3 dark:border-slate-700">
                  <label className="text-xs">
                    <span className="sr-only">
                      Update stage for {a.company}
                    </span>
                    <select
                      disabled={busy}
                      className="rounded-lg border border-sage-200 bg-transparent p-1.5 text-xs dark:border-slate-600"
                      value={a.status}
                      onChange={(e) =>
                        void update(a.id, { status: e.target.value as Status })
                      }
                    >
                      {statuses.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <div className="flex items-center gap-1">
                    {a.link && /^https?:\/\//i.test(a.link) && (
                      <a
                        className="icon-button muted"
                        href={a.link}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open job at ${a.company}`}
                      >
                        <ArrowUpRight size={17} />
                      </a>
                    )}
                    <button
                      className="icon-button muted"
                      aria-label={`Prepare for ${a.role} with Compy`}
                      onClick={() =>
                        useCompy
                          .getState()
                          .open(
                            `Help me prepare for a ${a.role} interview at ${a.company}. Ask me one practice question at a time.`,
                          )
                      }
                    >
                      <Sparkles size={16} />
                    </button>
                    <button
                      disabled={busy}
                      className="icon-button muted"
                      aria-label={`Delete ${a.company} application`}
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete your application to ${a.company}?`,
                          )
                        )
                          void remove(a.id);
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
      <DocumentsPanel key={sessionId} />
    </div>
  );
}
