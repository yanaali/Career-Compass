import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Cloud,
  LogOut,
  ShieldCheck,
  BookOpen,
  RefreshCw,
  Download,
  Check,
  LoaderCircle,
} from "lucide-react";
import { useAccount } from "../store/account";
import { accountApi } from "../lib/accountApi";
import { useStudySync } from "../ui/StudySync";
import { CompyMascot } from "../ui/CompyMascot";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

export function AccountPage() {
  const account = useAccount(),
    sync = useStudySync();
  const [params] = useSearchParams();
  const [creating, setCreating] = useState(false),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState("");
  if (account.user)
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center gap-4">
          <CompyMascot size={100} mood="wave" />
          <div>
            <p className="eyebrow">YOUR OWN LITTLE CORNER</p>
            <h1 className="page-title mt-2">Hi, {account.user.displayName}.</h1>
            <p className="muted mt-2 text-sm">{account.user.email}</p>
          </div>
        </div>
        <Card>
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-sage-100 p-3 text-sage-700">
              <Cloud size={22} />
            </span>
            <div>
              <h2 className="font-semibold">Your study workspace</h2>
              <p className="muted mt-1 text-sm">
                Tasks, study sets, focus history, and your daily goal.
              </p>
            </div>
          </div>
          <p role="status" className="mt-5 flex items-center gap-2 text-sm">
            {sync.status === "saved" ? (
              <>
                <Check size={16} className="text-sage-600" />
                All caught up. Changes save automatically.
              </>
            ) : sync.status === "error" ? (
              "Your changes need attention before they can sync."
            ) : (
              <>
                <LoaderCircle size={16} className="animate-spin" />
                {sync.status === "loading"
                  ? "Opening your workspace…"
                  : "Saving your progress…"}
              </>
            )}
          </p>
          {sync.error && (
            <p
              role="alert"
              className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200"
            >
              {sync.error}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button
              variant="secondary"
              disabled={sync.status === "loading" || sync.status === "saving"}
              onClick={sync.reload}
            >
              <RefreshCw size={15} />
              Load account version
            </Button>
            {sync.status === "error" && (
              <Button onClick={sync.retry}>Retry sync</Button>
            )}
            <Button
              variant="secondary"
              disabled={sync.status !== "saved"}
              onClick={sync.importGuest}
            >
              <Download size={15} />
              Import guest study data
            </Button>
          </div>
          <p className="muted mt-3 text-xs leading-5">
            Import copies this browser’s guest tasks and study sets into your
            account without replacing matching records. Your guest copy stays
            here.
          </p>
        </Card>
        <Card>
          <ShieldCheck size={22} className="mb-3 text-sage-600" />
          <h2 className="font-semibold">
            Your career workspace stays separate.
          </h2>
          <p className="muted mt-2 text-sm leading-6">
            Your study data and career documents stay in separate workspaces.
            Google sign-in connects both through the same secure login. Signing
            out here leaves your career workspace connected.
          </p>
          <Link
            to="/applications"
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold"
          >
            Open career board <ArrowRight size={15} />
          </Link>
        </Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/dashboard" className="link-button">
            Back to my day <ArrowRight size={15} />
          </Link>
          <Button
            variant="ghost"
            disabled={
              account.busy ||
              sync.status === "saving" ||
              sync.status === "loading"
            }
            onClick={() => void account.logout()}
          >
            <LogOut size={16} />
            Sign out of personal account
          </Button>
        </div>
        {account.error && (
          <p role="alert" className="text-sm text-red-600">
            {account.error}
          </p>
        )}
      </div>
    );
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-12 py-5 md:grid-cols-2">
      <div>
        <p className="eyebrow">A SPACE THAT FEELS LIKE YOU</p>
        <h1 className="mt-4 text-4xl font-bold leading-tight tracking-[-0.04em]">
          Pick up right
          <br />
          where you left off.
        </h1>
        <p className="muted mt-5 max-w-sm text-sm leading-7">
          Give your study sets, little wins, and daily plans a home. Your
          account brings them with you from one device to the next.
        </p>
        <div className="mt-7 space-y-4 text-sm">
          <p className="flex items-center gap-3">
            <Cloud size={19} className="text-sage-600" />
            Your study space, saved.
          </p>
          <p className="flex items-center gap-3">
            <BookOpen size={19} className="text-sage-600" />A shelf of things
            you’re learning.
          </p>
          <p className="flex items-center gap-3">
            <ShieldCheck size={19} className="text-sage-600" />
            Separate from your résumé workspace.
          </p>
        </div>
        <CompyMascot size={150} mood="wave" className="mt-8" />
      </div>
      <Card className="sm:!p-8">
        <div
          className="mb-6 flex rounded-xl bg-sage-50 p-1 dark:bg-slate-800"
          role="group"
          aria-label="Choose account action"
        >
          {[false, true].map((create) => (
            <button
              key={String(create)}
              aria-pressed={creating === create}
              className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold ${creating === create ? "bg-white shadow-sm dark:bg-slate-700" : "muted"}`}
              onClick={() => {
                setCreating(create);
                account.clearError();
              }}
            >
              {create ? "Create account" : "Welcome back"}
            </button>
          ))}
        </div>
        <h2 className="text-2xl font-semibold tracking-tight">
          {creating
            ? "Your next chapter starts here."
            : "Good to see you again."}
        </h2>
        <p className="muted mb-6 mt-2 text-xs">
          {creating
            ? "A personal account for your study & focus space."
            : "Sign in to your personal study account."}
        </p>
        {!account.available && account.initialized && (
          <p
            role="status"
            className="mb-5 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:bg-slate-800 dark:text-amber-200"
          >
            Personal accounts aren’t reachable right now. Guest mode still
            works; try again when the account service is available.
          </p>
        )}
        {params.get("error") === "google" && (
          <p role="alert" className="mb-4 text-xs text-red-600">
            Google sign-in didn’t finish. Please try again or use email and
            password.
          </p>
        )}
        {params.get("error") === "cognito" && (
          <p role="alert" className="mb-4 text-xs text-red-600">
            Your career workspace is connected, but your study account couldn't
            be opened. Your saved data is unchanged. Please try signing in
            again.
          </p>
        )}
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = creating
              ? await account.register(name, email, password)
              : await account.login(email, password);
            if (ok) setPassword("");
          }}
        >
          {creating && (
            <label className="block">
              <span className="field-label">What should we call you?</span>
              <Input
                autoComplete="name"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </label>
          )}
          <label className="block">
            <span className="field-label">Email</span>
            <Input
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>
          <label className="block">
            <span className="field-label">Password</span>
            <Input
              type="password"
              autoComplete={creating ? "new-password" : "current-password"}
              required
              minLength={creating ? 10 : 1}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                creating ? "At least 10 characters" : "Your password"
              }
            />
          </label>
          {account.error && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-300">
              {account.error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={account.busy}>
            {account.busy ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : creating ? (
              "Create my account"
            ) : (
              "Sign in"
            )}
            <ArrowRight size={16} />
          </Button>
        </form>
        <div className="my-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-sage-100 dark:bg-slate-700" />
          <span className="muted text-xs">or</span>
          <span className="h-px flex-1 bg-sage-100 dark:bg-slate-700" />
        </div>
        {account.googleEnabled ? (
          <a
            href={accountApi.googleUrl}
            className="flex items-center justify-center gap-3 rounded-xl border border-sage-200 px-4 py-3 text-sm font-semibold dark:border-slate-600"
          >
            <span className="text-lg font-bold text-blue-600">G</span>Continue
            with Google
          </a>
        ) : (
          <>
            <Button variant="secondary" className="w-full" disabled>
              <span className="font-bold">G</span>Continue with Google
            </Button>
            <p className="muted mt-2 text-center text-[11px]">
              Google sign-in hasn’t been enabled for this site yet.
            </p>
          </>
        )}
        <Link
          to="/dashboard"
          className="muted mt-6 block text-center text-xs underline underline-offset-4"
        >
          Just looking around? Continue as a guest
        </Link>
      </Card>
    </div>
  );
}
