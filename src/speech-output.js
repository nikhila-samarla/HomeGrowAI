import { findTeluguVoice } from "./assistant-client.js";
import { speakOffline, unlockOfflineSpeech } from "./offline-speech.js";

function speakOnDevice(value, language, voice, { signal, synthesis, Utterance, onStart, startTimeoutMs }) {
  return new Promise((resolve, reject) => {
    const speech = new Utterance(value);
    speech.lang = language === "Telugu" ? "te-IN" : "en-IN";
    speech.rate = 0.9;
    if (voice) speech.voice = voice;
    let started = false;
    let finished = false;
    const finish = (error) => {
      if (finished) return;
      finished = true;
      clearTimeout(startTimer);
      clearTimeout(endTimer);
      signal?.removeEventListener("abort", cancel);
      speech.onstart = speech.onend = speech.onerror = null;
      if (error) {
        try { synthesis.cancel(); } catch { /* Fallback may still work. */ }
        reject(error);
      } else resolve();
    };
    const cancel = () => finish(new DOMException("Speech canceled", "AbortError"));
    const startTimer = setTimeout(() => finish(new Error("Speech did not start")), startTimeoutMs);
    const endTimer = setTimeout(() => finish(new Error("Speech did not finish")), 120000);
    speech.onstart = () => { started = true; clearTimeout(startTimer); onStart?.("device"); };
    speech.onend = () => finish(started ? null : new Error("No speech was played"));
    speech.onerror = () => finish(new Error("Device speech failed"));
    signal?.addEventListener("abort", cancel, { once: true });
    if (signal?.aborted) { cancel(); return; }
    try { synthesis.cancel(); synthesis.speak(speech); } catch (error) { finish(error); }
  });
}

export async function speakText(value, language, {
  signal,
  onLoading,
  onStart,
  onEnd,
  synthesis = globalThis.speechSynthesis,
  Utterance = globalThis.SpeechSynthesisUtterance,
  offline = speakOffline,
  unlock = unlockOfflineSpeech,
  voiceWaitMs = 1000,
  startTimeoutMs = 4000,
} = {}) {
  if (signal?.aborted) throw new DOMException("Speech canceled", "AbortError");
  // This happens before any await so a Listen/microphone tap can unlock Android audio.
  unlock();
  onLoading?.("device");
  let voice;
  if (language === "Telugu" && synthesis) {
    try { voice = await findTeluguVoice(synthesis, { signal, timeoutMs: voiceWaitMs }); } catch { /* Use bundled voice. */ }
  }
  if (signal?.aborted) throw new DOMException("Speech canceled", "AbortError");
  if (synthesis && Utterance && (language !== "Telugu" || voice)) {
    try {
      await speakOnDevice(value, language, voice, { signal, synthesis, Utterance, onStart, startTimeoutMs });
      onEnd?.();
      return { engine: "device" };
    } catch (error) {
      if (signal?.aborted || error.name === "AbortError") throw error;
    }
  }
  onLoading?.("backup");
  await offline(value, language, { signal, onStart: () => onStart?.("backup"), onEnd });
  return { engine: "backup" };
}
