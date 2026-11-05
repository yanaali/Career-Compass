import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import contact from "./contact.js";
import chat from "./ai.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.post("/api/contact", contact);
app.post("/api/ai/chat", chat);
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

const port = Number(process.env.PORT || 8787);
app.listen(port, () =>
  console.log(`API listening on http://localhost:${port}`),
);
