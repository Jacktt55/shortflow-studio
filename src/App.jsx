import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import TopBar from "./components/TopBar.jsx";
import LeftPanel from "./components/LeftPanel.jsx";
import RightPanel from "./components/RightPanel.jsx";
import HistoryDrawer from "./components/HistoryDrawer.jsx";
import ApiEngineModal from "./components/ApiEngineModal.jsx";
import {
  generateBlueprint,
  SAMPLE_BRIEF,
  VISUAL_PRESETS,
} from "./services/generator.js";
import {
  loadHistory,
  saveProjectToHistory,
  deleteProjectFromHistory,
  loadEngineConfig,
  saveEngineConfig,
  engineLabel,
  loadUiLang,
  saveUiLang,
  loadScriptLang,
  saveScriptLang,
} from "./services/storage.js";
import { createTranslator } from "./i18n/translations.js";
import {
  buildCleanTtsScript,
  buildCombinedVisualPrompt,
  buildCsv,
  buildProductionMarkdown,
  buildShortformSrt,
  buildSrt,
  cleanForTts,
  computeTelemetry,
  deriveTimings,
} from "./utils/pacing.js";

const DEFAULT_PRESET = "Cinematic 9:16 Realism";

/** Positional role assignment: first HOOK, last CTA, mid TWIST, near-end INSIGHT. */
function reassignRoles(scenes) {
  const n = scenes.length;
  if (n === 0) return scenes;
  const twistIdx = n >= 5 ? Math.floor(n * 0.55) : 2;
  const insightIdx = n >= 4 ? n - 2 : n - 1;
  return scenes.map((s, i) => {
    let role = "CONTEXT";
    if (i === 0) role = "HOOK";
    else if (i === n - 1) role = "CTA";
    else if (i === twistIdx) role = "TWIST";
    else if (i === insightIdx) role = "INSIGHT";
    return { ...s, role };
  });
}

function deriveTitle(source, scenes, t) {
  const hook = scenes?.[0]?.voiceover;
  const base = (hook || source || t("untitledBlueprint")).trim();
  const words = base.split(/\s+/).slice(0, 8).join(" ");
  return words.length > 60 ? `${words.slice(0, 60)}…` : words;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  }
}

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}


export default function App() {
  const [source, setSource] = useState("");
  const [styleAnchor, setStyleAnchor] = useState(VISUAL_PRESETS[DEFAULT_PRESET]);
  const [preset, setPreset] = useState(DEFAULT_PRESET);
  const [targetDuration, setTargetDuration] = useState(45);
  const [maxClip, setMaxClip] = useState(10);
  // Script language: a saved choice wins; fresh users default to the
  // UI language instead of a hardcoded Indonesian.
  const [language, setLanguage] = useState(
    () => loadScriptLang() ?? (loadUiLang() === "id" ? "Indonesian" : "English"),
  );
  const handleLanguageChange = useCallback((lang) => {
    setLanguage(lang);
    saveScriptLang(lang);
  }, []);
  const [rawScenes, setRawScenes] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState(null);
  const [toast, setToast] = useState(null);
  const [history, setHistory] = useState(() => loadHistory());
  const [historyOpen, setHistoryOpen] = useState(false);
  const [apiOpen, setApiOpen] = useState(false);
  const [engineConfig, setEngineConfig] = useState(() => loadEngineConfig());
  // Interface language (EN/ID) — independent from `language`, which is
  // the script/voiceover output language.
  const [uiLang, setUiLang] = useState(() => loadUiLang());
  const t = useMemo(() => createTranslator(uiLang), [uiLang]);

  const handleUiLangChange = useCallback((lang) => {
    setUiLang(lang);
    saveUiLang(lang);
  }, []);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeSceneId, setActiveSceneId] = useState(null);
  const [speakingSceneId, setSpeakingSceneId] = useState(null);

  const toastTimer = useRef(null);
  const playSession = useRef(0);
  const playTimers = useRef([]);
  const audioNoticeShown = useRef(false);

  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const scenes = useMemo(
    () => deriveTimings(rawScenes, maxClip),
    [rawScenes, maxClip],
  );
  const telemetry = useMemo(() => computeTelemetry(scenes, t), [scenes, t]);

  const clearPlayTimers = useCallback(() => {
    playTimers.current.forEach((id) => window.clearTimeout(id));
    playTimers.current = [];
  }, []);

  // Stop speech + visual timers when the component unmounts.
  useEffect(() => {
    return () => {
      clearPlayTimers();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [clearPlayTimers]);

  const stopAudio = useCallback(() => {
    playSession.current += 1;
    clearPlayTimers();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setIsPlaying(false);
    setActiveSceneId(null);
    setSpeakingSceneId(null);
  }, [clearPlayTimers]);

  const handlePresetChange = useCallback((name) => {
    setPreset(name);
    if (VISUAL_PRESETS[name]) setStyleAnchor(VISUAL_PRESETS[name]);
  }, []);

  // `opts.source` overrides the editor source (used by "Try Sample
  // Blueprint"). Called bare from LeftPanel's onClick, which passes the
  // click event — `opts.source` is undefined then, so the editor source
  // is used.
  const handleGenerate = useCallback(async (opts) => {
    const input = opts?.source ?? source;
    if (!input.trim()) {
      setNotice(t("pasteFirst"));
      return;
    }
    stopAudio();
    setGenerating(true);
    setNotice(null);
    try {
      const result = await generateBlueprint({
        source: input,
        targetDuration,
        maxClip,
        language,
        engineConfig,
        t,
      });
      if (!result.scenes || result.scenes.length === 0) {
        setNotice(result.notice || t("couldNotBuild"));
        setRawScenes([]);
        return;
      }
      setRawScenes(result.scenes);
      if (result.notice) setNotice(result.notice);
      const settings = { targetDuration, maxClip, language, preset, styleAnchor };
      saveProjectToHistory({
        title: deriveTitle(input, result.scenes, t),
        source: input,
        settings,
        scenes: result.scenes,
      });
      setHistory(loadHistory());
      showToast(
        result.engine === "heuristic"
          ? t("blueprintHeuristic")
          : t("blueprintWith", { engine: result.engine }),
      );
    } catch (err) {
      setNotice(t("generationFailed", { error: err.message }));
    } finally {
      setGenerating(false);
    }
  }, [source, targetDuration, maxClip, language, preset, styleAnchor, engineConfig, stopAudio, showToast, t]);

  // Load the sample brief and generate from it in one click.
  const handleTrySample = useCallback(() => {
    setSource(SAMPLE_BRIEF);
    handleGenerate({ source: SAMPLE_BRIEF });
  }, [handleGenerate]);

  const handleVoiceoverChange = useCallback((index, text) => {
    setRawScenes((prev) =>
      prev.map((s, i) => (i === index ? { ...s, voiceover: text } : s)),
    );
  }, []);

  const handleAddScene = useCallback(() => {
    setRawScenes((prev) => {
      const next = [
        ...prev,
        {
          sceneId: `scene-${Date.now()}`,
          role: "CONTEXT",
          voiceover: t("newSceneNarration"),
          visualPrompt:
            "Character stands center frame with open, expressive posture, gesturing naturally as they speak",
          cameraDirection: "slow push-in",
        },
      ];
      return reassignRoles(next);
    });
  }, [t]);

  const handleDeleteScene = useCallback((index) => {
    stopAudio();
    setRawScenes((prev) => reassignRoles(prev.filter((_, i) => i !== index)));
  }, [stopAudio]);

  const handleMoveScene = useCallback((index, direction) => {
    stopAudio();
    setRawScenes((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return reassignRoles(next);
    });
  }, [stopAudio]);

  const pickVoice = useCallback((langCode) => {
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    return (
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(langCode)) ||
      voices.find((v) => v.default) ||
      voices[0] ||
      null
    );
  }, []);

  // One-time notice when this browser can't actually speak — the
  // visual preview still runs either way.
  const showAudioNotice = useCallback(() => {
    if (audioNoticeShown.current) return;
    audioNoticeShown.current = true;
    showToast(t("audioPreviewUnavailable"));
  }, [showToast, t]);

  // True when speechSynthesis exists AND has at least one voice.
  // Voices often load async, so wait briefly for `voiceschanged`.
  const checkVoices = useCallback(
    () =>
      new Promise((resolve) => {
        if (!("speechSynthesis" in window)) {
          resolve(false);
          return;
        }
        const synth = window.speechSynthesis;
        if (synth.getVoices().length > 0) {
          resolve(true);
          return;
        }
        let done = false;
        const finish = (value) => {
          if (done) return;
          done = true;
          if (synth.removeEventListener) {
            synth.removeEventListener("voiceschanged", onChange);
          }
          resolve(value);
        };
        const onChange = () => {
          if (synth.getVoices().length > 0) finish(true);
        };
        if (synth.addEventListener) {
          synth.addEventListener("voiceschanged", onChange);
        }
        window.setTimeout(() => finish(synth.getVoices().length > 0), 600);
      }),
    [],
  );

  /**
   * Run a preview: the VISUAL timeline (scene highlight / caption
   * advancement, proportional to each scene's speechSec) runs on
   * timers and always advances; speechSynthesis is best-effort
   * accompaniment. Playing state ends when both the visuals and the
   * audio are done, with a safety timeout so the UI can never get
   * stuck if utterance events never fire. Caller must stopAudio()
   * first (which bumps the session) and set the playing state.
   */
  const runPreview = useCallback(
    ({ items, langCode, onScene, onFinish }) => {
      const session = playSession.current;
      const later = (fn, ms) => {
        const id = window.setTimeout(() => {
          if (playSession.current === session) fn();
        }, ms);
        playTimers.current.push(id);
      };
      let visualsDone = false;
      let audioDone = !("speechSynthesis" in window);
      let finished = false;
      const finish = () => {
        if (finished || playSession.current !== session) return;
        finished = true;
        clearPlayTimers();
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
        onFinish();
      };
      const maybeFinish = () => {
        if (visualsDone && audioDone) finish();
      };
      const failAudio = () => {
        if (audioDone) return;
        audioDone = true;
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
        showAudioNotice();
        maybeFinish();
      };

      // Visual timeline — independent of speech success. Each scene
      // dwells for its allocated clip length (durationSec), or its
      // full speech time when the voiceover overruns the clip, so
      // scene/caption advancement stays smooth even with no TTS.
      let offsetMs = 0;
      items.forEach((item, i) => {
        if (i > 0 && onScene) {
          const sceneId = item.sceneId;
          later(() => onScene(sceneId), offsetMs);
        }
        offsetMs +=
          Math.max(item.durationSec || 0, item.speechSec || 0, 0.8) * 1000;
      });
      later(() => {
        visualsDone = true;
        maybeFinish();
      }, offsetMs + 120);
      // Safety net: reset even if onend/onerror never fire.
      later(finish, offsetMs * 1.6 + 5000);

      if (audioDone) {
        showAudioNotice();
        return;
      }
      checkVoices().then((ok) => {
        if (!ok && playSession.current === session) failAudio();
      });

      let pending = 0;
      let started = false;
      items.forEach((item) => {
        const clean = cleanForTts(item.voiceover);
        if (!clean) return;
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = langCode === "id" ? "id-ID" : "en-US";
        utter.rate = 1.0;
        const voice = pickVoice(langCode);
        if (voice) utter.voice = voice;
        pending += 1;
        utter.onstart = () => {
          started = true;
        };
        utter.onend = () => {
          pending -= 1;
          if (pending <= 0) {
            audioDone = true;
            maybeFinish();
          }
        };
        utter.onerror = (event) => {
          // Our own cancel() surfaces as interrupted/canceled — ignore.
          if (event.error === "interrupted" || event.error === "canceled") {
            return;
          }
          failAudio();
        };
        try {
          window.speechSynthesis.speak(utter);
        } catch {
          failAudio();
        }
      });
      if (pending === 0) {
        audioDone = true;
      } else {
        // Voices exist but nothing ever starts speaking (headless /
        // blocked synthesis): fall back to visuals-only with a notice.
        later(() => {
          if (!started) failAudio();
        }, 3000);
        // Watchdog: synthesis that starts then stalls (onend never
        // fires, or the engine silently pauses mid-queue — a known
        // Chrome quirk) must not hold isPlaying hostage until the
        // safety timeout. Resume a paused engine; if it reports idle
        // with nothing pending, the audio is done either way.
        const pollAudio = () => {
          if (audioDone || finished) return;
          const synth = window.speechSynthesis;
          if (synth.paused) {
            try {
              synth.resume();
            } catch {
              // Resume is best-effort; the idle check below still runs.
            }
          }
          if (started && !synth.speaking && !synth.pending) {
            audioDone = true;
            maybeFinish();
            return;
          }
          later(pollAudio, 500);
        };
        later(pollAudio, 500);
      }
    },
    [checkVoices, clearPlayTimers, pickVoice, showAudioNotice],
  );

  const handlePreviewAudio = useCallback(() => {
    if (scenes.length === 0) return;
    stopAudio();
    // Enter the playing state immediately — feedback must not depend
    // on speechSynthesis producing sound.
    setIsPlaying(true);
    setActiveSceneId(scenes[0].sceneId);
    runPreview({
      items: scenes,
      langCode: language === "Indonesian" ? "id" : "en",
      onScene: setActiveSceneId,
      onFinish: () => {
        setIsPlaying(false);
        setActiveSceneId(null);
      },
    });
  }, [scenes, language, runPreview, stopAudio]);

  const handlePlayScene = useCallback(
    (index) => {
      const scene = scenes[index];
      if (!scene) return;
      stopAudio();
      setSpeakingSceneId(scene.sceneId);
      setActiveSceneId(scene.sceneId);
      runPreview({
        items: [scene],
        langCode: language === "Indonesian" ? "id" : "en",
        onFinish: () => {
          setSpeakingSceneId(null);
          setActiveSceneId(null);
        },
      });
    },
    [scenes, language, runPreview, stopAudio],
  );

  const handleCopy = useCallback(
    async (text) => {
      const ok = await copyText(text);
      showToast(ok ? t("copiedClipboard") : t("copyFailed"));
      return ok;
    },
    [showToast, t],
  );

  const handleCopyTts = useCallback(async () => {
    await handleCopy(buildCleanTtsScript(scenes));
  }, [scenes, handleCopy]);

  const handleExportJson = useCallback(() => {
    const payload = {
      app: "ShortFlow Studio",
      exportedAt: new Date().toISOString(),
      settings: {
        targetDurationSec: targetDuration,
        maxClipSec: maxClip,
        language,
        preset,
        styleAnchor,
        wpm: 135,
      },
      telemetry: {
        totalWords: telemetry.totalWords,
        estimatedSpeechSec: Number(telemetry.speechSec.toFixed(2)),
        totalSec: Number(telemetry.totalSec.toFixed(2)),
        hookStrength: telemetry.hook,
      },
      scenes: scenes.map((s) => ({
        sceneId: s.sceneId,
        role: s.role,
        durationSec: Number(s.durationSec.toFixed(2)),
        startTimeSec: Number(s.startSec.toFixed(2)),
        endTimeSec: Number(s.endSec.toFixed(2)),
        voiceover: s.voiceover,
      combinedVisualPrompt: buildCombinedVisualPrompt(s.visualPrompt, styleAnchor),
        cameraDirection: s.cameraDirection,
      })),
    };
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    downloadFile(JSON.stringify(payload, null, 2), `shortflow-timeline-${stamp}.json`, "application/json");
    showToast(t("jsonExported"));
  }, [scenes, telemetry, targetDuration, maxClip, language, preset, styleAnchor, showToast, t]);

  const handleExportSrt = useCallback(() => {
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    downloadFile(
      buildSrt(scenes),
      `shortflow-subtitles-${stamp}.srt`,
      "text/plain;charset=utf-8",
    );
    showToast(t("srtExported"));
  }, [scenes, showToast, t]);

  const handleExportCsv = useCallback(() => {
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    downloadFile(
      buildCsv(scenes, styleAnchor),
      `shortflow-blueprint-${stamp}.csv`,
      "text/csv;charset=utf-8",
    );
    showToast(t("csvExported"));
  }, [scenes, styleAnchor, showToast, t]);

  const handleExportShortSrt = useCallback(() => {
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    downloadFile(
      buildShortformSrt(scenes),
      `shortflow-subtitles-shorts-${stamp}.srt`,
      "text/plain;charset=utf-8",
    );
    showToast(t("shortSrtExported"));
  }, [scenes, showToast, t]);

  const handleExportMarkdown = useCallback(() => {
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    downloadFile(
      buildProductionMarkdown(scenes, telemetry, styleAnchor),
      `shortflow-production-sheet-${stamp}.md`,
      "text/markdown;charset=utf-8",
    );
    showToast(t("markdownExported"));
  }, [scenes, telemetry, styleAnchor, showToast, t]);

  const handleSelectScene = useCallback((sceneId) => {
    setActiveSceneId(sceneId);
    const el = document.getElementById(`scene-card-${sceneId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, []);

  const handleLoadProject = useCallback((project) => {
    stopAudio();
    setSource(project.source || "");
    const settings = project.settings || {};
    if (settings.targetDuration) setTargetDuration(settings.targetDuration);
    if (settings.maxClip) setMaxClip(settings.maxClip);
    if (settings.language) setLanguage(settings.language);
    if (settings.preset) setPreset(settings.preset);
    if (settings.styleAnchor) setStyleAnchor(settings.styleAnchor);
    setRawScenes(project.scenes || []);
    setNotice(null);
    setHistoryOpen(false);
    showToast(t("loaded", { title: project.title }));
  }, [stopAudio, showToast, t]);

  const handleDeleteProject = useCallback((id) => {
    setHistory(deleteProjectFromHistory(id));
  }, []);

  // Effective engine: an AI provider without a key falls back to the
  // Built-in heuristic, which keeps the source material's language.
  const usingBuiltIn =
    engineConfig.provider === "heuristic" ||
    !engineConfig[`${engineConfig.provider}Key`];

  const handleSaveEngine = useCallback((config) => {
    setEngineConfig(config);
    saveEngineConfig(config);
    showToast(t("engineSaved"));
  }, [showToast, t]);

  return (
    <div className="flex min-h-full flex-col bg-canvas text-ink">
      <TopBar
        onOpenHistory={() => setHistoryOpen(true)}
        onOpenApi={() => setApiOpen(true)}
        engineLabel={engineLabel(engineConfig)}
        historyCount={history.length}
        uiLang={uiLang}
        onChangeUiLang={handleUiLangChange}
        t={t}
      />

      <section className="hero-gradient text-white">
        <div className="mx-auto w-full max-w-[1440px] px-4 pb-10 pt-6 sm:px-8 sm:pb-14 sm:pt-8">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-white/15 px-3 py-1.5 text-[11.5px] font-medium backdrop-blur sm:px-3.5 sm:text-[12.5px]">
              ShortFlow Studio · {uiLang === "id" ? "Blueprint Retensi" : "Retention Blueprint"}
            </span>
            <button
              type="button"
              onClick={handleExportJson}
              disabled={scenes.length === 0}
              className="rounded-full bg-[#02113f]/80 px-4 py-1.5 text-[12.5px] font-semibold text-white transition hover:bg-[#02113f] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Export.JSON
            </button>
          </div>
          <h1 className="font-display mt-8 max-w-3xl text-[40px] font-extrabold leading-[1.05] tracking-tight sm:mt-12 sm:text-[64px]">
            {uiLang === "id"
              ? "Bikin Short yang ditonton sampai habis"
              : "Make Shorts people watch to the end"}
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-blue-100 sm:text-[17px]">
            {uiLang === "id"
              ? "Satu materi jadi blueprint scene, skor retensi, dan ekspor siap produksi."
              : "One source becomes a scene blueprint, retention score, and production-ready exports."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#workspace"
              className="font-display inline-flex h-12 items-center rounded-full bg-white px-6 text-[15px] font-extrabold text-brand shadow-lg shadow-blue-950/25 transition hover:bg-blue-50"
            >
              {uiLang === "id" ? "Mulai Blueprint →" : "Start Blueprint →"}
            </a>
            <button
              type="button"
              onClick={() => {
                handleTrySample();
                document.getElementById("workspace")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="inline-flex h-12 items-center rounded-full bg-[#003a9e]/80 px-6 text-[15px] font-semibold text-white backdrop-blur transition hover:bg-[#003a9e]"
            >
              {uiLang === "id" ? "Lihat Contoh" : "See Example"}
            </button>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-4 sm:mt-14 md:grid-cols-3">
            <article className="rounded-3xl bg-white p-5 text-[#0f1e38] shadow-2xl shadow-blue-950/30 md:-rotate-2">
              <h2 className="font-display flex items-center gap-2.5 text-[17px] font-extrabold">
                <span className="h-7 w-7 rounded-lg bg-amber" aria-hidden="true" />
                {uiLang === "id" ? "Materi Sumber" : "Source Material"}
              </h2>
              <p className="mt-4 rounded-xl bg-[#f1f6fd] px-3 py-2.5 text-[13px] text-[#475569]">
                {uiLang === "id" ? "Topik contoh: cara kerja AI agent" : "Example topic: how AI agents work"}
              </p>
              <ul className="mt-3 space-y-1.5 text-[13px] text-[#475569]">
                <li>● {uiLang === "id" ? `Durasi ${targetDuration} detik` : `${targetDuration}s duration`}</li>
                <li>● Preset: {preset}</li>
              </ul>
            </article>
            <article className="rounded-3xl bg-white p-5 text-[#0f1e38] shadow-2xl shadow-blue-950/30 md:-translate-y-3 md:rotate-1">
              <h2 className="font-display flex items-center gap-2.5 text-[17px] font-extrabold">
                <span className="h-7 w-7 rounded-lg bg-emerald" aria-hidden="true" />
                {uiLang === "id" ? "Skor Retensi" : "Retention Score"}
                {scenes.length > 0 ? ` · ${telemetry.hook.strength}` : ""}
              </h2>
              <p className="mt-4 rounded-xl bg-[#f1f6fd] px-3 py-2.5 text-[13px] text-[#475569]">
                {uiLang === "id" ? "Hook kuat di 3 detik pertama" : "Strong hook in the first 3 seconds"}
              </p>
              <ul className="mt-3 space-y-1.5 text-[13px] text-[#475569]">
                <li>● {uiLang === "id" ? "Insight jelas, satu fokus" : "Clear insight, one focus"}</li>
                <li>● {uiLang === "id" ? "CTA ajakan komentar" : "Comment-driving CTA"}</li>
              </ul>
            </article>
            <article className="rounded-3xl bg-white p-5 text-[#0f1e38] shadow-2xl shadow-blue-950/30 md:rotate-2">
              <h2 className="font-display flex items-center gap-2.5 text-[17px] font-extrabold">
                <span className="h-7 w-7 rounded-lg bg-brand" aria-hidden="true" />
                Scene Blueprint
              </h2>
              <p className="mt-4 rounded-xl bg-[#f1f6fd] px-3 py-2.5 text-[13px] text-[#475569]">
                HOOK — {uiLang === "id" ? "masalah dibuka" : "open the problem"}
              </p>
              <ul className="mt-3 space-y-1.5 text-[13px] text-[#475569]">
                <li>● CONTEXT — {uiLang === "id" ? "kenapa penting" : "why it matters"}</li>
                <li>● INSIGHT — {uiLang === "id" ? "inti materi" : "core point"}</li>
                <li>● CTA — {uiLang === "id" ? "ajakan komentar" : "comment prompt"}</li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      <main id="workspace" className="mx-auto grid w-full max-w-[1440px] flex-1 scroll-mt-4 grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,38%)_minmax(0,62%)]">
        <LeftPanel
          source={source}
          setSource={setSource}
          styleAnchor={styleAnchor}
          setStyleAnchor={setStyleAnchor}
          preset={preset}
          setPreset={handlePresetChange}
          targetDuration={targetDuration}
          setTargetDuration={setTargetDuration}
          maxClip={maxClip}
          setMaxClip={setMaxClip}
          language={language}
          setLanguage={handleLanguageChange}
          scriptLangNote={usingBuiltIn ? t("builtInLangNote") : null}
          onGenerate={handleGenerate}
          generating={generating}
          engineNote={
            engineConfig.provider === "heuristic"
              ? t("engineNoteHeuristic")
              : t("engineNoteLlm", { label: engineLabel(engineConfig) })
          }
          uiLang={uiLang}
          t={t}
        />
        <RightPanel
          scenes={scenes}
          telemetry={telemetry}
          targetDuration={targetDuration}
          maxClip={maxClip}
          styleAnchor={styleAnchor}
          isPlaying={isPlaying}
          activeSceneId={activeSceneId}
          speakingSceneId={speakingSceneId}
          onPreviewAudio={handlePreviewAudio}
          onStopAudio={stopAudio}
          onCopyTts={handleCopyTts}
          onExportJson={handleExportJson}
          onExportSrt={handleExportSrt}
          onExportShortSrt={handleExportShortSrt}
          onExportCsv={handleExportCsv}
          onExportMarkdown={handleExportMarkdown}
          onSelectScene={handleSelectScene}
          onAddScene={handleAddScene}
          onVoiceoverChange={handleVoiceoverChange}
          onPlayScene={handlePlayScene}
          onStopScene={stopAudio}
          onDeleteScene={handleDeleteScene}
          onMoveScene={handleMoveScene}
          onCopy={handleCopy}
          notice={notice}
          onTrySample={handleTrySample}
          generating={generating}
          t={t}
        />
      </main>

      <footer className="border-t border-line px-5 py-3 text-center text-[11.5px] text-faint">
        {t("footer")}
      </footer>

      <HistoryDrawer
        open={historyOpen}
        history={history}
        onClose={() => setHistoryOpen(false)}
        onLoad={handleLoadProject}
        onDelete={handleDeleteProject}
        t={t}
      />
      <ApiEngineModal
        open={apiOpen}
        config={engineConfig}
        onClose={() => setApiOpen(false)}
        onSave={handleSaveEngine}
        t={t}
      />

      {toast && (
        <div className="animate-fade-up fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-full border border-line bg-card-2 px-4 py-2 text-[13px] font-medium text-ink shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}
