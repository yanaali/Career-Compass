import { afterEach, expect, it, vi } from "vitest";
import { accountApi } from "../lib/accountApi";
import { useAccount } from "./account";

afterEach(() => {
  vi.restoreAllMocks();
  useAccount.setState({
    initialized: false,
    available: false,
    googleEnabled: false,
    user: null,
  });
});

it("waits for the session check before showing account availability", async () => {
  let finish!: (value: Awaited<ReturnType<typeof accountApi.session>>) => void;
  const session = vi.spyOn(accountApi, "session").mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const initialization = useAccount.getState().initialize();
  expect(useAccount.getState().initialized).toBe(false);
  await useAccount.getState().initialize();
  expect(session).toHaveBeenCalledTimes(1);
  finish({ user: null, googleEnabled: true });
  await initialization;
  expect(useAccount.getState()).toMatchObject({
    initialized: true,
    available: true,
    googleEnabled: true,
  });
});

it("still reports a real account-service connection failure", async () => {
  vi.spyOn(accountApi, "session").mockRejectedValue(
    new Error("Connection failed"),
  );
  await useAccount.getState().initialize();
  expect(useAccount.getState()).toMatchObject({
    initialized: true,
    available: false,
  });
});
