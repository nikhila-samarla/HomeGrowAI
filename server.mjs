import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI, { toFile } from "openai";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { lookupGardeningGuide } from "./gardening-guides.mjs";

const directory = path.dirname(fileURLToPath(import.meta.url));
const audioExtensions = new Map([
  ["audio/webm", "webm"], ["audio/ogg", "ogg"], ["audio/mp4", "mp4"],
  ["audio/wav", "wav"], ["audio/x-wav", "wav"], ["audio/mpeg", "mp3"],
]);
const bilingualFormat = {
  type: "json_schema",
  name: "gardening_answers",
  strict: true,
  schema: {
    type: "object",
    properties: { English: { type: "string" }, Telugu: { type: "string" } },
    required: ["English", "Telugu"],
    additionalProperties: false,
  },
};

function isDigitalSilenceWav(bytes) {
  // Only classify well-formed, uncompressed WAV here. Compressed browser audio
  // must not be mistaken for silence from its encoded byte pattern.
  if (bytes.length < 44 || bytes.toString("ascii", 0, 4) !== "RIFF" ||
      bytes.toString("ascii", 8, 12) !== "WAVE") return false;
  // Some validly decodable recorder files have a stale RIFF total length.
  // Validate individual chunks against the actual bytes rather than trusting that total.
  let format;
  const chunks = [];
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const type = bytes.toString("ascii", offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (start + length > bytes.length) return false;
    if (type === "fmt " && length >= 16) {
      format = {
        encoding: bytes.readUInt16LE(start), channels: bytes.readUInt16LE(start + 2),
        alignment: bytes.readUInt16LE(start + 12), bits: bytes.readUInt16LE(start + 14),
      };
    }
    if (type === "data" && length) chunks.push({ start, length });
    offset = start + length + (length % 2);
  }
  if (!format || !chunks.length || format.channels < 1 || format.channels > 8) return false;
  const integerPcm = format.encoding === 1 && [8, 16, 24, 32].includes(format.bits);
  const floatPcm = format.encoding === 3 && [32, 64].includes(format.bits);
  if (!integerPcm && !floatPcm) return false;
  const sampleBytes = format.bits / 8;
  if (format.alignment !== format.channels * sampleBytes) return false;
  for (const { start, length } of chunks) {
    if (length % format.alignment) return false;
    for (let offset = start; offset < start + length; offset += sampleBytes) {
      if (floatPcm) {
        const sample = format.bits === 32 ? bytes.readFloatLE(offset) : bytes.readDoubleLE(offset);
        if (sample !== 0) return false;
      } else if (format.bits === 8) {
        if (bytes[offset] !== 128) return false;
      } else {
        for (let index = 0; index < sampleBytes; index++) if (bytes[offset + index] !== 0) return false;
      }
    }
  }
  return true;
}

function needsClearerSpeech(result, text, language) {
  if (language === "Telugu" && !/[\u0C00-\u0C7F]/.test(text)) return true;
  const words = text.trim().split(/\s+/u).filter(Boolean);
  const segments = Array.isArray(result.segments) ? result.segments.filter(Boolean) : [];
  // A short, uncertain recording needs clarification rather than an invented plant name.
  // These are conservative quality signals, not a claim of transcript correctness.
  if (words.length < 3 && segments.some(segment => segment.no_speech_prob >= 0.15 && segment.avg_logprob < -0.2)) return true;
  return segments.length > 0 && segments.every(segment => segment.avg_logprob < -1);
}

function sendProviderError(res, error, audio = false) {
  // Never log provider messages, questions, audio, or transcripts.
  console.error("Groq request failed", { status: error.status || null, type: error.name || "Error" });
  if (error.status === 429) {
    res.set("Retry-After", "30");
    return res.status(429).json({ answer: "The AI service is busy. Please wait a moment and try again.", code: "rate_limit" });
  }
  if ([401, 403].includes(error.status)) {
    return res.status(503).json({ answer: "The AI service is not configured correctly. Please contact the site owner.", code: "unavailable" });
  }
  if (error.name === "APIConnectionTimeoutError" || error.name === "TimeoutError") {
    return res.status(504).json({ answer: "The AI service took too long to respond. Please try again.", code: "timeout" });
  }
  if (audio && [400, 422].includes(error.status)) {
    return res.status(400).json({ answer: "The recording could not be read. Please record your question again.", code: "invalid_audio" });
  }
  return res.status(502).json({ answer: "The AI service is temporarily unavailable. Please try again.", code: "unavailable" });
}

function abortOnDisconnect(res) {
  const controller = new AbortController();
  const cancel = () => { if (!res.writableEnded) controller.abort(); };
  res.on("close", cancel);
  return { controller, dispose: () => res.off("close", cancel) };
}

function createClient() {
  if (!process.env.GROQ_API_KEY?.trim()) return null;
  return new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1",
    timeout: 30_000,
    maxRetries: 0,
  });
}

export function createApp({
  ai = createClient(),
  model = process.env.GROQ_MODEL || "openai/gpt-oss-120b",
  allowedOrigins = (process.env.FRONTEND_ORIGINS || "").split(",").map((origin) => origin.trim()).filter(Boolean),
  staticDirectory = path.join(directory, "dist"),
} = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use("/api", cors({
    // Preserve the existing public API when no separate frontend allowlist is configured.
    origin: allowedOrigins.length
      ? (origin, callback) => callback(null, Boolean(origin && allowedOrigins.includes(origin)))
      : true,
  }));

  // Parse audio only on this route, before the much smaller JSON request limit.
  app.post("/api/transcribe", (req, res, next) => {
    const contentType = req.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (!audioExtensions.has(contentType)) {
      return res.status(415).json({ answer: "Please send a supported audio recording.", code: "unsupported_audio" });
    }
    next();
  }, express.raw({ type: () => true, limit: "8mb" }), async (req, res) => {
    const language = req.query.language || "English";
    if (!["English", "Telugu"].includes(language)) {
      return res.status(400).json({ answer: "Please select English or Telugu.", code: "invalid_language" });
    }
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      return res.status(400).json({ answer: "Please record your question first.", code: "invalid_audio" });
    }
    if (isDigitalSilenceWav(req.body)) {
      return res.status(422).json({ answer: "No clear speech was detected. Please record your question again.", code: "no_speech" });
    }
    if (!ai) {
      return res.status(503).json({ answer: "The AI service is not configured. Please contact the site owner.", code: "unavailable" });
    }

    const { controller, dispose } = abortOnDisconnect(res);
    try {
      const contentType = req.get("content-type").split(";")[0].trim().toLowerCase();
      const file = await toFile(req.body, `question.${audioExtensions.get(contentType)}`, { type: contentType });
      if (controller.signal.aborted) return;
      const result = await ai.audio.transcriptions.create({
        file,
        model: "whisper-large-v3",
        language: language === "Telugu" ? "te" : "en",
        temperature: 0,
        response_format: "verbose_json",
      }, { signal: controller.signal });
      if (controller.signal.aborted) return;
      const text = typeof result.text === "string" ? result.text.trim() : "";
      const allSegmentsSilent = Array.isArray(result.segments) && result.segments.length > 0 &&
        result.segments.every((segment) => segment && segment.no_speech_prob >= 0.8 && segment.avg_logprob < -1);
      if (!text || allSegmentsSilent) {
        return res.status(422).json({ answer: "No clear speech was detected. Please record your question again.", code: "no_speech" });
      }
      if (text.length > 2000) {
        return res.status(422).json({ answer: "Please record a shorter question, within 2,000 characters.", code: "transcript_too_long" });
      }
      if (needsClearerSpeech(result, text, language)) {
        return res.status(422).json({ answer: "Please say a complete question with the plant name, then try again.", code: "unclear_speech" });
      }
      res.json({ text, language });
    } catch (error) {
      if (!controller.signal.aborted) sendProviderError(res, error, true);
    } finally {
      dispose();
    }
  });
  app.use(express.json({ limit: "16kb" }));

  app.get("/api/health", (_req, res) => {
    res.status(ai ? 200 : 503).json({
      status: ai ? "ok" : "unconfigured",
      aiConfigured: Boolean(ai),
      capabilities: { transcription: true, bilingual: true },
    });
  });

  app.post("/api/ask", async (req, res) => {
    const { question, language = "English", bilingual = false } = req.body || {};
    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({ answer: "Please ask a gardening question." });
    }
    if (question.trim().length > 2000) {
      return res.status(400).json({ answer: "Please keep your question within 2,000 characters." });
    }
    if (!["English", "Telugu"].includes(language)) {
      return res.status(400).json({ answer: "Please select English or Telugu." });
    }
    if (typeof bilingual !== "boolean") {
      return res.status(400).json({ answer: "The bilingual option must be true or false." });
    }
    if (!ai) {
      return res.status(503).json({ answer: "The AI service is not configured. Please contact the site owner." });
    }
    const guide = bilingual && lookupGardeningGuide(question.trim());
    if (guide) return res.json({ answer: guide[language], answers: guide });

    const { controller, dispose } = abortOnDisconnect(res);

    try {
      const response = await ai.responses.create({
        model,
        instructions: `You are HomeGrowAI, a home gardening assistant.
Answer only questions about gardening, plants, seeds, soil, compost, watering, sunlight, planting, pruning, propagation, pests, plant diseases, and home gardening tools.
For unrelated questions, give only a short refusal explaining that you can only answer gardening questions.
Speak to a home gardener in a village. Use familiar everyday words and 3 short, clear sentences per language. Give one practical first step, then simple follow-up guidance. Explain unavoidable technical words. Avoid long paragraphs and jargon. Do not repeat the question or add an introduction, heading, Markdown, tables, or HTML inside an answer.
In Telugu, prefer everyday phrases such as "మట్టిని తాకి చూడండి" and "కుండీ నుంచి నీరు బయటకు పోతుందా చూడండి". Keep the user's plant name unchanged. Do not confuse tulsi with sweet basil. The Telugu explanation must be natural and equivalent to the English, not a literal word-by-word translation.
Do not confidently diagnose a plant disease from vague symptoms. Ask for the plant name and observed symptoms when needed. Do not invent pesticide doses or advise mixing chemicals; refer to the product label and a local horticulture worker for chemical use.
${bilingual
  ? "Return a JSON object with exactly two string properties: English and Telugu. English must contain the explanation in English. Telugu must contain the same advice in natural Telugu script, suitable for reading aloud to a Telugu-speaking home gardener. Both explanations must be complete and convey the same advice. For unrelated questions, put the refusal in both languages. Do not transliterate Telugu into English letters."
  : `Selected language: ${language}. Write the entire answer in ${language === "Telugu" ? "natural Telugu script, suitable for reading aloud to a Telugu-speaking home gardener" : "English"}. Do not mix languages unless the user requests it.`}`,
        input: question.trim(),
        max_output_tokens: bilingual ? 4096 : 2048,
        ...(bilingual ? { text: { format: bilingualFormat } } : {}),
      }, { signal: controller.signal });

      if (controller.signal.aborted) return;
      const answer = response.output_text?.trim();
      if (!answer) {
        return res.status(502).json({ answer: "The AI service returned an empty answer. Please try again." });
      }
      if (bilingual) {
        let answers;
        try { answers = JSON.parse(answer); } catch { /* Invalid provider output is handled below. */ }
        if (typeof answers?.English !== "string" || !answers.English.trim() ||
            typeof answers?.Telugu !== "string" || !answers.Telugu.trim() ||
            !/[\u0C00-\u0C7F]/.test(answers.Telugu)) {
          return res.status(502).json({ answer: "The AI service could not provide both languages. Please try again.", code: "invalid_response" });
        }
        answers = { English: answers.English.trim(), Telugu: answers.Telugu.trim() };
        return res.json({ answer: answers[language], answers });
      }
      res.json({ answer });
    } catch (error) {
      if (controller.signal.aborted) return;
      sendProviderError(res, error);
    } finally {
      dispose();
    }
  });

  app.use("/api", (_req, res) => res.status(404).json({ answer: "API endpoint not found." }));
  app.use(express.static(staticDirectory));
  app.get("/{*path}", (_req, res) => {
    const indexPath = path.join(staticDirectory, "index.html");
    if (!existsSync(indexPath)) {
      return res.status(503).send("Frontend build unavailable. Run npm run build first.");
    }
    res.sendFile(indexPath);
  });
  app.use((error, _req, res, _next) => {
    if (error.type === "entity.too.large") {
      return res.status(413).json({ answer: "The request is too large.", code: "too_large" });
    }
    if (error.type === "entity.parse.failed") {
      return res.status(400).json({ answer: "Please send a valid JSON request." });
    }
    console.error("Request failed", { type: error.name || "Error" });
    res.status(500).json({ answer: "Something went wrong. Please try again." });
  });
  return app;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  dotenv.config({ path: path.join(directory, ".env"), quiet: true });
  const port = process.env.PORT || 3001;
  createApp().listen(port, "0.0.0.0", () => {
    console.log(`HomeGrowAI listening on port ${port}`);
  });
}
