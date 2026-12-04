import test from "node:test";
import assert from "node:assert/strict";
import { synthesizeOffline, speakOffline, unlockOfflineSpeech, disposeOfflineSpeech } from "../src/offline-speech.js";

class FakeWorker {
  static instances = [];
  constructor(url) {
    this.url = url;
    this.messages = [];
    this.terminated = false;
    FakeWorker.instances.push(this);
    queueMicrotask(() => this.onmessage?.({ data: "ready" }));
  }
  postMessage(message) {
    this.messages.push(message);
    if (message.method === "list_voices") {
      queueMicrotask(() => this.onmessage?.({ data: { callback: "voices", result: [[
        { identifier: "dra/te", languages: [{ name: "te" }] },
        { identifier: "gmw/en", languages: [{ name: "en-gb" }] },
      ]], done: true } }));
    }
    if (message.method === "synthesize") {
      queueMicrotask(() => {
        this.onmessage?.({ data: { callback: "speech", result: [new Float32Array([0.2, 0.2, -0.1, -0.1, 0, 0]).buffer, []] } });
        this.onmessage?.({ data: { callback: "speech", result: [undefined], done: true } });
      });
    }
  }
  terminate() { this.terminated = true; }
}

test("fallback selects the actual Telugu voice and returns native-rate mono PCM", async () => {
  const result = await synthesizeOffline("నీరు పోయండి", "Telugu", { WorkerCtor: FakeWorker });
  assert.equal(result.sampleRate, 22050);
  assert.equal(result.channels, 1);
  assert.deepEqual([...result.samples], [...new Float32Array([0.2, -0.1, 0])]);
  const worker = FakeWorker.instances.at(-1);
  assert.equal(worker.url, "/vendor/espeak-ng/espeakng.worker.js");
  assert.deepEqual(worker.messages.find(row => row.method === "set_voice").args, ["dra/te"]);
  assert.equal(worker.terminated, true);
});

test("missing Telugu data fails rather than substituting an English voice", async () => {
  class NoTelugu extends FakeWorker {
    postMessage(message) {
      if (message.method === "list_voices") {
        queueMicrotask(() => this.onmessage?.({ data: { callback: "voices", result: [[{ identifier: "gmw/en", languages: [{ name: "en" }] }]] } }));
      } else super.postMessage(message);
    }
  }
  await assert.rejects(synthesizeOffline("నీరు", "Telugu", { WorkerCtor: NoTelugu }), { code: "speech_unavailable" });
  assert.equal(FakeWorker.instances.at(-1).terminated, true);
});

test("cancellation and loading timeout terminate the worker and ignore late audio", async () => {
  class StuckWorker extends FakeWorker { postMessage(message) { this.messages.push(message); } }
  const controller = new AbortController();
  const pending = synthesizeOffline("మొక్క", "Telugu", { WorkerCtor: StuckWorker, signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(FakeWorker.instances.at(-1).terminated, true);
  await assert.rejects(synthesizeOffline("మొక్క", "Telugu", { WorkerCtor: StuckWorker, timeoutMs: 5 }), { code: "speech_timeout" });
  assert.equal(FakeWorker.instances.at(-1).terminated, true);
});

class FakeContext {
  static latest;
  constructor() { this.state = "suspended"; this.destination = {}; this.resumeCalls = 0; FakeContext.latest = this; }
  resume() { this.state = "running"; this.resumeCalls++; return Promise.resolve(); }
  suspend() { this.state = "suspended"; return Promise.resolve(); }
  close() { this.state = "closed"; return Promise.resolve(); }
  createBuffer(channels, size, sampleRate) {
    assert.equal(channels, 1);
    this.samples = new Float32Array(size);
    return { duration: size / sampleRate, getChannelData: () => this.samples };
  }
  createBufferSource() {
    const source = { connect() {}, disconnect() { source.disconnected = true; },
      start() { source.started = true; queueMicrotask(() => source.onended?.()); },
      stop() { source.stopped = true; },
    };
    this.source = source;
    return source;
  }
}

test("audio is unlocked on the user gesture, played, then disconnected and suspended", async (t) => {
  t.after(disposeOfflineSpeech);
  disposeOfflineSpeech();
  assert.equal(unlockOfflineSpeech({ Context: FakeContext }), true);
  assert.equal(FakeContext.latest.resumeCalls, 1);
  let starts = 0;
  let ends = 0;
  await speakOffline("నీరు పోయండి", "Telugu", { Context: FakeContext, WorkerCtor: FakeWorker,
    onStart: () => starts++, onEnd: () => ends++,
  });
  assert.equal(starts, 1);
  assert.equal(ends, 1);
  assert.equal(FakeContext.latest.source.started, true);
  assert.equal(FakeContext.latest.source.disconnected, true);
  assert.equal(FakeContext.latest.state, "suspended");
});

test("Cancel stops audible playback and does not report normal completion", async (t) => {
  t.after(disposeOfflineSpeech);
  disposeOfflineSpeech();
  class LongContext extends FakeContext {
    createBufferSource() {
      const source = super.createBufferSource();
      source.start = () => { source.started = true; };
      return source;
    }
  }
  const controller = new AbortController();
  let ended = false;
  const pending = speakOffline("నీరు", "Telugu", { Context: LongContext, WorkerCtor: FakeWorker,
    signal: controller.signal, onStart: () => controller.abort(), onEnd: () => { ended = true; },
  });
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(FakeContext.latest.source.stopped, true);
  assert.equal(FakeContext.latest.source.disconnected, true);
  assert.equal(ended, false);
});

test("unsupported platforms and pre-canceled calls do not start synthesis", async () => {
  await assert.rejects(synthesizeOffline("మొక్క", "Telugu", { WorkerCtor: null }), { code: "speech_unavailable" });
  const controller = new AbortController();
  controller.abort();
  const count = FakeWorker.instances.length;
  await assert.rejects(synthesizeOffline("మొక్క", "Telugu", { WorkerCtor: FakeWorker, signal: controller.signal }), { name: "AbortError" });
  assert.equal(FakeWorker.instances.length, count);
});
