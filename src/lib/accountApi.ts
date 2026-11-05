import { API_BASE_URL } from "./config";

export type PersonalAccount = {
  id: string;
  email: string;
  displayName: string;
  provider: "password" | "google" | "cognito";
};
export type AccountSession = {
  user: PersonalAccount | null;
  googleEnabled: boolean;
};
export type WorkspaceSnapshot = {
  data: Record<string, unknown>;
  revision: number;
};

let csrf: { headerName: string; token: string } | undefined;

async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  if (method !== "GET" && !csrf) csrf = await request("/csrf");
  const response = await fetch(`${API_BASE_URL}/api/account${path}`, {
    method,
    credentials: "same-origin",
    signal: AbortSignal.timeout(15000),
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(method !== "GET" && csrf ? { [csrf.headerName]: csrf.token } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    if (response.status === 403) csrf = undefined;
    const messages: Record<number, string> = {
      400: "Check your details. Use a valid email and a password of 10–72 characters.",
      401: "Sign in again, or check your email and password.",
      403: "Your session changed. Please try again.",
      409:
        path === "/workspace"
          ? "Your workspace changed on another device. Load the latest version before saving."
          : "That account could not be created. Try signing in instead.",
      413: "Your study workspace is too large to sync (256 KB maximum).",
      429: "Too many attempts. Take a short break and try again.",
    };
    throw new Error(
      messages[response.status] ??
        "Your account service is unavailable. Please try again later.",
    );
  }
  return response.status === 204
    ? (undefined as T)
    : ((await response.json()) as T);
}

export const accountApi = {
  session: () => request<AccountSession>("/session"),
  register: (displayName: string, email: string, password: string) =>
    request<PersonalAccount>("/register", "POST", {
      displayName,
      email,
      password,
    }),
  login: (email: string, password: string) =>
    request<PersonalAccount>("/login", "POST", { email, password }),
  logout: async () => {
    await request<void>("/logout", "POST");
    csrf = undefined;
  },
  workspace: () => request<WorkspaceSnapshot>("/workspace"),
  saveWorkspace: (data: Record<string, unknown>, revision: number) =>
    request<WorkspaceSnapshot>("/workspace", "PUT", { data, revision }),
  googleUrl: `${API_BASE_URL}/oauth2/authorization/cognito?identity_provider=Google`,
};
