import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server.mjs";
import { fileURLToPath } from "node:url";

async function serve(t, options) {
  const server = createApp(options).listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  t.after(() => new Promise((resolve, reject) => {
    server.closeAllConnections();
    server.close((error) => error ? reject(error) : resolve());
  }));
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    get: (route, options) => fetch(`${base}${route}`, options),
    ask: (body) => fetch(`${base}/api/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  };
}

test("server starts without a key and reports configuration rather than crashing", async (t) => {
  const api = await serve(t, { ai: null });
  const health = await api.get("/api/health");
  assert.equal(health.status, 503);
  assert.deepEqual(await health.json(), {
    status: "unconfigured", aiConfigured: false,
    capabilities: { transcription: true, bilingual: true },
  });
  const reply = await api.ask({ question: "How do I water basil?" });
  assert.equal(reply.status, 503);
});

test("invalid inputs are rejected before calling the provider", async (t) => {
  let calls = 0;
  const api = await serve(t, { ai: { responses: { create: () => { calls++; } } } });
  for (const input of [null, {}, { question: "  " }, { question: 5 }, { question: {} },
    { question: "a".repeat(2001) }, { question: "Water basil?", language: "French" }]) {
    const reply = await api.ask(input);
    assert.equal(reply.status, 400, JSON.stringify(input));
  }
  assert.equal(calls, 0);
});

test("Telugu questions use Telugu instructions and return plain answer text", async (t) => {
  let request;
  const ai = { responses: { create: async (body, options) => {
    request = body;
    assert.ok(options.signal instanceof AbortSignal);
    return { output_text: "  నేల పొడిగా ఉన్నప్పుడు నీరు పోయండి.  " };
  } } };
  const api = await serve(t, { ai });
  const health = await api.get("/api/health");
  assert.equal(health.status, 200);
  assert.deepEqual((await health.json()).capabilities, { transcription: true, bilingual: true });
  const reply = await api.ask({ question: "  తులసికి నీరు ఎప్పుడు పోయాలి?  ", language: "Telugu" });
  assert.equal(reply.status, 200);
  assert.equal(request.input, "తులసికి నీరు ఎప్పుడు పోయాలి?");
  assert.match(request.instructions, /Selected language: Telugu/);
  assert.match(request.instructions, /natural Telugu script/);
  assert.equal((await reply.json()).answer, "నేల పొడిగా ఉన్నప్పుడు నీరు పోయండి.");
});

test("empty provider answers produce a retryable error", async (t) => {
  const api = await serve(t, { ai: { responses: { create: async () => ({ output_text: " " }) } } });
  assert.equal((await api.ask({ question: "Water basil?" })).status, 502);
});

test("provider errors are sanitized and preserve useful HTTP status", async (t) => {
  for (const [status, name, expected] of [[401, "Error", 503], [429, "Error", 429],
    [500, "Error", 502], [undefined, "APIConnectionTimeoutError", 504]]) {
    const api = await serve(t, { ai: { responses: { create: async () => {
      throw Object.assign(new Error("PRIVATE_PROVIDER_DETAILS"), { status, name });
    } } } });
    const reply = await api.ask({ question: "Water basil?" });
    assert.equal(reply.status, expected);
    assert.doesNotMatch(JSON.stringify(await reply.json()), /PRIVATE_PROVIDER_DETAILS/);
    if (status === 429) assert.equal(reply.headers.get("retry-after"), "30");
  }
});

test("bad JSON, oversized payloads and unknown APIs return JSON errors", async (t) => {
  const api = await serve(t, { ai: null });
  const malformed = await api.get("/api/ask", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: "{bad",
  });
  assert.equal(malformed.status, 400);
  assert.match(malformed.headers.get("content-type"), /application\/json/);
  assert.equal((await api.ask({ question: "a".repeat(20_000) })).status, 413);
  const missing = await api.get("/api/missing");
  assert.equal(missing.status, 404);
  assert.match(missing.headers.get("content-type"), /application\/json/);
});

test("CORS allows only explicitly configured separate frontend origins", async (t) => {
  const api = await serve(t, { ai: null, allowedOrigins: ["https://garden.example"] });
  const allowed = await api.get("/api/health", { headers: { Origin: "https://garden.example" } });
  assert.equal(allowed.headers.get("access-control-allow-origin"), "https://garden.example");
  const denied = await api.get("/api/health", { headers: { Origin: "https://other.example" } });
  assert.equal(denied.headers.get("access-control-allow-origin"), null);
});

test("production serves the interface and keeps unknown APIs out of the HTML fallback", async (t) => {
  const api = await serve(t, { ai: null, staticDirectory: fileURLToPath(new URL("./fixtures", import.meta.url)) });
  for (const route of ["/", "/garden"]) {
    const reply = await api.get(route);
    assert.equal(reply.status, 200);
    assert.match(await reply.text(), /HomeGrowAI server fixture/);
  }
  const missing = await api.get("/api/missing");
  assert.equal(missing.status, 404);
  assert.match(missing.headers.get("content-type"), /application\/json/);
});

test("the existing split deployment works without a newly configured origin allowlist", async (t) => {
  const api = await serve(t, { ai: null, allowedOrigins: [] });
  const reply = await api.get("/api/health", { headers: { Origin: "https://homegrowai-1.onrender.com" } });
  assert.equal(reply.headers.get("access-control-allow-origin"), "https://homegrowai-1.onrender.com");
});

test("a disconnected caller cancels the provider request", async (t) => {
  let providerStarted;
  let providerAborted;
  const started = new Promise((resolve) => { providerStarted = resolve; });
  const aborted = new Promise((resolve) => { providerAborted = resolve; });
  const api = await serve(t, { ai: { responses: { create: (_body, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => {
      providerAborted();
      reject(new Error("Canceled"));
    }, { once: true });
    providerStarted();
  }) } } });
  const controller = new AbortController();
  const request = api.get("/api/ask", { method: "POST", signal: controller.signal,
    headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: "Water basil?" }) });
  await started;
  controller.abort();
  await assert.rejects(request, { name: "AbortError" });
  await Promise.race([aborted, new Promise((_resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Provider was not canceled")), 2000);
    timeout.unref();
  })]);
});

test("bilingual questions request structured English and Telugu together", async (t) => {
  let request;
  const answers = { English: "  Water when the soil is dry.  ", Telugu: "  నేల పొడిగా ఉన్నప్పుడు నీరు పోయండి.  " };
  const api = await serve(t, { ai: { responses: { create: async (body) => {
    request = body;
    return { output_text: JSON.stringify(answers) };
  } } } });
  const reply = await api.ask({ question: "తులసికి నీరు ఎప్పుడు పోయాలి?", language: "Telugu", bilingual: true });
  assert.equal(reply.status, 200);
  const result = await reply.json();
  assert.deepEqual(result.answers, { English: answers.English.trim(), Telugu: answers.Telugu.trim() });
  assert.equal(result.answer, answers.Telugu.trim());
  assert.equal(request.text.format.type, "json_schema");
  assert.equal(request.text.format.strict, true);
  assert.deepEqual(request.text.format.schema.required, ["English", "Telugu"]);
  assert.match(request.instructions, /same advice/);
});

test("clear common gardening questions receive consistent bilingual first steps without a model call", async (t) => {
  let calls = 0;
  const api = await serve(t, { ai: { responses: { create: async () => { calls++; } } } });
  const reply = await api.ask({ question: "టమాటా మొక్క ఆకులు పసుపుగా మారితే ఏం తనిఖీ చేయాలి?", language: "Telugu", bilingual: true });
  assert.equal(reply.status, 200);
  const data = await reply.json();
  assert.match(data.answers.Telugu, /మట్టిని తాకి/);
  assert.match(data.answers.English, /Touch the soil/);
  assert.equal(data.answer, data.answers.Telugu);
  assert.equal(calls, 0);
});

test("bilingual option and incomplete provider translations are validated", async (t) => {
  let output;
  let calls = 0;
  const api = await serve(t, { ai: { responses: { create: async () => {
    calls++;
    return { output_text: output };
  } } } });
  for (const bilingual of ["true", null, 1]) {
    assert.equal((await api.ask({ question: "Water basil?", bilingual })).status, 400);
  }
  assert.equal(calls, 0);
  for (const value of ["not JSON", "null", JSON.stringify({ English: "Water basil." }),
    JSON.stringify({ English: " ", Telugu: "నీరు పోయండి." }),
    JSON.stringify({ English: "Water basil.", Telugu: "Neeru poyandi." })]) {
    output = value;
    const reply = await api.ask({ question: "Water basil?", bilingual: true });
    assert.equal(reply.status, 502);
    assert.equal((await reply.json()).code, "invalid_response");
  }
});

const recording = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0, 1, 2, 3]);
function pcmWav({ bits = 16, encoding = 1, nonzero = false, metadata = false } = {}) {
  const sampleBytes = bits / 8;
  const audio = Buffer.alloc(160 * sampleBytes, bits === 8 && encoding === 1 ? 128 : 0);
  if (nonzero) {
    if (encoding === 3 && bits === 32) audio.writeFloatLE(0.00001, 0);
    else if (encoding === 3 && bits === 64) audio.writeDoubleLE(0.00001, 0);
    else audio[0] += 1;
  }
  const format = Buffer.alloc(24);
  format.write("fmt "); format.writeUInt32LE(16, 4);
  format.writeUInt16LE(encoding, 8); format.writeUInt16LE(1, 10);
  format.writeUInt32LE(16000, 12); format.writeUInt32LE(16000 * sampleBytes, 16);
  format.writeUInt16LE(sampleBytes, 20); format.writeUInt16LE(bits, 22);
  const dataHeader = Buffer.alloc(8);
  dataHeader.write("data"); dataHeader.writeUInt32LE(audio.length, 4);
  const junk = metadata ? Buffer.from([74, 85, 78, 75, 3, 0, 0, 0, 1, 2, 3, 0]) : Buffer.alloc(0);
  const body = Buffer.concat([format, junk, dataHeader, audio]);
  const header = Buffer.alloc(12);
  header.write("RIFF"); header.writeUInt32LE(body.length + 4, 4); header.write("WAVE", 8);
  return Buffer.concat([header, body]);
}
const sendAudio = (api, { language = "Telugu", type = "audio/webm;codecs=opus", body = recording, signal } = {}) =>
  api.get(`/api/transcribe?language=${encodeURIComponent(language)}`, {
    method: "POST", headers: { "Content-Type": type }, body, signal,
  });

test("recorded Telugu uses transcription with an explicit te language and retains Telugu script", async (t) => {
  let request;
  const api = await serve(t, { ai: { audio: { transcriptions: { create: async (body, options) => {
    request = body;
    assert.ok(options.signal instanceof AbortSignal);
    assert.equal(body.file.name, "question.webm");
    assert.equal(body.file.type, "audio/webm");
    assert.deepEqual(Buffer.from(await body.file.arrayBuffer()), recording);
    return { text: "  తులసికి నీరు ఎప్పుడు పోయాలి?  ", segments: [{ no_speech_prob: 0.1, avg_logprob: -0.3 }] };
  } } } } });
  const reply = await sendAudio(api);
  assert.equal(reply.status, 200);
  assert.deepEqual(await reply.json(), { text: "తులసికి నీరు ఎప్పుడు పోయాలి?", language: "Telugu" });
  assert.equal(request.language, "te");
  assert.equal(request.model, "whisper-large-v3");
  assert.equal(request.temperature, 0);
  assert.equal(request.response_format, "verbose_json");
  assert.equal(request.prompt, undefined, "vocabulary prompts can hallucinate words from silence and must not prime the transcript");
});

test("English recording and supported mobile recorder formats reach the provider", async (t) => {
  const observed = [];
  const api = await serve(t, { ai: { audio: { transcriptions: { create: async (body) => {
    observed.push([body.file.name, body.file.type, body.language]);
    return { text: "How much sunlight does basil need?" };
  } } } } });
  for (const type of ["audio/mp4;codecs=mp4a.40.2", "audio/ogg;codecs=opus", "audio/wav", "audio/mpeg"]) {
    assert.equal((await sendAudio(api, { language: "English", type })).status, 200);
  }
  assert.deepEqual(observed, [
    ["question.mp4", "audio/mp4", "en"], ["question.ogg", "audio/ogg", "en"],
    ["question.wav", "audio/wav", "en"], ["question.mp3", "audio/mpeg", "en"],
  ]);
});

test("audio validation rejects bad MIME, empty recordings, invalid languages and oversized bodies", async (t) => {
  let calls = 0;
  const api = await serve(t, { ai: { audio: { transcriptions: { create: () => { calls++; } } } } });
  const unsupported = await sendAudio(api, { type: "application/json", body: "{}" });
  assert.equal(unsupported.status, 415);
  assert.equal((await unsupported.json()).code, "unsupported_audio");
  const empty = await sendAudio(api, { body: Buffer.alloc(0) });
  assert.equal(empty.status, 400);
  assert.equal((await empty.json()).code, "invalid_audio");
  assert.equal((await sendAudio(api, { language: "French" })).status, 400);
  const oversized = await sendAudio(api, { body: Buffer.alloc(8 * 1024 * 1024 + 1) });
  assert.equal(oversized.status, 413);
  assert.equal((await oversized.json()).code, "too_large");
  assert.equal(calls, 0);
});

test("transcription missing configuration is reported before contacting Groq", async (t) => {
  const api = await serve(t, { ai: null });
  const reply = await sendAudio(api);
  assert.equal(reply.status, 503);
  assert.equal((await reply.json()).code, "unavailable");
});

test("valid PCM silence is rejected before upstream inference, including unsigned and float WAV", async (t) => {
  let calls = 0;
  const api = await serve(t, { ai: { audio: { transcriptions: { create: async () => {
    calls++;
    return { text: "invented confident words", segments: [{ no_speech_prob: 0.01, avg_logprob: -0.08 }] };
  } } } } });
  for (const options of [{}, { bits: 8 }, { bits: 24 }, { bits: 32 },
    { bits: 32, encoding: 3 }, { bits: 64, encoding: 3 }, { metadata: true }]) {
    const reply = await sendAudio(api, { type: "audio/wav", body: pcmWav(options) });
    assert.equal(reply.status, 422, JSON.stringify(options));
    assert.equal((await reply.json()).code, "no_speech");
  }
  assert.equal(calls, 0, "no-speech metadata from the model cannot be the only silence protection");
});

test("very quiet PCM speech and unrecognized WAV encodings are not misclassified as digital silence", async (t) => {
  let calls = 0;
  const api = await serve(t, { ai: { audio: { transcriptions: { create: async () => {
    calls++;
    return { text: "మొక్కకు నీరు పోయాలి" };
  } } } } });
  for (const options of [{ nonzero: true }, { bits: 8, nonzero: true },
    { bits: 32, encoding: 3, nonzero: true }, { encoding: 6 }]) {
    const reply = await sendAudio(api, { type: "audio/wav", body: pcmWav(options) });
    assert.equal(reply.status, 200, JSON.stringify(options));
  }
  assert.equal(calls, 4);
});

test("stale RIFF total lengths do not bypass PCM silence checks", async (t) => {
  let calls = 0;
  const api = await serve(t, { ai: { audio: { transcriptions: { create: async () => {
    calls++;
    return { text: "మొక్కకు నీరు పోయాలి" };
  } } } } });
  const silent = pcmWav();
  silent.writeUInt32LE(silent.length - 12, 4);
  const rejected = await sendAudio(api, { type: "audio/wav", body: silent });
  assert.equal(rejected.status, 422);
  assert.equal((await rejected.json()).code, "no_speech");
  assert.equal(calls, 0);
  const audible = pcmWav({ nonzero: true });
  audible.writeUInt32LE(audible.length - 12, 4);
  assert.equal((await sendAudio(api, { type: "audio/wav", body: audible })).status, 200);
  assert.equal(calls, 1);
});

test("empty, silent and overly long transcripts are kept out of the question flow", async (t) => {
  let output;
  const api = await serve(t, { ai: { audio: { transcriptions: { create: async () => output } } } });
  for (const result of [{ text: " " }, { text: "invented from silence", segments: [{ no_speech_prob: 0.95, avg_logprob: -1.8 }] }]) {
    output = result;
    const reply = await sendAudio(api);
    assert.equal(reply.status, 422);
    assert.equal((await reply.json()).code, "no_speech");
  }
  output = { text: "a".repeat(2001) };
  const tooLong = await sendAudio(api);
  assert.equal(tooLong.status, 422);
  assert.equal((await tooLong.json()).code, "transcript_too_long");
});

test("uncertain or partly silent speech is retained for the user's review", async (t) => {
  let output;
  const api = await serve(t, { ai: { audio: { transcriptions: { create: async () => output } } } });
  for (const segments of [undefined, [null],
    [{ no_speech_prob: 0.9, avg_logprob: -0.4 }],
    [{ no_speech_prob: 0.95, avg_logprob: -1.8 }, { no_speech_prob: 0.1, avg_logprob: -0.2 }]]) {
    output = { text: "టమాటా ఆకులు పసుపు రంగులో ఉన్నాయి", segments };
    const reply = await sendAudio(api);
    assert.equal(reply.status, 200);
    assert.equal((await reply.json()).text, output.text);
  }
});

test("transcription provider errors are sanitized, including unreadable audio", async (t) => {
  for (const [status, name, expected, code] of [[400, "Error", 400, "invalid_audio"],
    [401, "Error", 503, "unavailable"], [429, "Error", 429, "rate_limit"],
    [500, "Error", 502, "unavailable"], [undefined, "APIConnectionTimeoutError", 504, "timeout"]]) {
    const api = await serve(t, { ai: { audio: { transcriptions: { create: async () => {
      throw Object.assign(new Error("PRIVATE_AUDIO_PROVIDER_DETAILS"), { status, name });
    } } } } });
    const reply = await sendAudio(api);
    assert.equal(reply.status, expected);
    const body = await reply.json();
    assert.equal(body.code, code);
    assert.doesNotMatch(JSON.stringify(body), /PRIVATE_AUDIO_PROVIDER_DETAILS/);
  }
});

test("canceling transcription aborts the in-flight provider request", async (t) => {
  let providerStarted;
  let providerAborted;
  const started = new Promise((resolve) => { providerStarted = resolve; });
  const aborted = new Promise((resolve) => { providerAborted = resolve; });
  const api = await serve(t, { ai: { audio: { transcriptions: { create: (_body, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => { providerAborted(); reject(new Error("Canceled")); }, { once: true });
    providerStarted();
  }) } } } });
  const controller = new AbortController();
  const pending = sendAudio(api, { signal: controller.signal });
  await started;
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  await Promise.race([aborted, new Promise((_resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Transcription was not canceled")), 2000);
    timeout.unref();
  })]);
});

test("uncertain isolated speech asks for clarification instead of accepting a guessed plant word", async (t) => {
  let output = { text: "ఇత్తనామో", segments: [{ no_speech_prob: 0.338, avg_logprob: -0.291 }] };
  const api = await serve(t, { ai: { audio: { transcriptions: { create: async () => output } } } });
  const unclear = await sendAudio(api, { language: "Telugu" });
  assert.equal(unclear.status, 422);
  assert.equal((await unclear.json()).code, "unclear_speech");
  output = { text: "మబ్బు", segments: [{ no_speech_prob: 0.038, avg_logprob: -0.108 }] };
  const clear = await sendAudio(api, { language: "Telugu" });
  assert.equal(clear.status, 200);
  assert.equal((await clear.json()).text, "మబ్బు");
});

test("unrecognized Telugu and very low confidence speech are not silently passed to the assistant", async (t) => {
  let output = { text: "unrelated guessed English", segments: [{ avg_logprob: -0.1 }] };
  const api = await serve(t, { ai: { audio: { transcriptions: { create: async () => output } } } });
  assert.equal((await sendAudio(api, { language: "Telugu" })).status, 422);
  output = { text: "మొక్కకు ఏం చేయాలి చెప్పండి", segments: [{ no_speech_prob: 0.2, avg_logprob: -1.3 }] };
  const weak = await sendAudio(api, { language: "Telugu" });
  assert.equal((await weak.json()).code, "unclear_speech");
});
