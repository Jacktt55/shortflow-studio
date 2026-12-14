import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Eraser,
  FileText,
  Sparkles,
  Wand2,
  Loader2,
} from "lucide-react";
import { PRESET_NAMES, SAMPLE_TEMPLATES, SAMPLE_TEMPLATES_ID, TEMPLATE_NAMES, TEMPLATE_NAMES_ID } from "../services/generator.js";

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
  scriptLangNote,
  onGenerate,
  generating,
  engineNote,
  uiLang,
  t,
}) {
  const charCount = source.length;
  const [presetOpen, setPresetOpen] = useState(false);
  const presetRef = useRef(null);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const templatesRef = useRef(null);
  const [activeTemplate, setActiveTemplate] = useState(null);

  // Close the custom menus on outside tap/click or Escape.
  useEffect(() => {
    if (!presetOpen && !templatesOpen) return;
    const onPointerDown = (e) => {
      if (presetOpen && presetRef.current && !presetRef.current.contains(e.target)) {
        setPresetOpen(false);
      }
      if (templatesOpen && templatesRef.current && !templatesRef.current.contains(e.target)) {
        setTemplatesOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setPresetOpen(false);
        setTemplatesOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [presetOpen, templatesOpen]);

  const handlePresetChange = (name) => {
    setPreset(name);
  };

  return (
    <section className="flex flex-col gap-3">
      {/* Source material */}
      <div className="rounded-xl border border-line bg-card p-4">
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="source-input" className="flex items-center gap-2 text-[13px] font-semibold text-ink">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber text-[12px] font-extrabold text-[#02113f]">1</span>
            {t("sourceMaterial")}
          </label>
          <span className="text-[11px] font-medium tabular-nums text-faint">
            {t("chars", { n: charCount.toLocaleString(uiLang === "id" ? "id-ID" : "en-US") })}
          </span>
        </div>
        <textarea
          id="source-input"
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setActiveTemplate(null);
          }}
          placeholder={t("sourcePlaceholder")}
          rows={5}
          className="w-full resize-y rounded-lg border border-line bg-canvas px-3 py-2.5 text-[13.5px] leading-relaxed text-ink placeholder:text-faint focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
        />
        <div className="mt-2 flex items-start gap-2">
          {/* Templates dropdown (same custom-menu pattern as Visual Preset). */}
          <div className="relative flex-1" ref={templatesRef}>
            <button
              type="button"
              onClick={() => setTemplatesOpen((v) => !v)}
              aria-haspopup="listbox"
              aria-expanded={templatesOpen}
              className="flex h-8 w-full items-center justify-between gap-2 rounded-lg border border-line bg-card-2 px-3 text-[12.5px] font-medium text-muted transition-colors hover:border-amber/50 hover:text-ink"
            >
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{activeTemplate || t("templates")}</span>
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 transition-transform ${templatesOpen ? "rotate-180" : ""}`}
              />
            </button>
            {templatesOpen && (
              <ul
                role="listbox"
                className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-lg border border-line bg-card shadow-xl shadow-black/60"
              >
                {(uiLang === "id" ? TEMPLATE_NAMES_ID : TEMPLATE_NAMES).map((name) => (
                  <li key={name}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={activeTemplate === name}
                      onClick={() => {
                        setSource((uiLang === "id" ? SAMPLE_TEMPLATES_ID : SAMPLE_TEMPLATES)[name]);
                        setActiveTemplate(name);
                        setTemplatesOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-[13px] transition-colors hover:bg-white/[0.04] ${
                        activeTemplate === name
                          ? "font-semibold text-amber"
                          : "text-ink"
                      }`}
                    >
                      {name}
                      {activeTemplate === name && (
                        <Check className="h-4 w-4 shrink-0" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setSource("");
              setActiveTemplate(null);
            }}
            disabled={!source}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-card-2 px-3 text-[12.5px] font-medium text-muted transition-colors hover:border-rose-400/50 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Eraser className="h-3.5 w-3.5" />
            {t("clear")}
          </button>
        </div>
      </div>

      {/* Global style anchor */}
      <div className="rounded-xl border border-line bg-card p-4">
        <label htmlFor="style-anchor" className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-ink">
          <Sparkles className="h-3.5 w-3.5 text-amber" />
          {t("styleAnchor")}
        </label>
        <textarea
          id="style-anchor"
          rows={3}
          value={styleAnchor}
          onChange={(e) => setStyleAnchor(e.target.value)}
          placeholder={t("styleAnchorPlaceholder")}
          className="min-h-[6.75rem] w-full resize-y rounded-lg border border-line bg-canvas px-3 py-2.5 text-[13px] leading-relaxed text-ink placeholder:text-faint focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40 sm:min-h-0"
        />
        <p className="mt-2 text-[12px] leading-relaxed text-faint">
          {t("styleAnchorNote")}
        </p>
      </div>

      {/* Production settings */}
      <div className="rounded-xl border border-line bg-card p-4">
        <h2 className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-ink">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand text-[12px] font-extrabold text-white">2</span>
          {t("productionSettings")}
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <span className="mb-1.5 block text-[12px] font-medium text-muted">
            {t("targetDuration")}
          </span>
          <div className="flex gap-1 rounded-lg border border-line bg-canvas p-1">
            {[30, 45, 60].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setTargetDuration(d)}
                className={`h-8 flex-1 rounded-md text-[13px] font-semibold transition-colors ${
                  targetDuration === d
                    ? "bg-amber text-[#02113f]"
                    : "text-muted hover:text-ink"
                }`}
              >
                {d}s
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[12px] font-medium text-muted">
            {t("maxClipLength")}
          </span>
          <div className="flex gap-1 rounded-lg border border-line bg-canvas p-1">
            {[5, 8, 10].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setMaxClip(c)}
                className={`h-8 flex-1 rounded-md text-[13px] font-semibold transition-colors ${
                  maxClip === c
                    ? "bg-amber text-[#02113f]"
                    : "text-muted hover:text-ink"
                }`}
              >
                {c}s
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-faint">
            {t("maxClipNote")}
          </p>
        </div>

        <div>
          <label htmlFor="visual-preset" className="mb-1.5 block text-[12px] font-medium text-muted">
            {t("visualPreset")}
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
            {t("presetNote")}
          </p>
        </div>

        <div>
          <span className="mb-1.5 block text-[12px] font-medium text-muted">
            {t("language")}
          </span>
          <div className="flex gap-1 rounded-lg border border-line bg-canvas p-1">
            {["Indonesian", "English"].map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`h-8 flex-1 rounded-md text-[13px] font-semibold transition-colors ${
                  language === lang
                    ? "bg-amber text-[#02113f]"
                    : "text-muted hover:text-ink"
                }`}
              >
                {lang === "Indonesian" ? t("langIndonesian") : t("langEnglish")}
              </button>
            ))}
          </div>
          {scriptLangNote && (
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-faint">
              {scriptLangNote}
            </p>
          )}
        </div>
        </div>
      </div>

      {/* Generate */}
      <button
        type="button"
        onClick={onGenerate}
        disabled={generating || !source.trim()}
        aria-describedby={!source.trim() ? "generate-hint" : undefined}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber text-[15px] font-bold text-[#02113f] shadow-[0_8px_24px_-8px_rgba(245,158,11,0.6)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {generating ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            {t("generating")}
          </>
        ) : (
          <>
            <Wand2 className="h-5 w-5" />
            {t("generate")}
          </>
        )}
      </button>
      {!source.trim() && !generating && (
        <p id="generate-hint" className="-mt-1 text-center text-[12px] font-medium leading-relaxed text-amber">
          {t("generateHintEmpty")}
        </p>
      )}
      {engineNote && (
        <p className="text-center text-[12px] leading-relaxed text-faint">
          {engineNote}
        </p>
      )}
    </section>
  );
}
