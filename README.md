# ShortFlow Studio

**Live:** https://shortflow-studio.vercel.app/

A Retention-Engineered Script-to-Scene & Pacing Workspace for short-form video
creators (YouTube Shorts, TikTok, Instagram Reels). Paste a raw article,
notes, or a rough video idea and get a high-retention scene blueprint with
pacing telemetry, a scene timeline, TTS preview, and export-ready prompts —
no backend, no account, everything runs in the browser.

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
    (a generic brief about 90-minute ultradian focus cycles).
  - Global Visual / Style Anchor input, automatically injected into every
    scene's visual prompt to maintain visual consistency across clips.
  - Production settings: Target Duration (30s / 45s / 60s), Max Clip Length
    (5s / 8s / 10s), Visual Preset (4 presets, each auto-fills a smart
    Style Anchor default), Language (Indonesian / English).
  - "Generate Retention Blueprint" full-width amber button.
- **Right panel — Pacing Analytics & Scene Timeline**
  - Telemetry: Total Words, Estimated Speech Time (strictly **135 WPM**),
    Scene Count, Timeline Length vs target, and a Hook Strength badge
    (Strong/Weak with a reason).
  - Preview Full Audio (browser `speechSynthesis`, scene-by-scene with
    live card highlighting + Stop), Copy Clean Voiceover (pure narration
    for any TTS generator or voiceover recording), Export Production JSON
    (`sceneId`, `role`, `durationSec`, `startTimeSec`, `endTimeSec`,
    `voiceover`, `combinedVisualPrompt`, `cameraDirection`).
  - Editable scene cards: role pills (HOOK / CONTEXT / INSIGHT / TWIST /
    CTA), exact timestamps, overrun warning when a voiceover's speech time
    exceeds its clip, inline voiceover editing with live recalculation,
    per-scene Play + Copy VO, merged visual prompt with Style Anchor +
    9:16 tag + Copy Prompt, Add / Delete / Move Up / Down. Timestamps,
    roles and telemetry recompute after every change.
- **Engines** (TopBar → "API & Engine")
  - Built-in heuristic engine (default, zero config): deterministic
    sentence chunking into 14–20 word beats, sub-12-word hook shaping,
    role assignment, per-scene visual direction + camera direction, and a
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
  utils/        pacing.js     (135 WPM math, hook analysis,
                               TTS text cleaning)
```

## Privacy

No backend, no tracking, no data leaves the browser except an optional
LLM API call you configure yourself. API keys live only in `localStorage`
and are never baked into the bundle. The sample brief is a generic,
public focus/productivity topic with no personal data.

## Deploy

Live at https://shortflow-studio.vercel.app/ — auto-deploys from `main` via Vercel (GitHub repo connected).
