import { FileText, Sparkles, Wand2, Loader2 } from "lucide-react";
import { PRESET_NAMES, SAMPLE_BRIEF } from "../services/generator.js";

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
            {charCount.toLocaleString()} chars
          </span>
        </div>
        <textarea
          id="source-input"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          placeholder="Paste raw news, article, or rough idea..."
          rows={7}
          className="w-full resize-y rounded-lg border border-line bg-canvas px-3 py-2.5 text-[13.5px] leading-relaxed text-ink placeholder:text-faint focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
        />
        <button
          type="button"
          onClick={() => setSource(SAMPLE_BRIEF)}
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
          Global Character / Style Anchor
        </label>
        <input
          id="style-anchor"
          type="text"
          value={styleAnchor}
          onChange={(e) => setStyleAnchor(e.target.value)}
          placeholder="e.g., Minimalist white stickman with expressive posture on #0D0F14 dark grid background, crisp 2D vector lines"
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-[13px] text-ink placeholder:text-faint focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
        />
        <p className="mt-2 text-[12px] leading-relaxed text-faint">
          Locked into every scene&rsquo;s visual prompt automatically, so the
          character and look stay consistent across all clips — no drift.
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
            Max Clip Chunk
          </span>
          <div className="flex gap-1 rounded-lg border border-line bg-canvas p-1">
            {[8, 10].map((c) => (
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
          <select
            id="visual-preset"
            value={preset}
            onChange={(e) => handlePresetChange(e.target.value)}
            className="h-9 w-full rounded-lg border border-line bg-canvas px-2.5 text-[13px] text-ink focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
          >
            {PRESET_NAMES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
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
