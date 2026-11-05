import { create } from "zustand";

type CompyState = {
  isOpen: boolean;
  prompt: string | null;
  open: (prompt?: string) => void;
  close: () => void;
  clearPrompt: () => void;
};

// Keep launchers connected without putting private conversations in browser storage.
export const useCompy = create<CompyState>((set) => ({
  isOpen: false,
  prompt: null,
  open: (prompt) => set({ isOpen: true, prompt: prompt ?? null }),
  close: () => set({ isOpen: false }),
  clearPrompt: () => set({ prompt: null }),
}));
