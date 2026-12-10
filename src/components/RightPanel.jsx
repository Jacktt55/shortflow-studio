import { useState } from "react";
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
} from "lucide-react";
import SceneCard from "./SceneCard.jsx";
import { formatClock, formatSeconds } from "../utils/pacing.js";
const TIMELINE_SEGMENT_STYLES = {
  HOOK: "border-amber/50 bg-amber/20 text-amber hover:bg-amber/30",
  CONTEXT: "border-sky-400/50 bg-sky-400/15 text-sky-300 hover:bg-sky-400/25",
  INSIGHT: "border-emerald/50 bg-emerald/15 text-emerald hover:bg-emerald/25",
  TWIST: "border-violet-400/50 bg-violet-400/15 text-violet-300 hover:bg-violet-400/25",
  CTA: "border-rose-400/50 bg-rose-400/15 text-rose-300 hover:bg-rose-400/25",
};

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

export default function RightPanel({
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
  onExportCsv,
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
  const overTarget = telemetry.totalSec > targetDuration + 0.5;
  // Compact view: collapse every card's Visual & Motion Prompt block so
  // voiceovers can be scanned without excessive scrolling. Each card can
  // still be expanded individually.
  const [compact, setCompact] = useState(false);

  return (
    <section className="flex flex-col gap-4">
      {/* Notice (fallback / errors) */}
      {notice && (
        <div className="flex items-start gap-2 rounded-xl border border-amber/40 bg-amber/10 px-3.5 py-3 text-[13px] leading-relaxed text-amber">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Metrics + export bar */}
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

        <div className="mb-3 flex flex-wrap gap-2">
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
            accent="text-emerald"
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
                ? t("overTargetBy", { x: (telemetry.totalSec - targetDuration).toFixed(1) })
                : t("withinTarget", { d: targetDuration })
            }
            accent={overTarget ? "text-amber" : "text-emerald"}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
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
                disabled={scenes.length === 0}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald px-3.5 text-[13px] font-semibold text-canvas transition-colors hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Play className="h-4 w-4" />
                {t("previewFullAudio")}
              </button>
            )}
            <button
              type="button"
              onClick={onCopyTts}
              disabled={scenes.length === 0}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-card-2 px-3.5 text-[13px] font-semibold text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ClipboardCopy className="h-4 w-4" />
              {t("copyCleanVoiceover")}
            </button>
          </div>
          <div className="flex items-center gap-0.5 rounded-lg border border-line bg-canvas p-0.5">
            <button
              type="button"
              onClick={onExportJson}
              disabled={scenes.length === 0}
              className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-semibold text-muted transition-colors hover:bg-white/[0.04] hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FileJson className="h-4 w-4" />
              {t("exportJson")}
            </button>
            <button
              type="button"
              onClick={onExportSrt}
              disabled={scenes.length === 0}
              className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-semibold text-muted transition-colors hover:bg-white/[0.04] hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FileText className="h-4 w-4" />
              {t("exportSrt")}
            </button>
            <button
              type="button"
              onClick={onExportCsv}
              disabled={scenes.length === 0}
              className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-semibold text-muted transition-colors hover:bg-white/[0.04] hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FileSpreadsheet className="h-4 w-4" />
              {t("exportCsv")}
            </button>
          </div>
        </div>
        {/* Visual Beat Timeline Bar */}
        {scenes.length > 0 && (
          <div className="mt-3 border-t border-line pt-3">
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
        )}
      </div>

      {/* Scene timeline */}
      {scenes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-card px-6 py-16 text-center">
          <Film className="mb-3 h-8 w-8 text-faint" />
          <p className="text-[14px] font-semibold text-ink">{t("noBlueprint")}</p>
          <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-muted">
            {t("noBlueprintHint")}
          </p>
          <button
            type="button"
            onClick={onTrySample}
            disabled={generating}
            className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-amber px-4 text-[13px] font-bold text-canvas transition-colors hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Wand2 className="h-4 w-4" />
            {t("trySampleBlueprint")}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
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
      )}
    </section>
  );
}
