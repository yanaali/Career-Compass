const SUCCESS = {
  message: "Thanks for reaching out! Your message has been sent.",
};
const WINDOW_MS = 10 * 60 * 1000;

// Shared by the local Express server and Vercel's Node function. No browser secrets.
export function createContactHandler({
  env = process.env,
  fetcher = globalThis.fetch,
  now = Date.now,
} = {}) {
  const attempts = new Map();

  return async function contact(req, res) {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res.status(405).json({ error: "Use POST to send a message." });
    }
    if (
      !String(req.headers["content-type"] || "")
        .toLowerCase()
        .startsWith("application/json")
    ) {
      return res.status(415).json({ error: "Send your message as JSON." });
    }
    let body = req.body;
    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch {
        return res
          .status(400)
          .json({ error: "Check your message and try again." });
      }
    }
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const message =
      typeof body?.message === "string" ? body.message.trim() : "";
    if (
      name.length < 2 ||
      name.length > 100 ||
      /[\r\n]/.test(name) ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      message.length < 10 ||
      message.length > 5000 ||
      (body?.website !== undefined && typeof body.website !== "string")
    ) {
      return res
        .status(400)
        .json({
          error:
            "Enter your name, a valid email, and a message between 10 and 5,000 characters.",
        });
    }
    // Bots tend to populate this visually hidden field; do not deliver their payload.
    if (body.website?.trim()) return res.status(200).json(SUCCESS);
    const key = env.RESEND_API_KEY?.trim();
    const from = env.CONTACT_FROM_EMAIL?.trim();
    const to = env.CONTACT_TO_EMAIL?.trim();
    if (!key || !from || !to) {
      return res
        .status(503)
        .json({
          error:
            "The contact form is temporarily unavailable. Please try again later.",
        });
    }

    const timestamp = now();
    for (const [ip, value] of attempts)
      if (timestamp >= value.expires) attempts.delete(ip);
    // Vercel supplies this header; Express uses its socket address, never arbitrary X-Forwarded-For.
    const ip =
      env.VERCEL === "1"
        ? String(
            req.headers["x-vercel-forwarded-for"] ||
              req.socket?.remoteAddress ||
              "unknown",
          )
            .split(",")[0]
            .trim()
        : req.ip || req.socket?.remoteAddress || "unknown";
    const bucket = attempts.get(ip) || {
      count: 0,
      expires: timestamp + WINDOW_MS,
    };
    if (bucket.count >= 5 || (!attempts.has(ip) && attempts.size >= 1000)) {
      res.setHeader(
        "Retry-After",
        String(Math.max(1, Math.ceil((bucket.expires - timestamp) / 1000))),
      );
      return res
        .status(429)
        .json({
          error:
            "You've sent a few messages recently. Please wait a little before trying again.",
        });
    }
    bucket.count++;
    attempts.set(ip, bucket);

    try {
      const response = await fetcher("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [to],
          reply_to: email,
          subject: `Career Compass message from ${name}`,
          text: `${message}\n\nFrom: ${name}\nReply to: ${email}`,
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error("Email provider rejected the request");
      return res.status(200).json(SUCCESS);
    } catch {
      // Never send provider errors, credentials, or message contents back to visitors.
      return res
        .status(502)
        .json({
          error:
            "Your message couldn't be sent right now. Please try again shortly.",
        });
    }
  };
}

export default createContactHandler();
