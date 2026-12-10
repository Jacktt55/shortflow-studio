import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  FileText,
  Sparkles,
  Wand2,
  Loader2,
} from "lucide-react";
import { PRESET_NAMES, SAMPLE_BRIEF, VISUAL_PRESETS } from "../services/generator.js";

export default function LeftPanel({
  source,
  setSource,
  styleAnchor,
  setStyleAnchor,
  preset,
  setPreset,
  targetDuration,
  setTargetDuration,
  maxClip,
  setMaxClip,
  language,
  setLanguage,
  onGenerate,
  generating,
  engineNote,
}) {
  const charCount = source.length;
  const [presetOpen, setPresetOpen] = useState(false);
  const presetRef = useRef(null);

  // Close the custom preset menu on outside tap/click or Escape.
  useEffect(() => {
    if (!presetOpen) return;
    const onPointerDown = (e) => {
      if (presetRef.current && !presetRef.current.contains(e.target)) {
        setPresetOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setPresetOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [presetOpen]);

  const handlePresetChange = (name) => {
    setPreset(name);
  };

  return (
    <section className="flex flex-col gap-4">
      {/* Source material */}
      <div className="rounded-xl border border-line bg-card p-4">
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="source-input" className="text-[13px] font-semibold text-ink">
            Source Material
          </label>
          <span className="text-[11px] font-medium tabular-nums text-faint">
            {charCount.toLocaleString("en-US")} chars
          </span>
        </div>
        <textarea
          id="source-input"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          placeholder="Paste raw article, notes, or a rough video idea..."
          rows={7}
          className="w-full resize-y rounded-lg border border-line bg-canvas px-3 py-2.5 text-[13.5px] leading-relaxed text-ink placeholder:text-faint focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
        />
        <button
          type="button"
          onClick={() => {
            setSource(SAMPLE_BRIEF);
            if (!styleAnchor.trim()) {
              setStyleAnchor(
                VISUAL_PRESETS[preset] || VISUAL_PRESETS["Cinematic 9:16 Realism"],
              );
            }  
            }}
          className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-card-2 px-3 text-[12.5px] font-medium text-muted transition-colors hover:border-amber/50 hover:text-ink"
        >
          <FileText className="h-3.5 w-3.5" />
          Load Sample
        </button>
      </div>

      {/* Global style anchor */}
      <div className="rounded-xl border border-line bg-card p-4">
        <label htmlFor="style-anchor" className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-ink">
          <Sparkles className="h-3.5 w-3.5 text-amber" />
          Global Visual / Style Anchor
        </label>
        <textarea
          id="style-anchor"
          rows={2}
          value={styleAnchor}
          onChange={(e) => setStyleAnchor(e.target.value)}
          placeholder="e.g., Warm cinematic lighting, shallow depth of field, modern minimalist aesthetic, consistent deep slate and amber color grade"
          className="w-full  resize-y rounded-lg border border-line bg-canvas px-3 py-2.5 text-[13px] leading-relaxed text-ink placeholder:text-faint focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
        />
        <p className="mt-2 text-[12px] leading-relaxed text-faint">
          Automatically injected into every scene&rsquo;s visual prompt, so the
          look stays consistent across all clips.
        </p>
      </div>

      {/* Production settings */}
      <div className="rounded-xl border border-line bg-card p-4">
        <h2 className="mb-3 text-[13px] font-semibold text-ink">
          Production Settings
        </h2>

        <div className="mb-3">
          <span className="mb-1.5 block text-[12px] font-medium text-muted">
            Target Duration
          </span>
          <div className="flex gap-1 rounded-lg border border-line bg-canvas p-1">
            {[30, 45, 60].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setTargetDuration(d)}
                className={`h-8 flex-1 rounded-md text-[13px] font-semibold transition-colors ${
                  targetDuration === d
                    ? "bg-amber text-canvas"
                    : "text-muted hover:text-ink"
                }`}
              >
                {d}s
              </button>
            ))}
          </div>
        </div>

        <div className="mb-3">
          <span className="mb-1.5 block text-[12px] font-medium text-muted">
            Max Clip Length
          </span>
          <div className="flex gap-1 rounded-lg border border-line bg-canvas p-1">
            {[5, 8, 10].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setMaxClip(c)}
                className={`h-8 flex-1 rounded-md text-[13px] font-semibold transition-colors ${
                  maxClip === c
                    ? "bg-amber text-canvas"
                    : "text-muted hover:text-ink"
                }`}
              >
                {c}s
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-faint">
            Matches AI video generator clip limits and fast Shorts pacing.
          </p>
        </div>

        <div className="mb-3">
          <label htmlFor="visual-preset" className="mb-1.5 block text-[12px] font-medium text-muted">
            Visual Preset
          </label>
          {/* Custom dropdown (styled with the app tokens on every screen —
              a native <select> opens the OS sheet on mobile, which breaks
              the dark studio look). */}
          <div className="relative" ref={presetRef}>
            <button
              type="button"
              onClick={() => setPresetOpen((v) => !v)}
              aria-haspopup="listbox"
              aria-expanded={presetOpen}
              className="flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-line bg-canvas px-2.5 text-[13px] text-ink focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
            >
              <span className="truncate">{preset}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-muted transition-transform ${presetOpen ? "rotate-180" : ""}`}
              />
            </button>
            {presetOpen && (
              <ul
                role="listbox"
                className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-lg border border-line bg-card shadow-xl shadow-black/60"
              >
                {PRESET_NAMES.map((name) => (
                  <li key={name}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={preset === name}
                      onClick={() => {
                        handlePresetChange(name);
                        setPresetOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-[13px] transition-colors hover:bg-white/[0.04] ${
                        preset === name
                          ? "font-semibold text-amber"
                          : "text-ink"
                      }`}
                    >
                      {name}
                      {preset === name && (
                        <Check className="h-4 w-4 shrink-0" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-faint">
            Applies a smart default to the Style Anchor above — you can still
            customise it afterwards.
          </p>
        </div>

        <div>
          <span className="mb-1.5 block text-[12px] font-medium text-muted">
            Language
          </span>
          <div className="flex gap-1 rounded-lg border border-line bg-canvas p-1">
            {["Indonesian", "English"].map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`h-8 flex-1 rounded-md text-[13px] font-semibold transition-colors ${
                  language === lang
                    ? "bg-amber text-canvas"
                    : "text-muted hover:text-ink"
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Generate */}
      <button
        type="button"
        onClick={onGenerate}
        disabled={generating}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber text-[15px] font-bold text-canvas shadow-[0_8px_24px_-8px_rgba(245,158,11,0.6)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {generating ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Generating blueprint...
          </>
        ) : (
          <>
            <Wand2 className="h-5 w-5" />
            Generate Retention Blueprint
          </>
        )}
      </button>
      {engineNote && (
        <p className="text-center text-[12px] leading-relaxed text-faint">
          {engineNote}
        </p>
      )}
    </section>
  );
}
