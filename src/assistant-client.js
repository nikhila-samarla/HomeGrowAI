export class AssistantError extends Error {
  constructor(code) {
    super(code);
    this.name = "AssistantError";
    this.code = code;
  }
}

export function cleanAnswer(answer) {
  return answer
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/\*\*/g, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[-|]+\s*/gm, "")
    .replace(/\|/g, "")
    .trim();
}

export function findTeluguVoice(synthesis, { signal, timeoutMs = 1500 } = {}) {
  return new Promise((resolve) => {
    let timer;
    const finish = (voice) => {
      clearTimeout(timer);
      synthesis.removeEventListener?.("voiceschanged", check);
      signal?.removeEventListener("abort", cancelled);
      resolve(voice);
    };
    const check = () => {
      const voice = synthesis.getVoices().find((item) => /^te(?:-|_|$)/i.test(item.lang));
      if (voice) finish(voice);
    };
    const cancelled = () => finish(undefined);
    if (signal?.aborted) return finish(undefined);
    synthesis.addEventListener?.("voiceschanged", check);
    signal?.addEventListener("abort", cancelled, { once: true });
    timer = setTimeout(() => finish(undefined), timeoutMs);
    check();
  });
}

function responseError(status, audio, code) {
  if (status === 404) return "update_required";
  if (status === 429) return "rate_limit";
  if (status === 504) return "timeout";
  if (audio && status === 413) return "audio_too_large";
  if (audio && status === 415) return "unsupported_audio";
  if (audio && status === 400) return code === "invalid_language" ? "invalid_language" : "invalid_audio";
  if (audio && status === 422 && code === "transcript_too_long") return "transcript_too_long";
  if (audio && status === 422 && code === "unclear_speech") return "unclear_speech";
  if (audio && status === 422) return "no_speech";
  if (status === 400) return "invalid_question";
  return "unavailable";
}

async function requestJson({ route, body, headers, apiUrl = "", signal, timeoutMs = 90_000, fetchImpl = fetch, audio = false }) {
  const controller = new AbortController();
  let timedOut = false;
  const abort = () => controller.abort();
  if (signal?.aborted) throw new DOMException("Request cancelled", "AbortError");
  signal?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  let onInterrupted;
  const interrupted = new Promise((_resolve, reject) => {
    onInterrupted = () => reject(new DOMException("Request cancelled", "AbortError"));
    controller.signal.addEventListener("abort", onInterrupted, { once: true });
  });

  try {
    const operation = (async () => {
      const response = await fetchImpl(`${apiUrl.trim().replace(/\/+$/, "")}${route}`, {
        method: "POST",
        headers,
        body,
        signal: controller.signal,
      });
      let data;
      try {
        data = await response.json();
      } catch {
        if (!response.ok) throw new AssistantError(responseError(response.status, audio));
        throw new AssistantError("invalid_response");
      }
      if (!response.ok) {
        throw new AssistantError(responseError(response.status, audio, data?.code));
      }
      return data;
    })();
    // Some browsers can stall while reading a response body even after abort().
    // Settle the UI independently and ignore any eventual late result.
    const data = await Promise.race([operation, interrupted]);
    if (controller.signal.aborted) throw new DOMException("Request cancelled", "AbortError");
    return data;
  } catch (error) {
    if (signal?.aborted) throw new DOMException("Request cancelled", "AbortError");
    if (timedOut) throw new AssistantError("timeout");
    if (error instanceof AssistantError) throw error;
    throw new AssistantError("network");
  } finally {
    clearTimeout(timer);
    controller.signal.removeEventListener("abort", onInterrupted);
    signal?.removeEventListener("abort", abort);
  }
}

export async function askGardening({ question, language, bilingual = false, ...options }) {
  const data = await requestJson({
    ...options,
    route: "/api/ask",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: question.trim(), language, ...(bilingual ? { bilingual: true } : {}) }),
  });
  if (bilingual) {
    const answers = data?.answers;
    if (typeof answers?.English !== "string" || typeof answers?.Telugu !== "string") {
      throw new AssistantError(typeof data?.answer === "string" ? "update_required" : "invalid_response");
    }
    const English = cleanAnswer(answers.English);
    const Telugu = cleanAnswer(answers.Telugu);
    if (!English || !Telugu || !/[a-z]/i.test(English) || !/[\u0C00-\u0C7F]/.test(Telugu)) {
      throw new AssistantError("invalid_response");
    }
    return { English, Telugu };
  }
  if (typeof data?.answer !== "string" || !cleanAnswer(data.answer)) throw new AssistantError("invalid_response");
  return cleanAnswer(data.answer);
}

export async function transcribeGardening({ audio, language, ...options }) {
  if (!audio || typeof audio.arrayBuffer !== "function" || !audio.size) throw new AssistantError("no_speech");
  if (audio.size > 8 * 1024 * 1024) throw new AssistantError("audio_too_large");
  const mimeType = audio.type?.split(";")[0].trim().toLowerCase();
  if (!["audio/webm", "audio/ogg", "audio/mp4", "audio/wav", "audio/mpeg"].includes(mimeType)) {
    throw new AssistantError("unsupported_audio");
  }
  if (!["English", "Telugu"].includes(language)) throw new AssistantError("invalid_language");
  const data = await requestJson({
    ...options,
    route: `/api/transcribe?language=${encodeURIComponent(language)}`,
    headers: { "Content-Type": audio.type },
    body: audio,
    audio: true,
  });
  if (typeof data?.text !== "string") throw new AssistantError("invalid_response");
  const transcript = data.text.trim();
  if (!transcript) throw new AssistantError("no_speech");
  if (transcript.length > 2000) throw new AssistantError("transcript_too_long");
  return transcript;
}
