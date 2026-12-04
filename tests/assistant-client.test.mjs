import test from "node:test";
import assert from "node:assert/strict";
import { askGardening, findTeluguVoice, transcribeGardening } from "../src/assistant-client.js";

const request = (options = {}) => askGardening({ question: " How do I water basil? ", language: "English", ...options });
const jsonResponse = (data, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => data });

test("uses a same-origin API by default, trims input, and returns readable text", async () => {
  const answer = await request({ fetchImpl: async (url, options) => {
    assert.equal(url, "/api/ask");
    assert.equal(options.method, "POST");
    assert.deepEqual(JSON.parse(options.body), { question: "How do I water basil?", language: "English" });
    return jsonResponse({ answer: "## Basil care\n**Check the soil.**<br>Water when dry." });
  } });
  assert.equal(answer, "Basil care\nCheck the soil.\nWater when dry.");
});

test("supports a separately deployed backend without duplicate slashes", async () => {
  await request({ apiUrl: " https://api.example.test/// ", language: "Telugu", fetchImpl: async (url, options) => {
    assert.equal(url, "https://api.example.test/api/ask");
    assert.equal(JSON.parse(options.body).language, "Telugu");
    return jsonResponse({ answer: "నేల తేమను తనిఖీ చేయండి." });
  } });
});

test("rejects missing, malformed, and empty answers", async (context) => {
  for (const answer of [undefined, null, 42, " ", "**"] ) {
    await context.test(String(answer), async () => {
      await assert.rejects(request({ fetchImpl: async () => jsonResponse({ answer }) }), { code: "invalid_response" });
    });
  }
  await assert.rejects(request({ fetchImpl: async () => ({ ok: true, json: async () => { throw new SyntaxError("HTML response"); } }) }), { code: "invalid_response" });
});

test("maps upstream status failures without displaying raw service errors", async () => {
  for (const [status, code] of [[400, "invalid_question"], [429, "rate_limit"], [503, "unavailable"]]) {
    await assert.rejects(request({ fetchImpl: async () => jsonResponse({ answer: "Internal service details" }, status) }), { code });
  }
  await assert.rejects(request({ fetchImpl: async () => ({ ok: false, status: 502, json: async () => { throw new SyntaxError(); } }) }), { code: "unavailable" });
});

test("reports network failures and bounded request timeouts", async () => {
  await assert.rejects(request({ fetchImpl: async () => { throw new TypeError("Failed to fetch"); } }), { code: "network" });
  await assert.rejects(request({ timeoutMs: 5, fetchImpl: (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
  }) }), { code: "timeout" });
});

test("a first answer and transcription can complete after a minute-long service startup", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const signals = [];
  const fetchImpl = (url, { signal }) => {
    signals.push(signal);
    return new Promise((resolve) => setTimeout(() => resolve(jsonResponse(
      url.includes("/api/transcribe") ? { text: "టమాటా మొక్కకు నీరు ఎప్పుడు పోయాలి?" } : { answer: "Check the soil before watering." },
    )), 60_000));
  };
  const answer = request({ fetchImpl });
  const transcript = transcribeGardening({ audio: new Blob(["recording"], { type: "audio/webm" }), language: "Telugu", fetchImpl });
  context.mock.timers.tick(50_000);
  assert.ok(signals.every((signal) => !signal.aborted), "cold-start requests remain pending after 50 seconds");
  context.mock.timers.tick(10_000);
  assert.equal(await answer, "Check the soil before watering.");
  assert.equal(await transcript, "టమాటా మొక్కకు నీరు ఎప్పుడు పోయాలి?");
});

test("cancellation stops the request and remains distinguishable from a failure", async () => {
  const controller = new AbortController();
  let fetchCount = 0;
  controller.abort();
  await assert.rejects(request({ signal: controller.signal, fetchImpl: async () => { fetchCount += 1; } }), { name: "AbortError" });
  assert.equal(fetchCount, 0);

  const pendingController = new AbortController();
  const pending = request({ signal: pendingController.signal, fetchImpl: (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
  }) });
  pendingController.abort();
  await assert.rejects(pending, { name: "AbortError" });
});

function synthesisWithVoices(initialVoices = []) {
  const synthesis = new EventTarget();
  synthesis.voices = initialVoices;
  synthesis.getVoices = () => synthesis.voices;
  return synthesis;
}

test("selects a real Telugu voice and waits for voiceschanged when needed", async () => {
  const teluguVoice = { name: "Telugu voice", lang: "te-IN" };
  const englishVoice = { name: "English voice", lang: "en-IN" };
  assert.equal(await findTeluguVoice(synthesisWithVoices([englishVoice, teluguVoice])), teluguVoice);
  const synthesis = synthesisWithVoices([englishVoice]);
  const pending = findTeluguVoice(synthesis);
  synthesis.voices.push(teluguVoice);
  synthesis.dispatchEvent(new Event("voiceschanged"));
  assert.equal(await pending, teluguVoice);
});

test("does not substitute an English voice for missing Telugu, and cancels voice loading", async () => {
  const synthesis = synthesisWithVoices([{ lang: "en-IN" }]);
  assert.equal(await findTeluguVoice(synthesis, { timeoutMs: 5 }), undefined);
  const controller = new AbortController();
  const pending = findTeluguVoice(synthesis, { signal: controller.signal });
  controller.abort();
  assert.equal(await pending, undefined);
  assert.equal(await findTeluguVoice(synthesis, { signal: controller.signal }), undefined);
});

test("bilingual answers keep English and Telugu separate and request them together", async () => {
  const result = await request({ bilingual: true, language: "Telugu", fetchImpl: async (_url, options) => {
    assert.deepEqual(JSON.parse(options.body), { question: "How do I water basil?", language: "Telugu", bilingual: true });
    return jsonResponse({ answer: "unused", answers: { English: "**Check the soil.**", Telugu: " నేల తేమను తనిఖీ చేయండి. " } });
  } });
  assert.deepEqual(result, { English: "Check the soil.", Telugu: "నేల తేమను తనిఖీ చేయండి." });
});

test("bilingual mode rejects missing translations or old servers without inventing an answer", async () => {
  await assert.rejects(request({ bilingual: true, fetchImpl: async () => jsonResponse({ answer: "Only English." }) }), { code: "update_required" });
  for (const answers of [{}, { English: "", Telugu: "నీరు పోయండి." }, { English: "Water plants.", Telugu: "Water plants." }, { English: 7, Telugu: "నీరు పోయండి." }]) {
    await assert.rejects(request({ bilingual: true, fetchImpl: async () => jsonResponse({ answers }) }), { code: "invalid_response" });
  }
});

const recording = () => new Blob(["short recorded question"], { type: "audio/webm;codecs=opus" });
const transcribe = (options = {}) => transcribeGardening({ audio: recording(), language: "Telugu", ...options });

test("Telugu audio is sent as a raw blob with an explicit language and transcript script is preserved", async () => {
  const audio = recording();
  const result = await transcribe({ audio, apiUrl: " https://garden.example/// ", fetchImpl: async (url, options) => {
    assert.equal(url, "https://garden.example/api/transcribe?language=Telugu");
    assert.equal(options.method, "POST");
    assert.equal(options.headers["Content-Type"], "audio/webm;codecs=opus");
    assert.equal(options.body, audio);
    return jsonResponse({ text: "  తులసి మొక్కకు నీరు ఎప్పుడు పోయాలి?  ", language: "Telugu" });
  } });
  assert.equal(result, "తులసి మొక్కకు నీరు ఎప్పుడు పోయాలి?");
});

test("transcription supports English and alternative browser recording formats", async () => {
  for (const type of ["audio/ogg;codecs=opus", "audio/mp4", "audio/wav", "audio/mpeg"]) {
    assert.equal(await transcribe({ language: "English", audio: new Blob(["recording"], { type }), fetchImpl: async (url) => {
      assert.equal(url, "/api/transcribe?language=English");
      return jsonResponse({ text: "How should I water basil?" });
    } }), "How should I water basil?");
  }
});

test("empty, unsupported and oversized recordings are rejected before upload", async () => {
  const noFetch = async () => { throw new Error("Must not upload rejected audio"); };
  for (const [audio, code] of [[new Blob([], { type: "audio/webm" }), "no_speech"],
    [new Blob(["text"], { type: "text/plain" }), "unsupported_audio"],
    [new Blob([new Uint8Array(8 * 1024 * 1024 + 1)], { type: "audio/webm" }), "audio_too_large"]]) {
    await assert.rejects(transcribe({ audio, fetchImpl: noFetch }), { code });
  }
  await assert.rejects(transcribe({ language: "Spanish", fetchImpl: noFetch }), { code: "invalid_language" });
});

test("transcription errors expose only recognized localized error codes", async () => {
  for (const [status, upstreamCode, code] of [[400, "invalid_audio", "invalid_audio"], [400, "invalid_language", "invalid_language"],
    [404, undefined, "update_required"], [413, "too_large", "audio_too_large"], [415, undefined, "unsupported_audio"],
    [422, "no_speech", "no_speech"], [422, "transcript_too_long", "transcript_too_long"], [422, "unclear_speech", "unclear_speech"],
    [429, undefined, "rate_limit"], [503, undefined, "unavailable"], [504, "timeout", "timeout"]]) {
    await assert.rejects(transcribe({ fetchImpl: async () => jsonResponse({ code: upstreamCode, message: "PRIVATE_PROVIDER_ERROR" }, status) }), { code });
  }
  await assert.rejects(transcribe({ fetchImpl: async () => ({ ok: false, status: 404, json: async () => { throw new SyntaxError(); } }) }), { code: "update_required" });
});

test("transcription rejects malformed, blank and overlong successful responses", async () => {
  for (const [data, code] of [[{}, "invalid_response"], [{ text: 42 }, "invalid_response"], [{ text: "  " }, "no_speech"],
    [{ text: "a".repeat(2001) }, "transcript_too_long"]]) {
    await assert.rejects(transcribe({ fetchImpl: async () => jsonResponse(data) }), { code });
  }
});

test("transcription cancellation and timeout abort uploads instead of returning stale words", async () => {
  const controller = new AbortController();
  const pending = transcribe({ signal: controller.signal, fetchImpl: (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
  }) });
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  await assert.rejects(transcribe({ timeoutMs: 5, fetchImpl: (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
  }) }), { code: "timeout" });
});

test("timeouts settle even if fetch or response decoding ignores AbortSignal", { timeout: 1000 }, async () => {
  await assert.rejects(transcribe({ timeoutMs: 5, fetchImpl: () => new Promise(() => {}) }), { code: "timeout" });
  await assert.rejects(request({ timeoutMs: 5, fetchImpl: async () => ({
    ok: true, status: 200, json: () => new Promise(() => {}),
  }) }), { code: "timeout" });
});

test("cancel while decoding discards late successful text instead of returning it", async () => {
  const controller = new AbortController();
  let decoding;
  let resolveBody;
  const started = new Promise((resolve) => { decoding = resolve; });
  const pending = transcribe({ signal: controller.signal, fetchImpl: async () => ({
    ok: true, status: 200, json: () => {
      decoding();
      return new Promise((resolve) => { resolveBody = resolve; });
    },
  }) });
  await started;
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  resolveBody({ text: "late words" });
  await Promise.resolve();
});
