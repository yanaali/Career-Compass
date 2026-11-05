import { useEffect } from "react";
import { create } from "zustand";
import { useAccount } from "../store/account";
import { useTasks, setTasksScope } from "../store/tasks";
import { useStudy, setStudyScope, studySnapshot } from "../store/study";
import { usePomodoro } from "../store/pomodoro";
import { accountApi } from "../lib/accountApi";
import { loadJSON, saveJSON } from "../lib/storage";
import {
  workspaceSchema,
  mergeGuestData,
  type StudyWorkspace,
} from "../lib/studyWorkspace";

type SyncState = {
  ready: boolean;
  status: "guest" | "loading" | "saved" | "saving" | "error";
  error: string;
  reload: () => void;
  retry: () => void;
  importGuest: () => void;
};
export const useStudySync = create<SyncState>(() => ({
  ready: true,
  status: "guest",
  error: "",
  reload: () => {},
  retry: () => {},
  importGuest: () => {},
}));
const snapshot = (): StudyWorkspace => ({
  tasks: useTasks.getState().tasks,
  ...studySnapshot(),
});
function apply(data: StudyWorkspace, id: string) {
  setTasksScope(id, data.tasks);
  setStudyScope(id, {
    decks: data.decks,
    sessions: data.sessions,
    dailyGoal: data.dailyGoal,
  });
}

export function StudySync() {
  const userId = useAccount((s) => s.user?.id);
  useEffect(() => {
    usePomodoro.getState().pause();
    setTasksScope(userId ?? null);
    setStudyScope(userId ?? null);
    if (!userId) {
      useStudySync.setState({
        ready: true,
        status: "guest",
        error: "",
        reload: () => {},
        retry: () => {},
        importGuest: () => {},
      });
      return;
    }
    let active = true,
      hydrated = false,
      applying = false,
      saving = false,
      dirty = false,
      revision = 0,
      blocked = false;
    const pendingKey = `cc_study_pending_${userId}`;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const fail = (error: unknown) => {
      if (active) {
        blocked = true;
        useStudySync.setState({
          ready: hydrated,
          status: "error",
          error:
            error instanceof Error
              ? error.message
              : "Your changes are on this device. Account sync is unavailable.",
        });
      }
    };
    async function save() {
      if (!active || !hydrated || saving || blocked || !dirty) return;
      saving = true;
      dirty = false;
      useStudySync.setState({ status: "saving", error: "" });
      try {
        const result = await accountApi.saveWorkspace(snapshot(), revision);
        if (!active) return;
        revision = result.revision;
        if (dirty) saveJSON(pendingKey, { data: snapshot(), revision });
        else localStorage.removeItem(pendingKey);
        useStudySync.setState({ status: dirty ? "saving" : "saved" });
      } catch (error) {
        dirty = true;
        fail(error);
      } finally {
        saving = false;
        if (active && dirty && !blocked) timer = setTimeout(save, 700);
      }
    }
    function changed() {
      if (!active || !hydrated || applying) return;
      dirty = true;
      try {
        saveJSON(pendingKey, { data: snapshot(), revision });
      } catch (error) {
        fail(error);
        return;
      }
      if (blocked) return;
      useStudySync.setState({ status: "saving" });
      clearTimeout(timer);
      timer = setTimeout(save, 700);
    }
    async function load(discardPending = false) {
      if (saving) return;
      usePomodoro.getState().pause();
      clearTimeout(timer);
      hydrated = false;
      useStudySync.setState({ ready: false, status: "loading", error: "" });
      try {
        const result = await accountApi.workspace();
        if (!active) return;
        const data = workspaceSchema.parse(result.data);
        const pending = discardPending
          ? null
          : loadJSON<{ data: unknown; revision: number } | null>(
              pendingKey,
              null,
            );
        if (pending) {
          applying = true;
          apply(workspaceSchema.parse(pending.data), userId!);
          applying = false;
          revision = pending.revision;
          hydrated = true;
          dirty = true;
          useStudySync.setState({ ready: true });
          if (revision !== result.revision) {
            fail(
              new Error(
                "You have unsynced changes and a newer account version. Your local copy is preserved. Load the account version to discard local changes.",
              ),
            );
            return;
          }
          blocked = false;
          await save();
          return;
        }
        applying = true;
        apply(data, userId!);
        applying = false;
        if (discardPending) localStorage.removeItem(pendingKey);
        revision = result.revision;
        dirty = false;
        blocked = false;
        hydrated = true;
        useStudySync.setState({ ready: true, status: "saved", error: "" });
      } catch (error) {
        fail(error);
      }
    }
    useStudySync.setState({
      reload: () => {
        if (
          dirty &&
          !window.confirm(
            "Load the account version? Unsynced changes on this device will be replaced.",
          )
        )
          return;
        void load(true);
      },
      retry: () => {
        if (!hydrated) {
          void load();
          return;
        }
        blocked = false;
        void save();
      },
      importGuest: () => {
        if (!hydrated || blocked) return;
        try {
          const guest = workspaceSchema.parse({
            ...loadJSON("cc_study_v1", {}),
            tasks: loadJSON("cc_tasks_v1", []),
          });
          const merged = mergeGuestData(snapshot(), guest);
          applying = true;
          apply(merged, userId!);
          applying = false;
          changed();
        } catch {
          useStudySync.setState({
            status: "error",
            error:
              "The browser copy could not be imported. Check the workspace limits (500 tasks, 30 study sets).",
          });
        }
      },
    });
    const offTasks = useTasks.subscribe(changed),
      offStudy = useStudy.subscribe(changed);
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
      offTasks();
      offStudy();
    };
  }, [userId]);
  return null;
}
