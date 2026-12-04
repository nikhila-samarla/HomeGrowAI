// Local, optional fallback for browsers that do not expose the selected speech voice.
// The separately loaded eSpeak-NG worker is distributed under GPL-3.0-or-later.
const WORKER_URL = "/vendor/espeak-ng/espeakng.worker.js";
const SAMPLE_RATE = 22050;
let playbackContext;
let cancelActivePlayback;

export class OfflineSpeechError extends Error {
  constructor(code = "speech_unavailable") {
    super(code);
    this.name = "OfflineSpeechError";
    this.code = code;
  }
}

const aborted = () => new DOMException("Speech canceled", "AbortError");

function audioContext(Context = globalThis.AudioContext || globalThis.webkitAudioContext) {
  if (!Context) throw new OfflineSpeechError();
  if (!playbackContext || playbackContext.state === "closed") playbackContext = new Context();
  return playbackContext;
}

// Call this synchronously from the microphone/listen click, before awaiting API work.
// One unlocked context is reused; it is suspended between utterances.
export function unlockOfflineSpeech({ Context } = {}) {
  try {
    const context = audioContext(Context);
    void Promise.resolve(context.resume()).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

function bounded(operation, { signal, timeoutMs = 5000 } = {}) {
  if (signal?.aborted) return Promise.reject(aborted());
  let timer;
  let cancel;
  const interrupted = new Promise((_resolve, reject) => {
    cancel = () => reject(aborted());
    signal?.addEventListener("abort", cancel, { once: true });
    timer = setTimeout(() => reject(new OfflineSpeechError("speech_timeout")), timeoutMs);
    if (signal?.aborted) cancel();
  });
  return Promise.race([Promise.resolve(operation), interrupted]).finally(() => {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  });
}

export function synthesizeOffline(text, language = "Telugu", {
  signal,
  WorkerCtor = globalThis.Worker,
  workerUrl = WORKER_URL,
  timeoutMs = 45000,
} = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(aborted()); return; }
    if (!WorkerCtor || typeof text !== "string" || !text.trim() || text.length > 2000 ||
        !["Telugu", "English"].includes(language)) { reject(new OfflineSpeechError()); return; }
    let worker;
    let timer;
    let completed = false;
    let sampleCount = 0;
    const chunks = [];
    const finish = (error, value) => {
      if (completed) return;
      completed = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
      if (worker) {
        worker.onmessage = null;
        worker.onerror = null;
        worker.onmessageerror = null;
        worker.terminate();
      }
      if (error) reject(error);
      else resolve(value);
    };
    const cancel = () => finish(aborted());
    signal?.addEventListener("abort", cancel, { once: true });
    timer = setTimeout(() => finish(new OfflineSpeechError("speech_timeout")), timeoutMs);
    try {
      worker = new WorkerCtor(workerUrl);
      worker.onerror = () => finish(new OfflineSpeechError());
      worker.onmessageerror = () => finish(new OfflineSpeechError());
      worker.onmessage = ({ data }) => {
        if (completed) return;
        try {
          if (data === "ready") {
            worker.postMessage({ method: "list_voices", args: [], callback: "voices" });
          } else if (data?.callback === "voices") {
            const code = language === "Telugu" ? "te" : "en";
            const voices = data.result?.[0];
            const voice = Array.isArray(voices) && voices.find((item) =>
              item.languages?.some((locale) => locale.name === code || locale.name?.startsWith(`${code}-`)));
            if (!voice) { finish(new OfflineSpeechError()); return; }
            worker.postMessage({ method: "set_voice", args: [voice.identifier] });
            worker.postMessage({ method: "set_rate", args: [language === "Telugu" ? 140 : 160] });
            worker.postMessage({ method: "synthesize", args: [text.trim()], callback: "speech" });
          } else if (data?.callback === "speech") {
            const bytes = data.result?.[0];
            if (bytes instanceof ArrayBuffer && bytes.byteLength) {
              const repeated = new Float32Array(bytes);
              // Upstream doubles every 22.05 kHz mono sample for its legacy demo.
              // Recover mono and let Web Audio resample to the actual device rate.
              if (repeated.length % 2) { finish(new OfflineSpeechError()); return; }
              const mono = new Float32Array(repeated.length / 2);
              for (let index = 0; index < mono.length; index++) {
                const sample = repeated[index * 2];
                if (!Number.isFinite(sample)) { finish(new OfflineSpeechError()); return; }
                mono[index] = Math.max(-1, Math.min(1, sample));
              }
              sampleCount += mono.length;
              if (sampleCount > SAMPLE_RATE * 120) { finish(new OfflineSpeechError()); return; }
              chunks.push(mono);
            }
            if (data.done) {
              if (!sampleCount) { finish(new OfflineSpeechError()); return; }
              const samples = new Float32Array(sampleCount);
              let offset = 0;
              for (const chunk of chunks) { samples.set(chunk, offset); offset += chunk.length; }
              finish(null, { samples, sampleRate: SAMPLE_RATE, channels: 1 });
            }
          }
        } catch { finish(new OfflineSpeechError()); }
      };
      if (signal?.aborted) cancel();
    } catch { finish(new OfflineSpeechError()); }
  });
}

export async function speakOffline(text, language = "Telugu", {
  signal, onStart, onEnd, Context, ...synthesisOptions
} = {}) {
  cancelActivePlayback?.();
  const controller = new AbortController();
  const cancel = () => controller.abort();
  cancelActivePlayback = cancel;
  if (signal?.aborted) controller.abort();
  signal?.addEventListener("abort", cancel, { once: true });
  let source;
  let context;
  try {
    if (controller.signal.aborted) throw aborted();
    context = audioContext(Context);
    await bounded(context.resume(), { signal: controller.signal });
    const audio = await synthesizeOffline(text, language, { ...synthesisOptions, signal: controller.signal });
    if (controller.signal.aborted) throw aborted();
    await bounded(context.resume(), { signal: controller.signal });
    const buffer = context.createBuffer(1, audio.samples.length, audio.sampleRate);
    buffer.getChannelData(0).set(audio.samples);
    source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    const ended = new Promise((resolve) => { source.onended = resolve; });
    source.start();
    onStart?.();
    await bounded(ended, { signal: controller.signal, timeoutMs: buffer.duration * 1000 + 5000 });
    if (controller.signal.aborted) throw aborted();
    onEnd?.();
  } finally {
    if (source) {
      source.onended = null;
      try { source.stop(); } catch { /* Already finished. */ }
      source.disconnect();
    }
    signal?.removeEventListener("abort", cancel);
    if (cancelActivePlayback === cancel) {
      cancelActivePlayback = null;
      try { void Promise.resolve(context?.suspend()).catch(() => {}); } catch { /* Closed. */ }
    }
  }
}

export function disposeOfflineSpeech() {
  cancelActivePlayback?.();
  cancelActivePlayback = null;
  const context = playbackContext;
  playbackContext = null;
  try { void Promise.resolve(context?.close()).catch(() => {}); } catch { /* Already closed. */ }
}
