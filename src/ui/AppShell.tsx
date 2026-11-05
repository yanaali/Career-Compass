import { useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  BookOpen,
  BriefcaseBusiness,
  LayoutDashboard,
  Moon,
  Sun,
  ArrowUpRight,
  UserRound,
} from "lucide-react";
import { MotionConfig } from "framer-motion";
import { AnimatedOutlet } from "./AnimatedOutlet";
import { useTheme } from "../store/theme";
import { CompyWidget } from "./AiAssistant";
import { useApplications } from "../store/applications";
import { usePomodoro } from "../store/pomodoro";
import { useAccount } from "../store/account";
import { StudySync, useStudySync } from "./StudySync";

const links = [
  { to: "/dashboard", label: "My day", icon: LayoutDashboard },
  { to: "/study", label: "Study room", icon: BookOpen },
  { to: "/applications", label: "Career board", icon: BriefcaseBusiness },
];
export function AppShell() {
  const { theme, toggle } = useTheme();
  const user = useAccount((s) => s.user);
  const sync = useStudySync();
  const location = useLocation();
  const waitingForStudy =
    user && !sync.ready && ["/dashboard", "/study"].includes(location.pathname);
  useEffect(() => {
    void useApplications.getState().initializeAuth();
    void useAccount.getState().initialize();
  }, []);
  useEffect(() => {
    const id = setInterval(() => usePomodoro.getState().tick(), 500);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-white focus:p-4"
        >
          Skip to content
        </a>
        <header className="sticky top-0 z-30 border-b border-sage-200/60 bg-[#faf9f5]/95 backdrop-blur-lg dark:border-slate-800 dark:bg-[#131c19]/95">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
            <Link
              to="/"
              className="flex shrink-0 items-center gap-2.5"
              aria-label="Career Compass home"
            >
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#344e40] text-lg font-black tracking-[-0.13em] text-[#eff2ce]">
                CC
              </span>
              <span className="hidden text-sm font-bold tracking-tight sm:block">
                career
                <br />
                <span className="text-sage-600 dark:text-sage-300">
                  compass.
                </span>
              </span>
            </Link>
            <nav
              aria-label="Main navigation"
              className="hidden items-center gap-1 md:flex"
            >
              {links.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${isActive ? "bg-sage-100 text-sage-700 dark:bg-slate-700 dark:text-sage-200" : "muted hover:bg-sage-50 dark:hover:bg-slate-800"}`
                  }
                >
                  <Icon size={16} />
                  {label}
                </NavLink>
              ))}
            </nav>
            <div className="flex items-center gap-2">
              <Link
                to="/resources"
                className="muted hidden px-2 text-xs font-semibold lg:block"
              >
                Resources
              </Link>
              <button
                className="icon-button"
                onClick={toggle}
                aria-label={
                  theme === "dark" ? "Use light theme" : "Use dark theme"
                }
              >
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <Link
                to="/account"
                className="flex items-center gap-2 rounded-full border border-sage-300 px-4 py-2.5 text-xs font-semibold dark:border-slate-600"
              >
                <UserRound size={15} />
                <span className="max-w-24 truncate">
                  {user ? user.displayName.split(" ")[0] : "Sign in"}
                </span>
              </Link>
            </div>
          </div>
          <nav
            aria-label="Mobile navigation"
            className="mx-auto flex max-w-7xl gap-1 px-3 pb-3 md:hidden"
          >
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex flex-1 items-center justify-center gap-1.5 rounded-xl px-1 py-2 text-xs font-semibold ${isActive ? "bg-sage-100 text-sage-700 dark:bg-slate-700 dark:text-sage-200" : "muted"}`
                }
              >
                <Icon size={14} />
                {label}
              </NavLink>
            ))}
          </nav>
        </header>
        <StudySync />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 outline-none sm:px-8 sm:py-10"
        >
          {waitingForStudy ? (
            <div className="empty-state" role="status">
              <p className="font-semibold">
                {sync.status === "error"
                  ? "Your study space couldn't open just yet."
                  : "Opening your study space…"}
              </p>
              <p className="muted mt-2 text-sm">
                {sync.status === "error"
                  ? sync.error
                  : "Getting your saved plans and progress."}
              </p>
              {sync.status === "error" && (
                <button
                  type="button"
                  className="link-button mt-4"
                  onClick={sync.retry}
                >
                  Try again
                </button>
              )}
            </div>
          ) : (
            <AnimatedOutlet />
          )}
        </main>
        <footer className="mt-12 border-t border-sage-200/70 pb-24 pt-7 dark:border-slate-800 sm:pb-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs sm:px-8">
            <div>
              <span className="font-semibold">
                Small steps. Big possibilities.
              </span>
              <p className="muted mt-1">
                © {new Date().getFullYear()} Career Compass
              </p>
            </div>
            <div className="muted flex gap-5 sm:pr-36">
              <Link to="/resources">Resources</Link>
              <Link to="/contact">Say hello</Link>
              <a
                href="https://github.com/yanaali/Career-Compass"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1"
              >
                GitHub <ArrowUpRight size={13} />
              </a>
            </div>
          </div>
        </footer>
        <CompyWidget />
      </div>
    </MotionConfig>
  );
}
