import { AssistantError } from "./assistant-client.js";

const MIME_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
const supportedAudio = (type) => ["audio/webm", "audio/ogg", "audio/mp4", "audio/wav", "audio/mpeg"]
  .includes(type?.split(";")[0].trim().toLowerCase());

export function createVoiceRecorder({
  stream,
  Recorder = globalThis.MediaRecorder,
  maxDurationMs = 60000,
  stopTimeoutMs = 5000,
  maxBytes = 8 * 1024 * 1024,
  onAutoStop,
  onRecordingError,
}) {
  let tracksClosed = false;
  const closeTracks = () => {
    if (tracksClosed) return;
    tracksClosed = true;
    for (const track of stream?.getTracks() || []) {
      try { track.stop(); } catch { /* Other tracks must still be released. */ }
    }
  };
  if (!Recorder || !stream || typeof stream.getTracks !== "function") {
    closeTracks();
    throw new AssistantError("unsupported_audio");
  }

  let recorder;
  let selectedMime = "";
  try {
    selectedMime = MIME_TYPES.find((type) => Recorder.isTypeSupported?.(type)) || "";
    recorder = selectedMime ? new Recorder(stream, { mimeType: selectedMime }) : new Recorder(stream);
  } catch {
    closeTracks();
    throw new AssistantError("unsupported_audio");
  }

  let state = "idle";
  let timer;
  let stopTimer;
  let chunks = [];
  let size = 0;
  let chunkMime = "";
  let resolveResult;
  let rejectResult;
  const result = new Promise((resolve, reject) => {
    resolveResult = resolve;
    rejectResult = reject;
  });
  // Cancellation or recorder errors may happen before the UI calls stop().
  // Keep the rejection observable by stop() without an unhandled rejection.
  void result.catch(() => {});

  const cleanup = () => {
    clearTimeout(timer);
    clearTimeout(stopTimer);
    recorder.ondataavailable = null;
    recorder.onstop = null;
    recorder.onerror = null;
    closeTracks();
  };
  const stopNative = () => {
    if (recorder.state !== "inactive") {
      try { recorder.stop(); } catch { /* The result has already been settled. */ }
    }
  };
  const fail = (code) => {
    if (["done", "failed", "cancelled"].includes(state)) return;
    state = "failed";
    const error = new AssistantError(code);
    cleanup();
    stopNative();
    chunks = [];
    rejectResult(error);
    onRecordingError?.(error);
  };

  recorder.ondataavailable = (event) => {
    if (!["recording", "stopping"].includes(state) || !event.data?.size) return;
    size += event.data.size;
    if (size > maxBytes) {
      fail("audio_too_large");
      return;
    }
    chunkMime ||= event.data.type;
    chunks.push(event.data);
  };
  recorder.onerror = () => fail("recording_failed");
  recorder.onstop = () => {
    if (!["recording", "stopping"].includes(state)) return;
    if (!size) {
      fail("no_speech");
      return;
    }
    const mimeType = chunkMime || recorder.mimeType || selectedMime;
    if (!supportedAudio(mimeType)) {
      fail("unsupported_audio");
      return;
    }
    const audio = new Blob(chunks, { type: mimeType });
    const automaticallyStopped = state === "recording";
    state = "done";
    cleanup();
    chunks = [];
    resolveResult(audio);
    if (automaticallyStopped) onAutoStop?.();
  };

  const stop = () => {
    if (state === "idle") fail("recording_failed");
    if (state === "recording") {
      state = "stopping";
      clearTimeout(timer);
      // Stop recording immediately, even if the encoder never delivers its final event.
      // Keep a bounded wait for the final chunk rather than leaving the UI/mic stuck.
      stopTimer = setTimeout(() => fail("recording_failed"), stopTimeoutMs);
      try { recorder.stop(); } catch { fail("recording_failed"); }
      closeTracks();
    }
    return result;
  };

  return {
    start() {
      if (state !== "idle") throw new AssistantError("recording_failed");
      state = "recording";
      try {
        recorder.start(1000);
      } catch {
        fail("recording_failed");
        throw new AssistantError("recording_failed");
      }
      // A browser can emit an error synchronously while starting.
      if (state !== "recording") return;
      timer = setTimeout(() => {
        if (state !== "recording") return;
        void stop();
        if (state !== "cancelled" && state !== "failed") onAutoStop?.();
      }, maxDurationMs);
    },
    stop,
    cancel() {
      if (["done", "failed", "cancelled"].includes(state)) return;
      state = "cancelled";
      cleanup();
      stopNative();
      chunks = [];
      rejectResult(new DOMException("Recording cancelled", "AbortError"));
    },
  };
}
