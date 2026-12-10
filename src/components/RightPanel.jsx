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
}) {
  const hook = telemetry.hook;
  const overTarget = telemetry.totalSec > targetDuration + 0.5;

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
            Pacing Telemetry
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
            Hook: {hook.strength === "None" ? "—" : hook.strength}
          </span>
          <span className="text-[11.5px] text-faint">{hook.reason}</span>
        </div>

        <div className="mb-3 flex flex-wrap gap-2">
          <Stat
            icon={LayoutList}
            label="Total Words"
            value={telemetry.totalWords}
            sub={`${scenes.length} scene${scenes.length === 1 ? "" : "s"}`}
          />
          <Stat
            icon={Timer}
            label="Est. Speech Time"
            value={formatClock(telemetry.speechSec)}
            sub={`at 135 WPM · target ${targetDuration}s`}
            accent="text-emerald"
          />
          <Stat
            icon={Film}
            label="Scene Count"
            value={scenes.length}
            sub="scenes in timeline"
            accent="text-emerald"
          />
          <Stat
            icon={Gauge}
            label="Timeline Length"
            value={formatSeconds(telemetry.totalSec)}
            sub={
              overTarget
                ? `over target by ${(telemetry.totalSec - targetDuration).toFixed(1)}s`
                : `within ${targetDuration}s target`
            }
            accent={overTarget ? "text-amber" : "text-emerald"}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {isPlaying ? (
            <button
              type="button"
              onClick={onStopAudio}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-rose-400/15 px-3.5 text-[13px] font-semibold text-rose-300 transition-colors hover:bg-rose-400/25"
            >
              <Square className="h-4 w-4" />
              Stop Preview
            </button>
          ) : (
            <button
              type="button"
              onClick={onPreviewAudio}
              disabled={scenes.length === 0}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald px-3.5 text-[13px] font-semibold text-canvas transition-colors hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Play className="h-4 w-4" />
              Preview Full Audio
            </button>
          )}
          <button
            type="button"
            onClick={onCopyTts}
            disabled={scenes.length === 0}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-card-2 px-3.5 text-[13px] font-semibold text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ClipboardCopy className="h-4 w-4" />
            Copy Clean Voiceover
          </button>
          <button
            type="button"
            onClick={onExportJson}
            disabled={scenes.length === 0}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-card-2 px-3.5 text-[13px] font-semibold text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileJson className="h-4 w-4" />
            Export Production JSON
          </button>
          <button
            type="button"
            onClick={onExportSrt}
            disabled={scenes.length === 0}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-card-2 px-3.5 text-[13px] font-semibold text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileText className="h-4 w-4" />
            Export .SRT
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            disabled={scenes.length === 0}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-card-2 px-3.5 text-[13px] font-semibold text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export .CSV
          </button>
        </div>
        {/* Visual Beat Timeline Bar */}
        {scenes.length > 0 && (
          <div className="mt-3 border-t border-line pt-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-faint">
              <span>Visual Beat Timeline Bar</span>
              <span className="tabular-nums">
                {formatSeconds(telemetry.totalSec)} total · click a beat to jump
              </span>
            </div>
            <div
              role="navigation"
              aria-label="Visual Beat Timeline Bar"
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
                    title={`Scene ${i + 1} · ${scene.role} (${formatSeconds(scene.startSec)} – ${formatSeconds(scene.endSec)})`}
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
          <p className="text-[14px] font-semibold text-ink">No blueprint yet</p>
          <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-muted">
            Paste source material on the left, pick your settings, then hit
            &ldquo;Generate Retention Blueprint&rdquo; to build your scene
            timeline here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {scenes.map((scene, i) => (
            <SceneCard
              key={scene.sceneId}
              scene={scene}
              index={i}
              total={scenes.length}
              isActive={activeSceneId === scene.sceneId}
              isSpeaking={speakingSceneId === scene.sceneId}
              styleAnchor={styleAnchor}
              onVoiceoverChange={onVoiceoverChange}
              onPlayScene={onPlayScene}
              onStopScene={onStopScene}
              onDelete={onDeleteScene}
              onMove={onMoveScene}
              onCopy={onCopy}
            />
          ))}
          <button
            type="button"
            onClick={onAddScene}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-card text-[13.5px] font-semibold text-muted transition-colors hover:border-amber/50 hover:text-amber"
          >
            <Plus className="h-4 w-4" />
            Add Scene
          </button>
          <p className="text-center text-[11.5px] text-faint">
            Max clip length {maxClip}s · voiceover costed at 135 WPM · edit
            any voiceover and every timestamp recalculates live.
          </p>
        </div>
      )}
    </section>
  );
}
