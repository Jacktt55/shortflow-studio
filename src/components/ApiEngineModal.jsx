import { useState } from "react";
import { X, KeyRound, ShieldCheck, Cpu, Sparkles, Route, Trash2 } from "lucide-react";

export default function ApiEngineModal({ open, config, onClose, onSave }) {
  const [local, setLocal] = useState(config);

  if (!open) return null;

  const set = (patch) => setLocal((prev) => ({ ...prev, ...patch }));

  const handleSave = () => {
    onSave(local);
    onClose();
  };

  const handleClearKeys = () => {
    set({ geminiKey: "", openaiKey: "", openrouterKey: "" });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close API settings"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-[2px]"
      />
      <div className="animate-fade-up relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-card p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <span className="flex items-center gap-2 text-[15px] font-bold text-ink">
            <KeyRound className="h-4.5 w-4.5 text-amber" />
            API &amp; Engine
          </span>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:text-ink"
            title="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Provider selector */}
        <div className="mb-4 grid grid-cols-2 gap-2">
          {[
            { id: "heuristic", label: "Built-in", icon: Cpu, hint: "No key needed" },
            { id: "gemini", label: "Gemini", icon: Sparkles, hint: "3.5 Flash" },
            { id: "openai", label: "OpenAI", icon: Sparkles, hint: "Chat API" },
            { id: "openrouter", label: "OpenRouter", icon: Route, hint: "Free models" },
          ].map(({ id, label, icon: Icon, hint }) => (
            <button
              key={id}
              type="button"
              onClick={() => set({ provider: id })}
              className={`rounded-xl border px-3 py-3 text-left transition-colors ${
                local.provider === id
                  ? "border-amber/60 bg-amber/10"
                  : "border-line bg-canvas hover:border-muted/40"
              }`}
            >
              <Icon className={`mb-1.5 h-4 w-4 ${local.provider === id ? "text-amber" : "text-muted"}`} />
              <div className="text-[13px] font-bold text-ink">{label}</div>
              <div className="text-[11px] text-faint">{hint}</div>
            </button>
          ))}
        </div>

        {local.provider === "heuristic" && (
          <p className="mb-4 rounded-lg border border-emerald/30 bg-emerald/10 px-3 py-2.5 text-[13px] leading-relaxed text-emerald">
            The built-in heuristic engine is active. It chunks your source into
            retention-shaped beats, shapes a sub-12-word hook, and assigns
            roles and camera direction — no API key, no cost, works offline.
          </p>
        )}

        {local.provider === "gemini" && (
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <label htmlFor="gemini-model" className="mb-1.5 block text-[12px] font-medium text-muted">
                Model
              </label>
              <input
                id="gemini-model"
                type="text"
                value={local.geminiModel}
                onChange={(e) => set({ geminiModel: e.target.value })}
                className="h-9 w-full rounded-lg border border-line bg-canvas px-3 text-[13px] text-ink focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
              />
            </div>
            <div>
              <label htmlFor="gemini-key" className="mb-1.5 block text-[12px] font-medium text-muted">
                Gemini API Key
              </label>
              <input
                id="gemini-key"
                type="password"
                autoComplete="off"
                value={local.geminiKey}
                onChange={(e) => set({ geminiKey: e.target.value })}
                placeholder="AIza..."
                className="h-9 w-full rounded-lg border border-line bg-canvas px-3 text-[13px] text-ink placeholder:text-faint focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
              />
            </div>
            <p className="text-[12px] leading-relaxed text-faint">
              Calls the Gemini Generative Language API directly from your
              browser. If the call fails, ShortFlow falls back to the built-in
              engine automatically.
            </p>
          </div>
        )}

        {local.provider === "openai" && (
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <label htmlFor="openai-model" className="mb-1.5 block text-[12px] font-medium text-muted">
                Model
              </label>
              <input
                id="openai-model"
                type="text"
                value={local.openaiModel}
                onChange={(e) => set({ openaiModel: e.target.value })}
                className="h-9 w-full rounded-lg border border-line bg-canvas px-3 text-[13px] text-ink focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
              />
            </div>
            <div>
              <label htmlFor="openai-key" className="mb-1.5 block text-[12px] font-medium text-muted">
                OpenAI API Key
              </label>
              <input
                id="openai-key"
                type="password"
                autoComplete="off"
                value={local.openaiKey}
                onChange={(e) => set({ openaiKey: e.target.value })}
                placeholder="sk-..."
                className="h-9 w-full rounded-lg border border-line bg-canvas px-3 text-[13px] text-ink placeholder:text-faint focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
              />
            </div>
            <p className="text-[12px] leading-relaxed text-faint">
              Calls the OpenAI chat completions API directly from your browser
              with JSON mode. If the call fails, ShortFlow falls back to the
              built-in engine automatically.
            </p>
          </div>
        )}

        {local.provider === "openrouter" && (
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <label htmlFor="openrouter-model" className="mb-1.5 block text-[12px] font-medium text-muted">
                Model
              </label>
              <input
                id="openrouter-model"
                type="text"
                value={local.openrouterModel}
                onChange={(e) => set({ openrouterModel: e.target.value })}
                className="h-9 w-full rounded-lg border border-line bg-canvas px-3 text-[13px] text-ink focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
              />
            </div>
            <div>
              <label htmlFor="openrouter-key" className="mb-1.5 block text-[12px] font-medium text-muted">
                OpenRouter API Key
              </label>
              <input
                id="openrouter-key"
                type="password"
                autoComplete="off"
                value={local.openrouterKey}
                onChange={(e) => set({ openrouterKey: e.target.value })}
                placeholder="sk-or-..."
                className="h-9 w-full rounded-lg border border-line bg-canvas px-3 text-[13px] text-ink placeholder:text-faint focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
              />
            </div>
            <p className="text-[12px] leading-relaxed text-faint">
              Calls the OpenRouter chat completions API directly from your
              browser with JSON mode. The default model is free (models ending
              in :free cost nothing); you can type any other OpenRouter model
              ID instead. If the call fails, ShortFlow falls back to the
              built-in engine automatically.
            </p>
          </div>
        )}

        <div className="mb-4 flex items-start gap-2 rounded-lg border border-line bg-canvas px-3 py-2.5 text-[12.5px] leading-relaxed text-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
          <span>
            Keys are stored only in this browser&rsquo;s localStorage and are
            sent only to the provider you select. They never leave your device
            for any other purpose, and they are never baked into the app.
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            className="h-10 flex-1 rounded-lg bg-amber text-[14px] font-bold text-canvas transition-colors hover:brightness-110"
          >
            Save Engine Settings
          </button>
          <button
            type="button"
            onClick={handleClearKeys}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-[13px] font-semibold text-muted transition-colors hover:text-rose-300"
            title="Remove stored API keys"
          >
            <Trash2 className="h-4 w-4" />
            Clear keys
          </button>
        </div>
      </div>
    </div>
  );
}
