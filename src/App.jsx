import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Square } from "lucide-react";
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
} from "./services/storage.js";
import { createTranslator } from "./i18n/translations.js";
import {
  buildCleanTtsScript,
  buildCombinedVisualPrompt,
  buildCsv,
  buildSrt,
  cleanForTts,
  computeTelemetry,
  deriveTimings,
} from "./utils/pacing.js";

const DEFAULT_PRESET = "Cinematic 9:16 Realism";

/** Role badge colours for the floating teleprompter (same palette as SceneCard). */
const TELE_BADGE_STYLES = {
  HOOK: "border-amber/40 bg-amber/10 text-amber",
  CONTEXT: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  INSIGHT: "border-emerald/40 bg-emerald/10 text-emerald",
  TWIST: "border-violet-400/40 bg-violet-400/10 text-violet-300",
  CTA: "border-rose-400/40 bg-rose-400/10 text-rose-300",
};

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
  const [language, setLanguage] = useState("Indonesian");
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

  // Stop any speech when the component unmounts.
  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  const stopAudio = useCallback(() => {
    playSession.current += 1;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setIsPlaying(false);
    setActiveSceneId(null);
    setSpeakingSceneId(null);
  }, []);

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
          voiceover:
            language === "Indonesian"
              ? "Tulis narasi untuk scene baru ini."
              : "Write the narration for this new scene.",
          visualPrompt:
            "Character stands center frame with open, expressive posture, gesturing naturally as they speak",
          cameraDirection: "slow push-in",
        },
      ];
      return reassignRoles(next);
    });
  }, [language]);

  const handleDeleteScene = useCallback((index) => {
    stopAudio();
    setRawScenes((prev) => reassignRoles(prev.filter((_, i) => i !== index)));
  }, [stopAudio]);

  const handleMoveScene = useCallback((index, direction) => {
    setRawScenes((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return reassignRoles(next);
    });
  }, []);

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

  const speakOne = useCallback(
    (text, langCode, onStart, onEnd) => {
      const clean = cleanForTts(text);
      if (!clean) {
        onEnd();
        return;
      }
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = langCode === "id" ? "id-ID" : "en-US";
      utter.rate = 1.0;
      const voice = pickVoice(langCode);
      if (voice) utter.voice = voice;
      utter.onstart = onStart;
      utter.onend = onEnd;
      utter.onerror = onEnd;
      window.speechSynthesis.speak(utter);
    },
    [pickVoice],
  );

  const handlePreviewAudio = useCallback(() => {
    if (!("speechSynthesis" in window)) {
      showToast(t("speechUnsupported"));
      return;
    }
    if (scenes.length === 0) return;
    stopAudio();
    const session = playSession.current + 1;
    playSession.current = session;
    const langCode = language === "Indonesian" ? "id" : "en";
    setIsPlaying(true);
    let idx = 0;
    const speakNext = () => {
      if (playSession.current !== session) return;
      if (idx >= scenes.length) {
        setIsPlaying(false);
        setActiveSceneId(null);
        return;
      }
      const scene = scenes[idx];
      setActiveSceneId(scene.sceneId);
      speakOne(
        scene.voiceover,
        langCode,
        null,
        () => {
          idx += 1;
          speakNext();
        },
      );
    };
    speakNext();
  }, [scenes, language, speakOne, stopAudio, showToast, t]);

  const handlePlayScene = useCallback(
    (index) => {
      if (!("speechSynthesis" in window)) {
        showToast(t("speechUnsupported"));
        return;
      }
      stopAudio();
      const session = playSession.current + 1;
      playSession.current = session;
      const scene = scenes[index];
      if (!scene) return;
      setSpeakingSceneId(scene.sceneId);
      setActiveSceneId(scene.sceneId);
      speakOne(
        scene.voiceover,
        language === "Indonesian" ? "id" : "en",
        null,
        () => {
          if (playSession.current !== session) return;
          setSpeakingSceneId(null);
          setActiveSceneId(null);
        },
      );
    },
    [scenes, language, speakOne, stopAudio, showToast, t],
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

  const handleSaveEngine = useCallback((config) => {
    setEngineConfig(config);
    saveEngineConfig(config);
    showToast(t("engineSaved"));
  }, [showToast, t]);

  // Active scene for the floating teleprompter (falls back to scene 1
  // while the first utterance is starting up).
  const activeSceneIndex = scenes.findIndex((s) => s.sceneId === activeSceneId);
  const teleScene = activeSceneIndex >= 0 ? scenes[activeSceneIndex] : scenes[0];
  const teleIndex = activeSceneIndex >= 0 ? activeSceneIndex : 0;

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

      <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,38%)_minmax(0,62%)]">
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
          setLanguage={setLanguage}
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
          onExportCsv={handleExportCsv}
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

      {/* Floating 9:16 mini teleprompter — rendered ONLY while the full
          audio preview is playing, hidden completely when it stops. */}
      {isPlaying && teleScene && (
        <div className="fixed bottom-4 left-1/2 z-50 w-[160px] -translate-x-1/2 sm:bottom-5 sm:left-auto sm:right-5 sm:translate-x-0">
          <div className="flex aspect-[9/16] flex-col overflow-hidden rounded-xl border border-amber/50 bg-card p-3 shadow-2xl shadow-black/60">
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald" />
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10.5px] font-bold tracking-wide ${TELE_BADGE_STYLES[teleScene.role] || TELE_BADGE_STYLES.CONTEXT}`}
              >
                {t("scene", { n: teleIndex + 1 })} · {teleScene.role}
              </span>
            </div>
            <div className="flex flex-1 items-center">
              <p aria-live="polite" className="line-clamp-6 text-[13px] leading-relaxed text-ink">
                {teleScene.voiceover}
              </p>
            </div>
            <div>
              <div className="mb-1.5 h-1 overflow-hidden rounded-full bg-card-2">
                <div
                  className="h-1 rounded-full bg-amber transition-all duration-300"
                  style={{ width: `${((teleIndex + 1) / scenes.length) * 100}%` }}
                />
              </div>
              <div className="mb-2 flex items-center justify-between text-[11px] tabular-nums text-faint">
                <span>{t("sceneOf", { n: teleIndex + 1, total: scenes.length })}</span>
                <span>{Math.round(((teleIndex + 1) / scenes.length) * 100)}%</span>
              </div>
              <button
                type="button"
                onClick={stopAudio}
                className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-rose-400/15 text-[12.5px] font-semibold text-rose-300 transition-colors hover:bg-rose-400/25"
              >
                <Square className="h-3.5 w-3.5" />
                {t("stopPreview")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
