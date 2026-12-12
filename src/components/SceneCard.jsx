import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Play,
  Square,
  Timer,
  Trash2,
  TriangleAlert,
  Sparkles,
  Clapperboard,
} from "lucide-react";
import { buildCombinedVisualPrompt, formatSeconds } from "../utils/pacing.js";

const ROLE_STYLES = {
  HOOK: "border-amber/40 bg-amber/10 text-amber",
  CONTEXT: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  INSIGHT: "border-emerald/40 bg-emerald/10 text-emerald",
  TWIST: "border-violet-400/40 bg-violet-400/10 text-violet-300",
  CTA: "border-rose-400/40 bg-rose-400/10 text-rose-300",
};

export default function SceneCard({
  scene,
  index,
  total,
  isActive,
  isSpeaking,
  styleAnchor,
  compact,
  onVoiceoverChange,
  onPlayScene,
  onStopScene,
  onDelete,
  onMove,
  onCopy,
  t,
}) {
  const [copied, setCopied] = useState(null);
  // Per-card override for the Visual & Motion Prompt block: null follows
  // the global Compact View toggle, true/false forces open/closed.
  const [promptOverride, setPromptOverride] = useState(null);
  const promptOpen = promptOverride ?? !compact;
  // Voiceover textarea auto-fits its content so 2+ line voiceovers
  // never clip behind a cramped internal scrollbar (Compact View
  // previously forced rows={1}).
  const voiceoverRef = useRef(null);
  useEffect(() => {
    const el = voiceoverRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [scene.voiceover, compact]);

  const combinedPrompt = buildCombinedVisualPrompt(scene.visualPrompt, styleAnchor);

  const handleCopy = async (key, text) => {
    await onCopy(text);
    setCopied(key);
    window.setTimeout(() => setCopied(null), 1600);
  };

  const roleClass = ROLE_STYLES[scene.role] || ROLE_STYLES.CONTEXT;

  return (
    <article id={`scene-card-${scene.sceneId}`}
      className={`animate-fade-up rounded-xl border bg-card p-4 transition-colors ${
        isActive
          ? "border-amber/70 shadow-[0_0_0_1px_rgba(245,158,11,0.4),0_8px_28px_-12px_rgba(245,158,11,0.5)]"
          : "border-line"
      }`}
    >
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-ink">
          <Clapperboard className="h-4 w-4 text-faint" />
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
        <span className="text-[11.5px] tabular-nums text-faint">
          {t("sceneWords", { n: scene.words, s: scene.speechSec.toFixed(1) })}
        </span>
        {scene.overrun && (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber/50 bg-amber/10 px-2 py-0.5 text-[11px] font-semibold text-amber">
            <TriangleAlert className="h-3 w-3" />
            {t("voTooLong", { speech: scene.speechSec.toFixed(1), clip: scene.durationSec.toFixed(1) })}
          </span>
        )}
        {scene.durationSec > 6.0 && (
          <span className="inline-flex items-center gap-1 rounded-full border border-violet-400/50 bg-violet-400/10 px-2 py-0.5 text-[11px] font-semibold text-violet-300">
            <Timer className="h-3 w-3" />
            {t("retentionWarning", { d: scene.durationSec.toFixed(1) })}
          </span>
        )}
        <span className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(index, -1)}
            disabled={index === 0}
            title={t("moveUp")}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-line text-muted transition-colors hover:text-ink disabled:opacity-30"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onMove(index, 1)}
            disabled={index === total - 1}
            title={t("moveDown")}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-line text-muted transition-colors hover:text-ink disabled:opacity-30"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(index)}
            title={t("deleteScene")}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-line text-muted transition-colors hover:border-rose-400/50 hover:text-rose-300"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </span>
      </div>
      {/* Hook variations for Scene 1 */}
      {index === 0 && Array.isArray(scene.hookOptions) && scene.hookOptions.length > 0 && (
        <div className="mb-3 rounded-lg border border-amber/25 bg-amber/[0.04] p-2.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-amber">
            <Sparkles className="h-3.5 w-3.5" />
            {t("hookVariations")}
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
            {scene.hookOptions.map((option, optIdx) => {
              const selected = (scene.voiceover || "").trim() === option.trim();
              return (
                <button
                  key={`${optIdx}-${option.slice(0, 16)}`}
                  type="button"
                  onClick={() => onVoiceoverChange(index, option)}
                  aria-pressed={selected}
                  className={`rounded-lg border px-2.5 py-2 text-left text-[12px] leading-snug transition-colors ${
                    selected
                      ? "border-amber bg-amber/15 font-medium text-ink"
                      : "border-line bg-canvas text-muted hover:border-amber/50 hover:text-ink"
                  }`}
                >
                  <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-wider text-amber">
                    {t("hookOption", { n: optIdx + 1 })}
                  </span>
                  {option}
                </button>
              );
            })}
          </div>
        </div>
      )}
      
      {/* Editable voiceover */}
      <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">
        {t("voiceover")}
      </label>
      <textarea
        ref={voiceoverRef}
        value={scene.voiceover}
        onChange={(e) => onVoiceoverChange(index, e.target.value)}
        rows={2}
        className="min-h-[3.5rem] w-full resize-y overflow-hidden rounded-lg border border-line bg-canvas px-3 py-2.5 text-[14px] leading-relaxed text-ink placeholder:text-faint focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
        placeholder={t("voiceoverPlaceholder")}
      />
      <div className="mt-2 flex items-center gap-2">
        {isSpeaking ? (
          <button
            type="button"
            onClick={onStopScene}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-rose-400/15 px-3 text-[12.5px] font-semibold text-rose-300 transition-colors hover:bg-rose-400/25"
          >
            <Square className="h-3.5 w-3.5" />
            {t("stop")}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onPlayScene(index)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-card-2 px-3 text-[12.5px] font-semibold text-muted transition-colors hover:text-ink"
          >
            <Play className="h-3.5 w-3.5" />
            {t("playScene")}
          </button>
        )}
        <button
          type="button"
          onClick={() => handleCopy("vo", scene.voiceover)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-card-2 px-3 text-[12.5px] font-semibold text-muted transition-colors hover:text-ink"
        >
          {copied === "vo" ? <Check className="h-3.5 w-3.5 text-emerald" /> : <Copy className="h-3.5 w-3.5" />}
          {copied === "vo" ? t("copied") : t("copyVo")}
        </button>
        <span className="ml-auto hidden text-[11.5px] tabular-nums text-faint sm:inline">
          {t("allocated", { d: scene.durationSec.toFixed(1) })}
        </span>
      </div>

      {/* Visual & motion prompt — the header (with Copy Prompt) always
          stays visible so the prompt can be copied even while collapsed. */}
      <div className="mt-3 rounded-lg border border-line bg-canvas p-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">
            {t("visualPrompt")}
          </span>
          <span className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPromptOverride(promptOpen ? false : true)}
              title={promptOpen ? t("hideVisualPrompt") : t("showVisualPrompt")}
              aria-expanded={promptOpen}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-card text-muted transition-colors hover:text-ink"
            >
              {promptOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => handleCopy("prompt", combinedPrompt)}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-line bg-card px-2.5 text-[12px] font-semibold text-muted transition-colors hover:text-ink"
            >
              {copied === "prompt" ? <Check className="h-3.5 w-3.5 text-emerald" /> : <Copy className="h-3.5 w-3.5" />}
              {copied === "prompt" ? t("copied") : t("copyPrompt")}
            </button>
          </span>
        </div>
        {promptOpen && (
          <>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{combinedPrompt}</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full border border-line bg-card px-2 py-0.5 text-[10.5px] font-medium text-faint">
                9:16 vertical framing
              </span>
              <span className="rounded-full border border-line bg-card px-2 py-0.5 text-[10.5px] font-medium text-faint">
                {t("camera", { dir: scene.cameraDirection })}
              </span>
              <span className="rounded-full border border-emerald/30 bg-emerald/10 px-2 py-0.5 text-[10.5px] font-medium text-emerald">
                {t("styleAnchorLocked")}
              </span>
            </div>
          </>
        )}
      </div>
    </article>
  );
}
