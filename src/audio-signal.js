// Energy checks reject near-digital silence, not quiet speech or background noise.
export function measureAudioSignal(buffer) {
  let energy = 0;
  let peak = 0;
  let count = 0;
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let index = 0; index < samples.length; index += 4) {
      const sample = samples[index];
      peak = Math.max(peak, Math.abs(sample));
      energy += sample * sample;
      count++;
    }
  }
  const rms = count ? Math.sqrt(energy / count) : 0;
  return { silent: peak < 0.0002 && rms < 0.0001, peak, rms };
}

export async function inspectRecordingSignal(audio, {
  Context = globalThis.AudioContext || globalThis.webkitAudioContext,
  signal,
  timeoutMs = 3000,
} = {}) {
  if (signal?.aborted) throw new DOMException("Canceled", "AbortError");
  if (!Context) return null;
  let context;
  let timer;
  let cancel;
  try {
    context = new Context();
    const interrupted = new Promise((resolve, reject) => {
      timer = setTimeout(() => resolve(null), timeoutMs);
      cancel = () => reject(new DOMException("Canceled", "AbortError"));
      signal?.addEventListener("abort", cancel, { once: true });
      if (signal?.aborted) cancel();
    });
    const decoded = (async () => {
      const buffer = await context.decodeAudioData(await audio.arrayBuffer());
      if (signal?.aborted) throw new DOMException("Canceled", "AbortError");
      return measureAudioSignal(buffer);
    })();
    return await Promise.race([decoded, interrupted]);
  } catch (error) {
    if (signal?.aborted || error.name === "AbortError") throw error;
    // Some browsers cannot decode their recorder format; do not block legitimate audio.
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
    try { await context?.close(); } catch { /* Already closed. */ }
  }
}
