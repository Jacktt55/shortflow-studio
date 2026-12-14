/**
 * Bilingual UI strings for ShortFlow Studio (English & Indonesian).
 * No external dependencies — plain dictionaries + a tiny translator.
 *
 * Usage:
 *   import { createTranslator } from "./i18n/translations.js";
 *   const t = createTranslator(uiLang); // uiLang: "en" | "id"
 *   t("generate");                    // -> "Generate Retention Blueprint"
 *   t("scene", { n: 3 });             // -> "Scene 3" (placeholders use {name})
 *
 * Technical identifiers stay identical in both languages: .JSON, .SRT,
 * .CSV, 9:16, WPM, role codes (HOOK/CONTEXT/...) and preset names.
 */

export const TRANSLATIONS = {
  en: {
    // TopBar
    retentionEngine: "Retention Engine",
    apiEngineSettingsTitle: "API & Engine settings",
    apiEngine: "API & Engine",
    savedProjectsTitle: "Saved projects",
    history: "History",
    switchLanguage: "Switch interface language",

    // LeftPanel
    sourceMaterial: "Source Material",
    chars: "{n} chars",
    sourcePlaceholder: "Paste raw article, notes, or a rough video idea...",
    loadSample: "Load Sample",
    templates: "Templates",
    clear: "Clear",
    styleAnchor: "Global Visual / Style Anchor",
    styleAnchorPlaceholder:
      "e.g., Warm cinematic lighting, shallow depth of field, modern minimalist aesthetic, consistent deep slate and amber color grade",
    styleAnchorNote:
      "Automatically injected into every scene's visual prompt, so the look stays consistent across all clips.",
    productionSettings: "Production Settings",
    targetDuration: "Target Duration",
    maxClipLength: "Max Clip Length",
    maxClipNote:
      "Matches AI video generator clip limits and fast Shorts pacing.",
    visualPreset: "Visual Preset",
    presetNote:
      "Applies a smart default to the Style Anchor above — you can still customise it afterwards.",
    language: "Language",
    langIndonesian: "Indonesian",
    langEnglish: "English",
    builtInLangNote:
      "The Built-in engine keeps your source material's language. The Indonesian/English choice applies when an AI provider (Gemini, OpenAI, or OpenRouter) generates the script.",
    generate: "Generate Retention Blueprint",
    generating: "Generating blueprint...",
    generateHintEmpty: "Add source material first, or try the sample blueprint in the right panel.",

    // RightPanel
    pacingTelemetry: "Pacing Telemetry",
    hookLabel: "Hook",
    hookStrong: "Strong",
    hookWeak: "Weak",
    totalWords: "Total Words",
    sceneOne: "{n} scene",
    sceneMany: "{n} scenes",
    estSpeechTime: "Est. Speech Time",
    atWpm: "at 135 WPM · target {d}s",
    sceneCount: "Scene Count",
    scenesInTimeline: "scenes in timeline",
    timelineLength: "Timeline Length",
    overTargetBy: "over target by {x}s",
    withinTarget: "within {d}s target",
    scriptDoesNotFit:
      "Script doesn't fit the clips: {speech}s of speech vs {timeline}s of timeline. Shorten the lines or raise Max Clip Length.",
    stopPreview: "Stop Preview",
    previewFullAudio: "Preview Full Audio",
    copyCleanVoiceover: "Copy Clean Voiceover",
    exportJson: "Export .JSON",
    exportSrt: "Export .SRT",
    exportCsv: "Export .CSV",
    blueprintTab: "Blueprint",
    previewTab: "9:16 Preview",
    visualsTab: "Visuals & Shot List",
    exportTab: "Export Hub",
    blueprintShort: "Blueprint",
    previewShort: "Pratinjau",
    visualsShort: "Visuals",
    exportShort: "Export",
    emptyTabHint:
      "Generate a blueprint first — this tab will fill in once you have scenes.",
    safeZoneOverlay: "Safe-Zone Overlay",
    safeZoneRight: "Right-edge UI",
    safeZoneBottom: "Bottom UI",
    targetAiTool: "Target AI Tool",
    copyAllPrompts: "Copy All Prompts",
    copyAction: "Copy",
    exportAction: "Export",
    voiceoverTitle: "Clean Voiceover",
    voiceoverDesc: "Narration only, with clean pauses",
    jsonTitle: "Production JSON",
    jsonDesc: "Full timeline with timings & prompts",
    srtTitle: "SRT (Standard)",
    srtDesc: "Full-sentence subtitles",
    shortSrtTitle: "SRT (Shorts 2–3w)",
    shortSrtDesc: "2–3 word cues, Shorts-style captions",
    csvTitle: "CSV",
    csvDesc: "Scene table for spreadsheets",
    mdTitle: "Production Sheet (.MD)",
    mdDesc: "Shot list & timings in Markdown",
    timelineBar: "Visual Beat Timeline Bar",
    timelineBarHint: "{total} total · click a beat to jump",
    sceneTitle: "Scene {i} · {role} ({start} – {end})",
    noBlueprint: "No blueprint yet",
    noBlueprintHint:
      "Paste source material on the left, pick your settings, then hit “Generate Retention Blueprint” to build your scene timeline here.",
    trySampleBlueprint: "Try Sample Blueprint",
    sceneTimeline: "Scene Timeline",
    compactView: "Compact View",
    sceneOf: "Scene {n} of {total}",
    addScene: "Add Scene",
    footerNote:
      "Max clip length {c}s · voiceover costed at 135 WPM · edit any voiceover and every timestamp recalculates live.",

    // SceneCard
    scene: "Scene {n}",
    sceneWords: "{n} words · {s}s",
    voTooLong: "VO too long: {speech}s speech vs {clip}s clip",
    moveUp: "Move up",
    moveDown: "Move down",
    deleteScene: "Delete scene",
    hookVariations: "Hook Variations (Click to Apply)",
    hookOption: "Option {n}",
    voiceover: "Voiceover",
    voiceoverPlaceholder: "Type the spoken line for this scene...",
    stop: "Stop",
    playScene: "Play Scene",
    copyVo: "Copy VO",
    copied: "Copied",
    copyPrompt: "Copy Prompt",
    allocated: "{d}s allocated",
    visualPrompt: "Visual & Motion Prompt",
    showVisualPrompt: "Show visual prompt",
    hideVisualPrompt: "Hide visual prompt",
    retentionWarning: "Long beat {d}s — consider splitting",
    camera: "Camera: {dir}",
    styleAnchorLocked: "Style anchor locked",

    // HistoryDrawer
    closeHistory: "Close history",
    savedProjects: "Saved Projects",
    close: "Close",
    noSaved: "No saved projects yet",
    noSavedHint:
      "Generate a blueprint and it will auto-save here so you can reload it anytime.",
    loadTitle: "Load this project into the workspace",
    deleteProject: "Delete project",
    target: "{d}s target",
    loadIntoWorkspace: "Load into workspace",
    storedNote:
      "Stored only in this browser (localStorage · shortflow_history_v1). Latest 20 projects are kept.",

    // ApiEngineModal
    closeApiSettings: "Close API settings",
    providerBuiltIn: "Built-in",
    providerNoKey: "No key needed",
    providerFreeModels: "Free models",
    heuristicNote:
      "The built-in heuristic engine is active. It chunks your source into retention-shaped beats, shapes a sub-12-word hook, and assigns roles and camera direction — no API key, no cost, works offline.",
    model: "Model",
    geminiKey: "Gemini API Key",
    openaiKey: "OpenAI API Key",
    openrouterKey: "OpenRouter API Key",
    geminiNote:
      "Calls the Gemini Generative Language API directly from your browser. If the call fails, ShortFlow falls back to the built-in engine automatically.",
    openaiNote:
      "Calls the OpenAI chat completions API directly from your browser with JSON mode. If the call fails, ShortFlow falls back to the built-in engine automatically.",
    openrouterNote:
      "Calls the OpenRouter chat completions API directly from your browser with JSON mode. The default model is free (models ending in :free cost nothing); you can type any other OpenRouter model ID instead. If the call fails, ShortFlow falls back to the built-in engine automatically.",
    keysNote:
      "Keys are stored only in this browser's localStorage and are sent only to the provider you select. They never leave your device for any other purpose, and they are never baked into the app.",
    saveEngine: "Save Engine Settings",
    clearKeys: "Clear keys",
    clearKeysTitle: "Remove stored API keys",
    testConnection: "Test Connection",
    testingConnection: "Testing...",
    connectionOk: "Connected: {detail}",
    connectionFailed: "Connection failed: {detail}",

    // App — notices, toasts, footer
    pasteFirst:
      "Paste some source material first — a news paragraph, an article, or a rough idea.",
    couldNotBuild:
      "Could not build scenes from this source. Try a longer input.",
    generationFailed: "Generation failed: {error}",
    blueprintHeuristic: "Blueprint generated with the built-in engine",
    blueprintWith: "Blueprint generated with {engine}",
    speechUnsupported: "Speech synthesis is not supported in this browser.",
    audioPreviewUnavailable:
      "Audio preview isn't available in this browser — showing the visual preview only.",
    newSceneNarration: "Write the narration for this new scene.",
    copiedClipboard: "Copied to clipboard",
    copyFailed: "Copy failed — select and copy manually",
    jsonExported: "Production JSON exported",
    srtExported: "Subtitles (.SRT) exported",
    csvExported: "Blueprint (.CSV) exported",
    shortSrtExported: "Shorts subtitles (.SRT) exported",
    markdownExported: "Production sheet (.MD) exported",
    loaded: "Loaded “{title}”",
    engineSaved: "Engine settings saved",
    engineNoteHeuristic:
      "Using the built-in heuristic engine — no API key needed, works instantly.",
    engineNoteLlm:
      "Using {label} — falls back to the built-in engine if the API call fails.",
    untitledBlueprint: "Untitled blueprint",
    footer:
      "ShortFlow Studio · Retention-engineered script-to-scene workspace · 135 WPM pacing · all data stays in your browser",
    llmFailed:
      "LLM generation failed ({error}). Fell back to the built-in heuristic engine — your blueprint is still complete.",
    nothingToGenerate: "Nothing to generate — paste some source material first.",

    // Hook analysis (pacing.js)
    hookEmpty: "Hook is empty",
    hookGeneric: "Opens with a generic intro — lead with tension instead",
    hookTooLong: "Hook is {n} words — trim it under 12 for the first beat",
    hookStrongReason: "{n} words · {why}",
    hookWhyNumber: "opens with a hard number",
    hookWhyQuestion: "opens with a question",
    hookWhyTension: "opens with tension / curiosity",
    hookNoSignal: "No tension or curiosity signal in the opening line",
    hookNone: "No scenes yet",

    // Relative time (HistoryDrawer)
    justNow: "just now",
    minAgo: "{n}m ago",
    hourAgo: "{n}h ago",
    dayAgo: "{n}d ago",
  },

  id: {
    // TopBar
    retentionEngine: "Mesin Retensi",
    apiEngineSettingsTitle: "Pengaturan API & Engine",
    apiEngine: "API & Engine",
    savedProjectsTitle: "Proyek tersimpan",
    history: "Riwayat",
    switchLanguage: "Ganti bahasa antarmuka",

    // LeftPanel
    sourceMaterial: "Materi Sumber",
    chars: "{n} karakter",
    sourcePlaceholder: "Tempel artikel mentah, catatan, atau ide video kasar...",
    loadSample: "Muat Contoh",
    templates: "Template",
    clear: "Bersihkan",
    styleAnchor: "Anchor Visual / Gaya Global",
    styleAnchorPlaceholder:
      "cth., Pencahayaan sinematik hangat, depth of field dangkal, estetika minimalis modern, gradasi warna slate gelap dan amber yang konsisten",
    styleAnchorNote:
      "Otomatis disisipkan ke prompt visual tiap scene, supaya tampilannya konsisten di semua klip.",
    productionSettings: "Pengaturan Produksi",
    targetDuration: "Durasi Target",
    maxClipLength: "Durasi Maks. Klip",
    maxClipNote:
      "Sesuai batas klip generator video AI dan tempo Shorts yang cepat.",
    visualPreset: "Preset Visual",
    presetNote:
      "Menerapkan default pintar ke Anchor Gaya di atas — masih bisa diubah setelahnya.",
    language: "Bahasa",
    langIndonesian: "Indonesia",
    langEnglish: "Inggris",
    builtInLangNote:
      "Engine bawaan mempertahankan bahasa materi sumbermu. Pilihan Indonesia/Inggris berlaku saat provider AI (Gemini, OpenAI, atau OpenRouter) yang membuat naskahnya.",
    generate: "Buat Blueprint Retensi",
    generating: "Membuat blueprint...",
    generateHintEmpty: "Isi materi sumber dulu, atau coba blueprint contoh di panel kanan.",

    // RightPanel
    pacingTelemetry: "Telemetri Tempo",
    hookLabel: "Hook",
    hookStrong: "Kuat",
    hookWeak: "Lemah",
    totalWords: "Total Kata",
    sceneOne: "{n} scene",
    sceneMany: "{n} scene",
    estSpeechTime: "Estimasi Durasi Ucapan",
    atWpm: "pada 135 WPM · target {d} dtk",
    sceneCount: "Jumlah Scene",
    scenesInTimeline: "scene di timeline",
    timelineLength: "Panjang Timeline",
    overTargetBy: "melebihi target {x} dtk",
    withinTarget: "dalam target {d} dtk",
    scriptDoesNotFit:
      "Naskah tidak muat di klip: ucapan {speech} dtk vs timeline {timeline} dtk. Persingkat kalimatnya atau naikkan Durasi Maks. Klip.",
    stopPreview: "Berhenti",
    previewFullAudio: "Putar Semua Audio",
    copyCleanVoiceover: "Salin Voiceover",
    exportJson: "Export .JSON",
    exportSrt: "Export .SRT",
    exportCsv: "Export .CSV",
    blueprintTab: "Blueprint",
    previewTab: "Pratinjau 9:16",
    visualsTab: "Visual & Daftar Shot",
    exportTab: "Pusat Ekspor",
    blueprintShort: "Blueprint",
    previewShort: "Pratinjau",
    visualsShort: "Visual",
    exportShort: "Ekspor",
    emptyTabHint:
      "Buat blueprint dulu — tab ini terisi setelah ada scene.",
    safeZoneOverlay: "Overlay Zona Aman",
    safeZoneRight: "UI tepi kanan",
    safeZoneBottom: "UI bawah",
    targetAiTool: "Tool AI Target",
    copyAllPrompts: "Salin Semua Prompt",
    copyAction: "Salin",
    exportAction: "Ekspor",
    voiceoverTitle: "Voiceover Bersih",
    voiceoverDesc: "Narasi saja, dengan jeda bersih",
    jsonTitle: "JSON Produksi",
    jsonDesc: "Timeline lengkap dengan timing & prompt",
    srtTitle: "SRT (Standar)",
    srtDesc: "Subtitle per kalimat penuh",
    shortSrtTitle: "SRT (Shorts 2–3 kata)",
    shortSrtDesc: "Cue 2–3 kata, caption gaya Shorts",
    csvTitle: "CSV",
    csvDesc: "Tabel scene untuk spreadsheet",
    mdTitle: "Lembar Produksi (.MD)",
    mdDesc: "Daftar shot & timing dalam Markdown",
    timelineBar: "Bar Timeline Beat Visual",
    timelineBarHint: "total {total} · klik beat untuk lompat",
    sceneTitle: "Scene {i} · {role} ({start} – {end})",
    noBlueprint: "Belum ada blueprint",
    noBlueprintHint:
      "Tempel materi sumber di kiri, pilih pengaturan, lalu tekan “Buat Blueprint Retensi” untuk membangun timeline scene di sini.",
    trySampleBlueprint: "Coba Blueprint Contoh",
    sceneTimeline: "Timeline Scene",
    compactView: "Tampilan Ringkas",
    sceneOf: "Scene {n} dari {total}",
    addScene: "Tambah Scene",
    footerNote:
      "Durasi maks. klip {c} dtk · voiceover dihitung pada 135 WPM · edit voiceover apa pun dan semua timestamp terhitung ulang langsung.",

    // SceneCard
    scene: "Scene {n}",
    sceneWords: "{n} kata · {s} dtk",
    voTooLong: "VO kepanjangan: ucapan {speech} dtk vs klip {clip} dtk",
    moveUp: "Pindah ke atas",
    moveDown: "Pindah ke bawah",
    deleteScene: "Hapus scene",
    hookVariations: "Variasi Hook (Klik untuk Menerapkan)",
    hookOption: "Opsi {n}",
    voiceover: "Voiceover",
    voiceoverPlaceholder: "Ketik kalimat yang diucapkan untuk scene ini...",
    stop: "Berhenti",
    playScene: "Putar Scene",
    copyVo: "Salin VO",
    copied: "Disalin",
    copyPrompt: "Salin Prompt",
    allocated: "{d} dtk dialokasikan",
    visualPrompt: "Prompt Visual & Gerakan",
    showVisualPrompt: "Tampilkan prompt visual",
    hideVisualPrompt: "Sembunyikan prompt visual",
    retentionWarning: "Beat panjang {d} dtk — pertimbangkan dipecah",
    camera: "Kamera: {dir}",
    styleAnchorLocked: "Anchor gaya terkunci",

    // HistoryDrawer
    closeHistory: "Tutup riwayat",
    savedProjects: "Proyek Tersimpan",
    close: "Tutup",
    noSaved: "Belum ada proyek tersimpan",
    noSavedHint:
      "Buat blueprint dan otomatis tersimpan di sini supaya bisa dimuat kapan saja.",
    loadTitle: "Muat proyek ini ke workspace",
    deleteProject: "Hapus proyek",
    target: "target {d} dtk",
    loadIntoWorkspace: "Muat ke workspace",
    storedNote:
      "Hanya tersimpan di browser ini (localStorage · shortflow_history_v1). 20 proyek terbaru disimpan.",

    // ApiEngineModal
    closeApiSettings: "Tutup pengaturan API",
    providerBuiltIn: "Bawaan",
    providerNoKey: "Tanpa key",
    providerFreeModels: "Model gratis",
    heuristicNote:
      "Engine heuristik bawaan sedang aktif. Engine ini memotong sumbermu menjadi beat berbentuk retensi, membentuk hook di bawah 12 kata, dan menetapkan peran serta arah kamera — tanpa API key, tanpa biaya, bekerja offline.",
    model: "Model",
    geminiKey: "Gemini API Key",
    openaiKey: "OpenAI API Key",
    openrouterKey: "OpenRouter API Key",
    geminiNote:
      "Memanggil Gemini Generative Language API langsung dari browser kamu. Jika panggilan gagal, ShortFlow otomatis kembali ke engine bawaan.",
    openaiNote:
      "Memanggil OpenAI chat completions API langsung dari browser kamu dengan mode JSON. Jika panggilan gagal, ShortFlow otomatis kembali ke engine bawaan.",
    openrouterNote:
      "Memanggil OpenRouter chat completions API langsung dari browser kamu dengan mode JSON. Model default gratis (model berakhiran :free tidak berbayar); kamu bisa mengetik ID model OpenRouter lain. Jika panggilan gagal, ShortFlow otomatis kembali ke engine bawaan.",
    keysNote:
      "Key hanya disimpan di localStorage browser ini dan hanya dikirim ke provider yang kamu pilih. Key tidak pernah meninggalkan perangkatmu untuk tujuan lain, dan tidak pernah ditanam di dalam app.",
    saveEngine: "Simpan Pengaturan Engine",
    clearKeys: "Hapus key",
    clearKeysTitle: "Hapus API key yang tersimpan",
    testConnection: "Tes Koneksi",
    testingConnection: "Menguji...",
    connectionOk: "Terhubung: {detail}",
    connectionFailed: "Koneksi gagal: {detail}",

    // App — notices, toasts, footer
    pasteFirst:
      "Tempel materi sumber dulu — paragraf berita, artikel, atau ide kasar.",
    couldNotBuild:
      "Tidak bisa membuat scene dari sumber ini. Coba input yang lebih panjang.",
    generationFailed: "Gagal membuat: {error}",
    blueprintHeuristic: "Blueprint dibuat dengan engine bawaan",
    blueprintWith: "Blueprint dibuat dengan {engine}",
    speechUnsupported: "Sintesis suara tidak didukung browser ini.",
    audioPreviewUnavailable:
      "Preview audio tidak tersedia di browser ini — hanya menampilkan preview visual.",
    newSceneNarration: "Tulis narasi untuk scene baru ini.",
    copiedClipboard: "Disalin ke clipboard",
    copyFailed: "Gagal menyalin — pilih dan salin manual",
    jsonExported: "JSON produksi diekspor",
    srtExported: "Subtitle (.SRT) diekspor",
    csvExported: "Blueprint (.CSV) diekspor",
    shortSrtExported: "Subtitle Shorts (.SRT) diekspor",
    markdownExported: "Production sheet (.MD) diekspor",
    loaded: "“{title}” dimuat",
    engineSaved: "Pengaturan engine disimpan",
    engineNoteHeuristic:
      "Menggunakan engine heuristik bawaan — tanpa API key, langsung jalan.",
    engineNoteLlm:
      "Menggunakan {label} — kembali ke engine bawaan jika panggilan API gagal.",
    untitledBlueprint: "Blueprint tanpa judul",
    footer:
      "ShortFlow Studio · Workspace naskah-ke-scene berbasis retensi · tempo 135 WPM · semua data tetap di browser kamu",
    llmFailed:
      "Pembuatan LLM gagal ({error}). Kembali ke engine heuristik bawaan — blueprint kamu tetap lengkap.",
    nothingToGenerate: "Tidak ada yang dibuat — tempel materi sumber dulu.",

    // Hook analysis (pacing.js)
    hookEmpty: "Hook kosong",
    hookGeneric: "Diawali intro generik — awali dengan ketegangan",
    hookTooLong: "Hook {n} kata — pangkas di bawah 12 untuk beat pertama",
    hookStrongReason: "{n} kata · {why}",
    hookWhyNumber: "diawali angka tegas",
    hookWhyQuestion: "diawali pertanyaan",
    hookWhyTension: "diawali ketegangan / rasa penasaran",
    hookNoSignal: "Tidak ada sinyal ketegangan atau rasa penasaran di kalimat pembuka",
    hookNone: "Belum ada scene",

    // Relative time (HistoryDrawer)
    justNow: "baru saja",
    minAgo: "{n} mnt lalu",
    hourAgo: "{n} jam lalu",
    dayAgo: "{n} hari lalu",
  },
};

/**
 * Build a translator for a UI language ("en" | "id").
 * Unknown languages fall back to English; unknown keys fall back to the
 * English string, then to the key itself. `{name}` placeholders are
 * replaced from `vars`.
 */
export function createTranslator(lang) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const fallback = TRANSLATIONS.en;
  return (key, vars) => {
    let text = dict[key] ?? fallback[key] ?? key;
    if (vars) {
      for (const [name, value] of Object.entries(vars)) {
        text = text.replaceAll(`{${name}}`, String(value));
      }
    }
    return text;
  };
}
