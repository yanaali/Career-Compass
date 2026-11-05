import { beforeEach, expect, it, vi } from "vitest";
import { createContactHandler } from "./contact.js";

const env = {
  RESEND_API_KEY: "test-key",
  CONTACT_FROM_EMAIL: "Compass <hello@example.com>",
  CONTACT_TO_EMAIL: "owner@example.com",
};
const payload = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  message: "I'd love to suggest a new study feature.",
};
let fetcher;
let handler;
beforeEach(() => {
  fetcher = vi.fn().mockResolvedValue({ ok: true });
  handler = createContactHandler({ env, fetcher });
});

async function submit(body = payload, overrides = {}) {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    setHeader: vi.fn(),
  };
  await handler(
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      ip: "127.0.0.1",
      ...overrides,
    },
    res,
  );
  return res;
}

it("sends plain text to the configured recipient and uses the visitor only as reply-to", async () => {
  const res = await submit({
    ...payload,
    to: "attacker@example.com",
    from: "attacker@example.com",
  });
  expect(res.status).toHaveBeenCalledWith(200);
  const [url, options] = fetcher.mock.calls[0];
  expect(url).toBe("https://api.resend.com/emails");
  expect(JSON.parse(options.body)).toEqual({
    from: env.CONTACT_FROM_EMAIL,
    to: [env.CONTACT_TO_EMAIL],
    reply_to: payload.email,
    subject: `Career Compass message from ${payload.name}`,
    text: `${payload.message}\n\nFrom: ${payload.name}\nReply to: ${payload.email}`,
  });
  expect(JSON.stringify(res.json.mock.calls)).not.toContain(env.RESEND_API_KEY);
});

it.each([
  { ...payload, name: "A\r\nBcc: someone@example.com" },
  { ...payload, email: "invalid" },
  { ...payload, message: "short" },
  { ...payload, message: "x".repeat(5001) },
])(
  "rejects invalid or oversized input without contacting Resend",
  async (body) => {
    expect((await submit(body)).status).toHaveBeenCalledWith(400);
    expect(fetcher).not.toHaveBeenCalled();
  },
);

it("silently discards honeypot submissions", async () => {
  expect(
    (await submit({ ...payload, website: "https://spam.example" })).status,
  ).toHaveBeenCalledWith(200);
  expect(fetcher).not.toHaveBeenCalled();
});

it("returns a configuration error without pretending to send", async () => {
  handler = createContactHandler({ env: {}, fetcher });
  expect((await submit()).status).toHaveBeenCalledWith(503);
  expect(fetcher).not.toHaveBeenCalled();
});

it("limits repeated submissions", async () => {
  for (let index = 0; index < 5; index++) await submit();
  expect((await submit()).status).toHaveBeenCalledWith(429);
  expect(fetcher).toHaveBeenCalledTimes(5);
});

it("returns a safe error for provider failures", async () => {
  fetcher.mockRejectedValue(new Error("private provider message"));
  const res = await submit();
  expect(res.status).toHaveBeenCalledWith(502);
  expect(JSON.stringify(res.json.mock.calls)).not.toContain(
    "private provider message",
  );
});

it("rejects non-JSON submissions", async () => {
  expect(
    (await submit(payload, { headers: { "content-type": "text/plain" } }))
      .status,
  ).toHaveBeenCalledWith(415);
  expect(fetcher).not.toHaveBeenCalled();
});
