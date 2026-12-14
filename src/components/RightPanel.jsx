import { useEffect, useMemo, useState } from "react";
import {
  Play,
  Square,
  ClipboardCopy,
  FileJson,
  FileText,
  FileSpreadsheet,
  Plus,
  Gauge,
  Timer,
  Film,
  Flame,
  CircleAlert,
  LayoutList,
  Wand2,
  Smartphone,
  Clapperboard,
  Download,
  Copy,
  Check,
  Captions,
  NotebookText,
  TriangleAlert,
} from "lucide-react";
import SceneCard from "./SceneCard.jsx";
import {
  buildAllPromptsText,
  buildCombinedVisualPrompt,
  formatSeconds,
  formatClock,
  formatVisualPromptForTool,
  pacingFit,
  splitIntoCues,
} from "../utils/pacing.js";

const TIMELINE_SEGMENT_STYLES = {
  HOOK: "border-amber/50 bg-amber/20 text-amber hover:bg-amber/30",
  CONTEXT: "border-sky-400/50 bg-sky-400/15 text-sky-300 hover:bg-sky-400/25",
  INSIGHT: "border-emerald/50 bg-emerald/15 text-emerald hover:bg-emerald/25",
  TWIST: "border-violet-400/50 bg-violet-400/15 text-violet-300 hover:bg-violet-400/25",
  CTA: "border-rose-400/50 bg-rose-400/15 text-rose-300 hover:bg-rose-400/25",
};

const ROLE_BADGE_STYLES = {
  HOOK: "border-amber/40 bg-amber/10 text-amber",
  CONTEXT: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  INSIGHT: "border-emerald/40 bg-emerald/10 text-emerald",
  TWIST: "border-violet-400/40 bg-violet-400/10 text-violet-300",
  CTA: "border-rose-400/40 bg-rose-400/10 text-rose-300",
};

const TABS = [
  { id: "blueprint", labelKey: "blueprintTab", shortKey: "blueprintShort", icon: LayoutList },
  { id: "preview", labelKey: "previewTab", shortKey: "previewShort", icon: Smartphone },
  { id: "visuals", labelKey: "visualsTab", shortKey: "visualsShort", icon: Clapperboard },
  { id: "export", labelKey: "exportTab", shortKey: "exportShort", icon: Download },
];

const AI_TOOLS = ["Universal", "Veo", "Kling", "Runway"];

function Stat({ icon: Icon, label, value, sub, accent }) {
  return (
    <div className="min-w-[110px] flex-1 rounded-lg border border-line bg-canvas px-3 py-2.5">
      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-faint">
        <Icon className={`h-3.5 w-3.5 ${accent || "text-muted"}`} />
        {label}
      </div>
      <div className="text-[17px] font-bold tabular-nums leading-none text-ink">
        {value}
      </div>
      {sub && (
        <div className="mt-1 text-[11px] leading-none text-faint">{sub}</div>
      )}
    </div>
  );
}

function TabEmpty({ t }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-card px-6 py-8 text-center">
      <Film className="mb-3 h-8 w-8 text-faint" />
      <p className="max-w-sm text-[13px] leading-relaxed text-muted">
        {t("emptyTabHint")}
      </p>
    </div>
  );
}

function ExportCard({ icon: Icon, title, desc, actionLabel, onAction, disabled }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-card p-4">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas text-amber">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-bold text-ink">{title}</p>
          <p className="text-[12px] leading-snug text-faint">{desc}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onAction}
        disabled={disabled}
        className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-line bg-card-2 px-3.5 text-[13px] font-semibold text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
      >
        {actionLabel}
      </button>
    </div>
  );
}

function VisualPromptCard({ scene, index, styleAnchor, aiTool, onCopy, t }) {
  const [copied, setCopied] = useState(false);
  const prompt = formatVisualPromptForTool(scene.visualPrompt, styleAnchor, aiTool);
  const roleClass = ROLE_BADGE_STYLES[scene.role] || ROLE_BADGE_STYLES.CONTEXT;

  const handleCopy = async () => {
    await onCopy(prompt);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <article className="rounded-xl border border-line bg-card p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="text-[13px] font-bold text-ink">
          {t("scene", { n: index + 1 })}
        </span>
        <span
          className={`rounded-full border px-2 py-0.5 text-[10.5px] font-bold tracking-wide ${roleClass}`}
        >
          {scene.role}
        </span>
        <span className="rounded-full border border-line bg-canvas px-2 py-0.5 font-mono text-[11px] text-muted">
          {formatSeconds(scene.startSec)} – {formatSeconds(scene.endSec)}
        </span>
        <span className="ml-auto">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-card-2 px-3 text-[12.5px] font-semibold text-muted transition-colors hover:text-ink"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? t("copied") : t("copyAction")}
          </button>
        </span>
      </div>
      <p className="text-[13px] leading-relaxed text-muted">{prompt}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="rounded-full border border-line bg-card px-2 py-0.5 text-[10.5px] font-medium text-faint">
          9:16
        </span>
        <span className="rounded-full border border-line bg-card px-2 py-0.5 text-[10.5px] font-medium text-faint">
          {t("camera", { dir: scene.cameraDirection })}
        </span>
      </div>
    </article>
  );
}

export default function RightPanel({
  activeTab,
  onChangeTab,
  scenes,
  telemetry,
  targetDuration,
  maxClip,
  styleAnchor,
  isPlaying,
  activeSceneId,
  speakingSceneId,
  onPreviewAudio,
  onStopAudio,
  onCopyTts,
  onExportJson,
  onExportSrt,
  onExportShortSrt,
  onExportCsv,
  onExportMarkdown,
  onSelectScene,
  onAddScene,
  onVoiceoverChange,
  onPlayScene,
  onStopScene,
  onDeleteScene,
  onMoveScene,
  onCopy,
  notice,
  onTrySample,
  generating,
  t,
}) {
  const hook = telemetry.hook;
  // Judged on speech time vs target — the clip timeline is capped by
  // Max Clip Length and must not make an over-long script look fine.
  const fit = pacingFit(telemetry.speechSec, telemetry.totalSec, targetDuration);
  const overTarget = fit.overTarget;
  // Compact view: collapse every card's Visual & Motion Prompt block so
  // voiceovers can be scanned without excessive scrolling. Each card can
  // still be expanded individually.
  const [compact, setCompact] = useState(true); // compact by default: page stays scannable, toggle expands prompts
  const [aiTool, setAiTool] = useState("Universal");
  const [safeZone, setSafeZone] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  // Live 2–3 word caption for the 9:16 preview, synced to the active
  // scene's speech timing (same proportional math as the Shorts SRT).
  const activeSceneIndex = scenes.findIndex((s) => s.sceneId === activeSceneId);
  const previewScene = activeSceneIndex >= 0 ? scenes[activeSceneIndex] : scenes[0];
  const previewIndex = activeSceneIndex >= 0 ? activeSceneIndex : 0;
  const previewCues = useMemo(
    () => (previewScene ? splitIntoCues(previewScene.voiceover, 3) : []),
    [previewScene],
  );
  const [cueIndex, setCueIndex] = useState(0);
  useEffect(() => {
    if (!isPlaying || !previewScene || previewCues.length === 0) {
      setCueIndex(0);
      return;
    }
    setCueIndex(0);
    const perCue = Math.max(
      400,
      ((previewScene.speechSec || previewScene.durationSec) / previewCues.length) * 1000,
    );
    const id = window.setInterval(() => {
      setCueIndex((i) => Math.min(i + 1, previewCues.length - 1));
    }, perCue);
    return () => window.clearInterval(id);
  }, [isPlaying, previewScene, previewCues]);

  const handleCopyAllPrompts = async () => {
    await onCopy(buildAllPromptsText(scenes, styleAnchor, aiTool));
    setCopiedAll(true);
    window.setTimeout(() => setCopiedAll(false), 1600);
  };

  const activeTabMeta = TABS.find((tab) => tab.id === activeTab) || TABS[0];
  const ActiveTabIcon = activeTabMeta.icon;

  return (
    <section id="tab-content" className="flex scroll-mt-20 flex-col gap-3 lg:scroll-mt-6">
      {/* Visible tab heading so a tab switch is obvious even when the
          content area is already in view. */}
      <div key={activeTab} className="animate-fade-up flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber text-[#02113f]">
          <ActiveTabIcon className="h-4.5 w-4.5" />
        </span>
        <h2 className="font-display text-[20px] font-extrabold tracking-tight text-white">
          {t(activeTabMeta.labelKey)}
        </h2>
      </div>
      {/* Notice (fallback / errors) */}
      {notice && (
        <div className="flex items-start gap-2 rounded-xl border border-amber/40 bg-amber/10 px-3.5 py-3 text-[13px] leading-relaxed text-amber">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Pacing Telemetry — always visible at the top of the right panel */}
      <div className="rounded-xl border border-line bg-card p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-semibold text-ink">
            {t("pacingTelemetry")}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${
              hook.strength === "Strong"
                ? "border-emerald/40 bg-emerald/10 text-emerald"
                : hook.strength === "None"
                  ? "border-line bg-card-2 text-muted"
                  : "border-amber/40 bg-amber/10 text-amber"
            }`}
            title={hook.reason}
          >
            <Flame className="h-3 w-3" />
            {t("hookLabel")}: {hook.strength === "None" ? "—" : t(hook.strength === "Strong" ? "hookStrong" : "hookWeak")}
          </span>
          <span className="text-[11.5px] text-faint">{hook.reason}</span>
        </div>

        <div className="flex flex-wrap gap-2">
          <Stat
            icon={LayoutList}
            label={t("totalWords")}
            value={telemetry.totalWords}
            sub={t(scenes.length === 1 ? "sceneOne" : "sceneMany", { n: scenes.length })}
          />
          <Stat
            icon={Timer}
            label={t("estSpeechTime")}
            value={formatClock(telemetry.speechSec)}
            sub={t("atWpm", { d: targetDuration })}
            accent={overTarget ? "text-amber" : "text-emerald"}
          />
          <Stat
            icon={Film}
            label={t("sceneCount")}
            value={scenes.length}
            sub={t("scenesInTimeline")}
            accent="text-emerald"
          />
          <Stat
            icon={Gauge}
            label={t("timelineLength")}
            value={formatSeconds(telemetry.totalSec)}
            sub={
              overTarget
                ? t("overTargetBy", { x: fit.overBy.toFixed(1) })
                : t("withinTarget", { d: targetDuration })
            }
            accent={overTarget || !fit.fitsClips ? "text-amber" : "text-emerald"}
          />
        </div>
        {scenes.length > 0 && !fit.fitsClips && (
          <div className="mt-2 flex items-start gap-2 rounded-lg border border-violet-400/50 bg-violet-400/10 px-3 py-2.5 text-[12.5px] leading-relaxed text-violet-300">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {t("scriptDoesNotFit", {
                speech: telemetry.speechSec.toFixed(1),
                timeline: telemetry.totalSec.toFixed(1),
              })}
            </span>
          </div>
        )}
      </div>

      {/* Segmented 4-tab bar */}
      <div
        className="hidden"
        role="tablist"
        aria-label="Studio workspace"
      >
        {TABS.map(({ id, labelKey, shortKey, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => onChangeTab(id)}
            className={`flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-1 text-[12px] font-semibold transition-colors sm:text-[12.5px] ${
              activeTab === id
                ? "bg-amber text-[#02113f]"
                : "text-muted hover:text-ink"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="hidden truncate md:inline">{t(labelKey)}</span>
            <span className="truncate md:hidden">{t(shortKey)}</span>
          </button>
        ))}
      </div>

      {/* Tab 1 — Blueprint */}
      {activeTab === "blueprint" && (
        scenes.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-card px-6 py-9 text-center">
            <Film className="mb-3 h-8 w-8 text-faint" />
            <p className="text-[14px] font-semibold text-ink">{t("noBlueprint")}</p>
            <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-muted">
              {t("noBlueprintHint")}
            </p>
            <button
              type="button"
              onClick={onTrySample}
              disabled={generating}
              className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-amber px-4 text-[13px] font-bold text-[#02113f] transition-colors hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Wand2 className="h-4 w-4" />
              {t("trySampleBlueprint")}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {/* Visual Beat Timeline Bar */}
            <div className="rounded-xl border border-line bg-card p-4">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-faint">
                <span>{t("timelineBar")}</span>
                <span className="tabular-nums">
                  {t("timelineBarHint", { total: formatSeconds(telemetry.totalSec) })}
                </span>
              </div>
              <div
                role="navigation"
                aria-label={t("timelineBar")}
                className="flex w-full gap-1 rounded-lg border border-line bg-canvas p-1"
              >
                {scenes.map((scene, i) => {
                  const segStyle =
                    TIMELINE_SEGMENT_STYLES[scene.role] ||
                    TIMELINE_SEGMENT_STYLES.CONTEXT;
                  const isSelected = activeSceneId === scene.sceneId;
                  return (
                    <button
                      key={scene.sceneId}
                      type="button"
                      onClick={() => onSelectScene(scene.sceneId)}
                      style={{
                        flexGrow: Math.max(scene.durationSec, 1),
                        flexBasis: 0,
                      }}
                      title={t("sceneTitle", { i: i + 1, role: scene.role, start: formatSeconds(scene.startSec), end: formatSeconds(scene.endSec) })}
                      className={`flex h-8 min-w-[28px] items-center justify-center gap-1 truncate rounded-md border px-1.5 text-[11px] font-bold transition-all ${segStyle} ${
                        isSelected ? "ring-2 ring-amber/70" : ""
                      }`}
                    >
                      <span>S{i + 1}</span>
                      <span className="hidden text-[10px] font-medium opacity-80 sm:inline">
                        {scene.durationSec.toFixed(1)}s
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">
                {t("sceneTimeline")}
              </span>
              <button
                type="button"
                onClick={() => setCompact((v) => !v)}
                aria-pressed={compact}
                className="inline-flex h-8 items-center gap-2 rounded-lg border border-line bg-card px-2.5 text-[12.5px] font-semibold text-muted transition-colors hover:text-ink"
              >
                <span
                  className={`relative h-4 w-7 shrink-0 rounded-full transition-colors ${
                    compact ? "bg-amber" : "bg-card-2 ring-1 ring-line"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-3 w-3 rounded-full bg-canvas transition-all ${
                      compact ? "left-3.5" : "left-0.5"
                    }`}
                  />
                </span>
                {t("compactView")}
              </button>
            </div>
            {scenes.map((scene, i) => (
              <SceneCard
                key={scene.sceneId}
                scene={scene}
                index={i}
                total={scenes.length}
                isActive={activeSceneId === scene.sceneId}
                isSpeaking={speakingSceneId === scene.sceneId}
                styleAnchor={styleAnchor}
                compact={compact}
                onVoiceoverChange={onVoiceoverChange}
                onPlayScene={onPlayScene}
                onStopScene={onStopScene}
                onDelete={onDeleteScene}
                onMove={onMoveScene}
                onCopy={onCopy}
                t={t}
              />
            ))}
            <button
              type="button"
              onClick={onAddScene}
              className="flex h-11 items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-card text-[13.5px] font-semibold text-muted transition-colors hover:border-amber/50 hover:text-amber"
            >
              <Plus className="h-4 w-4" />
              {t("addScene")}
            </button>
            <p className="text-center text-[11.5px] text-faint">
              {t("footerNote", { c: maxClip })}
            </p>
          </div>
        )
      )}

      {/* Tab 2 — 9:16 Preview */}
      {activeTab === "preview" && (
        scenes.length === 0 || !previewScene ? (
          <TabEmpty t={t} />
        ) : (
          <div className="flex flex-col items-center gap-4 rounded-xl border border-line bg-card p-4 sm:p-6">
            {/* Phone frame */}
            <div className="relative aspect-[9/16] w-full max-w-[300px] overflow-hidden rounded-[1.75rem] border border-line bg-canvas shadow-2xl shadow-black/50">
              {/* Safe-zone-aware padding: when the overlay guides are
                  on, content is inset past the right strip (14%) and
                  bottom strip (25%) so prompt text never sits under
                  the RIGHT-EDGE UI / BOTTOM UI guides. */}
              <div
                className={`absolute inset-0 flex flex-col p-4 transition-[padding] duration-300 ${
                  safeZone ? "pb-20 pr-14" : ""
                }`}
              >
                <div className="flex items-center gap-2">
                  {isPlaying && (
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald opacity-60" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald" />
                    </span>
                  )}
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10.5px] font-bold tracking-wide ${ROLE_BADGE_STYLES[previewScene.role] || ROLE_BADGE_STYLES.CONTEXT}`}
                  >
                    {t("scene", { n: previewIndex + 1 })} · {previewScene.role}
                  </span>
                </div>
                <p className="mt-4 text-[12px] leading-relaxed text-faint">
                  {buildCombinedVisualPrompt(previewScene.visualPrompt, styleAnchor)}
                </p>
                <span className="mt-2 self-start rounded-full border border-line bg-card px-2 py-0.5 text-[10.5px] font-medium text-faint">
                  {t("camera", { dir: previewScene.cameraDirection })}
                </span>
              </div>
              {/* Live Shorts-style caption, above the bottom UI zone */}
              <div
                className={`absolute bottom-[27%] left-3 text-center transition-[right] duration-300 ${
                  safeZone ? "right-14" : "right-3"
                }`}
              >
                <span
                  aria-live="polite"
                  className="inline-block rounded-md bg-black/55 px-2 py-1 text-[15px] font-bold leading-snug text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]"
                >
                  {previewCues[cueIndex] || previewScene.voiceover}
                </span>
              </div>
              {/* Safe-zone overlay: right-edge + bottom UI margins */}
              {safeZone && (
                <>
                  <div className="absolute bottom-0 right-0 top-0 w-[14%] border-l border-dashed border-amber/70 bg-amber/5">
                    <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[10px] font-semibold uppercase tracking-wider text-amber [writing-mode:vertical-rl]">
                      {t("safeZoneRight")}
                    </span>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 h-[25%] border-t border-dashed border-amber/70 bg-amber/5">
                    <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider text-amber">
                      {t("safeZoneBottom")}
                    </span>
                  </div>
                </>
              )}
            </div>
            {/* Playback controls */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {isPlaying ? (
                <button
                  type="button"
                  onClick={onStopAudio}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-rose-400/15 px-3.5 text-[13px] font-semibold text-rose-300 transition-colors hover:bg-rose-400/25"
                >
                  <Square className="h-4 w-4" />
                  {t("stopPreview")}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onPreviewAudio}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald px-3.5 text-[13px] font-semibold text-[#02113f] transition-colors hover:brightness-110"
                >
                  <Play className="h-4 w-4" />
                  {t("previewFullAudio")}
                </button>
              )}
              <span className="text-[12px] tabular-nums text-faint">
                {t("sceneOf", { n: previewIndex + 1, total: scenes.length })}
              </span>
            </div>
            {/* Safe-zone toggle */}
            <button
              type="button"
              onClick={() => setSafeZone((v) => !v)}
              aria-pressed={safeZone}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-line bg-card px-2.5 text-[12.5px] font-semibold text-muted transition-colors hover:text-ink"
            >
              <span
                className={`relative h-4 w-7 shrink-0 rounded-full transition-colors ${
                  safeZone ? "bg-amber" : "bg-card-2 ring-1 ring-line"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-3 w-3 rounded-full bg-canvas transition-all ${
                    safeZone ? "left-3.5" : "left-0.5"
                  }`}
                />
              </span>
              {t("safeZoneOverlay")}
            </button>
          </div>
        )
      )}

      {/* Tab 3 — Visuals & Shot List */}
      {activeTab === "visuals" && (
        scenes.length === 0 ? (
          <TabEmpty t={t} />
        ) : (
          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-line bg-card p-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="mb-1.5 block text-[12px] font-medium text-muted">
                    {t("targetAiTool")}
                  </span>
                  <div className="flex gap-1 rounded-lg border border-line bg-canvas p-1">
                    {AI_TOOLS.map((tool) => (
                      <button
                        key={tool}
                        type="button"
                        onClick={() => setAiTool(tool)}
                        className={`h-8 rounded-md px-3 text-[13px] font-semibold transition-colors ${
                          aiTool === tool
                            ? "bg-amber text-[#02113f]"
                            : "text-muted hover:text-ink"
                        }`}
                      >
                        {tool}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyAllPrompts}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-amber/15 px-3.5 text-[13px] font-semibold text-amber transition-colors hover:bg-amber/25"
                >
                  {copiedAll ? <Check className="h-4 w-4 text-emerald" /> : <Copy className="h-4 w-4" />}
                  {copiedAll ? t("copied") : t("copyAllPrompts")}
                </button>
              </div>
            </div>
            {scenes.map((scene, i) => (
              <VisualPromptCard
                key={scene.sceneId}
                scene={scene}
                index={i}
                styleAnchor={styleAnchor}
                aiTool={aiTool}
                onCopy={onCopy}
                t={t}
              />
            ))}
          </div>
        )
      )}

      {/* Tab 4 — Export Hub */}
      {activeTab === "export" && (
        scenes.length === 0 ? (
          <TabEmpty t={t} />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ExportCard
              icon={ClipboardCopy}
              title={t("voiceoverTitle")}
              desc={t("voiceoverDesc")}
              actionLabel={t("copyAction")}
              onAction={onCopyTts}
            />
            <ExportCard
              icon={FileJson}
              title={t("jsonTitle")}
              desc={t("jsonDesc")}
              actionLabel={t("exportAction")}
              onAction={onExportJson}
            />
            <ExportCard
              icon={FileText}
              title={t("srtTitle")}
              desc={t("srtDesc")}
              actionLabel={t("exportAction")}
              onAction={onExportSrt}
            />
            <ExportCard
              icon={Captions}
              title={t("shortSrtTitle")}
              desc={t("shortSrtDesc")}
              actionLabel={t("exportAction")}
              onAction={onExportShortSrt}
            />
            <ExportCard
              icon={FileSpreadsheet}
              title={t("csvTitle")}
              desc={t("csvDesc")}
              actionLabel={t("exportAction")}
              onAction={onExportCsv}
            />
            <ExportCard
              icon={NotebookText}
              title={t("mdTitle")}
              desc={t("mdDesc")}
              actionLabel={t("exportAction")}
              onAction={onExportMarkdown}
            />
          </div>
        )
      )}
    </section>
  );
}
