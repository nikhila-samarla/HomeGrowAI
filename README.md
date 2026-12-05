# HomeGrowAI

Home gardening guides, an English/Telugu AI assistant, and garden tracking. React/Vite provides the interface; Express calls Groq using a server-only API key. In production, Express serves both the built interface and `/api` from one address.

## Run locally

Use Node.js 24 and npm. From this application folder:

```powershell
npm ci
Copy-Item .env.example .env
```

Put a new Groq key in `.env`. Keep this file private; rotate any key that was shared publicly or in chat.

Start the API in one terminal:

```powershell
npm run server:dev
```

Start the interface in another terminal:

```powershell
npm run dev
```

Open the URL printed by Vite. Its `/api` proxy forwards requests to `http://127.0.0.1:3001`. For a different local API port, update the Vite proxy target as well.

To run the production build locally:

```powershell
npm run build
npm start
```

Open `http://localhost:3001`. `npm run preview` previews static files only; use `npm start` to test the complete app.

## Environment

| Variable | Purpose |
| --- | --- |
| `GROQ_API_KEY` | Required server secret. Never put it in a `VITE_` variable. |
| `GROQ_MODEL` | Optional; defaults to `openai/gpt-oss-120b`. |
| `PORT` | Optional server port; defaults to `3001`. Render supplies its own value. |
| `FRONTEND_ORIGINS` | Optional comma-separated browser origin allowlist. If unset, the public API permits cross-origin browser requests, preserving the existing split deployment. |
| `VITE_API_URL` | Optional API origin for a separately hosted interface, for example `https://your-api.onrender.com`. Set before building. Leave empty for the combined app. |

`GET /api/health` returns HTTP 200 when a key is configured, or 503 when it is missing. This checks configuration; it does not verify the key against Groq. Garden records are stored in this browser's local storage; they do not sync across devices.

## Telugu voice support

Every full application load or refresh opens the English welcome screen for project presentation, including saved links to an inner page. **Enter Project** opens the project description; **Start Using HomeGrowAI** opens the gardening assistant with the saved language preference (Telugu for a new user). Back/Forward navigation works between pages after entry. The welcome screen and project description are also available from More. Choose **తెలుగు** or **English** in the assistant header, then tap the large microphone once. Say a complete question and include the plant name. Select **Finished speaking / Stop**; the app displays and reads the recognized question so it can be checked before confirmation. Correct it or record again if needed, then confirm it. Unclear short recordings return a clear request to say the full question again instead of silently accepting a guess. Telugu is displayed first; the English explanation remains available in an expandable section. Each explanation has its own listening button.

The four main navigation choices are Ask, My Garden, Tips and More. Garden tracking, guides, games and information pages use the selected language. The language preference is stored on this device. Recording is cancelled when the page is hidden or the user changes sections. Microphone tracks are stopped immediately at Stop; final encoder events have a five-second limit. Near-digital silence is checked before transcription when the recording can be decoded, with a separate PCM WAV check on the server. Unsupported decoding does not discard legitimate audio.

Recording uses `MediaRecorder` and microphone permission over HTTPS (localhost is allowed). At Stop or the 60-second limit, the browser sends a recording of up to 8 MiB to `POST /api/transcribe?language=English|Telugu`. The server uses Groq's multilingual `whisper-large-v3` transcription model with an explicit `en` or `te` language hint, preserving Telugu script rather than translating it into English. This avoids dependence on the browser's Telugu speech recognition service. Cancel while recording discards the audio; after uploading begins, Cancel stops the pending request. This app keeps audio in memory only and does not save it to disk. Audio is sent to Groq for transcription. See [Groq's speech-to-text documentation](https://console.groq.com/docs/speech-to-text).

Both the frontend and backend must be deployed for the new voice and bilingual features. The existing split deployment needs `VITE_API_URL=https://homegrowai.onrender.com` on the Static Site before building it. On the API service, `FRONTEND_ORIGINS=https://homegrowai-1.onrender.com` is a recommended optional browser-origin allowlist; it is not required for the existing public API to accept cross-origin requests. The key remains on the API service only.

Read-aloud first uses a Telugu voice exposed by the browser/device. When one is missing, the app uses a vendored eSpeak NG synthetic backup voice, so a separate installed Telugu voice or speech API key is not required. The backup engine and voice data download approximately 3.33 MB on first use; subsequent loading can reuse the browser cache. The backup voice is less natural than a device voice, but speech is generated locally after the assets load, without sending answer text to another speech service. The app unlocks playback on the user's microphone or listening tap so Android's audio permission rules can be respected. The vendored files retain their license and source information under `public/vendor/espeak-ng`. Voice input still needs internet access for Groq transcription and does not need `SpeechRecognition`. See [available synthesis voices](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/getVoices) and [microphone requirements](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).

Clear common questions about yellow leaves, generic watering, sowing seeds in containers and care after repotting use written bilingual first-check guidance supported by university extension sources. Specialized or ambiguous questions continue to the configured Groq answer model; the built-in guides do not diagnose a disease or prescribe chemical doses.

## Validation and rollout limits

Run `npm test`, `npm run lint` and `npm run build`. Automated regression checks cover API input validation, provider errors, timeouts, cancellation, recording finalization, silence checks and garden persistence. Responsive browser checks covered all 11 routes at 320, 360, 390 and 1280 pixels, plus English mode. A virtual microphone exercised the real MediaRecorder → upload → Groq → editable transcript → bilingual answer path without recording a physical microphone.

The small public Telugu sample set produced exact expected transcripts for four of five spoken clips, after ignoring spacing and punctuation. The remaining uncertain short clip is now rejected with HTTP 422 and `unclear_speech`, asking the user for a full question rather than accepting the wrong word. Silence is rejected separately. This is safe recovery for that case, not a claim of 100% recognition or general village accuracy. The transcript confirmation step is required.

This is not a completed field trial. A pilot on actual Android phones with villagers, local accents, outdoor noise and weak mobile data is still needed. Both the preferred device voice and the eSpeak NG backup should be checked on those phones for audibility and comprehension. AI gardening advice and Telugu wording also need human review before a broad rollout. These notes describe the updated code; they do not establish that the public Render site has been updated. Both services must be deployed and checked on the public URL before calling those changes live.

## Deploy on Render

A free Render API service can sleep after inactivity. Its first request may take about a minute while it starts; the app allows up to 90 seconds and keeps Cancel available. See [Render free-service startup behavior](https://render.com/docs/free#spinning-down-on-idle).

The existing deployment has a Static Site at `https://homegrowai-1.onrender.com` and a separate API at `https://homegrowai.onrender.com`. To keep these services, set the Static Site's `VITE_API_URL=https://homegrowai.onrender.com` before rebuilding. Setting the API's optional `FRONTEND_ORIGINS=https://homegrowai-1.onrender.com` allowlist is recommended. Deploy the updated code to both services. The combined Web Service option below is an alternative.

The supplied dashboard link points to a Static Site. A Static Site serves the interface and cannot run `server.mjs`. Deploy the complete app as a **Web Service**, which can serve the interface and call Groq from Express. See [Render's Express deployment guide](https://render.com/docs/deploy-node-express-app) and [Static Sites documentation](https://render.com/docs/static-sites).

Use the included `render.yaml` as a Blueprint, or create a Web Service manually with:

| Setting | Value |
| --- | --- |
| Runtime | Node |
| Root directory | The folder containing this `package.json` (for example `HomeGrowAI_To_Send` if the repository includes its parent) |
| Build command | `npm ci && npm run build` |
| Start command | `npm start` |
| Health check path | `/api/health` |
| Environment | `GROQ_API_KEY` with a new key, `NODE_VERSION=24.21.0` |

For the Blueprint, put `render.yaml` at the repository root alongside `package.json`. If the repository contains the application in a subfolder, move the Blueprint to the repository root and set the service's `rootDir` to that subfolder. The Blueprint uses the free plan and asks for the key during initial setup; set future key rotations in the service's Environment settings. See [Blueprint settings](https://render.com/docs/blueprint-spec).

Leave `VITE_API_URL` unset for this combined service. After deployment, open the public `.onrender.com` URL and check `/api/health`, then submit a gardening question. A successful health check alone does not prove that the Groq key is valid.

If retaining the existing Static Site, deploy an API Web Service separately, set the Static Site's `VITE_API_URL` to that service's origin and rebuild it, and optionally restrict the API's `FRONTEND_ORIGINS` to the Static Site's public origin. Store `GROQ_API_KEY` only on the API service.
