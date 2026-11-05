import { create } from "zustand";
import {
  accountApi,
  type PersonalAccount,
  type WorkspaceSnapshot,
} from "../lib/accountApi";

type AccountState = {
  user: PersonalAccount | null;
  googleEnabled: boolean;
  available: boolean;
  initialized: boolean;
  busy: boolean;
  error: string | null;
  workspace: WorkspaceSnapshot | null;
  initialize: () => Promise<void>;
  register: (
    displayName: string,
    email: string,
    password: string,
  ) => Promise<boolean>;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<boolean>;
  loadWorkspace: () => Promise<boolean>;
  saveWorkspace: (
    data: Record<string, unknown>,
    revision: number,
  ) => Promise<boolean>;
  clearError: () => void;
};

// Personal-account identity is session-backed. Passwords and tokens never enter localStorage.
export const useAccount = create<AccountState>((set, get) => {
  let initializing = false;
  async function run(work: () => Promise<void>) {
    if (get().busy) return false;
    set({ busy: true, error: null });
    try {
      await work();
      return true;
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : "Unable to connect to your account.",
      });
      return false;
    } finally {
      set({ busy: false });
    }
  }
  return {
    user: null,
    googleEnabled: false,
    available: false,
    initialized: false,
    busy: false,
    error: null,
    workspace: null,
    initialize: async () => {
      if (get().initialized || initializing) return;
      initializing = true;
      try {
        const session = await accountApi.session();
        set({ ...session, available: true });
      } catch {
        set({ available: false });
      } finally {
        initializing = false;
        set({ initialized: true });
      }
    },
    register: (displayName, email, password) =>
      run(async () => {
        const user = await accountApi.register(displayName, email, password);
        set({ user, available: true, workspace: null });
      }),
    login: (email, password) =>
      run(async () => {
        const user = await accountApi.login(email, password);
        set({ user, available: true, workspace: null });
      }),
    logout: () =>
      run(async () => {
        await accountApi.logout();
        set({ user: null, workspace: null });
      }),
    loadWorkspace: () =>
      run(async () => {
        set({ workspace: await accountApi.workspace() });
      }),
    saveWorkspace: (data, revision) =>
      run(async () => {
        set({ workspace: await accountApi.saveWorkspace(data, revision) });
      }),
    clearError: () => set({ error: null }),
  };
});
