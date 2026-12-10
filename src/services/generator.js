/**
 * ShortFlow Studio — scene generator service.
 *
 * Two paths, one contract: both return
 *   { scenes: Scene[], engine: 'heuristic' | 'gemini' | 'openai', notice?: string }
 * where Scene = { sceneId, role, voiceover, visualPrompt, cameraDirection }.
 *
 * - LLM path: calls Gemini (gemini-2.5-flash) or OpenAI chat completions
 *   with the exact retention-director system instruction. Any parse or
 *   API error falls back to the heuristic engine with a notice.
 * - Heuristic path (default): deterministic sentence chunking into
 *   14–20 word beats, role assignment, per-scene visual direction and
 *   camera direction. Works with zero configuration.
 */

import {
  cleanSource,
  countWords,
  splitSentences,
} from "../utils/pacing.js";

export const RETENTION_SYSTEM_PROMPT =
  "You are an elite short-form video retention director. Transform the input into punchy, high-retention scenes. STRICT RULES: (1) Scene 1 (Hook) MUST be under 12 words and start with a surprising fact, contrarian statement, or immediate tension—NEVER use generic intros like 'In today's world' or 'Have you ever wondered'. (2) Keep every scene's voiceover strictly between 12–22 words so it fits a 5–9 second visual beat at 135 WPM. (3) Write conversational, rhythmic spoken sentences optimized for natural voiceover delivery. (4) For visualPrompt, describe concrete visual subjects, environment details, lighting, and camera movement (e.g., slow push-in, whip pan, overhead shot) that visually reinforce the exact spoken line.";

export const VISUAL_PRESETS = {
  "Cinematic 9:16 Realism":
    "Cinematic photorealistic 9:16 vertical footage, shallow depth of field, dramatic rim lighting, subtle film grain, grounded handheld camera feel",
  "Clean 2D Motion Graphics":
    "Bold flat 2D motion graphics, vibrant gradient shapes, kinetic typography accents, smooth eased transitions, clean vector illustration style",
  "Dark Documentary":
    "Dark documentary style, moody desaturated tones, archival footage texture, slow cinematic pans, dramatic shadows and practical lighting",
  "Minimalist Explainer":
    "Minimalist explainer style, clean flat vector shapes, soft neutral palette with one amber accent, calm uncluttered compositions, smooth gentle motion",
};

export const PRESET_NAMES = Object.keys(VISUAL_PRESETS);

export const SAMPLE_BRIEF = `Your brain doesn't run on willpower — it runs on 90-minute cycles. Scientists call them ultradian rhythms: roughly 90 minutes of high focus followed by about 20 minutes when attention naturally dips. Fight the dip and your output drops; work with it and the same eight hours produce far more.

The method is simple. Pick one task, set a timer for 90 minutes, and work without switching. When the timer ends, take a real 15 to 20 minute break — walk, stretch, look away from the screen. Studies of elite performers, from musicians to athletes, show the same pattern: intense focus blocks, then genuine recovery.

Compare that with a traditional 8-hour day chopped into meetings, messages, and multitasking. Research suggests most people get barely three hours of deep work from it. Three 90-minute cycles deliver four and a half hours of real focus — in less time, with less fatigue. The question isn't how long you sit at your desk. It's how you spend the 90 minutes that count.`;

const ROLES = ["HOOK", "CONTEXT", "INSIGHT", "TWIST", "CTA"];

const CAMERA_BY_ROLE = {
  HOOK: ["fast punch-in with a subtle handheld shake", "quick snap zoom onto the subject's face"],
  CONTEXT: ["slow push-in", "gentle lateral tracking shot"],
  INSIGHT: ["slow dolly-in on the subject's workspace", "steady close-up on the key detail"],
  TWIST: ["whip pan left to right", "fast zoom-out revealing the wider scene"],
  CTA: ["static medium shot, subject faces camera", "slow push-in as the subject points toward the viewer"],
};

const VISUAL_CUES = [
  {
    test: /\b(\d|percent|%|study|studies|research|survey|data|found|shows?|reveals?)\b/i,
    visual:
      "Subject gestures toward a clean floating infographic panel, key figures highlighted in amber, focused and confident expression",
  },
  {
    test: /\b(question|why|how|what if|did you know)\b/i,
    visual:
      "Character raises one eyebrow and leans toward the camera, hand cupped to ear, curious and challenging expression",
  },
  {
    test: /\b(warning|risk|danger|careful|never|stop|trap|scam)\b/i,
    visual:
      "Character holds up a flat palm in a stop gesture, tense shoulders, sweat drop, amber warning glow pulsing behind",
  },
  {
    test: /\b(secret|truth|hidden|nobody|reveals?|actually)\b/i,
    visual:
      "Character leans in conspiratorially, finger to lips, then points at the viewer, sly knowing smile",
  },
  {
    test: /\b(win|wins|won|victory|success|breakthrough|achieved|first)\b/i,
    visual:
      "Character throws both arms up in triumph, wide grin, bright sparks bursting behind, camera slightly low to make the moment feel big",
  },
  {
    test: /\b(next|future|coming|will|predict|expect)\b/i,
    visual:
      "Character points toward a glowing horizon line with two diverging arrows, thoughtful gaze, wind ruffling the scene",
  },
];

function visualFor(text, role, index) {
  const cue = VISUAL_CUES.find((c) => c.test.test(text));
  const base =
    cue?.visual ||
    "Character stands center frame with open, expressive posture, shifting weight and gesturing naturally as they speak";
  return base;
}

function cameraFor(role, index) {
  const options = CAMERA_BY_ROLE[role] || CAMERA_BY_ROLE.CONTEXT;
  return options[index % options.length];
}

function makeSceneId(index) {
  return `scene-${index + 1}`;
}

/** Split a long sentence into word-bounded chunks at natural seams. */
function chunkWords(words, minWords, maxWords) {
  const chunks = [];
  let i = 0;
  while (i < words.length) {
    let take = Math.min(maxWords, words.length - i);
    // Prefer a natural seam (comma / conjunction) near the end of the chunk.
    if (words.length - i > maxWords) {
      for (let j = take - 1; j >= Math.max(minWords, take - 4); j--) {
        if (/[,;:]$/.test(words[j]) || /^(and|but|so|then|while|when)$/i.test(words[j + 1] || "")) {
          take = j + 1;
          break;
        }
      }
    }
    chunks.push(words.slice(i, i + take).join(" "));
    i += take;
  }
  return chunks;
}

/**
 * Deterministic heuristic engine.
 * Splits the source into 14–20 word beats, shapes Scene 1 into a
 * sub-12-word hook, assigns retention roles and generates visual
 * direction + camera direction per scene.
 */
export function generateHeuristic({
  source,
  targetDuration = 45,
  maxClip = 10,
  language = "Indonesian",
} = {}) {
  const cleaned = cleanSource(source);
  const sentences = splitSentences(cleaned);
  if (sentences.length === 0) {
    return {
      scenes: [],
      engine: "heuristic",
      notice: "Nothing to generate — paste some source material first.",
    };
  }

  // 1. Flatten sentences into word beats of 14–20 words.
  let beats = [];
  for (const sentence of sentences) {
    const words = sentence.split(/\s+/).filter(Boolean);
    if (words.length <= 20) {
      beats.push(words.join(" "));
    } else {
      beats.push(...chunkWords(words, 14, 20));
    }
  }
  // Merge beats that are too short to stand alone (< 8 words) with a
  // neighbour — but never let a merged beat exceed 22 words.
  const merged = [];
  for (const beat of beats) {
    const last = merged[merged.length - 1];
    if (last && countWords(last) < 8 && countWords(last) + countWords(beat) <= 22) {
      merged[merged.length - 1] = `${last} ${beat}`;
    } else {
      merged.push(beat);
    }
  }
  beats = merged;

  // 1b. Word budget: a 45s Short can only hold ~101 spoken words at
  // 135 WPM. If the source is longer, keep the most information-dense
  // beats (numbers, money, named entities, key terms) — always keeping
  // the first and last beats — instead of silently overrunning the target.
  const wordBudget = Math.floor((targetDuration / 60) * 135);
  const totalWords = beats.reduce((sum, b) => sum + countWords(b), 0);
  if (totalWords > wordBudget && beats.length > 3) {
    const scoreBeat = (text) => {
      let score = 0;
      score += (text.match(/\d[\d,.]*%?/g) || []).length * 3; // numbers / %
      score += (text.match(/\b[A-Z][a-z]{2,}\b/g) || []).length; // named words
      return score;
    };
    const indexed = beats.map((text, i) => ({ text, i, score: scoreBeat(text) }));
    const keep = new Set([0, beats.length - 1]);
    let keptWords = countWords(beats[0]) + countWords(beats[beats.length - 1]);
    const candidates = indexed
      .slice(1, -1)
      .sort((a, b) => b.score - a.score || a.i - b.i);
    for (const c of candidates) {
      const w = countWords(c.text);
      if (keptWords + w <= wordBudget) {
        keep.add(c.i);
        keptWords += w;
      }
    }
    beats = beats.filter((_, i) => keep.has(i));
  }

  // 2. Target scene count from duration (avg beat ≈ 7.5s).
  const targetScenes = Math.max(
    3,
    Math.min(10, Math.round(targetDuration / 7.5)),
  );
  // Merge neighbouring beats if we have too many — only when the merged
  // beat stays within 22 words. If no pair fits, keep the extra scenes
  // (the timeline honestly reports running over the target duration).
  while (beats.length > targetScenes) {
    let bestIdx = -1;
    let bestWords = Infinity;
    for (let i = 0; i < beats.length - 1; i++) {
      const w = countWords(beats[i]) + countWords(beats[i + 1]);
      if (w <= 22 && w < bestWords) {
        bestWords = w;
        bestIdx = i;
      }
    }
    if (bestIdx === -1) break;
    beats.splice(bestIdx, 2, `${beats[bestIdx]} ${beats[bestIdx + 1]}`);
  }
  // Split the longest beats if we have too few.
  while (beats.length < targetScenes) {
    let longestIdx = 0;
    let longestWords = 0;
    beats.forEach((b, i) => {
      const w = countWords(b);
      if (w > longestWords) {
        longestWords = w;
        longestIdx = i;
      }
    });
    if (longestWords < 16) break;
    const words = beats[longestIdx].split(/\s+/);
    const half = Math.ceil(words.length / 2);
    beats.splice(
      longestIdx,
      1,
      words.slice(0, half).join(" "),
      words.slice(half).join(" "),
    );
  }

  // 3. Shape Scene 1 into a sub-12-word hook.
  const firstWords = beats[0].split(/\s+/);
  if (firstWords.length > 11) {
    let cut = 11;
    for (let j = 10; j >= 7; j--) {
      if (/[,;:]$/.test(firstWords[j])) {
        cut = j + 1;
        break;
      }
    }
    const hook = firstWords.slice(0, cut).join(" ");
    const rest = firstWords.slice(cut).join(" ");
    beats[0] = hook;
    if (rest) beats.splice(1, 0, rest);
  }

  // 3b. Final safety pass: no beat may exceed 22 words (the hook split
  // above can push the second beat over the cap — re-chunk it).
  const safe = [];
  for (const beat of beats) {
    const words = beat.split(/\s+/).filter(Boolean);
    if (words.length <= 22) safe.push(beat);
    else safe.push(...chunkWords(words, 14, 20));
  }
  beats = safe;

  // 3c. Merge leftover tiny beats (< 8 words) created by the hook split:
  // forward into the next beat when it fits, otherwise backward — never
  // into the hook at index 0, which must stay under 12 words.
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < beats.length; i++) {
      if (countWords(beats[i]) >= 8 || beats.length <= 2) continue;
      const next = beats[i + 1];
      if (next && countWords(beats[i]) + countWords(next) <= 22) {
        beats.splice(i, 2, `${beats[i]} ${next}`);
        changed = true;
        break;
      }
      const prev = beats[i - 1];
      if (i > 1 && prev && countWords(beats[i]) + countWords(prev) <= 22) {
        beats.splice(i - 1, 2, `${prev} ${beats[i]}`);
        changed = true;
        break;
      }
    }
  }

  // 4. Assign roles: HOOK → CONTEXT → TWIST (mid) → INSIGHT → CTA.
  const n = beats.length;
  const twistIdx = n >= 5 ? Math.floor(n * 0.55) : 2;
  const insightIdx = n >= 4 ? n - 2 : n - 1;
  const scenes = beats.map((voiceover, i) => {
    let role = "CONTEXT";
    if (i === 0) role = "HOOK";
    else if (i === n - 1) role = "CTA";
    else if (i === twistIdx) role = "TWIST";
    else if (i === insightIdx) role = "INSIGHT";
    return {
      sceneId: makeSceneId(i),
      role,
      voiceover: voiceover.trim(),
      visualPrompt: visualFor(voiceover, role, i),
      cameraDirection: cameraFor(role, i),
    };
  });

  // 5. CTA polish: make the final beat an actual call to action.
  const last = scenes[scenes.length - 1];
  if (last && !/\b(follow|subscribe|comment|share|watch|stay|like)\b/i.test(last.voiceover)) {
    last.voiceover =
      language === "Indonesian"
        ? "Follow untuk video berikutnya — dan tulis di komentar, bagian mana yang paling mengejutkan buat kamu?"
        : "Follow for the next video — and comment below: which part surprised you the most?";
    last.visualPrompt =
      "Subject faces the camera with a warm confident smile, points down toward the subscribe area, upbeat energy";
    last.cameraDirection = "slow push-in as the subject points toward the viewer";
  }

  return { scenes, engine: "heuristic", notice: null };
}

/** Normalise + validate scenes coming back from an LLM. */
function normaliseScenes(raw, fallbackScenes) {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const scenes = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item.voiceover !== "string") continue;
    const voiceover = item.voiceover.trim();
    if (!voiceover) continue;
    const role = ROLES.includes(String(item.role || "").toUpperCase())
      ? String(item.role).toUpperCase()
      : i === 0
        ? "HOOK"
        : i === raw.length - 1
          ? "CTA"
          : "CONTEXT";
    scenes.push({
      sceneId: makeSceneId(scenes.length),
      role,
      voiceover,
      visualPrompt:
        typeof item.visualPrompt === "string" && item.visualPrompt.trim()
          ? item.visualPrompt.trim()
          : visualFor(voiceover, role, scenes.length),
      cameraDirection:
        typeof item.cameraDirection === "string" && item.cameraDirection.trim()
          ? item.cameraDirection.trim()
          : cameraFor(role, scenes.length),
    });
  }
  if (scenes.length === 0) return null;
  // Guarantee role shape: first HOOK, last CTA.
  scenes[0].role = "HOOK";
  scenes[scenes.length - 1].role = "CTA";
  return scenes;
}

async function callGemini({ apiKey, model, source, targetDuration, maxClip, language }) {
  const sceneCount = Math.max(3, Math.min(10, Math.round(targetDuration / 7.5)));
  const userPrompt = [
    `Target duration: ${targetDuration}s. Max clip length: ${maxClip}s.`,
    `Aim for about ${sceneCount} scenes. Language of the voiceover: ${language}.`,
    `Return ONLY a JSON object with this shape: {"scenes": [{"role": "HOOK|CONTEXT|INSIGHT|TWIST|CTA", "voiceover": "...", "visualPrompt": "...", "cameraDirection": "..."}]}.`,
    `Source material:\n${source}`,
  ].join("\n\n");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: RETENTION_SYSTEM_PROMPT }] },
        contents: [{ parts: [{ text: userPrompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.7,
          maxOutputTokens: 2048,
        },
      }),
    },
  );
  if (!res.ok) {
    throw new Error(`Gemini API error: ${res.status} ${res.statusText}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  const parsed = JSON.parse(text);
  return parsed?.scenes || parsed;
}

async function callOpenAI({ apiKey, model, source, targetDuration, maxClip, language }) {
  const sceneCount = Math.max(3, Math.min(10, Math.round(targetDuration / 7.5)));
  const userPrompt = [
    `Target duration: ${targetDuration}s. Max clip length: ${maxClip}s.`,
    `Aim for about ${sceneCount} scenes. Language of the voiceover: ${language}.`,
    `Return ONLY a JSON object with this shape: {"scenes": [{"role": "HOOK|CONTEXT|INSIGHT|TWIST|CTA", "voiceover": "...", "visualPrompt": "...", "cameraDirection": "..."}]}.`,
    `Source material:\n${source}`,
  ].join("\n\n");

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: RETENTION_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 2048,
    }),
  });
  if (!res.ok) {
    throw new Error(`OpenAI API error: ${res.status} ${res.statusText}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content || "";
  const parsed = JSON.parse(text);
  return parsed?.scenes || parsed;
}

/**
 * Main entry point. Reads the stored engine config, tries the LLM path
 * when a key is configured, and falls back to the heuristic engine on
 * any failure (with a non-blocking notice explaining what happened).
 */
export async function generateBlueprint({
  source,
  targetDuration = 45,
  maxClip = 10,
  language = "Indonesian",
  engineConfig = null,
} = {}) {
  const heuristicResult = () =>
    generateHeuristic({ source, targetDuration, maxClip, language });

  if (!engineConfig || engineConfig.provider === "heuristic") {
    return heuristicResult();
  }

  try {
    let raw;
    if (engineConfig.provider === "gemini") {
      if (!engineConfig.geminiKey) throw new Error("Gemini API key is not set.");
      raw = await callGemini({
        apiKey: engineConfig.geminiKey,
        model: engineConfig.geminiModel || "gemini-2.5-flash",
        source,
        targetDuration,
        maxClip,
        language,
      });
    } else if (engineConfig.provider === "openai") {
      if (!engineConfig.openaiKey) throw new Error("OpenAI API key is not set.");
      raw = await callOpenAI({
        apiKey: engineConfig.openaiKey,
        model: engineConfig.openaiModel || "gpt-4o-mini",
        source,
        targetDuration,
        maxClip,
        language,
      });
    } else {
      return heuristicResult();
    }
    const scenes = normaliseScenes(raw);
    if (!scenes) throw new Error("LLM returned unusable scenes.");
    return { scenes, engine: engineConfig.provider, notice: null };
  } catch (err) {
    const fallback = heuristicResult();
    return {
      ...fallback,
      notice: `LLM generation failed (${err.message}). Fell back to the built-in heuristic engine — your blueprint is still complete.`,
    };
  }
}
