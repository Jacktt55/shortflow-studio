/**
 * Pacing math for ShortFlow Studio.
 *
 * Single source of truth for every timing number in the app:
 * speech is costed strictly at 135 words per minute and video
 * is costed strictly at 30 frames per second.
 */

export const WPM = 135;
export const FPS = 30;

/** Count words in a string (whitespace tokenisation). */
export function countWords(text) {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Speaking time in seconds for a word count at 135 WPM. */
export function secondsForWords(words) {
  return (words / WPM) * 60;
}

/** Speaking time in seconds for a voiceover string. */
export function secondsForText(text) {
  return secondsForWords(countWords(text));
}

/** Frame count at 30fps for a duration in seconds. */
export function framesForSeconds(seconds) {
  return Math.round(seconds * FPS);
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
 */
export function analyzeHook(voiceover) {
  const text = (voiceover || "").trim();
  const words = countWords(text);
  if (!text) return { strength: "Weak", reason: "Hook is empty" };

  const lower = text.toLowerCase();
  const startsWithNumber = /^\d/.test(text);
  const isQuestion = text.includes("?");
  const hasHookOpener = HOOK_OPENERS.some((op) => lower.startsWith(op));
  const hasTensionWord = /\b(billion|million|lost|crash|ban|secret|warning|never|stop|risk|dead|fail|explode|shocking|truth|hidden)\b/i.test(
    text,
  );
  const generic = GENERIC_OPENERS.some((op) => lower.startsWith(op));

  if (generic) {
    return {
      strength: "Weak",
      reason: "Opens with a generic intro — lead with tension instead",
    };
  }
  if (words >= 12) {
    return {
      strength: "Weak",
      reason: `Hook is ${words} words — trim it under 12 for the first beat`,
    };
  }
  if (startsWithNumber || isQuestion || hasHookOpener || hasTensionWord) {
    const why = startsWithNumber
      ? "opens with a hard number"
      : isQuestion
        ? "opens with a question"
        : "opens with tension / curiosity";
    return { strength: "Strong", reason: `${words} words · ${why}` };
  }
  return {
    strength: "Weak",
    reason: "No tension or curiosity signal in the opening line",
  };
}

/**
 * Derive timing for every scene from its voiceover.
 * durationSec = speaking time at 135 WPM, clamped to [minSec, maxClipSec].
 * Returns scenes enriched with durationSec, startSec, endSec, startFrame,
 * durationInFrames, words, speechSec and an overrun flag.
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
      startFrame: framesForSeconds(cursor),
      durationInFrames: framesForSeconds(durationSec),
      overrun: speechSec > durationSec + 0.05,
      overrunSec: speechSec - durationSec,
    };
    cursor += durationSec;
    return enriched;
  });
}

/** Aggregate telemetry for a derived scene list. */
export function computeTelemetry(derivedScenes) {
  const totalWords = derivedScenes.reduce((sum, s) => sum + s.words, 0);
  const speechSec = secondsForWords(totalWords);
  const totalSec = derivedScenes.reduce((sum, s) => sum + s.durationSec, 0);
  const totalFrames = derivedScenes.reduce(
    (sum, s) => sum + s.durationInFrames,
    0,
  );
  const hook = derivedScenes[0]
    ? analyzeHook(derivedScenes[0].voiceover)
    : { strength: "Weak", reason: "No scenes yet" };
  return { totalWords, speechSec, totalSec, totalFrames, hook };
}

/** Join all scene voiceovers into one clean TTS-ready script. */
export function buildCleanTtsScript(scenes) {
  return scenes
    .map((s) => cleanForTts(s.voiceover))
    .filter(Boolean)
    .join("\n\n");
}
