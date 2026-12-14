/**
 * ShortFlow Studio — scene generator service.
 *
 * Two paths, one contract: both return
 *   { scenes: Scene[], engine: 'heuristic' | 'gemini' | 'openai' | 'openrouter', notice?: string }
 * where Scene = { sceneId, role, voiceover, visualPrompt, cameraDirection }.
 *
 * - LLM path: calls Gemini (gemini-3.5-flash), OpenAI chat completions,
 *   or OpenRouter chat completions (OpenAI-compatible)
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
import { createTranslator } from "../i18n/translations.js";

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

/** Niche sample briefs for the Templates dropdown. Productivity reuses SAMPLE_BRIEF. */
export const SAMPLE_TEMPLATES = {
  Productivity: SAMPLE_BRIEF,
  "Tech & AI News": `AI coding agents just crossed a line developers have been waiting for. This week, the newest generation of agents shipped features that let them plan, write, test, and fix entire code changes on their own — not one line at a time, but whole pull requests, start to finish. Early benchmarks show the best agents now resolve roughly one in three real-world software issues without human help. That's up from one in twenty just two years ago.

The shift is already visible inside engineering teams. Junior tasks that used to take a day — writing tests, updating dependencies, fixing small bugs — now take minutes of review instead of hours of typing. Senior engineers say their job is moving from writing code to directing agents: describing the goal clearly, then checking the result.

But the same benchmarks carry a warning. Agents still fail silently on tricky problems, inventing confident fixes that look right and break later. The teams getting the most value treat agents like eager juniors: useful, fast, and never left unsupervised. The question isn't whether agents will write your code. It's whether you'll be the one reviewing it — or the one cleaning it up.`,
  "Crypto / Finance": `Bitcoin ETFs just printed their biggest week in months — and the timing caught everyone off guard. After weeks of heavy outflows, US spot Bitcoin ETFs pulled in over two billion dollars in five trading days, the strongest inflow streak since the funds launched. Bitcoin answered by climbing back above fifty thousand dollars for the first time in weeks.

Analysts point to two drivers. First, the Federal Reserve's latest rate decision removed the worst-case scenario traders feared, and risk appetite returned fast. Second, long-term holders stopped selling. On-chain data shows coins held for over a year barely moved during the entire dip — the selling came almost entirely from traders who bought near the top.

The picture is not all green. Trading volumes are still thin, which means sharp moves in both directions stay likely, and the same ETFs that bought this week sold aggressively last month. But the flow reversal matters: the biggest buyers in the market are pension funds and advisors, not speculators, and they buy slowly on schedules, not on headlines. The question now is whether this is the start of a real trend — or just a bounce inside a longer winter.`,
  "Myth-Busting": `You only use ten percent of your brain. You've heard it in movies, in self-help books, maybe from a teacher. It's one of the most repeated facts in pop culture — and it's completely false. Brain scans show the truth: even while you sleep, nearly every part of your brain lights up at some point. There is no dark, unused ninety percent waiting to be unlocked.

So where did the myth come from? Most historians trace it to a misquote of psychologist William James, who once wrote that we only use a small part of our mental resources — meaning potential, not brain tissue. Advertisers and movies ran with the literal version because it sells: unlock the hidden ninety percent and become a genius overnight.

Real neuroscience is less dramatic but more interesting. Your brain uses about twenty percent of your body's energy despite being only two percent of its weight. Damage to almost any area causes real problems — proof that every region does something. You already use all of your brain. The real question is how you use it: focused practice, sleep, and repetition beat any mythical shortcut.`,
};

export const TEMPLATE_NAMES = Object.keys(SAMPLE_TEMPLATES);
export const SAMPLE_BRIEF_ID = `Otakmu tidak berjalan dengan tekad — ia berjalan dalam siklus 90 menit. Ilmuwan menyebutnya ritme ultradian: sekitar 90 menit fokus tinggi, lalu sekitar 20 menit ketika perhatian turun secara alami. Lawan penurunan itu dan hasilmu anjlok; ikuti ritmenya dan delapan jam yang sama menghasilkan jauh lebih banyak.

Metodenya sederhana. Pilih satu tugas, pasang timer 90 menit, dan bekerja tanpa berpindah. Saat timer selesai, ambil istirahat sungguhan 15 sampai 20 menit — berjalan, meregangkan badan, alihkan pandangan dari layar. Studi pada penampil elite, dari musisi sampai atlet, menunjukkan pola yang sama: blok fokus intens, lalu pemulihan sungguhan.

Bandingkan dengan hari 8 jam tradisional yang terpotong rapat, pesan, dan multitasking. Riset menunjukkan kebanyakan orang hanya mendapat sekitar tiga jam kerja mendalam darinya. Tiga siklus 90 menit memberi empat setengah jam fokus nyata — dalam waktu lebih singkat, dengan lelah lebih sedikit. Pertanyaannya bukan berapa lama kamu duduk di meja. Pertanyaannya bagaimana kamu memakai 90 menit yang menentukan.`;

export const SAMPLE_TEMPLATES_ID = {
  Produktivitas: SAMPLE_BRIEF_ID,
  "Teknologi & AI": `Agen coding AI baru saja melewati batas yang ditunggu para developer. Minggu ini, generasi agen terbaru merilis fitur yang membuat mereka bisa merencanakan, menulis, menguji, dan memperbaiki perubahan kode secara utuh sendiri — bukan satu baris demi satu baris, tapi pull request penuh, dari awal sampai akhir. Benchmark awal menunjukkan agen terbaik kini menyelesaikan sekitar satu dari tiga isu software nyata tanpa bantuan manusia. Naik dari satu dari dua puluh hanya dua tahun lalu.

Perubahannya sudah terlihat di tim engineering. Tugas junior yang dulu memakan sehari — menulis tes, memperbarui dependensi, memperbaiki bug kecil — kini hanya butuh hitungan menit untuk ditinjau. Engineer senior mengatakan pekerjaan mereka bergeser dari menulis kode menjadi mengarahkan agen: menjelaskan tujuan dengan jelas, lalu memeriksa hasilnya.

Tapi benchmark yang sama membawa peringatan. Agen masih gagal diam-diam pada masalah rumit, mengarang perbaikan yang terlihat meyakinkan tapi rusak belakangan. Tim yang mendapat nilai terbesar memperlakukan agen seperti junior yang bersemangat: berguna, cepat, dan tidak pernah dibiarkan tanpa pengawasan. Pertanyaannya bukan apakah agen akan menulis kodemu. Pertanyaannya apakah kamu yang meninjaunya — atau yang membersihkan kekacauannya.`,
  "Kripto / Keuangan": `ETF Bitcoin baru saja mencetak pekan terbesarnya dalam beberapa bulan — dan waktunya mengejutkan semua orang. Setelah berminggu-minggu arus keluar besar, ETF Bitcoin spot AS menarik lebih dari dua miliar dolar dalam lima hari perdagangan, rentetan arus masuk terkuat sejak dana ini diluncurkan. Bitcoin menjawab dengan naik kembali ke atas lima puluh ribu dolar untuk pertama kalinya dalam berminggu-minggu.

Analis menunjuk dua pendorong. Pertama, keputusan suku bunga terbaru Federal Reserve menghapus skenario terburuk yang ditakuti trader, dan selera risiko kembali dengan cepat. Kedua, pemegang jangka panjang berhenti menjual. Data on-chain menunjukkan koin yang disimpan lebih dari setahun nyaris tidak bergerak selama penurunan — penjualan datang hampir seluruhnya dari trader yang membeli di dekat puncak.

Gambaran tidak semuanya hijau. Volume perdagangan masih tipis, artinya pergerakan tajam ke dua arah tetap mungkin, dan ETF yang sama yang membeli pekan ini menjual agresif bulan lalu. Tapi pembalikan arus ini penting: pembeli terbesar di pasar adalah dana pensiun dan penasihat, bukan spekulan, dan mereka membeli perlahan mengikuti jadwal, bukan mengikuti headline. Pertanyaannya sekarang apakah ini awal tren nyata — atau sekadar pantulan dalam musim dingin yang lebih panjang.`,
  "Membongkar Mitos": `Kamu hanya memakai sepuluh persen otakmu. Kamu mendengarnya di film, di buku self-help, mungkin dari guru. Ini salah satu fakta paling sering diulang dalam budaya pop — dan sepenuhnya salah. Pemindaian otak menunjukkan kebenarannya: bahkan saat kamu tidur, hampir setiap bagian otakmu menyala pada suatu titik. Tidak ada sembilan puluh persen gelap yang menganggur menunggu dibuka.

Lalu dari mana mitos ini berasal? Kebanyakan sejarawan menelusurinya ke salah kutip psikolog William James, yang pernah menulis bahwa kita hanya memakai sebagian kecil sumber daya mental kita — maksudnya potensi, bukan jaringan otak. Pengiklan dan film mengambil versi harfiahnya karena itu laku: buka sembilan puluh persen tersembunyi dan jadi jenius dalam semalam.

Neurosains nyata tidak sedramatis itu tapi lebih menarik. Otakmu memakai sekitar dua puluh persen energi tubuh meski hanya dua persen dari beratnya. Kerusakan pada hampir semua area menimbulkan masalah nyata — bukti setiap wilayah melakukan sesuatu. Kamu sudah memakai seluruh otakmu. Pertanyaan sebenarnya adalah bagaimana kamu memakainya: latihan terfokus, tidur, dan pengulangan mengalahkan jalan pintas mitis apa pun.`,
};

export const TEMPLATE_NAMES_ID = Object.keys(SAMPLE_TEMPLATES_ID);


const ROLES = ["HOOK", "CONTEXT", "INSIGHT", "TWIST", "CTA"];

const CAMERA_BY_ROLE = {
  HOOK: ["fast punch-in with a subtle handheld shake", "quick snap zoom onto the subject's face"],
  CONTEXT: ["slow push-in", "gentle lateral tracking shot"],
  INSIGHT: ["slow dolly-in on the subject's workspace", "steady close-up on the key detail"],
  TWIST: ["whip pan left to right", "fast zoom-out revealing the wider scene"],
  CTA: ["static medium shot, subject faces camera", "slow push-in as the subject points toward the viewer"],
};

/**
 * Capitalise the first letter of a beat, but only when the first word is
 * entirely lowercase — camelCase names such as iPhone are left alone.
 * Used so a beat created by splitting a sentence reads as a fresh
 * sentence start instead of a lowercase continuation fragment.
 */
function capitalizeFirst(text) {
  if (!text) return text;
  const firstWord = text
    .trim()
    .split(/\s+/)[0]
    ?.replace(/[.,;:!?]+$/, "");
  if (!/^[a-z]+$/.test(firstWord || "")) return text;
  return text.replace(/^[a-z]/, (ch) => ch.toUpperCase());
}

/**
 * Content cues: a voiceover keyword maps to a concrete visual subject.
 * Order matters — visualFor() takes the FIRST match, so expressive
 * rhetorical cues come first, then topic cues, then the broad data cue
 * (any digit) last. English + Indonesian keywords; all visuals are
 * neutral and general-purpose.
 */
const VISUAL_CUES = [
  {
    test: /\b(question|why|how|what if|did you know|kenapa|bagaimana|apakah)\b/i,
    visual:
      "Character raises one eyebrow and leans toward the camera, hand cupped to ear, curious and challenging expression",
  },
  {
    test: /\b(warning|risk|danger|careful|never|stop|trap|scam|bahaya|hati-hati|jangan|awas)\b/i,
    visual:
      "Character holds up a flat palm in a stop gesture, tense shoulders, sweat drop, amber warning glow pulsing behind",
  },
  {
    test: /\b(secret|truth|hidden|nobody|reveals?|actually|rahasia|tersembunyi|fakta)\b/i,
    visual:
      "Character leans in conspiratorially, finger to lips, then points at the viewer, sly knowing smile",
  },
  {
    test: /\b(win|wins|won|victory|success|breakthrough|achieved|first|menang|berhasil|sukses|pertama)\b/i,
    visual:
      "Character throws both arms up in triumph, wide grin, bright sparks bursting behind, camera slightly low to make the moment feel big",
  },
  {
    test: /\b(next|future|coming|will|predict|expect|selanjutnya|masa depan|nanti|akan)\b/i,
    visual:
      "Character points toward a glowing horizon line with two diverging arrows, thoughtful gaze, wind ruffling the scene",
  },
  {
    test: /\b(brain|otak|mind|pikiran|neural|think|berpikir|focus|fokus|concentration|konsentrasi|attention|perhatian)\b/i,
    visual:
      "Close-up of a glowing brain model with pulsing neural paths, soft blue light in a dark studio, subject deep in thought",
  },
  {
    test: /\b(clock|jam|timer|minutes?|menit|hours?|deadline|schedule|jadwal|detik)\b/i,
    visual:
      "Large wall clock with a sweeping second hand fills the frame, warm light shifting as time passes, a small countdown timer glowing beside it",
  },
  {
    test: /\b(desk|meja|work|kerja|office|kantor|meetings?|rapat|email|tasks?|tugas|projects?|proyek|laptop|multitasking)\b/i,
    visual:
      "Subject at a tidy desk with a laptop, notebook and coffee cup, soft window light, calm and focused",
  },
  {
    test: /\b(break|istirahat|walk|jalan|stretch|peregangan|rest|recovery|pulih|nap)\b/i,
    visual:
      "Subject stretches by a bright window with plants, calm morning light, slow relaxed movement",
  },
  {
    test: /\b(energy|energi|tired|lelah|fatigue|drain|exhausted|capek|dips?|turun)\b/i,
    visual:
      "Subject glances at a simple energy meter draining on screen, room light dimming slightly, thoughtful expression",
  },
  {
    test: /\b(phone|ponsel|hp|screen|layar|notification|notifikasi|app|aplikasi)\b/i,
    visual:
      "Phone glows in the subject's hand, soft notification light on their face, dark room with a single warm lamp",
  },
  {
    test: /\b(books?|buku|read|baca|reading|library|perpustakaan)\b/i,
    visual:
      "Open book under a warm desk lamp, subject turning a page slowly, quiet evening study mood",
  },
  {
    test: /\b(food|makan|cook|masak|kitchen|dapur|recipe|resep)\b/i,
    visual:
      "Subject in a bright kitchen with fresh ingredients on the counter, morning light, chopping board and herbs in frame",
  },
  {
    test: /\b(exercise|olahraga|workout|run|running|lari|gym|fitness|health|sehat|athlete|atlet|sprint)\b/i,
    visual:
      "Subject jogging on a park path at sunrise, steady breathing, trees and soft golden light",
  },
  {
    test: /\b(\d|percent|%|study|studies|research|survey|data|found|shows?|reveals?|penelitian|survei)\b/i,
    visual:
      "Subject gestures toward a clean floating infographic panel, key figures highlighted in amber, focused and confident expression",
  },
];

/**
 * Rotating fallback poses for voiceovers that match no cue. There is no
 * single default any more — each entry is a distinct pose + environment,
 * so two "neutral" scenes never share the same visual text.
 */
const FALLBACK_VISUALS = [
  "Character leans forward toward the camera with open hands, engaged and direct, soft key light against a dark studio backdrop",
  "Character walks slowly across the frame gesturing to the side, bright modern loft with large windows behind",
  "Character sits at a desk tapping a pen thoughtfully, warm lamp glow and tidy notebooks in the background",
  "Character stands beside a whiteboard pointing at a blank section, clean office light, calm and focused",
  "Character holds a mug with both hands, relaxed posture by a sunlit window, plants in the soft-focus background",
  "Character gestures with both hands as if weighing two options, neutral grey studio wall, even soft lighting",
  "Character nods thoughtfully with arms crossed, standing in a bright hallway with gentle depth of field",
  "Character sketches a simple diagram in the air with one finger, warm amber accent light, dark minimal background",
  "Character looks up from a notebook with a sudden realisation, desk lamp glow, quiet evening study mood",
  "Character counts points on their fingers one by one, standing in a bright kitchen, morning light through the window",
];

/** All candidate visuals for a voiceover, most relevant first:
 * every matching cue in cue order, then the fallback pool. */
function visualCandidates(text) {
  const matches = VISUAL_CUES.filter((c) => c.test.test(text)).map(
    (c) => c.visual,
  );
  return [...matches, ...FALLBACK_VISUALS];
}

/**
 * First matching cue for the voiceover; when nothing matches, a
 * fallback pose rotated by scene index so neutral scenes still differ.
 */
function visualFor(text, role, index) {
  const match = VISUAL_CUES.find((c) => c.test.test(text));
  if (match) return match.visual;
  return FALLBACK_VISUALS[index % FALLBACK_VISUALS.length];
}

/**
 * Hard guarantee: every scene in a blueprint gets a unique visual
 * prompt. A duplicate is replaced with the next unused candidate for
 * that scene (another matching cue first, then fallback poses), so the
 * rule holds even when the source repeats itself. Deterministic.
 */
function ensureUniqueVisuals(scenes) {
  const used = new Set();
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    if (!used.has(scene.visualPrompt)) {
      used.add(scene.visualPrompt);
      continue;
    }
    const candidates = visualCandidates(scene.voiceover);
    const start = candidates.indexOf(scene.visualPrompt);
    let replacement = null;
    for (let k = 1; k <= candidates.length; k++) {
      const cand = candidates[(start + k) % candidates.length];
      if (!used.has(cand)) {
        replacement = cand;
        break;
      }
    }
    if (!replacement) {
      // Every candidate is taken (only possible with more scenes than
      // candidates of identical text): keep uniqueness with a numbered
      // pool variant rather than ever emitting a duplicate.
      let n = 2;
      do {
        replacement = `${FALLBACK_VISUALS[i % FALLBACK_VISUALS.length]} — variation ${n++}`;
      } while (used.has(replacement));
    }
    scene.visualPrompt = replacement;
    used.add(replacement);
  }
  return scenes;
}

/**
 * How bad a cut between words[j-1] and words[j] reads. Negative is a
 * clean seam (sentence end, clause comma, conjunction starter);
 * positive means the cut strands a continuation — e.g. splitting
 * "developers | have been waiting for" leaves the next beat starting
 * with an auxiliary, and ending a beat on an article/preposition/
 * auxiliary leaves it dangling. Shared by splitBeatInHalf, cutHook
 * and chunkWords so every splitter avoids the same bad seams.
 */
const AUX_STARTERS =
  /^(have|has|had|is|are|was|were|be|been|being|will|would|can|could|shall|should|may|might|must|do|does|did)$/i;
const RELATIVE_STARTERS = /^(that|which|who|whom|whose|where|whereby)$/i;
const PREP_STARTERS =
  /^(to|of|for|with|in|on|at|by|from|as|than|into|onto|over|under|about|between|through|after|before|during|per|via)$/i;
const BAD_ENDERS =
  /^(a|an|the|to|of|for|with|in|on|at|by|from|as|than|and|but|or|so|have|has|had|is|are|was|were|be|been|being|will|would|can|could|shall|should|may|might|must|do|does|did|very|more|most|much|many|its|their|his|her|your|my|our|this|that|these|those)$/i;

function bareWord(word) {
  return (word || "")
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

function cutPenalty(words, j) {
  const prev = words[j - 1] || "";
  const next = words[j] || "";
  let penalty = 0;
  if (/[.!?]["')\]]*$/.test(prev)) penalty -= 8;
  else if (/[,;:]$/.test(prev)) penalty -= 4;
  if (/^[\p{P}]+$/u.test(prev)) penalty += 3; // standalone dash etc.
  else if (BAD_ENDERS.test(bareWord(prev))) penalty += 6;
  const nextBare = bareWord(next);
  if (/^[\p{P}]+$/u.test(next)) penalty += 6;
  else if (/^(and|but|so|then|while|when|because|yet)$/i.test(nextBare)) penalty -= 4;
  else if (AUX_STARTERS.test(nextBare)) penalty += 6;
  else if (RELATIVE_STARTERS.test(nextBare)) penalty += 5;
  else if (PREP_STARTERS.test(nextBare)) penalty += 4;
  else if (/^(a|an|the)$/i.test(nextBare)) penalty += 2;
  else if (/^[A-Z]/.test(next)) penalty -= 3; // proper noun / fresh sentence
  return penalty;
}

/**
 * Split one beat into two at the cleanest seam near the middle:
 * sentence boundaries and clause seams score best via cutPenalty,
 * and cuts stranding an auxiliary/relative continuation are avoided
 * whenever a nearby alternative exists. The second half is
 * capitalised so it reads as a fresh sentence start.
 */
function splitBeatInHalf(beat) {
  const words = beat.split(/\s+/).filter(Boolean);
  const target = Math.ceil(words.length / 2);
  let cut = target;
  let bestScore = Infinity;
  for (let j = 2; j <= words.length - 2; j++) {
    const score = Math.abs(j - target) * 0.8 + cutPenalty(words, j);
    if (score < bestScore) {
      bestScore = score;
      cut = j;
    }
  }
  return [
    words.slice(0, cut).join(" "),
    capitalizeFirst(words.slice(cut).join(" ")),
  ];
}

/**
 * Cut a long first beat into [hook, rest] where the hook stays under
 * 12 spoken words and the rest starts a clean beat (capitalised,
 * never an auxiliary/relative continuation fragment). Preference
 * order: first complete sentence, then the best-scoring seam via
 * cutPenalty. Returns [beat, null] when no cut is needed.
 */
function cutHook(beat) {
  if (countWords(beat) <= 11) return [beat, null];
  // (a) First complete sentence when it fits.
  const sentences = splitSentences(beat);
  if (sentences.length > 1 && countWords(sentences[0]) <= 11) {
    return [sentences[0], sentences.slice(1).join(" ")];
  }
  const words = beat.split(/\s+/).filter(Boolean);
  const spokenPrefix = (j) => countWords(words.slice(0, j).join(" "));
  const spokenRest = (j) => countWords(words.slice(j).join(" "));
  // (b) Best-scoring cut: hook 4–11 spoken words, rest >= 2 spoken
  // words (a short rest merges into the next beat later). cutPenalty
  // keeps the rest from starting with an auxiliary/relative
  // continuation — the old rest>=4 rule forced exactly that split on
  // a 12-word opener ("...a line developers | Have been waiting
  // for."); scoring prefers the clause seam before the subject
  // ("...crossed a line | Developers have been waiting for.").
  // Longer hooks win ties via the distance term.
  let cut = -1;
  let bestScore = Infinity;
  for (let j = 2; j < words.length; j++) {
    const prefix = spokenPrefix(j);
    const rest = spokenRest(j);
    if (prefix > 11 || prefix < 4 || rest < 2) continue;
    const score = cutPenalty(words, j) + (11 - prefix) * 0.7 + (rest < 4 ? 2 : 0);
    if (score < bestScore) {
      bestScore = score;
      cut = j;
    }
  }
  if (cut === -1) {
    // No candidate in range (punctuation-heavy beat): cut at 11
    // spoken words, leaving >= 4 for the rest when possible.
    const total = countWords(beat);
    const targetPrefix = Math.min(11, Math.max(4, total - 4));
    cut = words.length;
    for (let j = 2; j < words.length; j++) {
      if (spokenPrefix(j) >= targetPrefix) {
        cut = j;
        break;
      }
    }
  }
  const hookWords = words.slice(0, cut);
  while (
    hookWords.length > 1 &&
    /^[\p{P}]+$/u.test(hookWords[hookWords.length - 1])
  ) {
    hookWords.pop();
  }
  return [
    hookWords.join(" "),
    capitalizeFirst(words.slice(cut).join(" ")),
  ];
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
    if (words.length - i > maxWords) {
      // Prefer a natural seam (comma / conjunction) near the end of
      // the chunk — unless that seam strands a continuation (the
      // next chunk starting with an auxiliary/relative fragment).
      let seamFound = false;
      for (let j = take - 1; j >= Math.max(minWords, take - 4); j--) {
        if (
          (/[,;:]$/.test(words[i + j]) ||
            /^(and|but|so|then|while|when)$/i.test(words[i + j + 1] || "")) &&
          cutPenalty(words, i + j + 1) < 6
        ) {
          take = j + 1;
          seamFound = true;
          break;
        }
      }
      // No clean seam and the raw word-count cut is a bad one (next
      // chunk would start with have/is/that/which... or this chunk
      // would end on a dangling function word): slide the cut back
      // to the least-bad nearby point within the word budget.
      if (!seamFound && cutPenalty(words, i + take) >= 6) {
        let bestTake = take;
        let bestScore = Infinity;
        for (let t = Math.max(minWords, take - 6); t <= take; t++) {
          const score = cutPenalty(words, i + t) + (take - t) * 0.8;
          if (score < bestScore) {
            bestScore = score;
            bestTake = t;
          }
        }
        take = bestTake;
      }
    }
    chunks.push(words.slice(i, i + take).join(" "));
    i += take;
  }
  // Continuation chunks open a new scene beat, so they must read as a
  // sentence start — never a lowercase mid-sentence fragment.
  return chunks.map((c, idx) => (idx === 0 ? c : capitalizeFirst(c)));
}

/**
 * Words that end a leading noun phrase: auxiliaries, modals,
 * pronouns, prepositions, adverbs and common verbs (EN + ID). Used
 * to extract the source's key subject for hook variations.
 */
const SUBJECT_STOP = new Set(
  (
    "just only really actually never always still now then already even also very more most less quite rather instead finally today yesterday tomorrow " +
    "is are was were does do did has have had will would can could should may might must not no " +
    "you we they he she it there here why how what when where who this that these those and but or so because if while " +
    "of for with in on at by from as than into about between through after before during per via " +
    "call calls say says show shows mean means prove proves reveal reveals work works run runs make makes take takes give gives keep keeps help helps let lets use uses get gets go goes come comes look looks seem seems feel feels become becomes turn turns start starts stop stops try tries want wants need needs know knows think thinks believe believes happen happens change changes grow grows fall falls rise rises move moves live lives win wins lose loses beat beats drive drives bring brings hold holds speak speaks write writes read reads learn learns build builds create creates produce produces deliver delivers save saves spend spends earn earns cost costs " +
    "dan yang tidak bukan untuk dengan adalah bisa akan sudah juga ini itu kamu kita mereka dia kenapa bagaimana apakah jangan " +
    "bekerja membuat menjadi berubah membantu menggunakan menjaga meningkatkan menurunkan menghasilkan membuktikan menunjukkan berarti terlihat terasa mulai berhenti mencoba ingin perlu tahu pikir percaya terjadi tumbuh jatuh naik turun hidup menang kalah belajar " +
    "di ke dari pada dalam tentang antara setelah sebelum selama oleh karena agar supaya"
  ).split(/\s+/),
);

/**
 * Extract the source's key subject / noun phrase for topic-specific
 * hook variations: a "your/my + noun" phrase first, then the leading
 * noun phrase of the hook ("AI coding agents just crossed…" →
 * "AI coding agents"), then a proper-noun phrase. Returns null when
 * nothing usable is found. Deterministic.
 */
function extractKeySubject(base, source) {
  const firstSentence = splitSentences(source || "")[0] || "";
  const texts = [base, firstSentence].filter(Boolean);

  for (const text of texts) {
    const m = text.match(/\b(your|my)\s+([a-z][a-z-]*)(?:\s+([a-z][a-z-]*))?/i);
    if (m && !SUBJECT_STOP.has(m[2].toLowerCase())) {
      const words = [m[1].toLowerCase(), m[2].toLowerCase()];
      if (
        m[3] &&
        !SUBJECT_STOP.has(m[3].toLowerCase()) &&
        !/(ing|ed)$/i.test(m[3])
      ) {
        words.push(m[3].toLowerCase());
      }
      return words.join(" ");
    }
  }

  for (const text of texts) {
    const words = text
      .replace(/[.!?]+$/, "")
      .split(/\s+/)
      .filter(Boolean);
    const phrase = [];
    for (const raw of words) {
      const bare = bareWord(raw);
      if (!bare) break;
      if (phrase.length === 0 && /^(the|a|an)$/i.test(bare)) continue;
      // Indonesian possessive after a noun ("otak kamu") belongs to
      // the subject phrase even though kamu/kita are stopwords alone.
      if (phrase.length > 0 && /^(kamu|kita)$/i.test(bare)) {
        phrase.push(raw.replace(/[,;:]+$/, ""));
        break;
      }
      if (SUBJECT_STOP.has(bare)) break;
      // A past-tense verb after the opening words ends the phrase
      // ("agents crossed", "ETFs printed"); an opening -ed adjective
      // ("Hidden costs") is allowed.
      if (phrase.length > 0 && /ed$/i.test(bare)) break;
      phrase.push(raw.replace(/[,;:]+$/, ""));
      if (phrase.length >= 4 || /[,;:]$/.test(raw)) break;
    }
    if (phrase.length === 0) continue;
    const generic = new Set(["week", "time", "way", "thing", "question", "truth", "fact"]);
    if (phrase.length === 1 && generic.has(bareWord(phrase[0]))) continue;
    if (!phrase.some((w) => bareWord(w).length >= 3)) continue;
    // Sentence-initial Titlecase with an all-lowercase tail is just
    // capitalisation, not a proper noun ("Scientists" → "scientists",
    // "Otak kamu" → "otak kamu"); "Bitcoin ETFs" / "AI coding
    // agents" keep their capitals.
    if (
      /^[A-Z][a-z]+$/.test(phrase[0]) &&
      phrase.slice(1).every((w) => /^[a-z]/.test(w))
    ) {
      phrase[0] = phrase[0].toLowerCase();
    }
    return phrase.join(" ");
  }

  const proper = `${base} ${source || ""}`.match(
    /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b/,
  );
  return proper ? proper[1] : null;
}

function buildHookVariations(primaryHook, source, language) {
  const base = (primaryHook || "").trim();
  const combined = `${base} ${source || ""}`;
  const isIndonesian =
    /\b(yang|dan|tidak|bukan|untuk|kamu|otak|kenapa|fakta|ini|itu|dengan|adalah|bisa)\b/i.test(
      base || combined,
    ) ||
    (!/\b(the|your|you|is|are|and|why|how|with|from|that)\b/i.test(base) &&
      language === "Indonesian");

  const numberMatch = combined.match(/\b(\d+[\d.,]*[-\s]*(?:%|percent|persen|minute|minutes|menit|hour|hours|jam|second|seconds|detik|day|days|hari|year|years|tahun)?(?:[-\s]*cycles?)?)\b/i);
  const keyNumber = numberMatch ? numberMatch[1].trim() : null;

  const stripTrailingPunct = (s) => s.replace(/[.!?]+$/, "").trim();
  const cleanBase = stripTrailingPunct(base);
  // Only embed the hook's own words into the Indonesian variant when
  // those words are actually Indonesian; otherwise use a fully
  // Indonesian template so English source words never leak into it.
  const baseWords = cleanBase
    .split(/\s+/)
    .slice(0, 4)
    .join(" ")
    .toLowerCase()
    // Drop a dangling function word at the end of the slice so the
    // embedded phrase reads cleanly ("...tidak bekerja dengan ini" → "...tidak bekerja ini").
    .replace(/\s+(dengan|yang|dan|di|ke|dari|untuk|adalah)$/, "");
  const baseWordsAreIndonesian =
    /\b(yang|dan|tidak|bukan|untuk|kamu|otak|kenapa|fakta|ini|itu|dengan|adalah|bisa|kerja|fokus|pola|cara|jam|menit|hasil)\b/i.test(
      baseWords,
    );

  // No number in the source: derive Options 2 & 3 from the key
  // subject instead of unrelated generic phrasing, with verb
  // agreement for plural subjects ("Why do AI coding agents…").
  const subject = keyNumber ? null : extractKeySubject(base, source);
  const subjectLastWord = subject ? bareWord(subject.split(/\s+/).pop()) : "";
  const subjectPlural =
    /s$/i.test(subjectLastWord) && !/(ss|us|is)$/i.test(subjectLastWord);
  // An English possessive phrase ("your brain") must not leak into
  // the Indonesian templates; proper nouns and Indonesian subjects
  // are fine there.
  const subjectUsableId =
    subject && !/^(your|my)\b/i.test(subject);

  const candidates = isIndonesian
    ? [
        base,
        keyNumber
          ? `Kenapa aturan ${keyNumber} ini diam-diam mengubah segalanya?`
          : subjectUsableId
            ? `Kenapa ${subject} bekerja tidak seperti yang kamu kira?`
            : "Kenapa cara lama ini diam-diam bikin hasilmu mentok?",
        keyNumber || !subjectUsableId
          ? cleanBase && baseWordsAreIndonesian
            ? `Berhenti menebak — fakta soal ${baseWords} ini mengejutkan.`
            : "Berhenti asal tebak — ada pola tersembunyi yang mengubah segalanya."
          : `Semua yang kamu tahu soal ${subject} ternyata kebalik.`,
      ]
    : [
        base,
        keyNumber
          ? `Why does a ${keyNumber.replace(/s$/, "")} approach beat brute-force effort?`
          : subject
            ? `Why ${subjectPlural ? "do" : "does"} ${subject} work nothing like you've been told?`
            : "Why does trying harder actually backfire right when it counts?",
        keyNumber
          ? `Stop forcing it — ${keyNumber.replace(/s$/, "")} is what actually drives results.`
          : subject
            ? `Everything you know about ${subject} is backwards.`
            : "Stop guessing: the real mechanism works completely backwards.",
      ];

  const unique = [];
  const seen = new Set();
  for (const cand of candidates) {
    const trimmed = (cand || "").trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(trimmed);
  }
  return unique.slice(0, 3);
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
  t = createTranslator("en"),
} = {}) {
  const cleaned = cleanSource(source);
  const sentences = splitSentences(cleaned);
  if (sentences.length === 0) {
    return {
      scenes: [],
      engine: "heuristic",
      notice: t("nothingToGenerate"),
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

  // 1a. Closing unit: the last two beats are the source's conclusion —
  // merge them into one closing beat when they fit (<= 22 words), so
  // the budget step protects the whole closing as one unit instead of
  // only its tail. Never merges the hook (needs >= 3 beats).
  if (beats.length >= 3) {
    const lastBeat = beats[beats.length - 1];
    const prevBeat = beats[beats.length - 2];
    if (countWords(prevBeat) + countWords(lastBeat) <= 22) {
      beats.splice(beats.length - 2, 2, `${prevBeat} ${lastBeat}`);
    }
  }

  // 1b. Word budget: a 45s Short can only hold ~101 spoken words at
  // 135 WPM. If the source is longer, keep the most information-dense
  // beats — always keeping the first and last beats — instead of
  // silently overrunning the target. Scoring boosts the beats that
  // carry concrete numbers: digits, number words, time/quantity units
  // and payoff/comparison signals, so a payoff line survives the cut
  // instead of losing to a cheap short beat.
  const NUMBER_WORDS =
    /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|half|dozen|hundred|thousand|million|billion|first|second|third|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|setengah|juta|ribu|ratus|persen)\b/gi;
  const UNIT_WORDS =
    /\b(hours?|minutes?|seconds?|days?|weeks?|months?|years?|percent|jam|menit|detik|hari|minggu|bulan|tahun)\b/gi;
  const PAYOFF_WORDS =
    /\b(delivers?|delivered|more|less|barely|real|versus|compar\w*|instead|only|exactly|results?|means|proves?|prove|shows?|reveals?|produces?|creates?|saves?|gains?|loses?|lebih|kurang|hampir|nyata|hasil|artinya|membuktikan|dibandingkan|justru|bukan)\b/gi;
  const wordBudget = Math.floor((targetDuration / 60) * 135);
  const totalWords = beats.reduce((sum, b) => sum + countWords(b), 0);
  if (totalWords > wordBudget && beats.length > 3) {
    const scoreBeat = (text) => {
      let score = 0;
      score += (text.match(/\d[\d,.]*%?/g) || []).length * 4; // digits / %
      score += (text.match(NUMBER_WORDS) || []).length * 3; // number words
      score += (text.match(UNIT_WORDS) || []).length; // time/quantity units
      score += (text.match(PAYOFF_WORDS) || []).length * 2; // payoff / comparison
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
  // beat stays within 22 words. Only middle beats may merge: the hook
  // (index 0) and the closing (last index) are never merged away. If
  // no middle pair fits, keep the extra scenes (the timeline honestly
  // reports running over the target duration).
  while (beats.length > targetScenes) {
    let bestIdx = -1;
    let bestWords = Infinity;
    for (let i = 1; i <= beats.length - 3; i++) {
      const w = countWords(beats[i]) + countWords(beats[i + 1]);
      if (w <= 22 && w < bestWords) {
        bestWords = w;
        bestIdx = i;
      }
    }
    if (bestIdx === -1) break;
    beats.splice(bestIdx, 2, `${beats[bestIdx]} ${beats[bestIdx + 1]}`);
  }
  // Split the longest beats if we have too few — again only middle
  // beats, never the hook or the closing.
  while (beats.length < targetScenes) {
    let longestIdx = -1;
    let longestWords = 0;
    beats.forEach((b, i) => {
      if (i === 0 || i === beats.length - 1) return;
      const w = countWords(b);
      if (w > longestWords) {
        longestWords = w;
        longestIdx = i;
      }
    });
    if (longestIdx === -1 || longestWords < 16) break;
    const [first, second] = splitBeatInHalf(beats[longestIdx]);
    beats.splice(longestIdx, 1, first, second);
  }

  // 3. Shape Scene 1 into a sub-12-word hook. The cut happens at a
  // sentence (or clause) boundary, never mid-sentence — the remainder
  // must start a clean beat, never a leftover fragment.
  if (countWords(beats[0]) > 11) {
    const [hook, rest] = cutHook(beats[0]);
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
      // Never merge the hook (index 0) forward either — a short hook
      // is deliberate and must stay under 12 words.
      if (i === 0 || countWords(beats[i]) >= 8 || beats.length <= 2) continue;
      const next = beats[i + 1];
      if (next && countWords(beats[i]) + countWords(next) <= 22) {
        beats.splice(i, 2, `${beats[i]} ${next}`);
        changed = true;
        break;
      }
      // Never merge the closing beat backward into the previous beat.
      const prev = beats[i - 1];
      if (i > 1 && i < beats.length - 1 && prev && countWords(beats[i]) + countWords(prev) <= 22) {
        beats.splice(i - 1, 2, `${prev} ${beats[i]}`);
        changed = true;
        break;
      }
    }
  }

  // 3d. Fragment repair (safety net): no beat after the hook may start
  // with a leftover fragment — a lone "word." prefix or a lowercase
  // continuation of a split sentence. Fold the fragment back into the
  // previous beat when it fits (the hook stays under 12 words);
  // otherwise capitalise the beat start so it still reads as a fresh
  // sentence.
  const isAuxFragment = (text) =>
    !/[?]$/.test(text.trim()) &&
    /^(have|has|had)\s+(been|being)\b/i.test(text.trim());
  for (let i = 1; i < beats.length; i++) {
    const sentences = splitSentences(beats[i]);
    if (sentences.length < 2) {
      // Whole beat is an auxiliary fragment: fold it back into the
      // previous beat when it fits (never the closing beat).
      if (isAuxFragment(beats[i]) && i < beats.length - 1) {
        const prev = beats[i - 1];
        const limit = i - 1 === 0 ? 11 : 22;
        if (countWords(prev) + countWords(beats[i]) <= limit) {
          const folded = beats[i].replace(/^[A-Z]/, (c) => c.toLowerCase());
          beats[i - 1] = `${prev} ${folded}`;
          beats.splice(i, 1);
          i--;
          continue;
        }
      }
      if (/^[a-z]/.test(beats[i].trim())) beats[i] = capitalizeFirst(beats[i]);
      continue;
    }
    const first = sentences[0];
    const startsLowercase = /^[a-z]/.test(beats[i].trim());
    // Auxiliary-continuation fragment ("Have been waiting for. …"):
    // a split stranded the verb phrase at this beat's start. Narrow
    // pattern so legit question openers ("Have you ever…?") survive.
    const auxFragment = isAuxFragment(first);
    const loneWordPrefix = countWords(first) < 3 || auxFragment;
    if (!startsLowercase && !loneWordPrefix) continue;
    const prev = beats[i - 1];
    const limit = i - 1 === 0 ? 11 : 22;
    // Never fold the closing beat's opening back into the previous
    // beat — its words stay in the final scene.
    if (loneWordPrefix && i < beats.length - 1 && countWords(prev) + countWords(first) <= limit) {
      const folded = auxFragment
        ? first.replace(/^[A-Z]/, (c) => c.toLowerCase())
        : first;
      beats[i - 1] = `${prev} ${folded}`;
      const rest = beats[i].slice(first.length).trim();
      if (rest) {
        beats[i] = capitalizeFirst(rest);
      } else {
        beats.splice(i, 1);
        i--;
      }
    } else if (startsLowercase) {
      beats[i] = capitalizeFirst(beats[i]);
    }
  }

  // 4b. Tiny sources (1–2 beats) have no room for a real closing beat:
  // append a generic CTA beat so the blueprint still ends with a call
  // to action. This is the ONLY place invented text enters the
  // blueprint — normal sources keep their own closing, which is never
  // overwritten (see step 5).
  let ctaAppended = false;
  if (beats.length < 3) {
    beats.push(
      language === "Indonesian"
        ? "Follow untuk video berikutnya — dan tulis di komentar, bagian mana yang paling mengejutkan buat kamu?"
        : "Follow for the next video — and comment below: which part surprised you the most?",
    );
    ctaAppended = true;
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

  // 5. The appended generic CTA (tiny sources only) gets the subscribe
  // visual + camera. A source closing is never rewritten here.
  if (ctaAppended) {
    const ctaScene = scenes[scenes.length - 1];
    ctaScene.visualPrompt =
      "Subject faces the camera with a warm confident smile, points down toward the subscribe area, upbeat energy";
    ctaScene.cameraDirection = "slow push-in as the subject points toward the viewer";
  }
  if (scenes.length > 0) {
    scenes[0].hookOptions = buildHookVariations(scenes[0].voiceover, cleaned, language);
  }

  return { scenes: ensureUniqueVisuals(scenes), engine: "heuristic", notice: null };
}

/** Normalise + validate scenes coming back from an LLM. */
function normaliseScenes(raw, fallbackScenes, language = "English") {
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
  const rawHookOpts = Array.isArray(raw[0]?.hookOptions)
    ? raw[0].hookOptions.filter((h) => typeof h === "string" && h.trim()).map((h) => h.trim())
    : [];
  if (rawHookOpts.length >= 3) {
    scenes[0].hookOptions = rawHookOpts.slice(0, 3);
  } else {
    scenes[0].hookOptions = buildHookVariations(scenes[0].voiceover, "", language);
  }
  scenes[scenes.length - 1].role = "CTA";
  return ensureUniqueVisuals(scenes);
}


export const DEFAULT_MODELS = {
  gemini: "gemini-3.5-flash",
  openai: "gpt-4o-mini",
  openrouter: "google/gemma-4-26b-a4b-it:free",
};

const RETIRED_GEMINI_MODELS = new Set(["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash", "gemini-1.5-pro"]);

export function normalizeModel(provider, model) {
  const m = (model || "").trim();
  if (!m) return DEFAULT_MODELS[provider] || m;
  if (provider === "gemini" && RETIRED_GEMINI_MODELS.has(m)) return DEFAULT_MODELS.gemini;
  return m;
}

/**
 * Catch the common "key pasted into the wrong provider" mistake by
 * prefix, without ever echoing the key. Unknown prefixes are allowed
 * through (providers change key formats); only a prefix that clearly
 * belongs to another provider is blocked.
 */
export function validateApiKey(provider, apiKey) {
  const key = (apiKey || "").trim();
  if (!key) return null;
  const looksGemini = key.startsWith("AIza");
  const looksOpenRouter = key.startsWith("sk-or-");
  const looksOpenAI = key.startsWith("sk-") && !looksOpenRouter;
  if (provider === "gemini" && (looksOpenAI || looksOpenRouter))
    return "Key ini formatnya key OpenAI/OpenRouter (sk-...), bukan Gemini. Key Gemini dari Google AI Studio biasanya diawali AIza.";
  if (provider === "openai" && looksGemini)
    return "Key ini formatnya key Gemini (AIza...), bukan OpenAI. Key OpenAI biasanya diawali sk-.";
  if (provider === "openai" && looksOpenRouter)
    return "Key ini formatnya key OpenRouter (sk-or-...), bukan OpenAI. Pilih provider OpenRouter atau pakai key OpenAI (sk-...).";
  if (provider === "openrouter" && looksGemini)
    return "Key ini formatnya key Gemini (AIza...), bukan OpenRouter. Key OpenRouter biasanya diawali sk-or-.";
  if (provider === "openrouter" && looksOpenAI)
    return "Key ini formatnya key OpenAI (sk-...), bukan OpenRouter. Key OpenRouter biasanya diawali sk-or-.";
  return null;
}

function isModelUnavailableError(err) {
  const msg = String(err?.message || "");
  return /HTTP 404/.test(msg) || /model.*(not found|no longer available|does not exist|unavailable)/i.test(msg);
}

/** Retry once with the provider default model when the chosen model is gone. */
async function withModelFallback(provider, model, run) {
  const chosen = normalizeModel(provider, model);
  try {
    return { result: await run(chosen), modelUsed: chosen, fellBack: false };
  } catch (err) {
    const fallback = DEFAULT_MODELS[provider];
    if (!fallback || chosen === fallback || !isModelUnavailableError(err)) throw err;
    return { result: await run(fallback), modelUsed: fallback, fellBack: true };
  }
}

/**
 * Extract the exact provider error reason from a non-OK response.
 * Gemini, OpenAI, and OpenRouter all return { error: { message } }
 * JSON bodies; fall back to a status-only message when the body has
 * no usable message or isn't JSON at all.
 */
export async function extractApiError(res, provider) {
  let detail = "";
  try {
    const errData = await res.json();
    detail = (errData?.error?.message || "").replace(/sk-[A-Za-z0-9_-]+/g, "sk-***").replace(/AIza[A-Za-z0-9_-]+/g, "AIza***");
  } catch {
    // Body wasn't JSON — fall through to the status-based message.
  }
  const hint =
    res.status === 400
      ? " Cek format key dan nama model."
      : res.status === 401 || res.status === 403
        ? " Key ditolak: salah key, key kena restriction (referrer/IP), atau belum ada billing/quota."
        : res.status === 404
          ? " Model tidak ditemukan/pensiun untuk key ini."
          : res.status === 429
            ? " Kena rate limit/quota habis, coba lagi nanti atau ganti model."
            : "";
  return detail
    ? `${provider} API error (HTTP ${res.status}): ${detail}.${hint}`
    : `${provider} API error (HTTP ${res.status}).${hint}`;
}

async function callGemini({ apiKey, model, source, targetDuration, maxClip, language }) {
  // Trim at the point of use so keys/models pasted with stray
  // whitespace or newlines still work.
  const key = (apiKey || "").trim();
  const modelId = (model || "").trim();
  const sceneCount = Math.max(3, Math.min(10, Math.round(targetDuration / 7.5)));
  const userPrompt = [
    `Target duration: ${targetDuration}s. Max clip length: ${maxClip}s.`,
    `Aim for about ${sceneCount} scenes. Language of the voiceover: ${language}.`,
    `Return ONLY a JSON object with this shape: {"scenes": [{"role": "HOOK|CONTEXT|INSIGHT|TWIST|CTA", "voiceover": "...", "visualPrompt": "...", "cameraDirection": "..."}]}.`,
    `Source material:\n${source}`,
  ].join("\n\n");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: RETENTION_SYSTEM_PROMPT }] },
        contents: [{ parts: [{ text: userPrompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.7,
          maxOutputTokens: 4096,
        },
      }),
    },
  );
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Gemini"));
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  const parsed = parseScenesJson(text);
  return parsed?.scenes || parsed;
}

async function callOpenAI({ apiKey, model, source, targetDuration, maxClip, language }) {
  const key = (apiKey || "").trim();
  const modelId = (model || "").trim();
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
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: modelId,
      messages: [
        { role: "system", content: RETENTION_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 4096,
    }),
  });
  if (!res.ok) {
    throw new Error(await extractApiError(res, "OpenAI"));
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content || "";
  const parsed = parseScenesJson(text);
  return parsed?.scenes || parsed;
}

/**
 * Parse LLM output that should be a JSON object. Strips optional
 * markdown code fences (```json ... ``` or ``` ... ```) first, then
 * tries a direct parse, then extracts the first {...} block — some
 * models wrap the JSON in fences, prose, or reasoning text.
 */
export function parseScenesJson(text) {
  const cleaned = String(text || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end <= start) throw new Error("No JSON object in model output.");
    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

async function callOpenRouter({ apiKey, model, source, targetDuration, maxClip, language }) {
  const key = (apiKey || "").trim();
  const modelId = (model || "").trim();
  const sceneCount = Math.max(3, Math.min(10, Math.round(targetDuration / 7.5)));
  const userPrompt = [
    `Target duration: ${targetDuration}s. Max clip length: ${maxClip}s.`,
    `Aim for about ${sceneCount} scenes. Language of the voiceover: ${language}.`,
    `Return ONLY a JSON object with this shape: {"scenes": [{"role": "HOOK|CONTEXT|INSIGHT|TWIST|CTA", "voiceover": "...", "visualPrompt": "...", "cameraDirection": "..."}]}.`,
    `Source material:\n${source}`,
  ].join("\n\n");

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
      "HTTP-Referer": "https://shortflow-studio.vercel.app/",
      "X-Title": "ShortFlow Studio",
    },
    body: JSON.stringify({
      model: modelId,
      messages: [
        { role: "system", content: RETENTION_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      // No response_format: many free OpenRouter models reject JSON mode.
      temperature: 0.7,
      max_tokens: 4096,
    }),
  });
  if (!res.ok) {
    throw new Error(await extractApiError(res, "OpenRouter"));
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content || "";
  const parsed = parseScenesJson(text);
  return parsed?.scenes || parsed;
}

/**
 * Send a minimal test request to the selected provider to verify the
 * key + model combination. Never throws — always resolves to
 * { ok: boolean, message: string } with the exact success or error
 * detail. Uses the same endpoint/headers/auth shape as the call*
 * functions, with a tiny prompt and minimal output tokens. Success
 * means the provider accepted the request (HTTP 200); the reply body
 * is not parsed, so reasoning models that spend the token budget
 * thinking still count as connected.
 */
export async function testEngineConnection(config) {
  const targets = {
    gemini: {
      label: "Gemini",
      key: config?.geminiKey,
      model: config?.geminiModel,
      fallbackModel: "gemini-3.5-flash",
    },
    openai: {
      label: "OpenAI",
      key: config?.openaiKey,
      model: config?.openaiModel,
      fallbackModel: "gpt-4o-mini",
    },
    openrouter: {
      label: "OpenRouter",
      key: config?.openrouterKey,
      model: config?.openrouterModel,
      fallbackModel: "google/gemma-4-26b-a4b-it:free",
    },
  };
  const target = targets[config?.provider];
  if (!target) return { ok: false, message: "No AI provider selected." };
  const apiKey = (target.key || "").trim();
  const model = normalizeModel(config.provider, target.model);
  if (!apiKey) return { ok: false, message: `${target.label} API key is not set.` };
  const keyProblem = validateApiKey(config.provider, apiKey);
  if (keyProblem) return { ok: false, message: keyProblem };

  const attempt = async (modelToUse) => {
    let res;
    if (config.provider === "gemini") {
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelToUse)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              { parts: [{ text: 'Reply with the JSON object {"ok": true} only.' }] },
            ],
            generationConfig: {
              responseMimeType: "application/json",
              maxOutputTokens: 16,
            },
          }),
        },
      );
    } else {
      const isOpenRouter = config.provider === "openrouter";
      res = await fetch(
        isOpenRouter
          ? "https://openrouter.ai/api/v1/chat/completions"
          : "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
            ...(isOpenRouter
              ? {
                  "HTTP-Referer": "https://shortflow-studio.vercel.app/",
                  "X-Title": "ShortFlow Studio",
                }
              : {}),
          },
          body: JSON.stringify({
            model: modelToUse,
            messages: [
              {
                role: "user",
                content: 'Reply with the JSON object {"ok": true} only.',
              },
            ],
            // Same shape as generate: OpenAI gets JSON mode, OpenRouter
            // does not (free models reject it in both paths).
            ...(isOpenRouter ? {} : { response_format: { type: "json_object" } }),
            max_tokens: 64,
          }),
        },
      );
    }
    if (!res.ok) {
      throw new Error(await extractApiError(res, target.label));
    }
    return true;
  };
  try {
    const { modelUsed, fellBack } = await withModelFallback(config.provider, model, attempt);
    return {
      ok: true,
      message: fellBack
        ? `${target.label} connected — model ${model} tidak tersedia, fallback ${modelUsed} berhasil. Ganti model ke ${modelUsed} biar permanen.`
        : `${target.label} connected — ${modelUsed} responded successfully.`,
    };
  } catch (err) {
    if (/API error \(HTTP/.test(err?.message || "")) return { ok: false, message: err.message };
    return {
      ok: false,
      message: `Could not reach ${target.label}: ${err?.message || "network error"}`,
    };
  }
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
  t = createTranslator("en"),
} = {}) {
  const heuristicResult = () =>
    generateHeuristic({ source, targetDuration, maxClip, language, t });

  if (!engineConfig || engineConfig.provider === "heuristic") {
    return heuristicResult();
  }

  try {
    let raw;
    const providerKey = engineConfig[`${engineConfig.provider}Key`];
    const keyProblem = validateApiKey(engineConfig.provider, providerKey);
    if (keyProblem) throw new Error(keyProblem);
    if (engineConfig.provider === "gemini") {
      if (!(engineConfig.geminiKey || "").trim()) throw new Error("Gemini API key is not set.");
      raw = (await withModelFallback("gemini", engineConfig.geminiModel, (model) =>
        callGemini({ apiKey: engineConfig.geminiKey, model, source, targetDuration, maxClip, language }),
      )).result;
    } else if (engineConfig.provider === "openai") {
      if (!(engineConfig.openaiKey || "").trim()) throw new Error("OpenAI API key is not set.");
      raw = (await withModelFallback("openai", engineConfig.openaiModel, (model) =>
        callOpenAI({ apiKey: engineConfig.openaiKey, model, source, targetDuration, maxClip, language }),
      )).result;
    } else if (engineConfig.provider === "openrouter") {
      if (!(engineConfig.openrouterKey || "").trim()) throw new Error("OpenRouter API key is not set.");
      raw = (await withModelFallback("openrouter", engineConfig.openrouterModel, (model) =>
        callOpenRouter({ apiKey: engineConfig.openrouterKey, model, source, targetDuration, maxClip, language }),
      )).result;
    } else {
      return heuristicResult();
    }
    const scenes = normaliseScenes(raw, null, language);
    if (!scenes) throw new Error("LLM returned unusable scenes.");
    return { scenes, engine: engineConfig.provider, notice: null };
  } catch (err) {
    const fallback = heuristicResult();
    return {
      ...fallback,
      notice: t("llmFailed", { error: err.message }),
    };
  }
}
