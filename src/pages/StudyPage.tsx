import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Plus,
  ArrowLeft,
  Check,
  RotateCcw,
  Trash2,
  Layers3,
  ArrowRight,
  X,
} from "lucide-react";
import { useStudy, parseCards, type Deck } from "../store/study";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Input, Textarea } from "../ui/Input";
import { FocusPanel } from "../ui/FocusPanel";
import { CompyMascot } from "../ui/CompyMascot";

export function StudyPage() {
  const { decks, addDeck, removeDeck } = useStudy();
  const [creating, setCreating] = useState(false),
    [title, setTitle] = useState(""),
    [text, setText] = useState(""),
    [error, setError] = useState(""),
    [active, setActive] = useState<string | null>(null);
  const deck = decks.find((d) => d.id === active);
  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">MAKE A LITTLE SPACE TO LEARN</p>
          <h1 className="page-title mt-3">Welcome to your study room.</h1>
          <p className="muted mt-2 text-sm">
            Less rereading. More remembering. Let’s make it stick.
          </p>
        </div>
        <Button
          onClick={() => {
            setCreating(!creating);
            setError("");
          }}
        >
          <Plus size={16} />
          Create a study set
        </Button>
      </div>
      {creating && (
        <Card>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setError("");
              try {
                const id = addDeck(title, parseCards(text));
                setTitle("");
                setText("");
                setCreating(false);
                setActive(id);
              } catch (err) {
                setError(
                  err instanceof Error ? err.message : "Check your cards.",
                );
              }
            }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">A fresh set of possibilities</h2>
              <button
                type="button"
                className="icon-button"
                aria-label="Close study set form"
                onClick={() => setCreating(false)}
              >
                <X size={17} />
              </button>
            </div>
            <label className="block">
              <span className="field-label">Give your set a name</span>
              <Input
                placeholder="Biology chapter 4, interview prep, French verbs…"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
                required
              />
            </label>
            <label className="block">
              <span className="field-label">
                Your cards · one Question :: Answer per line
              </span>
              <Textarea
                rows={6}
                placeholder={
                  "What does HTTP stand for? :: Hypertext Transfer Protocol\nWhat is active recall? :: Retrieving information from memory without looking at notes."
                }
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={100000}
                required
              />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="muted text-xs">
                Up to 100 cards. Write them in your own words—it helps.
              </p>
              <Button type="submit">
                Save & start learning <ArrowRight size={15} />
              </Button>
            </div>
            {error && (
              <p
                role="alert"
                className="text-sm text-red-600 dark:text-red-300"
              >
                {error}
              </p>
            )}
          </form>
        </Card>
      )}
      {deck ? (
        <Practice key={deck.id} deck={deck} onClose={() => setActive(null)} />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
          <section>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Your study shelf</h2>
              <span className="muted text-xs">
                {decks.length} {decks.length === 1 ? "set" : "sets"}
              </span>
            </div>
            {decks.length ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {decks.map((d, i) => (
                  <Card key={d.id}>
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-2xl p-3 ${i % 2 ? "bg-[#f6edce] text-[#8a7047]" : "bg-[#eee9f7] text-[#776093]"}`}
                      >
                        <Layers3 size={22} />
                      </span>
                      <button
                        className="icon-button muted"
                        aria-label={`Delete ${d.title}`}
                        onClick={() => {
                          if (
                            window.confirm(`Delete “${d.title}” and its cards?`)
                          )
                            removeDeck(d.id);
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <h3 className="mb-1 mt-5 break-words text-lg font-semibold">
                      {d.title}
                    </h3>
                    <p className="muted text-xs">{d.cards.length} flashcards</p>
                    <Button
                      variant="secondary"
                      className="mt-5 w-full"
                      onClick={() => setActive(d.id)}
                    >
                      Let’s practice <ArrowRight size={15} />
                    </Button>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="soft-grid rounded-3xl border border-dashed border-sage-300 p-9 text-center dark:border-slate-700">
                <CompyMascot size={130} className="mx-auto" />
                <h3 className="mt-4 text-xl font-semibold">
                  Your next “aha!” starts here.
                </h3>
                <p className="muted mx-auto mb-6 mt-2 max-w-sm text-sm leading-6">
                  Turn a few tricky concepts into a study set. A small set you
                  actually practice beats a mountain of notes.
                </p>
                <Button onClick={() => setCreating(true)}>
                  <Plus size={16} />
                  Make your first set
                </Button>
              </div>
            )}
            <div className="mt-5 rounded-2xl bg-[#eee9f7] p-5 text-[#655281] dark:bg-[#302b3f] dark:text-violet-200">
              <BookOpen size={18} className="mb-2" />
              <h3 className="text-sm font-semibold">A tiny study tip</h3>
              <p className="mt-2 text-xs leading-6">
                Say your answer out loud before flipping. Pick “Again” for
                anything that feels fuzzy. Those cards come back around in this
                session.
              </p>
            </div>
          </section>
          <FocusPanel />
        </div>
      )}
    </div>
  );
}

function Practice({ deck, onClose }: { deck: Deck; onClose: () => void }) {
  const [queue, setQueue] = useState(deck.cards.map((c) => c.id)),
    [flipped, setFlipped] = useState(false),
    [known, setKnown] = useState(0),
    [turn, setTurn] = useState(0);
  const card = deck.cards.find((c) => c.id === queue[0]);
  function answer(remembered: boolean) {
    setQueue((q) => (remembered ? q.slice(1) : [...q.slice(1), q[0]]));
    if (remembered) setKnown((n) => n + 1);
    setFlipped(false);
    setTurn((n) => n + 1);
  }
  return (
    <section className="mx-auto max-w-3xl">
      <button
        className="muted mb-5 flex items-center gap-2 text-sm"
        onClick={onClose}
      >
        <ArrowLeft size={16} />
        Back to your shelf
      </button>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{deck.title}</h2>
        <span className="pill">
          {known} / {deck.cards.length} remembered
        </span>
      </div>
      <div className="mb-6 h-1.5 overflow-hidden rounded-full bg-sage-100 dark:bg-slate-800">
        <div
          className="h-full bg-sage-500 transition-all"
          style={{ width: `${(known / deck.cards.length) * 100}%` }}
        />
      </div>
      {card ? (
        <>
          <AnimatePresence mode="wait">
            <motion.button
              key={`${turn}-${flipped}`}
              initial={{ opacity: 0, rotateX: -8, y: 6 }}
              animate={{ opacity: 1, rotateX: 0, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.17 }}
              onClick={() => setFlipped(!flipped)}
              aria-label={flipped ? "Show question" : "Reveal answer"}
              className={`flex min-h-80 w-full flex-col items-center justify-center rounded-[2rem] border p-8 text-center shadow-sm sm:p-12 ${flipped ? "border-sage-200 bg-[#edf1df] dark:border-slate-700 dark:bg-[#253b2c]" : "border-[#e4dcee] bg-[#f3eff8] dark:border-slate-700 dark:bg-[#302b3f]"}`}
            >
              <span className="eyebrow mb-7">
                {flipped ? "THE ANSWER" : "THINK IT THROUGH"}
              </span>
              <span className="break-words text-xl font-semibold leading-relaxed sm:text-2xl">
                {flipped ? card.answer : card.question}
              </span>
              <span className="muted mt-10 text-xs">
                Click or press Enter to{" "}
                {flipped ? "see the question" : "flip the card"}
              </span>
            </motion.button>
          </AnimatePresence>
          <div className="mt-6 flex justify-center gap-3">
            {flipped ? (
              <>
                <Button variant="secondary" onClick={() => answer(false)}>
                  <RotateCcw size={16} />
                  Again
                </Button>
                <Button onClick={() => answer(true)}>
                  <Check size={16} />
                  Got it!
                </Button>
              </>
            ) : (
              <Button onClick={() => setFlipped(true)}>Reveal answer</Button>
            )}
          </div>
          <p className="muted mt-5 text-center text-xs">
            No pressure. The goal is learning, not a perfect score.
          </p>
        </>
      ) : (
        <Card className="py-12 text-center">
          <CompyMascot size={140} mood="wave" className="mx-auto" />
          <h3 className="mt-4 text-3xl font-bold tracking-tight">
            Look at that. You did it!
          </h3>
          <p className="muted mt-3 text-sm">
            You recalled all {deck.cards.length} cards. Let it settle, then come
            back for another round.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button variant="secondary" onClick={onClose}>
              Back to shelf
            </Button>
            <Button
              onClick={() => {
                setQueue(deck.cards.map((c) => c.id));
                setKnown(0);
                setFlipped(false);
              }}
            >
              <RotateCcw size={16} />
              Practice again
            </Button>
          </div>
        </Card>
      )}
    </section>
  );
}
