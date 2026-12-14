/**
 * localStorage persistence for ShortFlow Studio.
 * History: shortflow_history_v1 (bounded to the latest 20 projects).
 * Engine config: shortflow_engine_v1 (API provider + keys, browser-only).
 * UI language: shortflow_ui_lang_v1 ("en" | "id", defaults to "id").
 * Script language: shortflow_script_lang_v1 ("Indonesian" | "English";
 * unset until the user picks one, so fresh users can default to the
 * UI language).
 */

export const HISTORY_KEY = "shortflow_history_v1";
export const ENGINE_KEY = "shortflow_engine_v1";
export const UI_LANG_KEY = "shortflow_ui_lang_v1";
export const SCRIPT_LANG_KEY = "shortflow_script_lang_v1";
const HISTORY_LIMIT = 20;

/** Interface language ("en" | "id"). Defaults to "id" for new visitors. */
export function loadUiLang() {
  try {
    const raw = localStorage.getItem(UI_LANG_KEY);
    return raw === "id" || raw === "en" ? raw : "id";
  } catch {
    return "id";
  }
}

export function saveUiLang(lang) {
  try {
    localStorage.setItem(UI_LANG_KEY, lang === "id" ? "id" : "en");
  } catch {
    // ignore
  }
}

/** Saved script language, or null if the user never picked one. */
export function loadScriptLang() {
  try {
    const raw = localStorage.getItem(SCRIPT_LANG_KEY);
    return raw === "Indonesian" || raw === "English" ? raw : null;
  } catch {
    return null;
  }
}

export function saveScriptLang(lang) {
  try {
    localStorage.setItem(
      SCRIPT_LANG_KEY,
      lang === "Indonesian" ? "Indonesian" : "English",
    );
  } catch {
    // ignore
  }
}

export function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjectToHistory(project) {
  const entry = {
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: project.title || "Untitled blueprint",
    createdAt: new Date().toISOString(),
    source: project.source || "",
    settings: project.settings || {},
    scenes: project.scenes || [],
  };
  const history = loadHistory();
  history.unshift(entry);
  const trimmed = history.slice(0, HISTORY_LIMIT);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
  } catch {
    // Storage full or unavailable — history is a convenience, not fatal.
  }
  return entry;
}

export function deleteProjectFromHistory(id) {
  const history = loadHistory().filter((p) => p.id !== id);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // ignore
  }
  return history;
}

export function loadEngineConfig() {
  try {
    const raw = localStorage.getItem(ENGINE_KEY);
    if (!raw) return { provider: "heuristic", geminiKey: "", geminiModel: "gemini-3.5-flash", openaiKey: "", openaiModel: "gpt-4o-mini", openrouterKey: "", openrouterModel: "google/gemma-4-26b-a4b-it:free" };
    const parsed = JSON.parse(raw);
    // gemini-2.5-flash was retired by Google ("no longer available to new
    // users", HTTP 404) — migrate stored configs to the working model.
    const geminiModel =
      ["gemini-2.5-flash", "gemini-2.0-flash"].includes(parsed.geminiModel) ? "gemini-3.5-flash" : parsed.geminiModel || "gemini-3.5-flash";
    return {
      provider: parsed.provider || "heuristic",
      geminiKey: parsed.geminiKey || "",
      geminiModel,
      openaiKey: parsed.openaiKey || "",
      openaiModel: parsed.openaiModel || "gpt-4o-mini",
      openrouterKey: parsed.openrouterKey || "",
      openrouterModel: parsed.openrouterModel || "google/gemma-4-26b-a4b-it:free",
    };
  } catch {
    return { provider: "heuristic", geminiKey: "", geminiModel: "gemini-3.5-flash", openaiKey: "", openaiModel: "gpt-4o-mini", openrouterKey: "", openrouterModel: "google/gemma-4-26b-a4b-it:free" };
  }
}

export function saveEngineConfig(config) {
  try {
    localStorage.setItem(ENGINE_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function clearEngineKeys() {
  saveEngineConfig({ provider: "heuristic", geminiKey: "", geminiModel: "gemini-3.5-flash", openaiKey: "", openaiModel: "gpt-4o-mini", openrouterKey: "", openrouterModel: "google/gemma-4-26b-a4b-it:free" });
}

/** Human-readable label for the currently active engine. */
export function engineLabel(config, uiLang = "id") {
  const builtIn = uiLang === "id" ? "Engine Heuristik Bawaan" : "Built-in Heuristic Engine";
  if (!config) return builtIn;
  if (config.provider === "gemini" && config.geminiKey) return `Gemini · ${config.geminiModel || "gemini-3.5-flash"}`;
  if (config.provider === "openai" && config.openaiKey) return `OpenAI · ${config.openaiModel || "gpt-4o-mini"}`;
  if (config.provider === "openrouter" && config.openrouterKey) return `OpenRouter · ${config.openrouterModel || "google/gemma-4-26b-a4b-it:free"}`;
  if (config.provider !== "heuristic") return uiLang === "id" ? `${builtIn} (key belum ada)` : `${builtIn} (key missing)`;
  return builtIn;
}
