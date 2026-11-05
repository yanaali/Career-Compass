import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUp,
  BookOpen,
  BriefcaseBusiness,
  ChevronRight,
  Lightbulb,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { apiPost } from "../lib/api";
import type { CopilotReply } from "../lib/applicationsApi";
import { useCompy } from "../store/compy";
import { serverApi, useApplications } from "../store/applications";
import { CompyMascot } from "./CompyMascot";

type Message = {
  role: "user" | "assistant";
  content: string;
  sources?: CopilotReply["sources"];
  warnings?: string[];
  offline?: boolean;
};

const careerPrompts = [
  {
    label: "Find my strengths",
    text: "Which of my saved experiences and projects are my strongest talking points for an interview?",
  },
  {
    label: "Sharpen a resume bullet",
    text: "Help me improve this resume bullet without inventing experience or metrics: ",
  },
  {
    label: "Practice an interview",
    text: "Help me prepare a STAR answer using my experience for this interview question: ",
  },
];
const studyPrompts = [
  {
    label: "Explain a concept",
    text: "Explain this concept in plain language, then give me an example and a practice question: ",
  },
  {
    label: "Make a study plan",
    text: "Help me make a realistic study plan. My topic, deadline, and available time are: ",
  },
  {
    label: "Quiz me",
    text: "Create five practice questions with answers from these notes: ",
  },
];

export function AiAssistantButton() {
  const open = useCompy((state) => state.open);
  return (
    <button
      type="button"
      onClick={() => open()}
      className="inline-flex items-center gap-2 rounded-full bg-sage-100 px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-sage-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage-600 dark:bg-slate-800 dark:text-sage-100"
    >
      <Sparkles size={15} /> Ask Compy
    </button>
  );
}

/** Mount once in AppShell. In-page buttons open this same conversation. */
export function CompyWidget() {
  const { isOpen, open } = useCompy();
  const sessionId = useApplications((state) => state.sessionId);
  const reducedMotion = useReducedMotion();
  return createPortal(
    <>
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            type="button"
            key="compy-launcher"
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reducedMotion ? 0 : 8 }}
            whileHover={reducedMotion ? undefined : { y: -4 }}
            onClick={() => open()}
            aria-label="Ask Compy, your study and career helper"
            aria-haspopup="dialog"
            className="fixed bottom-5 right-4 z-40 flex items-center gap-2 rounded-full border border-sage-200 bg-[#f5f6ec] py-1 pl-1 pr-5 text-slate-800 shadow-[0_8px_30px_rgba(38,63,47,0.18)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage-600 sm:bottom-6 sm:right-6 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          >
            <CompyMascot size={54} mood="wave" />
            <span className="text-left">
              <span className="block text-sm font-bold">Ask Compy</span>
              <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                A little help, a big next step
              </span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>
      <CompyPanel key={sessionId} />
    </>,
    document.body,
  );
}

function CompyPanel() {
  const { isOpen, close, prompt, clearPrompt } = useCompy();
  const { mode, authMode } = useApplications();
  const reducedMotion = useReducedMotion();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [topic, setTopic] = useState<"career" | "study">("career");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (prompt !== null) {
      setText(prompt.slice(0, 4000));
      clearPrompt();
    }
  }, [prompt, clearPrompt]);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 80);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const elements = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          "button:not([disabled]), textarea:not([disabled]), a[href], summary, [tabindex='0']",
        ),
      );
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      if (previous?.isConnected) previous.focus();
    };
  }, [isOpen, close]);

  useEffect(() => {
    if (isOpen)
      endRef.current?.scrollIntoView({
        behavior: reducedMotion ? "instant" : "smooth",
        block: "nearest",
      });
  }, [messages, busy, error, isOpen, reducedMotion]);

  async function send() {
    const question = text.trim();
    if (!question || pending.current || question.length > 4000) return;
    pending.current = true;
    setBusy(true);
    setError(null);
    setText("");
    const next: Message[] = [...messages, { role: "user", content: question }];
    setMessages(next);
    try {
      let answer: Message;
      if (mode === "server") {
        const result = await serverApi().chat(question);
        answer = {
          role: "assistant",
          content: result.message,
          sources: result.sources,
          warnings: result.warnings,
        };
      } else {
        if (authMode === "oidc")
          throw new Error(
            "Connect your career workspace on the Career board to chat with Compy.",
          );
        const result = await apiPost<{ message: string; mode: string }>(
          "/api/ai/chat",
          {
            messages: next
              .slice(-9)
              .map(({ role, content }) => ({ role, content })),
          },
        );
        answer = {
          role: "assistant",
          content: result.message,
          offline: result.mode === "offline",
        };
      }
      if (mounted.current) setMessages([...next, answer]);
    } catch (reason) {
      if (mounted.current) {
        setMessages(messages);
        setText(question);
        setError(
          mode === "server" || authMode === "oidc"
            ? reason instanceof Error
              ? reason.message
              : "Compy couldn't connect. Please try again."
            : "Compy couldn't reach the AI service. Your question is saved below; try again in a moment.",
        );
      }
    } finally {
      pending.current = false;
      if (mounted.current) {
        setBusy(false);
        inputRef.current?.focus();
      }
    }
  }

  const prompts = topic === "career" ? careerPrompts : studyPrompts;
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="absolute inset-0 bg-slate-950/20"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="compy-title"
            aria-describedby="compy-description"
            initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: reducedMotion ? 0 : 12,
              scale: reducedMotion ? 1 : 0.98,
            }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="absolute bottom-3 right-3 flex max-h-[calc(100dvh_-_24px)] w-[calc(100%_-_24px)] flex-col overflow-hidden rounded-[28px] border border-sage-200 bg-[#fffefb] text-slate-800 shadow-[0_24px_80px_rgba(20,37,27,0.24)] sm:bottom-6 sm:right-6 sm:max-h-[min(760px,calc(100dvh_-_48px))] sm:w-[420px] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <header className="flex shrink-0 items-center gap-3 border-b border-sage-100 bg-[#f0f3e9] px-5 py-4 dark:border-slate-700 dark:bg-slate-800">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white dark:bg-slate-700">
                <CompyMascot size={48} mood={busy ? "thinking" : "happy"} />
              </div>
              <div className="min-w-0 flex-1">
                <h2
                  id="compy-title"
                  className="text-lg font-bold tracking-tight"
                >
                  Compy{" "}
                  <span className="ml-1 rounded-md bg-[#e3dcf1] px-1.5 py-0.5 align-middle text-[9px] font-semibold tracking-wider text-[#655486]">
                    AI HELPER
                  </span>
                </h2>
                <p
                  id="compy-description"
                  className="text-xs text-slate-500 dark:text-slate-400"
                >
                  Your small-but-mighty sidekick.
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close Compy"
                className="rounded-full p-2 text-slate-500 transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sage-600 dark:hover:bg-slate-700"
              >
                <X size={19} />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
              {messages.length === 0 && (
                <div>
                  <div className="mx-auto mb-2 w-fit">
                    <CompyMascot size={106} mood="wave" />
                  </div>
                  <h3 className="text-center text-xl font-semibold tracking-tight">
                    Hey, I'm Compy.
                  </h3>
                  <p className="mx-auto mt-2 max-w-[290px] text-center text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                    Big goals can start with a little question. What are we
                    working on?
                  </p>
                  <div
                    className="mt-5 flex gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
                    role="group"
                    aria-label="Choose prompt ideas"
                  >
                    {(["career", "study"] as const).map((value) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={topic === value}
                        onClick={() => setTopic(value)}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${topic === value ? "bg-white text-slate-800 shadow-sm dark:bg-slate-700 dark:text-white" : "text-slate-500 dark:text-slate-400"}`}
                      >
                        {value === "career" ? (
                          <BriefcaseBusiness size={14} />
                        ) : (
                          <BookOpen size={14} />
                        )}
                        {value === "career" ? "Career moves" : "Study time"}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 space-y-2">
                    {prompts.map((item) => (
                      <button
                        type="button"
                        key={item.label}
                        onClick={() => {
                          setText(item.text);
                          inputRef.current?.focus();
                        }}
                        className="group flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-xs font-medium transition hover:border-sage-400 hover:bg-sage-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
                      >
                        <span>{item.label}</span>
                        <ChevronRight
                          size={14}
                          className="text-slate-400 transition group-hover:translate-x-0.5"
                        />
                      </button>
                    ))}
                  </div>
                  <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    <Lightbulb
                      size={14}
                      className="mt-0.5 shrink-0 text-sage-600"
                    />
                    {mode === "server"
                      ? "Career answers use your saved documents. Study help works best with relevant notes in your workspace."
                      : authMode === "oidc"
                        ? "Connect your career workspace on the Career board to start chatting with Compy."
                        : "Bring a question or a few notes. For personalized career answers, connect your workspace on the Career board."}
                  </p>
                </div>
              )}

              <div
                className="space-y-4"
                role="log"
                aria-live="polite"
                aria-label="Conversation with Compy"
                aria-relevant="additions"
              >
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={
                      message.role === "user"
                        ? "flex justify-end"
                        : "flex gap-2"
                    }
                  >
                    {message.role === "assistant" && (
                      <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sage-100">
                        <CompyMascot size={27} />
                      </div>
                    )}
                    <div
                      className={`min-w-0 max-w-[90%] rounded-2xl px-3.5 py-3 text-sm leading-relaxed ${message.role === "user" ? "rounded-br-sm bg-[#355c48] text-white" : "rounded-tl-sm bg-[#f1f3ea] text-slate-800 dark:bg-slate-800 dark:text-slate-100"}`}
                    >
                      {message.offline && (
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#655486] dark:text-violet-300">
                          Offline tip · AI is not connected
                        </p>
                      )}
                      <p className="whitespace-pre-wrap break-words">
                        {message.content}
                      </p>
                      {message.sources?.map((source) => (
                        <details
                          key={source.reference}
                          className="mt-3 rounded-lg border border-sage-200 bg-white p-2 text-xs dark:border-slate-600 dark:bg-slate-900"
                        >
                          <summary className="cursor-pointer break-words font-medium">
                            [{source.reference}] {source.title}
                          </summary>
                          <p className="mt-2 whitespace-pre-wrap break-words text-slate-500 dark:text-slate-400">
                            {source.excerpt}
                          </p>
                        </details>
                      ))}
                      {message.warnings?.map((warning, i) => (
                        <p
                          key={i}
                          className="mt-2 text-xs text-amber-700 dark:text-amber-300"
                        >
                          {warning}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {busy && (
                <div
                  className="mt-4 flex items-center gap-2 text-xs text-slate-500"
                  role="status"
                >
                  <CompyMascot size={28} mood="thinking" />
                  <span>
                    {mode === "server"
                      ? "Compy's checking your sources…"
                      : "Compy's thinking…"}
                  </span>
                </div>
              )}
              {error && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
                >
                  {error}
                </p>
              )}
              <div ref={endRef} />
            </div>

            <footer className="shrink-0 border-t border-sage-100 bg-white px-4 pb-4 pt-3 dark:border-slate-700 dark:bg-slate-900">
              {messages.length > 0 && (
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[10px] text-slate-500">
                    {mode === "server"
                      ? "Each question searches your workspace independently."
                      : "This conversation stays in this tab."}
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setMessages([]);
                      setError(null);
                      inputRef.current?.focus();
                    }}
                    className="rounded-full p-1.5 text-slate-500 hover:bg-sage-50 disabled:opacity-40 dark:hover:bg-slate-800"
                    aria-label="Start a new conversation"
                  >
                    <RotateCcw size={13} />
                  </button>
                </div>
              )}
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void send();
                }}
                className="flex items-end gap-2 rounded-2xl border border-sage-200 bg-[#fafbf6] p-2 focus-within:border-sage-500 focus-within:ring-2 focus-within:ring-sage-100 dark:border-slate-600 dark:bg-slate-800 dark:focus-within:ring-slate-700"
              >
                <label className="sr-only" htmlFor="compy-question">
                  Your question for Compy
                </label>
                <textarea
                  ref={inputRef}
                  id="compy-question"
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  rows={2}
                  maxLength={4000}
                  disabled={busy}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                      void send();
                    }
                  }}
                  placeholder="Let's figure it out together…"
                  className="max-h-28 min-h-[44px] w-full resize-none bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-slate-400 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={busy || !text.trim()}
                  aria-label="Send question"
                  className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#355c48] text-white transition hover:bg-[#284b39] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ArrowUp size={19} />
                </button>
              </form>
              <p className="mt-2 text-center text-[10px] leading-relaxed text-slate-400">
                {mode === "server"
                  ? "AI processes your question and relevant saved text. Check the sources."
                  : "AI-enabled chats are sent to the provider. Check important advice."}
              </p>
            </footer>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
