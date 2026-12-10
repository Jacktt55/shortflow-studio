/**
 * Pacing math for ShortFlow Studio.
 *
 * Single source of truth for every timing number in the app:
 * speech is costed strictly at 135 words per minute.
 */

import { createTranslator } from "../i18n/translations.js";

export const WPM = 135;

/** Count words in a string (whitespace tokenisation, ignoring
 * standalone punctuation tokens such as a lone em-dash). */
export function countWords(text) {
  if (!text) return 0;
  return text
    .trim()
    .split(/\s+/)
    .filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
}

/** Speaking time in seconds for a word count at 135 WPM. */
export function secondsForWords(words) {
  return (words / WPM) * 60;
}

/** Speaking time in seconds for a voiceover string. */
export function secondsForText(text) {
  return secondsForWords(countWords(text));
}

/** "0.0s" style timestamp. */
export function formatSeconds(seconds) {
  return `${seconds.toFixed(1)}s`;
}

/** "0:07" style clock for longer totals. */
export function formatClock(seconds) {
  const total = Math.round(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
/**
 * Combine a scene's visual prompt with the global style anchor,
 * appending "9:16 vertical framing" only when neither already mentions 9:16.
 */
export function buildCombinedVisualPrompt(visualPrompt, styleAnchor) {
  const parts = [visualPrompt?.trim(), styleAnchor?.trim()].filter(Boolean);
  const hasAspect = parts.some((p) => /\b9:16\b/i.test(p));
  if (!hasAspect) {
    parts.push("9:16 vertical framing");
  }
  return parts.join(" — ");
}

/** Format seconds into SubRip (.srt) timestamp "HH:MM:SS,mmm". */
export function formatSrtTimestamp(seconds) {
  const totalMs = Math.max(0, Math.round(seconds * 1000));
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const s = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

/** Build a valid .srt subtitle file from derived scenes. */
export function buildSrt(scenes) {
  return scenes
    .map((s, idx) => {
      const start = formatSrtTimestamp(s.startSec);
      const end = formatSrtTimestamp(s.endSec);
      return `${idx + 1}\n${start} --> ${end}\n${(s.voiceover || "").trim()}`;
    })
    .join("\n\n");
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Build an RFC-4180 .csv blueprint export from derived scenes. */
export function buildCsv(scenes, styleAnchor) {
  const headers = [
    "Scene",
    "Role",
    "Start (s)",
    "End (s)",
    "Duration (s)",
    "Words",
    "Voiceover",
    "Visual & Motion Prompt",
    "Camera Direction",
  ];
  const rows = scenes.map((s, idx) => [
    idx + 1,
    s.role,
    s.startSec.toFixed(2),
    s.endSec.toFixed(2),
    s.durationSec.toFixed(2),
    s.words,
    s.voiceover,
    buildCombinedVisualPrompt(s.visualPrompt, styleAnchor),
    s.cameraDirection,
  ]);
  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(","))
    .join("\r\n");
}

/**
 * Strip markdown, labels, URLs and extra whitespace so a voiceover
 * reads cleanly through a TTS engine.
 */
export function cleanForTts(text) {
  if (!text) return "";
  return text
    .replace(/!?\[[^\]]*\]\([^)]*\)/g, "") // markdown links/images
    .replace(/[#>*_`~]/g, "") // markdown markers
    .replace(/https?:\/\/\S+/g, "") // urls
    .replace(/\[.*?\]/g, "") // bracketed labels
    .replace(/\s+/g, " ")
    .trim();
}

/** Strip markdown/fluff from raw source material before chunking. */
export function cleanSource(text) {
  if (!text) return "";
  return text
    .replace(/!?\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, "$1")
    .replace(/`[^`]*`/g, "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/^\s*[-•·]\s+/gm, "")
    .replace(/\n{2,}/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

/** Split cleaned text into sentences (keeps the terminal punctuation). */
export function splitSentences(text) {
  const cleaned = cleanSource(text);
  if (!cleaned) return [];
  const matches = cleaned.match(/[^.!?]+[.!?]+["')\]]*\s*/g);
  if (!matches) return [cleaned];
  return matches.map((s) => s.trim()).filter(Boolean);
}

const HOOK_OPENERS = [
  "what if",
  "what happens",
  "why ",
  "how ",
  "did you know",
  "stop ",
  "never ",
  "warning",
  "breaking",
  "nobody",
  "no one",
  "the truth",
  "secret",
  "shocking",
  "billion",
  "lost ",
  "banned",
  "crashed",
  "just ",
  "imagine",
  "your ",
  "picture this",
  "here is",
  "here's",
  "this is",
  "in seconds",
  "in one",
];

const GENERIC_OPENERS = [
  "in today's world",
  "have you ever wondered",
  "in this video",
  "welcome back",
  "today we will",
  "in this article",
  "hello everyone",
  "as we all know",
  "throughout history",
];

/**
 * Hook Strength analysis for Scene 1.
 * Strong = under 12 words AND opens with tension / curiosity.
 * Returns { strength: 'Strong' | 'Weak', reason }.
 * `t` is an optional translator (defaults to English); strength stays
 * an English code so callers can compare it, only `reason` is translated.
 */
export function analyzeHook(voiceover, t = createTranslator("en")) {
  const text = (voiceover || "").trim();
  const words = countWords(text);
  if (!text) return { strength: "Weak", reason: t("hookEmpty") };

  const lower = text.toLowerCase();
  const startsWithNumber = /^\d/.test(text);
  const isQuestion = text.includes("?");
  const hasHookOpener = HOOK_OPENERS.some((op) => lower.startsWith(op));
  const hasTensionWord = /\b(lost|crash|ban|secret|warning|never|stop|risk|dead|fail|explode|shocking|truth|hidden)\b/i.test(
    text,
  );
  const generic = GENERIC_OPENERS.some((op) => lower.startsWith(op));

  if (generic) {
    return {
      strength: "Weak",
      reason: t("hookGeneric"),
    };
  }
  if (words >= 12) {
    return {
      strength: "Weak",
      reason: t("hookTooLong", { n: words }),
    };
  }
  if (startsWithNumber || isQuestion || hasHookOpener || hasTensionWord) {
    const why = startsWithNumber
      ? t("hookWhyNumber")
      : isQuestion
        ? t("hookWhyQuestion")
        : t("hookWhyTension");
    return { strength: "Strong", reason: t("hookStrongReason", { n: words, why }) };
  }
  return {
    strength: "Weak",
    reason: t("hookNoSignal"),
  };
}

/**
 * Derive timing for every scene from its voiceover.
 * durationSec = speaking time at 135 WPM, clamped to [minSec, maxClipSec].
 * Returns scenes enriched with durationSec, startSec, endSec, words,
 * speechSec and an overrun flag.
 */
export function deriveTimings(scenes, maxClipSec, minSec = 3) {
  let cursor = 0;
  return scenes.map((scene) => {
    const words = countWords(scene.voiceover);
    const speechSec = secondsForWords(words);
    const durationSec = Math.min(
      Math.max(speechSec, minSec),
      maxClipSec,
    );
    const enriched = {
      ...scene,
      words,
      speechSec,
      durationSec,
      startSec: cursor,
      endSec: cursor + durationSec,
      overrun: speechSec > durationSec + 0.05,
      overrunSec: speechSec - durationSec,
    };
    cursor += durationSec;
    return enriched;
  });
}

/** Aggregate telemetry for a derived scene list. */
export function computeTelemetry(derivedScenes, t = createTranslator("en")) {
  const totalWords = derivedScenes.reduce((sum, s) => sum + s.words, 0);
  const speechSec = secondsForWords(totalWords);
  const totalSec = derivedScenes.reduce((sum, s) => sum + s.durationSec, 0);
  const hook = derivedScenes[0]
    ? analyzeHook(derivedScenes[0].voiceover, t)
    : { strength: "None", reason: t("hookNone") };
  return { totalWords, speechSec, totalSec, hook };
}

/** Join all scene voiceovers into one clean TTS-ready script. */
export function buildCleanTtsScript(scenes) {
  return scenes
    .map((s) => cleanForTts(s.voiceover))
    .filter(Boolean)
    .join("\n\n");
}
