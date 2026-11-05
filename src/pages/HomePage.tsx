import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Sparkles,
  Timer,
  BriefcaseBusiness,
} from "lucide-react";
import { CompyMascot } from "../ui/CompyMascot";
import { useCompy } from "../store/compy";
import { Button } from "../ui/Button";

export function HomePage() {
  return (
    <div className="space-y-20">
      <section className="grid items-center gap-12 pb-4 pt-5 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-12">
        <div>
          <div className="pill mb-6">
            <span className="h-1.5 w-1.5 rounded-full bg-sage-500" />A little
            structure. A lot of possibility.
          </div>
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl font-bold leading-[1.08] tracking-[-0.055em] sm:text-6xl lg:text-[4.5rem]"
          >
            Make room for
            <br />
            your{" "}
            <span className="relative inline-block font-serif font-normal italic text-sage-600 dark:text-sage-300">
              next chapter.
              <svg
                className="absolute -bottom-2 left-0 w-full"
                height="12"
                viewBox="0 0 350 12"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M3 8Q175 -2 347 6"
                  stroke="#c7d99b"
                  strokeWidth="5"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </motion.h1>
          <p className="muted mt-8 max-w-md text-base leading-7">
            Study a little smarter. Find your focus. Take the next career step.
            One calm space for everything you’re working toward.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link to="/dashboard" className="link-button">
              Find your flow <ArrowRight size={17} />
            </Link>
            <Link
              to="/study"
              className="flex items-center gap-2 px-2 text-sm font-semibold"
            >
              Explore the study room <ArrowUpRight size={16} />
            </Link>
          </div>
          <p className="muted mt-5 flex items-center gap-2 text-xs">
            <Check size={14} />
            Jump right in. An account is optional.
          </p>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="soft-grid relative isolate overflow-hidden rounded-[2.5rem] border border-sage-200 bg-[#edf1df] p-6 dark:border-slate-700 dark:bg-[#24372c] sm:p-9"
        >
          <div className="flex items-center justify-between">
            <span className="eyebrow">YOUR NEXT CHAPTER, IN PROGRESS</span>
            <Sparkles size={19} className="text-sage-600" />
          </div>
          <div className="relative mt-8 rounded-2xl border border-white/80 bg-white p-5 shadow-[0_12px_40px_-18px_#526b49] dark:border-slate-600 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="muted text-[10px] font-bold uppercase tracking-widest">
                  A little inspiration
                </p>
                <h2 className="mt-1 text-lg font-semibold">
                  One thing at a time.
                </h2>
              </div>
              <span className="rounded-lg bg-[#eee9f7] p-2 text-[#776093]">
                <BookOpen size={19} />
              </span>
            </div>
            {[
              "Review a tricky concept",
              "Make time for deep work",
              "Find your next opportunity",
            ].map((t, i) => (
              <div
                key={t}
                className="flex items-center gap-3 border-t border-sage-100 py-3 text-sm dark:border-slate-700"
              >
                <span
                  className={`grid h-5 w-5 place-items-center rounded-full ${i === 0 ? "bg-sage-600 text-white" : "border border-sage-200"}`}
                >
                  {i === 0 && <Check size={12} />}
                </span>
                <span className={i === 0 ? "muted line-through" : ""}>{t}</span>
              </div>
            ))}
          </div>
          <div className="relative mt-5 flex items-center gap-4">
            <div className="rounded-2xl bg-[#f6edce] px-5 py-3 text-[#5b5132] shadow-sm">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest">
                <Timer size={13} />A fresh start
              </div>
              <div className="mt-1 text-3xl font-bold tabular-nums tracking-tight">
                25:00
              </div>
              <p className="mt-1 text-xs">Just you and your next step.</p>
            </div>
            <div className="ml-auto w-32 sm:w-40">
              <CompyMascot size={160} />
            </div>
          </div>
          <div className="mt-3 text-right text-xs font-semibold text-sage-700 dark:text-sage-200">
            Compy’s rooting for you.
          </div>
        </motion.div>
      </section>
      <section>
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">A place for your possibilities</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight">
              Less juggling. More doing.
            </h2>
          </div>
          <span className="muted hidden text-sm sm:block">
            Your pace. Your path.
          </span>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              title: "Make it stick.",
              subtitle: "THE STUDY ROOM",
              body: "Turn what you’re learning into flashcards. Flip, recall, and revisit the ones that need a little more love.",
              to: "/study",
              icon: BookOpen,
              color: "bg-[#eee9f7] text-[#74608e]",
            },
            {
              title: "Find your focus.",
              subtitle: "YOUR DAILY RHYTHM",
              body: "A short task list, a gentle focus timer, and a daily goal. Small wins that add up to something good.",
              to: "/dashboard",
              icon: Timer,
              color: "bg-[#eef1d9] text-sage-700",
            },
            {
              title: "Keep doors open.",
              subtitle: "THE CAREER BOARD",
              body: "Organize opportunities, stay on top of follow-ups, and give every application a clear next step.",
              to: "/applications",
              icon: BriefcaseBusiness,
              color: "bg-[#faeadd] text-[#986642]",
            },
          ].map(({ title, subtitle, body, to, icon: Icon, color }) => (
            <Link
              key={to}
              to={to}
              className="group rounded-3xl border border-sage-200/70 bg-white p-7 transition duration-200 hover:-translate-y-1 hover:shadow-lg dark:border-slate-700 dark:bg-slate-900"
            >
              <div className={`mb-7 inline-flex rounded-2xl p-3 ${color}`}>
                <Icon size={24} />
              </div>
              <p className="muted text-[10px] font-bold tracking-[0.16em]">
                {subtitle}
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-tight">
                {title}
              </h3>
              <p className="muted mt-3 text-sm leading-6">{body}</p>
              <ArrowUpRight
                size={20}
                className="mt-6 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
              />
            </Link>
          ))}
        </div>
      </section>
      <section className="flex flex-col items-center gap-6 rounded-[2rem] bg-[#e9eddd] px-6 py-8 text-center dark:bg-[#25362b] sm:flex-row sm:px-10 sm:text-left">
        <CompyMascot size={130} />
        <div className="flex-1">
          <p className="eyebrow">A little buddy for the big stuff</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight">
            Meet Compy. Your next-step sidekick.
          </h2>
          <p className="muted mt-3 max-w-xl text-sm leading-6">
            A friendly face for résumé ideas, interview prep, and getting
            unstuck. Open Compy whenever you need a nudge.
          </p>
        </div>
        <Button onClick={() => useCompy.getState().open()}>
          Say hi to Compy <Sparkles size={16} />
        </Button>
      </section>
    </div>
  );
}
