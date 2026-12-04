import test from "node:test";
import assert from "node:assert/strict";
import { createVoiceRecorder } from "../src/voice-recorder.js";

function fixture({ supported = ["audio/webm;codecs=opus"], defaultMime = "audio/webm", startError, constructorError } = {}) {
  const tracks = [{ stops: 0 }, { stops: 0 }].map((track) => ({
    ...track,
    stop() { this.stops++; },
  }));
  const stream = { getTracks: () => tracks };
  const instances = [];
  class FakeRecorder extends EventTarget {
    static isTypeSupported(type) { return supported.includes(type); }
    constructor(recordingStream, options = {}) {
      super();
      if (constructorError) throw constructorError;
      assert.equal(recordingStream, stream);
      this.options = options;
      this.mimeType = options.mimeType || defaultMime;
      this.state = "inactive";
      this.stopCalls = 0;
      instances.push(this);
    }
    start(timeslice) {
      if (startError) throw startError;
      this.timeslice = timeslice;
      this.state = "recording";
    }
    stop() {
      this.stopCalls++;
      this.state = "inactive";
    }
    emit(type, values = {}) {
      const event = Object.assign(new Event(type), values);
      this.dispatchEvent(event);
      this[`on${type}`]?.(event);
    }
    data(text = "spoken question", type = this.mimeType) {
      this.emit("dataavailable", { data: new Blob([text], { type }) });
    }
    finish(text = "final speech", type = this.mimeType) {
      if (text !== null) this.data(text, type);
      this.emit("stop");
    }
  }
  return { tracks, stream, Recorder: FakeRecorder, instances };
}

test("recording chooses a supported format and waits for the final audio chunk", async () => {
  const setup = fixture();
  const voice = createVoiceRecorder(setup);
  voice.start();
  const recorder = setup.instances[0];
  assert.equal(recorder.mimeType, "audio/webm;codecs=opus");
  assert.equal(recorder.timeslice, 1000);
  recorder.data("first ");
  let settled = false;
  const recording = voice.stop();
  recording.then(() => { settled = true; });
  assert.equal(voice.stop(), recording, "repeated Stop must share the same result");
  await Promise.resolve();
  assert.equal(settled, false);
  recorder.data("last");
  assert.equal(settled, false);
  recorder.emit("stop");
  const blob = await recording;
  assert.equal(await blob.text(), "first last");
  assert.match(blob.type, /^audio\/webm/);
  assert.equal(recorder.stopCalls, 1);
  assert.ok(setup.tracks.every((track) => track.stops === 1));
});

test("format negotiation supports MP4 browsers and native default audio types", async () => {
  for (const options of [
    { supported: ["audio/mp4"], expected: "audio/mp4" },
    { supported: [], defaultMime: "audio/ogg", expected: "audio/ogg" },
  ]) {
    const setup = fixture(options);
    const voice = createVoiceRecorder(setup);
    voice.start();
    const recorder = setup.instances[0];
    assert.equal(recorder.mimeType, options.expected);
    const recording = voice.stop();
    recorder.finish();
    assert.equal((await recording).type, options.expected);
  }
});

test("Cancel discards audio, rejects pending Stop, and ignores late recorder events", async () => {
  const setup = fixture();
  let failures = 0;
  let autoStops = 0;
  const voice = createVoiceRecorder({ ...setup, onRecordingError: () => { failures++; }, onAutoStop: () => { autoStops++; } });
  voice.start();
  const recorder = setup.instances[0];
  recorder.data("private question");
  const recording = voice.stop();
  const rejected = assert.rejects(recording, { name: "AbortError" });
  voice.cancel();
  voice.cancel();
  recorder.finish("late data");
  recorder.emit("error", { error: new Error("late error") });
  await rejected;
  assert.equal(failures, 0);
  assert.equal(autoStops, 0);
  assert.ok(setup.tracks.every((track) => track.stops === 1));
});

test("automatic duration stop fires once and preserves the final recording", { timeout: 1000 }, async () => {
  const setup = fixture();
  let autoStops = 0;
  let signalStopped;
  const stopped = new Promise((resolve) => { signalStopped = resolve; });
  const voice = createVoiceRecorder({ ...setup, maxDurationMs: 5, onAutoStop: () => { autoStops++; signalStopped(); } });
  voice.start();
  await stopped;
  const recorder = setup.instances[0];
  assert.equal(recorder.stopCalls, 1, "recorder must be stopping when callback runs");
  const recording = voice.stop();
  recorder.finish("bounded question");
  assert.equal(await (await recording).text(), "bounded question");
  assert.equal(autoStops, 1);
  assert.ok(setup.tracks.every((track) => track.stops === 1));
});

test("Cancel clears the duration timer while recording", async () => {
  const setup = fixture();
  let autoStops = 0;
  const voice = createVoiceRecorder({ ...setup, maxDurationMs: 5, onAutoStop: () => { autoStops++; } });
  voice.start();
  voice.cancel();
  await new Promise((resolve) => setTimeout(resolve, 15));
  assert.equal(autoStops, 0);
  assert.ok(setup.tracks.every((track) => track.stops === 1));
});

test("an unexpected native stop delivers captured audio and notifies the UI once", async () => {
  const setup = fixture();
  let autoStops = 0;
  const voice = createVoiceRecorder({ ...setup, onAutoStop: () => { autoStops++; } });
  voice.start();
  const recorder = setup.instances[0];
  recorder.state = "inactive";
  recorder.finish("device-ended question");
  assert.equal(autoStops, 1);
  assert.equal(await (await voice.stop()).text(), "device-ended question");
  recorder.emit("stop");
  assert.equal(autoStops, 1);
  assert.equal(recorder.stopCalls, 0);
  assert.ok(setup.tracks.every((track) => track.stops === 1));
});

test("oversized recordings report an error and release all microphone tracks", async () => {
  const setup = fixture();
  const errors = [];
  const voice = createVoiceRecorder({ ...setup, maxBytes: 5, onRecordingError: (error) => errors.push(error) });
  voice.start();
  const recorder = setup.instances[0];
  recorder.data("123");
  recorder.data("456");
  await assert.rejects(voice.stop(), { code: "audio_too_large" });
  recorder.finish("more audio");
  assert.equal(errors.length, 1);
  assert.equal(errors[0].code, "audio_too_large");
  assert.ok(setup.tracks.every((track) => track.stops === 1));
});

test("recorder failures are reported without leaving the microphone running", async () => {
  const setup = fixture();
  const errors = [];
  const voice = createVoiceRecorder({ ...setup, onRecordingError: (error) => errors.push(error) });
  voice.start();
  setup.instances[0].emit("error", { error: new Error("Device failed") });
  await assert.rejects(voice.stop(), { code: "recording_failed" });
  assert.equal(errors.length, 1);
  assert.equal(errors[0].code, "recording_failed");
  assert.ok(setup.tracks.every((track) => track.stops === 1));
});

test("empty and unsupported recording results are not usable audio", async () => {
  for (const [options, data, code] of [
    [{}, "", "no_speech"],
    [{ supported: [], defaultMime: "audio/unsupported" }, "audio", "unsupported_audio"],
  ]) {
    const setup = fixture(options);
    let voice;
    let recording;
    try {
      voice = createVoiceRecorder(setup);
      voice.start();
      recording = voice.stop();
      setup.instances[0].finish(data);
    } catch (error) {
      assert.equal(error.code, code);
      assert.ok(setup.tracks.every((track) => track.stops === 1));
      continue;
    }
    await assert.rejects(recording, { code });
    assert.ok(setup.tracks.every((track) => track.stops === 1));
  }
});

test("unavailable recorders and setup/start failures also release the supplied stream", () => {
  for (const [options, unavailable, code] of [
    [{}, true, "unsupported_audio"],
    [{ constructorError: new Error("Cannot configure") }, false, "unsupported_audio"],
    [{ startError: new Error("Cannot start") }, false, "recording_failed"],
  ]) {
    const setup = fixture(options);
    assert.throws(() => {
      const voice = createVoiceRecorder({ ...setup, Recorder: unavailable ? null : setup.Recorder });
      voice.start();
    }, { code });
    assert.ok(setup.tracks.every((track) => track.stops === 1));
  }
});

test("Stop releases the microphone immediately and times out if the encoder never finishes", { timeout: 1000 }, async () => {
  const setup = fixture();
  const errors = [];
  const voice = createVoiceRecorder({ ...setup, stopTimeoutMs: 5, onRecordingError: (error) => errors.push(error) });
  voice.start();
  setup.instances[0].data("captured audio");
  const pending = voice.stop();
  assert.ok(setup.tracks.every((track) => track.stops === 1), "Stop must not wait for the final encoder event to close tracks");
  await assert.rejects(pending, { code: "recording_failed" });
  setup.instances[0].finish("late encoder event");
  assert.equal(errors.length, 1);
  assert.equal(errors[0].code, "recording_failed");
  await assert.rejects(voice.stop(), { code: "recording_failed" });
});

test("Cancel during finalization clears the encoder timeout without an error callback", async () => {
  const setup = fixture();
  let failures = 0;
  const voice = createVoiceRecorder({ ...setup, stopTimeoutMs: 5, onRecordingError: () => { failures++; } });
  voice.start();
  const pending = voice.stop();
  voice.cancel();
  await assert.rejects(pending, { name: "AbortError" });
  await new Promise((resolve) => setTimeout(resolve, 15));
  assert.equal(failures, 0);
  assert.ok(setup.tracks.every((track) => track.stops === 1));
});
