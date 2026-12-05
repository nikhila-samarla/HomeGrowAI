import { useCallback, useEffect, useRef, useState } from "react";
import Home from "./Home";
import ProjectWelcome from "./ProjectWelcome";
import ProjectOverview from "./ProjectOverview";
import About from "./About";
import TraditionalGardening from "./TraditionalGardening";
import MyGarden from "./MyGarden";
import College from "./College";
import MiniGame from "./MiniGame";
import MicroGardening from "./MicroGardening";
import { askGardening, transcribeGardening } from "./assistant-client";
import { createVoiceRecorder } from "./voice-recorder";
import { inspectRecordingSignal } from "./audio-signal";
import { speakText } from "./speech-output";
import { unlockOfflineSpeech, disposeOfflineSpeech } from "./offline-speech";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "";
const pageNames = ["intro", "project", "assistant", "mygarden", "learn", "traditional", "micro", "progress", "games", "home", "about", "college", "contact"];
function pageFromLocation() {
  const page = window.location.hash.slice(1);
  return pageNames.includes(page) ? page : "intro";
}
function initialLanguage() {
  try { return localStorage.getItem("homegrowai-language") === "English" ? "English" : "Telugu"; }
  catch { return "Telugu"; }
}
const messages = {
  English: {
    empty: "Please enter a gardening question.",
    long: "Please keep your question within 2,000 characters.",
    loading: "Getting gardening advice…",
    firstRequestWait: "The first request may take about a minute while the service starts. Please wait; you can cancel at any time.",
    network: "Unable to reach the AI service. Check your connection and try again.",
    timeout: "The AI service took too long to reply. Please try again.",
    invalid_response: "The AI service returned an unreadable answer. Please try again.",
    unavailable: "The AI service is unavailable. Please try again later.",
    invalid_question: "Please check your question and try again.",
    rate_limit: "Too many questions at once. Please wait a moment and try again.",
    permission: "Please allow microphone access in your browser to ask by voice.",
    noSpeech: "No speech was detected. Please retry and speak clearly near the microphone.",
    voiceNetwork: "Voice recognition could not connect. Check your connection, then retry or type your question.",
    voiceUnavailable: "Voice recognition could not start for this language. Please retry or type your question.",
    microphoneUnavailable: "No usable microphone was found. Connect a microphone, check that another app is not using it, then retry or type your question.",
    activated: "Voice mode activated",
    microphone: "Waiting for microphone permission…",
    finishing: "Finishing your question…",
    cancel: "Cancel voice mode",
    close: "Close",
    retry: "Try voice again",
    speechUnavailable: "Read aloud is unavailable in this browser. You can still read the answer below.",
    teluguUnavailable: "A Telugu speech voice is unavailable on this browser or device. The Telugu answer is still available as text. Enable a Telugu voice in your device's speech settings to hear it aloud.",
    speechLoading: "Loading the Telugu speech voice…",
    speechFailed: "The answer could not be read aloud. You can still read the text below.",
    chooseLanguage: "Choose the language you will speak",
    ready: "Choose English or Telugu, then start recording. Your answer will be explained in both languages.",
    start: "Start recording",
    listening: "Recording… Speak your question, then select Stop recording. Maximum 60 seconds.",
    stop: "Stop recording",
    transcribing: "Recognizing your question…",
    review: "Check your recognized question. You can correct it before asking.",
    recognizedQuestion: "Recognized question",
    submitVoice: "Ask in English and Telugu",
    recordAgain: "Record again",
    audioNotice: "Stopping or reaching 60 seconds sends your recording to our speech service. Cancel while recording discards it. This app does not save the audio.",
    transcript: "Your recognized question will appear after you stop recording.",
    unsupported: "Audio recording is unavailable. Use Chrome, Edge, Firefox or Safari over HTTPS with microphone access, or type your question.",
    no_speech: "No clear speech was recognized. Please record again and speak closer to the microphone.",
    unclear_speech: "I could not understand that clearly. Please say a complete question with the plant name, then try again.",
    unsupported_audio: "This recording format is not supported. Please try another browser or type your question.",
    audio_too_large: "The recording is too large. Record a shorter question and try again.",
    recording_failed: "The recording stopped unexpectedly. Please try again or type your question.",
    invalid_audio: "The audio could not be recognized. Please record your question again.",
    transcript_too_long: "The recognized question is too long. Please record a shorter question.",
    invalid_language: "Please choose English or Telugu before recording.",
    update_required: "Voice search is not ready on this site. Please try again later or type your question.",
  },
  Telugu: {
    empty: "దయచేసి తోటకు సంబంధించిన ప్రశ్నను నమోదు చేయండి.",
    long: "దయచేసి మీ ప్రశ్నను 2,000 అక్షరాలలోపు ఉంచండి.",
    loading: "తోటపని సలహా కోసం వేచి ఉండండి…",
    firstRequestWait: "మొదటిసారి సేవ ప్రారంభమవడానికి సుమారు ఒక నిమిషం పట్టవచ్చు. దయచేసి వేచి ఉండండి; కావాలంటే రద్దు చేయవచ్చు.",
    network: "AI సేవను చేరుకోలేకపోయాము. ఇంటర్నెట్ కనెక్షన్‌ను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.",
    timeout: "సమాధానం రావడానికి ఎక్కువ సమయం పట్టింది. దయచేసి మళ్లీ ప్రయత్నించండి.",
    invalid_response: "సమాధానాన్ని చదవలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.",
    unavailable: "AI సేవ ప్రస్తుతం అందుబాటులో లేదు. కొంత సమయం తర్వాత మళ్లీ ప్రయత్నించండి.",
    invalid_question: "దయచేసి మీ ప్రశ్నను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.",
    rate_limit: "ఒకేసారి చాలా ప్రశ్నలు వచ్చాయి. కొద్దిసేపు వేచి మళ్లీ ప్రయత్నించండి.",
    permission: "వాయిస్ ద్వారా అడగడానికి మీ బ్రౌజర్‌లో మైక్రోఫోన్ అనుమతి ఇవ్వండి.",
    noSpeech: "మీ మాటలు వినిపించలేదు. మైక్రోఫోన్ దగ్గర స్పష్టంగా మాట్లాడి మళ్లీ ప్రయత్నించండి.",
    voiceNetwork: "వాయిస్ గుర్తింపు సేవకు కనెక్ట్ కాలేకపోయాము. ఇంటర్నెట్‌ను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి లేదా ప్రశ్నను టైప్ చేయండి.",
    voiceUnavailable: "ఈ భాషలో వాయిస్ గుర్తింపును ప్రారంభించలేకపోయాము. మళ్లీ ప్రయత్నించండి లేదా ప్రశ్నను టైప్ చేయండి.",
    microphoneUnavailable: "మైక్రోఫోన్ అందుబాటులో లేదు. మైక్రోఫోన్‌ను కనెక్ట్ చేసి, వేరే యాప్ దానిని ఉపయోగించడం లేదని తనిఖీ చేయండి లేదా ప్రశ్నను టైప్ చేయండి.",
    activated: "వాయిస్ మోడ్ ప్రారంభమైంది",
    microphone: "మైక్రోఫోన్ అనుమతి కోసం వేచి ఉన్నాము…",
    finishing: "మీ ప్రశ్నను పూర్తి చేస్తున్నాము…",
    cancel: "వాయిస్ మోడ్ రద్దు చేయండి",
    close: "మూసివేయండి",
    retry: "మళ్లీ మాట్లాడండి",
    speechUnavailable: "ఈ బ్రౌజర్‌లో సమాధానాన్ని చదివి వినిపించడం అందుబాటులో లేదు. కింద ఉన్న సమాధానాన్ని చదవవచ్చు.",
    teluguUnavailable: "ఈ బ్రౌజర్ లేదా పరికరంలో తెలుగు వాయిస్ అందుబాటులో లేదు. తెలుగు సమాధానాన్ని చదవవచ్చు. వినడానికి మీ పరికరంలోని స్పీచ్ సెట్టింగ్‌లలో తెలుగు వాయిస్‌ను ప్రారంభించండి.",
    speechLoading: "తెలుగు వాయిస్ కోసం వేచి ఉన్నాము…",
    speechFailed: "సమాధానాన్ని చదివి వినిపించలేకపోయాము. కింద ఉన్న సమాధానాన్ని చదవవచ్చు.",
    chooseLanguage: "మీరు మాట్లాడే భాషను ఎంచుకోండి",
    ready: "ఇంగ్లీష్ లేదా తెలుగు ఎంచుకుని రికార్డింగ్ ప్రారంభించండి. సమాధానం రెండు భాషల్లో వస్తుంది.",
    start: "రికార్డింగ్ ప్రారంభించండి",
    listening: "రికార్డ్ అవుతోంది… మీ ప్రశ్న మాట్లాడి రికార్డింగ్ ఆపండి. గరిష్ఠ సమయం 60 సెకన్లు.",
    stop: "రికార్డింగ్ ఆపండి",
    transcribing: "మీ మాటలను గుర్తిస్తున్నాము…",
    review: "గుర్తించిన ప్రశ్నను తనిఖీ చేయండి. అడిగే ముందు సరిచేయవచ్చు.",
    recognizedQuestion: "గుర్తించిన ప్రశ్న",
    submitVoice: "తెలుగు, ఇంగ్లీష్‌లో అడగండి",
    recordAgain: "మళ్లీ రికార్డ్ చేయండి",
    audioNotice: "రికార్డింగ్ ఆపినప్పుడు లేదా 60 సెకన్ల తర్వాత ఆడియో గుర్తింపు సేవకు పంపబడుతుంది. రికార్డ్ చేస్తున్నప్పుడే రద్దు చేస్తే ఆడియో పంపబడదు. ఈ యాప్ ఆడియోను సేవ్ చేయదు.",
    transcript: "రికార్డింగ్ ఆపిన తర్వాత గుర్తించిన ప్రశ్న ఇక్కడ కనిపిస్తుంది.",
    unsupported: "ఆడియో రికార్డింగ్ అందుబాటులో లేదు. మైక్రోఫోన్ అనుమతితో HTTPSలో Chrome, Edge, Firefox లేదా Safari ఉపయోగించండి లేదా ప్రశ్నను టైప్ చేయండి.",
    no_speech: "స్పష్టమైన మాటలు గుర్తించలేదు. మైక్రోఫోన్ దగ్గర మాట్లాడి మళ్లీ రికార్డ్ చేయండి.",
    unclear_speech: "మీ మాట స్పష్టంగా అర్థం కాలేదు. మొక్క పేరుతో ఒక పూర్తి ప్రశ్నగా మళ్లీ చెప్పండి.",
    unsupported_audio: "ఈ ఆడియో ఫార్మాట్‌కు మద్దతు లేదు. వేరే బ్రౌజర్ ప్రయత్నించండి లేదా ప్రశ్నను టైప్ చేయండి.",
    audio_too_large: "రికార్డింగ్ చాలా పెద్దది. చిన్న ప్రశ్నను రికార్డ్ చేసి మళ్లీ ప్రయత్నించండి.",
    recording_failed: "రికార్డింగ్ అనుకోకుండా ఆగిపోయింది. మళ్లీ ప్రయత్నించండి లేదా ప్రశ్నను టైప్ చేయండి.",
    invalid_audio: "ఆడియోలోని మాటలను గుర్తించలేకపోయాము. ప్రశ్నను మళ్లీ రికార్డ్ చేయండి.",
    transcript_too_long: "గుర్తించిన ప్రశ్న చాలా పొడవుగా ఉంది. చిన్న ప్రశ్నను రికార్డ్ చేయండి.",
    invalid_language: "రికార్డింగ్‌కు ముందు తెలుగు లేదా ఇంగ్లీష్ ఎంచుకోండి.",
    update_required: "ఈ సైట్‌లో వాయిస్ శోధన సిద్ధంగా లేదు. తర్వాత ప్రయత్నించండి లేదా ప్రశ్నను టైప్ చేయండి.",
  },
};

function VoiceLanguageOptions({ language, onChange, disabled = false }) {
  return (
    <fieldset className="voice-language-options" disabled={disabled}>
      <legend>{messages[language].chooseLanguage}</legend>
      <div>
        {[["English", "English"], ["Telugu", "తెలుగు"]].map(([value, label]) => (
          <label key={value} className={language === value ? "selected" : ""}>
            <input type="radio" name="voice-language" value={value} checked={language === value}
              onChange={() => onChange(value)} />
            <span lang={value === "Telugu" ? "te" : "en"}>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function App() {
  const [currentPage, setCurrentPage] = useState("intro");
  const [menuOpen, setMenuOpen] = useState(false);
  const [language, setLanguage] = useState(initialLanguage);
  const [typingOpen, setTypingOpen] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [meterRunning, setMeterRunning] = useState(false);
  const [heardAudio, setHeardAudio] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState("");
  const [question, setQuestion] = useState("");
  const [answers, setAnswers] = useState(null);
  const [answeredQuestion, setAnsweredQuestion] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [voiceMode, setVoiceMode] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const [transcript, setTranscript] = useState("");
  const [speechState, setSpeechState] = useState("");
  const [speechNotice, setSpeechNotice] = useState("");
  const [speechLanguage, setSpeechLanguage] = useState("");
  const requestRef = useRef(null);
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const recordingPlaybackRef = useRef(null);
  const speechRef = useRef(null);
  const voiceActiveRef = useRef(false);
  const sessionRef = useRef(0);
  const voiceButtonRef = useRef(null);
  const voiceDialogRef = useRef(null);
  const wasVoiceOpenRef = useRef(false);
  const text = messages[language];
  const isPresentation = currentPage === "intro" || currentPage === "project";

  const cancelWork = useCallback((resetState = true) => {
    sessionRef.current += 1;
    requestRef.current?.abort();
    requestRef.current = null;
    speechRef.current?.abort();
    speechRef.current = null;
    const recorder = recorderRef.current;
    recorderRef.current = null;
    streamRef.current = null;
    voiceActiveRef.current = false;
    recorder?.cancel();
    recordingPlaybackRef.current?.pause();
    try { window.speechSynthesis?.cancel(); } catch { /* Text remains available. */ }
    if (resetState) {
      setLoading(false);
      setVoiceMode("");
      setSpeechState("");
      setSpeechLanguage("");
      setRecordedUrl("");
      setAudioLevel(0);
      setMeterRunning(false);
    }
  }, []);

  useEffect(() => () => { cancelWork(false); disposeOfflineSpeech(); }, [cancelWork]);

  useEffect(() => {
    // A restored or bookmarked inner-page URL must still start at Enter Project.
    // Replacing this entry preserves normal Back/Forward navigation after entry.
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  }, []);

  useEffect(() => {
    document.documentElement.lang = isPresentation ? "en" : language === "Telugu" ? "te" : "en";
    document.title = currentPage === "intro" ? "HomeGrowAI · Grow Green, Live Green"
      : currentPage === "project" ? "HomeGrowAI · Project Description"
      : language === "Telugu" ? "HomeGrowAI · మీ తోటకు సాయం" : "HomeGrowAI · Ask about your plants";
  }, [language, currentPage, isPresentation]);

  useEffect(() => {
    const networkChanged = () => setOnline(navigator.onLine);
    const backgrounded = () => { if (document.hidden) cancelWork(); };
    window.addEventListener("online", networkChanged);
    window.addEventListener("offline", networkChanged);
    document.addEventListener("visibilitychange", backgrounded);
    return () => {
      window.removeEventListener("online", networkChanged);
      window.removeEventListener("offline", networkChanged);
      document.removeEventListener("visibilitychange", backgrounded);
    };
  }, [cancelWork]);

  useEffect(() => {
    const historyChanged = () => {
      const page = pageFromLocation();
      if (page !== currentPage) { cancelWork(); setCurrentPage(page); setMenuOpen(false); }
    };
    window.addEventListener("popstate", historyChanged);
    window.addEventListener("hashchange", historyChanged);
    return () => {
      window.removeEventListener("popstate", historyChanged);
      window.removeEventListener("hashchange", historyChanged);
    };
  }, [currentPage, cancelWork]);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.getElementById("page-content")?.focus({ preventScroll: true });
  }, [currentPage]);

  useEffect(() => () => { if (recordedUrl) URL.revokeObjectURL(recordedUrl); }, [recordedUrl]);

  useEffect(() => {
    if (voiceMode !== "recording") return;
    const started = Date.now();
    let context;
    let analyser;
    let data;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext && streamRef.current) {
        context = new AudioContext();
        analyser = context.createAnalyser();
        analyser.fftSize = 256;
        data = new Uint8Array(analyser.fftSize);
        context.createMediaStreamSource(streamRef.current).connect(analyser);
        void context.resume().catch(() => {});
      }
    } catch { /* Recording can continue without a sound meter. */ }
    const timer = setInterval(() => {
      setRecordingSeconds(Math.min(60, Math.floor((Date.now() - started) / 1000)));
      setMeterRunning(Boolean(analyser && context?.state === "running"));
      if (analyser && context?.state === "running") {
        analyser.getByteTimeDomainData(data);
        const mean = data.reduce((sum, sample) => sum + ((sample - 128) / 128) ** 2, 0) / data.length;
        setAudioLevel(Math.min(1, Math.sqrt(mean) * 5));
        if (Math.sqrt(mean) > 0.0015) setHeardAudio(true);
      }
    }, 150);
    return () => { clearInterval(timer); void context?.close().catch(() => {}); };
  }, [voiceMode]);

  const voiceOpen = Boolean(voiceMode);
  useEffect(() => {
    if (voiceOpen) voiceDialogRef.current?.focus();
    else if (wasVoiceOpenRef.current) voiceButtonRef.current?.focus();
    wasVoiceOpenRef.current = voiceOpen;
  }, [voiceOpen]);

  const stopSpeaking = () => {
    speechRef.current?.abort();
    speechRef.current = null;
    try { window.speechSynthesis?.cancel(); } catch { /* Text remains available. */ }
    setSpeechState("");
    setSpeechNotice("");
    setSpeechLanguage("");
  };

  const speakAnswer = async (value, selectedLanguage, session) => {
    stopSpeaking();
    recordingPlaybackRef.current?.pause();
    const controller = new AbortController();
    speechRef.current = controller;
    setSpeechLanguage(selectedLanguage);
    const current = () => speechRef.current === controller && !controller.signal.aborted && session === sessionRef.current;
    try {
      await speakText(value, selectedLanguage, {
        signal: controller.signal,
        onLoading: (engine) => {
          if (!current()) return;
          setSpeechState("loading");
          setSpeechNotice(engine === "backup"
            ? (selectedLanguage === "Telugu" ? "తెలుగు వాయిస్ సిద్ధం చేస్తున్నాం. మొదటిసారి కొద్దిసేపు పట్టవచ్చు." : "Preparing the backup voice. The first use may take a moment.")
            : (selectedLanguage === "Telugu" ? "సమాధానం వినిపించడానికి సిద్ధం చేస్తున్నాం…" : "Preparing to read the answer…"));
        },
        onStart: () => { if (current()) { setSpeechState("speaking"); setSpeechNotice(""); } },
      });
      if (current()) { speechRef.current = null; setSpeechState(""); setSpeechNotice(""); }
    } catch {
      if (current()) {
        speechRef.current = null;
        setSpeechState("");
        setSpeechNotice(messages[selectedLanguage].speechFailed);
      }
    }
  };
  const handleAsk = async (value = question, readAloud = false) => {
    if (requestRef.current || voiceActiveRef.current) return;
    if (!navigator.onLine) { setError(language === "Telugu" ? "ఇంటర్నెట్ లేదు. కనెక్షన్ వచ్చాక మళ్లీ అడగండి." : "You are offline. Reconnect and try again."); return; }
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 2000) {
      setError(!trimmed ? text.empty : text.long);
      return;
    }
    stopSpeaking();
    const controller = new AbortController();
    requestRef.current = controller;
    const session = sessionRef.current;
    const selectedLanguage = language;
    setQuestion(trimmed);
    setAnswers(null);
    setError("");
    setSpeechNotice("");
    setLoading(true);
    try {
      const result = await askGardening({ question: trimmed, language: selectedLanguage, bilingual: true, apiUrl: API_URL, signal: controller.signal });
      if (controller.signal.aborted || session !== sessionRef.current) return;
      setAnswers(result);
      setAnsweredQuestion(trimmed);
      if (readAloud) void speakAnswer(result[selectedLanguage], selectedLanguage, session);
    } catch (requestError) {
      if (!controller.signal.aborted && session === sessionRef.current) {
        setError(messages[selectedLanguage][requestError.code] || messages[selectedLanguage].unavailable);
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setLoading(false);
      }
    }
  };

  const cancelVoice = () => {
    cancelWork();
    setVoiceError("");
    voiceButtonRef.current?.focus();
  };

  const chooseLanguage = (nextLanguage, keepVoiceOpen = false) => {
    if (!["English", "Telugu"].includes(nextLanguage) || nextLanguage === language) return;
    cancelWork();
    setLanguage(nextLanguage);
    try { localStorage.setItem("homegrowai-language", nextLanguage); } catch { /* Preference is optional. */ }
    setError("");
    setVoiceError("");
    setTranscript("");
    setSpeechNotice("");
    if (keepVoiceOpen) setVoiceMode("ready");
  };

  const failVoice = (failure, session) => {
    if (session !== sessionRef.current) return;
    cancelWork();
    const code = ["NotAllowedError", "SecurityError"].includes(failure.name) ? "permission"
      : ["NotFoundError", "NotReadableError"].includes(failure.name) ? "microphoneUnavailable"
      : failure.code || "recording_failed";
    const message = text[code] || text.recording_failed;
    setVoiceError(message);
    setVoiceMode("error");
    void speakAnswer(message, language, sessionRef.current);
  };

  const openVoice = () => {
    if (requestRef.current || voiceActiveRef.current) return;
    void startVoice();
  };

  const startVoice = async () => {
    if (requestRef.current || voiceActiveRef.current) return;
    if (!navigator.onLine) { setError(language === "Telugu" ? "ఇంటర్నెట్ లేదు. కనెక్షన్ వచ్చాక మళ్లీ మాట్లాడండి." : "Reconnect to the internet before asking by voice."); return; }
    stopSpeaking();
    unlockOfflineSpeech();
    recordingPlaybackRef.current?.pause();
    voiceActiveRef.current = true;
    const session = ++sessionRef.current;
    setVoiceError("");
    setTranscript("");
    setRecordedUrl("");
    setAudioLevel(0);
    setMeterRunning(false);
    setHeardAudio(false);
    setRecordingSeconds(0);
    setVoiceMode("permission");
    if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) {
      failVoice({ code: "unsupported" }, session);
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (!voiceActiveRef.current || session !== sessionRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const recorder = createVoiceRecorder({
        stream,
        Recorder: window.MediaRecorder,
        onAutoStop: () => { void stopVoice(session); },
        onRecordingError: (failure) => failVoice(failure, session),
      });
      streamRef.current = stream;
      recorderRef.current = recorder;
      recorder.start();
      if (session === sessionRef.current && recorderRef.current === recorder) setVoiceMode("recording");
    } catch (failure) {
      stream?.getTracks().forEach((track) => track.stop());
      failVoice(failure, session);
    }
  };

  const stopVoice = async (session = sessionRef.current) => {
    const recorder = recorderRef.current;
    if (!recorder || session !== sessionRef.current || requestRef.current) return;
    setVoiceMode("transcribing");
    const controller = new AbortController();
    requestRef.current = controller;
    try {
      const audio = await recorder.stop();
      if (session !== sessionRef.current || controller.signal.aborted) return;
      recorderRef.current = null;
      streamRef.current = null;
      const signalQuality = await inspectRecordingSignal(audio, { signal: controller.signal });
      if (session !== sessionRef.current || controller.signal.aborted) return;
      if (signalQuality?.silent) { failVoice({ code: "no_speech" }, session); return; }
      setRecordedUrl(URL.createObjectURL(audio));
      const recognized = await transcribeGardening({ audio, language, apiUrl: API_URL, signal: controller.signal });
      if (session !== sessionRef.current || controller.signal.aborted) return;
      setTranscript(recognized);
      setQuestion(recognized);
      voiceActiveRef.current = false;
      setVoiceMode("review");
      void speakAnswer(recognized, language, session);
    } catch (failure) {
      if (!controller.signal.aborted && session === sessionRef.current) failVoice(failure, session);
    } finally {
      if (requestRef.current === controller) requestRef.current = null;
    }
  };

  const submitVoice = () => {
    if (!transcript.trim()) {
      setVoiceError(text.empty);
      return;
    }
    const recognized = transcript.trim();
    cancelVoice();
    void handleAsk(recognized, true);
  };
  const navigate = (page) => {
    cancelWork();
    setError("");
    setSpeechNotice("");
    setCurrentPage(page);
    window.history.pushState({}, "", `#${page}`);
    setMenuOpen(false);
  };

  const revealTyping = (example) => {
    if (typeof example === "string") setQuestion(example);
    setTypingOpen(true);
    requestAnimationFrame(() => {
      const input = document.getElementById("gardening-question");
      input?.focus();
      input?.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  };

  const te = language === "Telugu";
  const say = (telugu, english) => te ? telugu : english;
  const morePages = [["intro", "🌱", "ప్రాజెక్టు మొదటి పేజీ", "Project welcome"], ["project", "📋", "ప్రాజెక్టు వివరణ", "Project description"], ["home", "❔", "ఎలా వాడాలి", "How to use"], ["progress", "📊", "తోట ఎదుగుదల", "Garden progress"], ["games", "🎲", "నేర్చుకునే ఆటలు", "Learning games"], ["about", "🌱", "ఈ సేవ గురించి", "About this service"], ["college", "🏫", "మా కళాశాల", "Our college"], ["contact", "✉️", "సంప్రదించండి", "Contact"]];
  const voiceTitle = voiceMode === "recording" ? say("ఇప్పుడు మాట్లాడండి", "Speak now")
    : voiceMode === "permission" ? say("మైకు అనుమతి ఇవ్వండి", "Allow your microphone")
    : voiceMode === "transcribing" ? say("మీ మాటను అర్థం చేసుకుంటున్నాం", "Understanding your question")
    : voiceMode === "review" ? say("మీ ప్రశ్న ఇదేనా?", "Is this your question?")
    : voiceMode === "error" ? say("మళ్లీ ప్రయత్నిద్దాం", "Let's try again") : say("మాట్లాడి అడగండి", "Ask by voice");

  return (
    <div className={isPresentation ? "app presentation" : "app"} lang={isPresentation ? "en" : te ? "te" : "en"}>
      <div inert={voiceOpen || undefined}>
        <a className="skip-link" href="#page-content" onClick={(event) => { event.preventDefault(); document.getElementById("page-content")?.focus(); }}>{isPresentation ? "Skip to content" : say("విషయానికి వెళ్లండి", "Skip to content")}</a>
        {!isPresentation && <><header className="app-header">
          <button className="brand" onClick={() => navigate("assistant")} aria-label={say("HomeGrowAI — ప్రశ్న అడగండి", "HomeGrowAI — ask a question")}><span aria-hidden="true">🌱</span><span>HomeGrowAI<small>{say("మీ తోటకు మీ భాషలో సాయం", "Plant help in your language")}</small></span></button>
          <div className="header-languages" role="group" aria-label={say("భాష ఎంచుకోండి", "Choose language")}>
            <button lang="te" aria-pressed={te} onClick={() => chooseLanguage("Telugu")}>తెలుగు</button>
            <button lang="en" aria-pressed={!te} onClick={() => chooseLanguage("English")}>English</button>
          </div>
        </header>
        <nav className="main-navigation" aria-label={say("ప్రధాన విభాగాలు", "Main navigation")}>
          {[["assistant", "🎤", "అడగండి", "Ask"], ["mygarden", "🪴", "నా తోట", "My garden"], ["learn", "📖", "చిట్కాలు", "Tips"]].map(([page, icon, telugu, english]) => <button key={page} aria-current={currentPage === page ? "page" : undefined} onClick={() => navigate(page)}><span aria-hidden="true">{icon}</span>{say(telugu, english)}</button>)}
          <button aria-expanded={menuOpen} aria-controls="more-navigation" onClick={() => setMenuOpen(!menuOpen)}><span aria-hidden="true">☰</span>{say("ఇంకా", "More")}</button>
        </nav>
        {menuOpen && <nav className="more-navigation" id="more-navigation" aria-label={say("మరిన్ని విభాగాలు", "More sections")}>
          {morePages.map(([page, icon, telugu, english]) => <button key={page} onClick={() => navigate(page)}><span aria-hidden="true">{icon}</span>{say(telugu, english)}</button>)}
          <button className="close-menu" onClick={() => setMenuOpen(false)}>{say("మూసివేయండి", "Close menu")}</button>
        </nav>}
        {!online && <p className="offline-banner" role="status">{say("ఇంటర్నెట్ లేదు. కనెక్షన్ వచ్చాక మళ్లీ అడగండి. తోట చిట్కాలు చదవవచ్చు.", "You are offline. Reconnect to ask a question. You can still read the loaded gardening tips.")}</p>}
        </>}
        <div id="page-content" tabIndex={-1}>
          {currentPage === "intro" && <ProjectWelcome onEnter={() => navigate("project")} />}
          {currentPage === "project" && <ProjectOverview onStart={() => navigate("assistant")} onBack={() => navigate("intro")} />}
          {currentPage === "assistant" && <main className="assistant-page">
            <header className="assistant-heading"><p className="eyebrow">{say("మీ మొక్కలు · మీ ప్రశ్నలు", "Your plants · your questions")}</p><h1>{say("మొక్కల గురించి అడగండి", "Ask about your plants")}</h1><p>{say("తెలుగులో చెప్పండి. సులభమైన సలహా పొందండి.", "Speak in your language. Get simple gardening help.")}</p></header>
            <section className="voice-first-card" aria-label={say("మాట్లాడి అడగండి", "Ask by voice")}>
              <button className="primary-microphone" ref={voiceButtonRef} disabled={loading || voiceOpen || !online} onClick={openVoice}><span className="microphone-symbol" aria-hidden="true">🎤</span><strong>{say("మాట్లాడి అడగండి", "Ask by voice")}</strong><span>{say("ఇక్కడ నొక్కి తెలుగులో మాట్లాడండి", "Tap here and speak in English")}</span></button>
              <p className="voice-tip">{say("ఒక్క చిన్న ప్రశ్న చెప్పండి. మొక్క పేరు కూడా చెప్పండి.", "Ask one short question and include the plant's name.")}</p>
              <details className="voice-help"><summary>{say("మొదటిసారి వాడుతున్నారా?", "Using this for the first time?")}</summary><ol><li>{say("మైకు గుర్తును నొక్కండి. అనుమతి అడిగితే Allow / అనుమతించు నొక్కండి.", "Tap the microphone. Choose Allow if your phone asks for permission.")}</li><li>{say("ఫోనుకు దగ్గరగా మీ ప్రశ్న చెప్పండి. పూర్తయ్యాక ‘ఆపండి’ నొక్కండి.", "Speak near your phone. Press Stop when you finish.")}</li><li>{say("ప్రశ్నను చూసి పంపండి. సమాధానం వినడానికి వినండి నొక్కండి.", "Check and send your question. Tap Listen to hear the answer.")}</li></ol></details>
              <p className="connection-note">{say("మాటలను గుర్తించడానికి ఇంటర్నెట్ కావాలి.", "An internet connection is needed to recognize your speech.")}</p>
              <details className="typing-panel" open={typingOpen} onToggle={(event) => setTypingOpen(event.currentTarget.open)}>
                <summary>{say("⌨️ టైప్ చేసి అడగండి", "⌨️ Type your question instead")}</summary>
                <form onSubmit={(event) => { event.preventDefault(); void handleAsk(); }}><label htmlFor="gardening-question">{say("మీ ప్రశ్న", "Your question")}</label><textarea id="gardening-question" value={question} maxLength={2000} disabled={loading || voiceOpen} onChange={(event) => setQuestion(event.target.value)} placeholder={say("ఉదా: టమాటా మొక్కకు నీరు ఎప్పుడు పోయాలి?", "For example: When should I water a tomato plant?")} /><button className="ask-btn" disabled={loading || voiceOpen || !online || !question.trim()}>{say("సమాధానం చెప్పండి", "Get an answer")}</button></form>
              </details>
            </section>
            {loading && <section className="request-status" role="status"><span className="loading-dots" aria-hidden="true">● ● ●</span><h2>{say("మీ ప్రశ్నకు సమాధానం సిద్ధం చేస్తున్నాం", "Preparing your answer")}</h2><p>{text.firstRequestWait}</p><button className="secondary-button" onClick={() => { cancelWork(); setError(""); }}>{say("ఆపండి", "Cancel")}</button></section>}
            {error && <section className="assistant-error" role="alert"><p>{error}</p><button className="secondary-button" onClick={() => void handleAsk()} disabled={loading || !online}>{say("మళ్లీ ప్రయత్నించండి", "Try again")}</button><button className="secondary-button" onClick={() => revealTyping()}>{say("ప్రశ్నను మార్చండి", "Edit question")}</button></section>}
            {answers && <section className="answers-section" aria-live="polite" aria-label={say("మీ ప్రశ్నకు సమాధానం", "Answer to your question")}>
              <p className="asked-question">{say("మీ ప్రశ్న: ", "Your question: ")}{answeredQuestion}</p>
              {[language, language === "Telugu" ? "English" : "Telugu"].map((answerLanguage, index) => {
                const answerCard = <section className="answer-box" lang={answerLanguage === "Telugu" ? "te" : "en"}><h2>{answerLanguage === "Telugu" ? "తెలుగులో సమాధానం" : "Answer in English"}</h2><button className="listen-button" onClick={() => speechState && speechLanguage === answerLanguage ? stopSpeaking() : void speakAnswer(answers[answerLanguage], answerLanguage, sessionRef.current)}><span aria-hidden="true">{speechState && speechLanguage === answerLanguage ? "⏹" : "🔊"}</span>{speechState && speechLanguage === answerLanguage ? (answerLanguage === "Telugu" ? "వినడం ఆపండి" : "Stop listening") : (answerLanguage === "Telugu" ? "సమాధానం వినండి" : "Listen to the answer")}</button><p>{answers[answerLanguage]}</p></section>;
                return index === 0 ? <div key={answerLanguage}>{answerCard}</div> : <details className="other-answer" key={answerLanguage}><summary>{answerLanguage === "English" ? "English explanation" : "తెలుగులో వివరణ"}</summary>{answerCard}</details>;
              })}
              {speechNotice && <p className="assistant-status" role="status">{speechNotice}</p>}
            </section>}
            {!answers && !loading && <section className="example-questions"><h2>{say("ఇలా అడగవచ్చు", "You can ask about")}</h2><div>{[["💧", "నీరు", "Watering", "మొక్కకు నీరు ఎప్పుడు పోయాలో ఎలా తెలుసుకోవాలి?", "How can I tell when my plant needs water?"], ["🍃", "ఆకులు", "Leaves", "మొక్క ఆకులు పసుపుగా మారితే ఏం తనిఖీ చేయాలి?", "What should I check if plant leaves turn yellow?"], ["🌱", "విత్తనాలు", "Seeds", "టమాటా విత్తనాలను కుండీలో ఎలా నాటాలి?", "How do I sow tomato seeds in a pot?"]].map(([icon, labelTe, labelEn, questionTe, questionEn]) => <button key={labelEn} onClick={() => { revealTyping(say(questionTe, questionEn)); }}><span aria-hidden="true">{icon}</span>{say(labelTe, labelEn)}</button>)}</div></section>}
          </main>}
          {currentPage === "learn" && <main className="learning-page"><header><p className="eyebrow">{say("నెమ్మదిగా నేర్చుకుందాం", "Learn at your own pace")}</p><h1>{say("తోట చిట్కాలు", "Gardening tips")}</h1><p>{say("మీకు కావాల్సిన విభాగాన్ని నొక్కండి.", "Choose what you would like to learn.")}</p></header><div className="learning-links">{[["traditional", "🌿", "ఇంటి తోట పద్ధతులు", "Home gardening", "మట్టి, నీరు, విత్తనాలు, సహజ ఎరువు", "Soil, watering, seeds and compost"], ["micro", "🪴", "చిన్న చోట తోట", "Gardening in small spaces", "కుండీలు, మేడ, ఇంటి పక్కన మొక్కలు", "Pots, terraces and small home spaces"], ["games", "🎲", "ఆడుతూ నేర్చుకోండి", "Learn through games", "మొక్కల గురించి చిన్న ఆటలు", "Simple games about plants"], ["home", "❔", "ఈ సేవ ఎలా వాడాలి?", "How to use this service", "మాట్లాడి ప్రశ్న అడిగే విధానం", "How to ask questions by voice"]].map(([page, icon, titleTe, titleEn, detailTe, detailEn]) => <button key={page} onClick={() => navigate(page)}><span aria-hidden="true">{icon}</span><strong>{say(titleTe, titleEn)}</strong><small>{say(detailTe, detailEn)}</small></button>)}</div></main>}
          {currentPage === "home" && <Home language={language} onAsk={() => navigate("assistant")} />}
          {currentPage === "about" && <About language={language} onAsk={() => navigate("assistant")} />}
          {currentPage === "traditional" && <TraditionalGardening language={language} />}
          {currentPage === "micro" && <MicroGardening language={language} />}
          {currentPage === "mygarden" && <MyGarden page="mygarden" language={language} />}
          {currentPage === "progress" && <MyGarden page="progress" language={language} />}
          {currentPage === "games" && <MiniGame language={language} />}
          {currentPage === "college" && <College language={language} onAsk={() => navigate("assistant")} />}
          {currentPage === "contact" && <main className="contact-section"><h1>{say("సంప్రదించండి", "Contact")}</h1><p>{say("ఈ ప్రాజెక్టు గురించి ప్రశ్నలు లేదా సూచనలు ఉంటే:", "For questions or suggestions about this project:")}</p><a href="mailto:homegrowai@gmail.com">✉️ homegrowai@gmail.com</a><p className="connection-note">{say("మొక్కల గురించి అడగడానికి మైకు గుర్తును నొక్కండి.", "Tap Ask to get help with your plants.")}</p><button className="ask-btn" onClick={() => navigate("assistant")}>{say("ప్రశ్న అడగండి", "Ask a question")}</button></main>}
        </div>
        {!isPresentation && <footer className="app-footer"><p>{say("🌱 సులభమైన తోట సాయం · తెలుగు, English", "🌱 Simple gardening help · Telugu & English")}</p></footer>}
      </div>
      {voiceOpen && <div className="voice-overlay"><section className={"voice-dialog " + (voiceMode === "review" ? "review-dialog" : "")} ref={voiceDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="voice-title" onKeyDown={(event) => {
        if (event.key === "Escape") { event.preventDefault(); cancelVoice(); }
        if (event.key === "Tab") { const controls = Array.from(event.currentTarget.querySelectorAll('button:not(:disabled), input[type="radio"]:checked:not(:disabled), textarea:not(:disabled), audio[controls]')); const first = controls[0]; const last = controls[controls.length - 1]; if (event.shiftKey && (document.activeElement === first || document.activeElement === event.currentTarget)) { event.preventDefault(); last?.focus(); } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === event.currentTarget)) { event.preventDefault(); first?.focus(); } }
      }}>
        <p className="voice-mode-label">{say("వాయిస్ ప్రారంభమైంది", "Voice mode activated")}</p><div className={"voice-indicator " + (voiceMode === "recording" ? "listening" : "")} aria-hidden="true">{voiceMode === "review" ? "✅" : "🎤"}</div><h2 id="voice-title">{voiceTitle}</h2>
        {["ready", "error"].includes(voiceMode) && <VoiceLanguageOptions language={language} onChange={(next) => chooseLanguage(next, true)} />}
        <p className="voice-stage-message" role={voiceError ? "alert" : "status"}>{voiceError || (voiceMode === "permission" ? say("ఫోన్ అనుమతి అడిగితే Allow / అనుమతించు నొక్కండి.", "Choose Allow when your phone asks for microphone permission.") : voiceMode === "transcribing" ? `${say("మీ ప్రశ్నను రాస్తున్నాం.", "We are writing down your question.")} ${text.firstRequestWait}` : voiceMode === "recording" ? say("ఫోనుకు దగ్గరగా ఒక్క ప్రశ్న చెప్పండి.", "Speak one question clearly near your phone.") : voiceMode === "review" ? say("తప్పుంటే మార్చండి లేదా మళ్లీ చెప్పండి.", "Correct any mistake or record again.") : text.ready)}</p>
        {voiceMode === "recording" && <div className="recording-feedback">{meterRunning && <meter min="0" max="1" value={audioLevel} aria-label={say("మైకు శబ్దం", "Microphone sound level")} />}<p>{recordingSeconds} / 60 {say("సెకన్లు", "seconds")}</p>{meterRunning && recordingSeconds > 3 && !heardAudio && <p className="quiet-hint">{say("మాట స్పష్టంగా వినిపించాలంటే ఫోనుకు దగ్గరగా మాట్లాడండి.", "Move closer to the phone if your voice is quiet.")}</p>}</div>}
        {voiceMode === "review" && <div className="voice-review"><label htmlFor="voice-question">{text.recognizedQuestion}</label><textarea id="voice-question" value={transcript} maxLength={2000} onChange={(event) => { stopSpeaking(); setTranscript(event.target.value); setQuestion(event.target.value); setVoiceError(""); }} /><button className="secondary-button review-listen" onClick={() => speechState ? stopSpeaking() : void speakAnswer(transcript, language, sessionRef.current)}>{speechState ? say("వినడం ఆపండి", "Stop listening") : say("🔊 ప్రశ్నను వినండి", "🔊 Hear the recognized question")}</button>{recordedUrl && <details className="recording-check"><summary>{say("మీ అసలు మాట మళ్లీ వినండి", "Listen to the original recording")}</summary><audio ref={recordingPlaybackRef} id="recording-playback" controls src={recordedUrl} /></details>}</div>}
        {voiceMode === "permission" && <p className="permission-tip">{say("అనుమతి కనిపించకపోతే, బ్రౌజర్‌లో మైకు అనుమతి ఉందో చూడండి. టైప్ చేసి కూడా అడగవచ్చు.", "If no prompt appears, check microphone permission in your browser. You can also type your question.")}</p>}
        {speechNotice && voiceMode === "error" && <p className="assistant-status" role="status">{speechNotice}</p>}<div className="voice-actions">{voiceMode === "review" ? <><button className="ask-btn" disabled={!transcript.trim()} onClick={submitVoice}>{say("అవును · సమాధానం చెప్పండి", "Yes · get my answer")}</button><button className="secondary-button" onClick={() => void startVoice()}>{say("మళ్లీ చెప్పాలి", "Record again")}</button></> : voiceMode === "recording" ? <button className="stop-recording" onClick={() => void stopVoice()}>{say("⏹ చెప్పడం అయింది · ఆపండి", "⏹ Finished speaking · Stop")}</button> : <button className="ask-btn" disabled={["permission", "transcribing"].includes(voiceMode)} onClick={() => void startVoice()}>{voiceMode === "error" ? say("మళ్లీ మాట్లాడండి", "Try speaking again") : text.start}</button>}<button className="cancel-button" onClick={cancelVoice}>{say("వద్దు · మూసివేయండి", "Cancel · close")}</button></div>
        <p className="voice-audio-note">{say("ఆపినప్పుడు లేదా 60 సెకన్లకు మీ మాటలు గుర్తింపు సేవకు వెళ్తాయి. రికార్డ్ చేస్తున్నప్పుడే రద్దు చేస్తే పంపబడవు.", "Stopping or reaching 60 seconds sends audio for recognition. Cancel while recording discards it.")}</p>
      </section></div>}
    </div>
  );
}

export default App;
