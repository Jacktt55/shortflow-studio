import {
  Play,
  Square,
  ClipboardCopy,
  FileJson,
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
            label="Total Frames"
            value={telemetry.totalFrames.toLocaleString()}
            sub="@ 30fps"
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
            Copy Clean TTS
          </button>
          <button
            type="button"
            onClick={onExportJson}
            disabled={scenes.length === 0}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-card-2 px-3.5 text-[13px] font-semibold text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileJson className="h-4 w-4" />
            Export Timeline JSON
          </button>
        </div>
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
            Max clip chunk {maxClip}s · voiceover costed at 135 WPM · frames at
            30fps · edit any voiceover and every timestamp recalculates live.
          </p>
        </div>
      )}
    </section>
  );
}
