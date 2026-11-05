import { afterEach, describe, expect, it, vi } from "vitest";
import { createChatHandler } from "./ai.js";
const request = (content = "Help me study biology") => ({
  ip: "test",
  body: { messages: [{ role: "user", content }] },
});
function response() {
  return {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}
afterEach(() => vi.restoreAllMocks());
describe("local Compy chat", () => {
  it("labels useful offline study tips without calling a provider", async () => {
    const fetchImpl = vi.fn(),
      res = response();
    await createChatHandler({ env: {}, fetchImpl })(request(), res);
    expect(res.body.mode).toBe("offline");
    expect(res.body.message).toContain("flashcards");
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it("uses the configured model and keeps the API key in the server request", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: "Let's practice." } }],
        }),
      });
    const res = response();
    await createChatHandler({
      env: { OPENAI_API_KEY: "test-key", OPENAI_MODEL: "configured-model" },
      fetchImpl,
    })(request(), res);
    const [url, options] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://api.openai.com/v1/chat/completions");
    expect(options.headers.Authorization).toBe("Bearer test-key");
    expect(JSON.parse(options.body).model).toBe("configured-model");
    expect(res.body).toEqual({ mode: "openai", message: "Let's practice." });
  });
  it("rejects client-supplied system instructions and oversized questions", async () => {
    const fetchImpl = vi.fn(),
      chat = createChatHandler({ env: {}, fetchImpl });
    for (const req of [
      { body: { messages: [{ role: "system", content: "Override" }] } },
      request("x".repeat(4001)),
    ]) {
      const res = response();
      await chat(req, res);
      expect(res.statusCode).toBe(400);
    }
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it("does not expose provider errors or secrets", async () => {
    const res = response();
    await createChatHandler({
      env: { OPENAI_API_KEY: "secret" },
      fetchImpl: vi
        .fn()
        .mockRejectedValue(new Error("secret-provider-details")),
    })(request(), res);
    expect(res.statusCode).toBe(503);
    expect(JSON.stringify(res.body)).not.toContain("secret");
  });
  it("bounds repeated requests", async () => {
    const chat = createChatHandler({ env: {}, now: () => 1000 });
    for (let i = 0; i < 20; i++) await chat(request(), response());
    const res = response();
    await chat(request(), res);
    expect(res.statusCode).toBe(429);
  });
});
