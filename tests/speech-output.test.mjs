import test from "node:test";
import assert from "node:assert/strict";
import { speakText } from "../src/speech-output.js";
class Utterance { constructor(text) { this.text = text; } }
const device = (speak, voices = []) => Object.assign(new EventTarget(), { speak, cancel() {}, getVoices: () => voices });

test("Telugu can be spoken without any installed device voice", async () => {
  let spoken;
  const result = await speakText("మొక్కకు నీరు పోయండి.", "Telugu", { synthesis: device(() => { throw new Error("Must not choose English"); }), Utterance,
    voiceWaitMs: 1, unlock: () => {}, offline: async (text, language) => { spoken = { text, language }; } });
  assert.equal(result.engine, "backup");
  assert.deepEqual(spoken, { text: "మొక్కకు నీరు పోయండి.", language: "Telugu" });
});

test("a working Telugu device voice remains the first choice", async () => {
  let fallback = false;
  const voice = { lang: "te-IN" };
  const result = await speakText("మొక్కలు", "Telugu", { synthesis: device(speech => {
    assert.equal(speech.voice, voice); speech.onstart(); speech.onend();
  }, [voice]), Utterance, unlock: () => {}, offline: async () => { fallback = true; } });
  assert.equal(result.engine, "device");
  assert.equal(fallback, false);
});

test("a stalled or failed device engine falls back with a bounded wait", async () => {
  for (const speak of [() => {}, speech => speech.onerror()]) {
    let fallback = 0;
    const result = await speakText("Plant care", "English", { synthesis: device(speak), Utterance, startTimeoutMs: 5,
      unlock: () => {}, offline: async () => { fallback++; } });
    assert.equal(result.engine, "backup"); assert.equal(fallback, 1);
  }
});

test("canceling a device utterance stops without starting the backup", async () => {
  const controller = new AbortController();
  let fallback = 0;
  const pending = speakText("Plant care", "English", { signal: controller.signal, synthesis: device(speech => speech.onstart()), Utterance,
    unlock: () => {}, offline: async () => { fallback++; } });
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(fallback, 0);
});
