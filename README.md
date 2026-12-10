# ShortFlow Studio

**Live:** https://shortflow-studio.vercel.app/

A Retention-Engineered Script-to-Scene & Pacing Workspace for short-form video
creators (YouTube Shorts, TikTok, Reels). Paste raw news or a rough idea and
get a high-retention scene blueprint with pacing telemetry, a 30fps timeline,
TTS preview, and export-ready prompts — no backend, no account, everything
runs in the browser.

## Run locally

```bash
npm install
npm run dev      # development server
npm run build    # production build (outputs to dist/)
npm run preview  # serve the production build locally
```

## What it does

- **Left panel — Source, Style Anchor & Controls**
  - Source material textarea with live character counter + "Load Sample"
    (a generic crypto/tech news brief).
  - Global Character / Style Anchor input, automatically locked into every
    scene's visual prompt to prevent character drift.
  - Production settings: Target Duration (30s / 45s / 60s), Max Clip Chunk
    (8s / 10s), Visual Preset (4 presets, each auto-fills a smart Style
    Anchor default), Language (Indonesian / English).
  - "Generate Retention Blueprint" full-width amber button.
- **Right panel — Pacing Analytics & Scene Timeline**
  - Telemetry: Total Words, Estimated Speech Time (strictly **135 WPM**),
    Total Frames (@ **30fps**), Timeline Length vs target, and a Hook
    Strength badge (Strong/Weak with a reason).
  - Preview Full Audio (browser `speechSynthesis`, scene-by-scene with
    live card highlighting + Stop), Copy Clean TTS (pure narration for
    edge-tts / ElevenLabs), Export Timeline JSON (`sceneId`, `role`,
    `durationSec`, `startFrame`, `durationInFrames`, `voiceover`,
    `combinedVisualPrompt`, `cameraMotion`).
  - Editable scene cards: role pills (HOOK / CONTEXT / TWIST / PROOF /
    CTA), exact timestamps, overrun warning when a voiceover's speech time
    exceeds its clip, inline voiceover editing with live recalculation,
    per-scene Play + Copy VO, merged visual prompt with Style Anchor +
    9:16 tag + Copy Prompt, Add / Delete / Move Up / Down. Timestamps,
    roles and telemetry recompute after every change.
- **Engines** (TopBar → "API & Engine")
  - Built-in heuristic engine (default, zero config): deterministic
    sentence chunking into 14–20 word beats, sub-12-word hook shaping,
    role assignment, per-scene visual direction + camera motion, and a
    word budget so the blueprint fits the target duration.
  - Optional Gemini (`gemini-2.5-flash`) or OpenAI keys, stored only in
    `localStorage`. The exact retention-director system prompt is enforced;
    any API/parse error falls back to the heuristic engine with a notice.
- **History** (TopBar → "History"): auto-saves every generated project to
  `localStorage` (`shortflow_history_v1`, latest 20) with load + delete.

## Architecture

```
src/
  components/   TopBar, LeftPanel, RightPanel, SceneCard,
                HistoryDrawer, ApiEngineModal
  services/     generator.js  (heuristic engine + Gemini/OpenAI clients)
                storage.js    (history + engine config in localStorage)
  utils/        pacing.js     (135 WPM math, 30fps frames, hook analysis,
                               TTS text cleaning)
```

## Privacy

No backend, no tracking, no data leaves the browser except an optional
LLM API call you configure yourself. API keys live only in `localStorage`
and are never baked into the bundle. The sample brief is generic public
news-style text with no personal data.

## Deploy

Live at https://shortflow-studio.vercel.app/ — auto-deploys from `main` via Vercel (GitHub repo connected).
