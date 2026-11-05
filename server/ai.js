// Native fetch keeps the existing local chat route usable without an extra SDK.
export function createChatHandler({
  env = process.env,
  fetchImpl = (...args) => fetch(...args),
  now = Date.now,
} = {}) {
  const attempts = new Map();
  return async function chat(req, res) {
    const messages = req.body?.messages;
    if (
      !Array.isArray(messages) ||
      !messages.length ||
      messages.length > 20 ||
      messages.some(
        (m) =>
          !m ||
          !["user", "assistant"].includes(m.role) ||
          typeof m.content !== "string" ||
          !m.content.trim() ||
          m.content.length > 8000,
      ) ||
      messages.at(-1).role !== "user" ||
      messages.at(-1).content.length > 4000 ||
      messages.reduce((total, m) => total + m.content.length, 0) > 40000
    ) {
      return res
        .status(400)
        .json({
          error:
            "Send a question of up to 4,000 characters with a short conversation history.",
        });
    }
    const time = now();
    for (const [key, entry] of attempts)
      if (entry.until <= time) attempts.delete(key);
    const ip = req.ip || req.socket?.remoteAddress || "unknown";
    const entry = attempts.get(ip) || { until: time + 600000, count: 0 };
    if (entry.count >= 20 || (!attempts.has(ip) && attempts.size >= 10000))
      return res
        .status(429)
        .json({ error: "Compy needs a short break. Please try again later." });
    entry.count++;
    attempts.set(ip, entry);
    if (!env.OPENAI_API_KEY)
      return res.json({
        mode: "offline",
        message: offlineReply(messages.at(-1).content),
      });
    try {
      const response = await fetchImpl(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          signal: AbortSignal.timeout(45000),
          headers: {
            Authorization: `Bearer ${env.OPENAI_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: env.OPENAI_MODEL || "gpt-4o-mini",
            max_completion_tokens: 900,
            messages: [
              {
                role: "system",
                content:
                  "You are Compy, Career Compass's friendly study and career helper. Help explain concepts, build study plans, make practice questions, prepare interviews, and improve resume wording. Be warm and concise. Give concrete examples and next steps. Never invent the user's experience or metrics. Ask for missing notes when needed. Use plain text and keep replies under 220 words unless asked.",
              },
              ...messages.map(({ role, content }) => ({ role, content })),
            ],
          }),
        },
      );
      if (!response.ok) throw new Error("Provider unavailable");
      const result = await response.json();
      const message = result.choices?.[0]?.message?.content;
      if (typeof message !== "string" || !message.trim())
        throw new Error("Empty response");
      return res.json({ mode: "openai", message });
    } catch {
      return res
        .status(503)
        .json({
          error:
            "Compy couldn't complete that question. Please try again shortly.",
        });
    }
  };
}

function offlineReply(question) {
  const text = question.toLowerCase();
  if (/study|quiz|concept|notes|learn/.test(text))
    return "Try a small active-recall session: pick one topic, close your notes, and explain it in your own words. Check what you missed, then turn those gaps into flashcards in the Study room. Review the tricky cards again after a short break. This is a general offline tip; I haven't analyzed your notes.";
  if (/resume|bullet/.test(text))
    return "Try this resume structure: what you did + how you did it + the result. Use specific tools and only results you can support. If you don't have a metric, describe the concrete improvement. This is a general offline tip; I haven't reviewed your resume.";
  if (/interview/.test(text))
    return "Choose one real example and outline the Situation, Task, Action, and Result. Spend most of your answer on what you personally did, and finish with what you learned. This is a general offline tip.";
  return "Choose one manageable next step: review five flashcards, finish a 25-minute focus session, or follow up on one application. Your My day page can help you keep track. This is a general offline tip; AI replies aren't connected right now.";
}

export default createChatHandler();
