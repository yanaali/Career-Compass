import { create } from "zustand";
import { loadJSON, saveJSON } from "../lib/storage";

export type Flashcard = { id: string; question: string; answer: string };
export type Deck = {
  id: string;
  title: string;
  cards: Flashcard[];
  createdAt: string;
};
export type FocusSession = { id: string; minutes: number; date: string };
export type StudyData = {
  decks: Deck[];
  sessions: FocusSession[];
  dailyGoal: number;
};
export const emptyStudy: StudyData = { decks: [], sessions: [], dailyGoal: 50 };
export const localDay = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
let storageKey = "cc_study_v1";
function persist(data: StudyData) {
  saveJSON(storageKey, data);
}
export function setStudyScope(userId: string | null, data?: StudyData) {
  storageKey = userId ? `cc_study_account_${userId}` : "cc_study_v1";
  useStudy.setState(data ?? loadJSON<StudyData>(storageKey, emptyStudy));
}
export function studySnapshot(): StudyData {
  const { decks, sessions, dailyGoal } = useStudy.getState();
  return { decks, sessions, dailyGoal };
}

export function parseCards(
  text: string,
): { question: string; answer: string }[] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line, index) => {
      const split = line.indexOf("::");
      if (split < 1 || !line.slice(split + 2).trim())
        throw new Error(`Line ${index + 1}: use Question :: Answer.`);
      const question = line.slice(0, split).trim();
      const answer = line.slice(split + 2).trim();
      if (question.length > 500 || answer.length > 2000)
        throw new Error(
          `Line ${index + 1} is too long. Keep questions under 500 and answers under 2,000 characters.`,
        );
      return { question, answer };
    });
}

type State = StudyData & {
  addDeck: (
    title: string,
    cards: { question: string; answer: string }[],
  ) => string;
  removeDeck: (id: string) => void;
  recordFocus: (minutes: number) => void;
  setGoal: (minutes: number) => void;
};
export const useStudy = create<State>((set, get) => ({
  ...loadJSON<StudyData>(storageKey, emptyStudy),
  addDeck: (title, cards) => {
    if (
      !title.trim() ||
      title.length > 100 ||
      !cards.length ||
      cards.length > 100
    )
      throw new Error("Add a title and between 1 and 100 cards.");
    if (get().decks.length >= 30)
      throw new Error(
        "You've reached 30 sets. Remove an old set to make room.",
      );
    const deck: Deck = {
      id: crypto.randomUUID(),
      title: title.trim(),
      cards: cards.map((c) => ({ ...c, id: crypto.randomUUID() })),
      createdAt: new Date().toISOString(),
    };
    const next = { ...studySnapshot(), decks: [deck, ...get().decks] };
    persist(next);
    set(next);
    return deck.id;
  },
  removeDeck: (id) => {
    const next = {
      ...studySnapshot(),
      decks: get().decks.filter((d) => d.id !== id),
    };
    persist(next);
    set(next);
  },
  recordFocus: (minutes) => {
    const next = {
      ...studySnapshot(),
      sessions: [
        ...get().sessions,
        { id: crypto.randomUUID(), minutes, date: localDay() },
      ].slice(-500),
    };
    persist(next);
    set(next);
  },
  setGoal: (minutes) => {
    const next = {
      ...studySnapshot(),
      dailyGoal: Math.max(10, Math.min(240, Math.round(minutes) || 50)),
    };
    persist(next);
    set(next);
  },
}));
