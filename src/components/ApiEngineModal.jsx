import { useEffect, useRef, useState } from "react";
import {
  X,
  KeyRound,
  ShieldCheck,
  Cpu,
  Sparkles,
  Route,
  Trash2,
  Zap,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { testEngineConnection, validateApiKey } from "../services/generator.js";

const GEMINI_MODEL_CHIPS = ["gemini-3.5-flash"];

export default function ApiEngineModal({ open, config, onClose, onSave, t }) {
  const [local, setLocal] = useState(config);
  const [testState, setTestState] = useState({ status: "idle", message: "" });
  const testRunRef = useRef(0);

  // Re-sync from the saved config every time the modal opens, so
  // unsaved edits from a previous open never linger. Done with the
  // adjust-state-during-render pattern (React docs) instead of an
  // effect, which the set-state-in-effect lint rule rejects.
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setLocal(config);
      setTestState({ status: "idle", message: "" });
    }
  }

  // Invalidate any test started in a previous modal session so its
  // result can't land after a reopen. Ref write only — no setState.
  useEffect(() => {
    if (open) testRunRef.current += 1;
  }, [open]);

  // Escape closes the modal, like every standard dialog.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const set = (patch) => {
    setLocal((prev) => ({ ...prev, ...patch }));
    // Any field/provider change invalidates previous test feedback
    // (and an in-flight test result, via the run counter).
    testRunRef.current += 1;
    setTestState((prev) =>
      prev.status === "idle" ? prev : { status: "idle", message: "" },
    );
  };

  const handleSave = () => {
    onSave({
      ...local,
      geminiKey: (local.geminiKey || "").trim(),
      geminiModel: (local.geminiModel || "").trim(),
      openaiKey: (local.openaiKey || "").trim(),
      openaiModel: (local.openaiModel || "").trim(),
      openrouterKey: (local.openrouterKey || "").trim(),
      openrouterModel: (local.openrouterModel || "").trim(),
    });
    onClose();
  };

  const handleTest = async () => {
    const run = ++testRunRef.current;
    setTestState({ status: "testing", message: "" });
    // Test the current (unsaved) field values; testEngineConnection
    // trims key/model itself and never throws.
    const result = await testEngineConnection(local);
    if (testRunRef.current !== run) return; // fields changed mid-test
    setTestState({
      status: result.ok ? "success" : "error",
      message: result.message,
    });
  };

  const handleClearKeys = () => {
    set({ geminiKey: "", openaiKey: "", openrouterKey: "" });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label={t("closeApiSettings")}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-[2px]"
      />
      <div className="animate-fade-up relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-card p-5 shadow-2xl backdrop-blur-xl">
        <div className="mb-4 flex items-center justify-between">
          <span className="flex items-center gap-2 text-[15px] font-bold text-ink">
            <KeyRound className="h-4.5 w-4.5 text-amber" />
            API &amp; Engine
          </span>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:text-ink"
            title={t("close")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Provider selector */}
        <div className="mb-4 grid grid-cols-2 gap-2">
          {[
            { id: "heuristic", label: t("providerBuiltIn"), icon: Cpu, hint: t("providerNoKey") },
            { id: "gemini", label: "Gemini", icon: Sparkles, hint: "3.5 Flash" },
            { id: "openai", label: "OpenAI", icon: Sparkles, hint: "Chat API" },
            { id: "openrouter", label: "OpenRouter", icon: Route, hint: t("providerFreeModels") },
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
            {t("heuristicNote")}
          </p>
        )}

        {local.provider === "gemini" && (
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <label htmlFor="gemini-model" className="mb-1.5 block text-[12px] font-medium text-muted">
                {t("model")}
              </label>
              <input
                id="gemini-model"
                type="text"
                value={local.geminiModel}
                onChange={(e) => set({ geminiModel: e.target.value })}
                className="h-9 w-full rounded-lg border border-line bg-canvas px-3 text-[13px] text-ink focus:border-amber/60 focus:outline-none focus:ring-1 focus:ring-amber/40"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {GEMINI_MODEL_CHIPS.map((chipModel) => (
                  <button
                    key={chipModel}
                    type="button"
                    onClick={() => set({ geminiModel: chipModel })}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      (local.geminiModel || "").trim() === chipModel
                        ? "border-amber/60 bg-amber/10 text-amber"
                        : "border-line bg-canvas text-muted hover:border-muted/40 hover:text-ink"
                    }`}
                  >
                    {chipModel}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="gemini-key" className="mb-1.5 block text-[12px] font-medium text-muted">
                {t("geminiKey")}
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
              {t("geminiNote")}
            </p>
          </div>
        )}

        {local.provider === "openai" && (
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <label htmlFor="openai-model" className="mb-1.5 block text-[12px] font-medium text-muted">
                {t("model")}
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
                {t("openaiKey")}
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
              {t("openaiNote")}
            </p>
          </div>
        )}

        {local.provider === "openrouter" && (
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <label htmlFor="openrouter-model" className="mb-1.5 block text-[12px] font-medium text-muted">
                {t("model")}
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
                {t("openrouterKey")}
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
              {t("openrouterNote")}
            </p>
          </div>
        )}

        {local.provider !== "heuristic" && validateApiKey(local.provider, local[`${local.provider}Key`]) && (
          <p className="mb-3 flex items-start gap-1.5 rounded-lg border border-amber/40 bg-amber/10 px-3 py-2 text-[12.5px] leading-relaxed text-amber">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{validateApiKey(local.provider, local[`${local.provider}Key`])}</span>
          </p>
        )}

        {local.provider !== "heuristic" && (
          <div className="mb-4">
            <button
              type="button"
              onClick={handleTest}
              disabled={testState.status === "testing"}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-[13px] font-semibold text-ink transition-colors hover:border-amber/60 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {testState.status === "testing" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Zap className="h-4 w-4 text-amber" />
              )}
              {testState.status === "testing"
                ? t("testingConnection")
                : t("testConnection")}
            </button>
            {testState.status === "success" && (
              <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-emerald/30 bg-emerald/10 px-3 py-2 text-[12.5px] leading-relaxed text-emerald">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{t("connectionOk", { detail: testState.message })}</span>
              </p>
            )}
            {testState.status === "error" && (
              <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-[12.5px] leading-relaxed text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{t("connectionFailed", { detail: testState.message })}</span>
              </p>
            )}
          </div>
        )}

        <div className="mb-4 flex items-start gap-2 rounded-lg border border-line bg-canvas px-3 py-2.5 text-[12.5px] leading-relaxed text-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
          <span>
            {t("keysNote")}
          </span>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={handleSave}
            className="min-h-11 w-full rounded-lg bg-amber px-4 py-2.5 text-[14px] font-bold leading-snug text-[#02113f] transition-colors hover:brightness-110 sm:w-auto sm:flex-1"
          >
            {t("saveEngine")}
          </button>
          <button
            type="button"
            onClick={handleClearKeys}
            disabled={![local.geminiKey, local.openaiKey, local.openrouterKey].some((k) => (k || "").trim())}
            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2.5 text-[13px] font-semibold text-muted transition-colors hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-muted sm:w-auto"
            title={t("clearKeysTitle")}
          >
            <Trash2 className="h-4 w-4" />
            {t("clearKeys")}
          </button>
        </div>
      </div>
    </div>
  );
}
