import test from "node:test";
import assert from "node:assert/strict";
import { measureAudioSignal, inspectRecordingSignal } from "../src/audio-signal.js";
const buffer = (samples) => ({ numberOfChannels: 1, getChannelData: () => Float32Array.from(samples) });

test("digital silence is rejected while quiet speech energy remains usable", () => {
  assert.equal(measureAudioSignal(buffer([0, 0, 0, 0, 0])).silent, true);
  assert.equal(measureAudioSignal(buffer(Array.from({ length: 1000 }, (_, i) => Math.sin(i) * 0.003))).silent, false);
  assert.equal(measureAudioSignal(buffer(Array.from({ length: 1000 }, (_, i) => Math.sin(i) * 0.3))).silent, false);
});

test("decoding failure or missing browser support does not discard a recording", async () => {
  assert.equal(await inspectRecordingSignal(new Blob(), { Context: null }), null);
  let closed = false;
  class Unsupported { decodeAudioData() { throw new Error("Unsupported"); } close() { closed = true; } }
  assert.equal(await inspectRecordingSignal(new Blob(), { Context: Unsupported }), null);
  assert.equal(closed, true);
});

test("a stuck decoder is bounded and cancellation closes its audio context", async () => {
  let closed = 0;
  class Stuck { decodeAudioData() { return new Promise(() => {}); } close() { closed++; } }
  assert.equal(await inspectRecordingSignal(new Blob(), { Context: Stuck, timeoutMs: 5 }), null);
  const controller = new AbortController();
  const pending = inspectRecordingSignal(new Blob(), { Context: Stuck, signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(closed, 2);
});
