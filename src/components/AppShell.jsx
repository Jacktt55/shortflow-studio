import {
  Clapperboard,
  Download,
  History,
  KeyRound,
  LayoutList,
  Smartphone,
  Wand2,
  Workflow,
  Zap,
} from "lucide-react";

const NAV_TABS = [
  { id: "blueprint", labelKey: "blueprintTab", shortKey: "blueprintShort", icon: LayoutList },
  { id: "preview", labelKey: "previewTab", shortKey: "previewShort", icon: Smartphone },
  { id: "visuals", labelKey: "visualsTab", shortKey: "visualsShort", icon: Clapperboard },
  { id: "export", labelKey: "exportTab", shortKey: "exportShort", icon: Download },
];

export function Sidebar({
  activeTab,
  onChangeTab,
  onOpenHistory,
  onOpenApi,
  engineLabel,
  historyCount,
  uiLang,
  onChangeUiLang,
  t,
}) {
  return (
    <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-line bg-[#02113f]/70 px-4 py-5 backdrop-blur lg:flex">
      <div className="flex items-center gap-2.5 px-1">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber text-[#02113f]">
          <Zap className="h-5 w-5" strokeWidth={2.5} />
        </span>
        <div className="leading-tight">
          <p className="font-display text-[16px] font-extrabold tracking-tight text-white">
            ShortFlow Studio
          </p>
          <p className="flex items-center gap-1 text-[11px] font-medium text-blue-200/80">
            <Workflow className="h-3 w-3 text-emerald" />
            {t("retentionEngine")}
          </p>
        </div>
      </div>

      <nav className="mt-8 flex flex-col gap-1.5" aria-label="Studio workspace">
        {NAV_TABS.map(({ id, labelKey, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onChangeTab(id)}
            aria-current={activeTab === id ? "page" : undefined}
            className={`flex h-11 items-center gap-3 rounded-xl px-3.5 text-left text-[13.5px] font-semibold transition-colors ${
              activeTab === id
                ? "bg-amber text-[#02113f] shadow-[0_8px_24px_-8px_rgba(245,158,11,0.7)]"
                : "text-blue-100/80 hover:bg-white/[0.06] hover:text-white"
            }`}
          >
            <Icon className="h-4.5 w-4.5 shrink-0" />
            {t(labelKey)}
          </button>
        ))}
        <button
          type="button"
          onClick={onOpenHistory}
          className="relative flex h-11 items-center gap-3 rounded-xl px-3.5 text-left text-[13.5px] font-semibold text-blue-100/80 transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          <History className="h-4.5 w-4.5 shrink-0" />
          {t("history")}
          {historyCount > 0 && (
            <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-amber px-1.5 text-[11px] font-bold text-[#02113f]">
              {historyCount}
            </span>
          )}
        </button>
      </nav>

      <div className="mt-auto flex flex-col gap-3">
        <div className="rounded-2xl border border-line bg-card p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">
            Engine
          </p>
          <p className="mt-1 truncate text-[13px] font-bold text-emerald">{engineLabel}</p>
          <button
            type="button"
            onClick={onOpenApi}
            className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-line bg-card-2 px-3 text-[12.5px] font-semibold text-muted transition-colors hover:border-amber/50 hover:text-ink"
          >
            <KeyRound className="h-4 w-4" />
            {t("apiEngine")}
          </button>
        </div>
        <div
          className="flex h-11 items-center rounded-lg border border-line bg-card p-1"
          role="group"
          aria-label={t("switchLanguage")}
        >
          {["en", "id"].map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => onChangeUiLang(lang)}
              aria-pressed={uiLang === lang}
              className={`flex h-9 flex-1 items-center justify-center rounded-md text-[12px] font-bold uppercase transition-colors ${
                uiLang === lang ? "bg-amber text-[#02113f]" : "text-muted hover:text-ink"
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}

export function MobileTopBar({ onOpenHistory, onOpenApi, historyCount, uiLang, onChangeUiLang, t }) {
  return (
    <header className="sticky top-0 z-40 flex min-h-14 py-1.5 items-center justify-between border-b border-line bg-[#02113f]/85 px-4 backdrop-blur lg:hidden">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber text-[#02113f]">
          <Zap className="h-4.5 w-4.5" strokeWidth={2.5} />
        </span>
        <span className="font-display text-[15px] font-extrabold text-white">ShortFlow Studio</span>
      </div>
      <div className="flex items-center gap-1.5">
        <div className="flex h-11 items-center rounded-lg border border-line bg-card p-0.5" role="group" aria-label={t("switchLanguage")}>
          {["en", "id"].map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => onChangeUiLang(lang)}
              aria-pressed={uiLang === lang}
              className={`flex h-10 w-11 items-center justify-center rounded-md text-[11px] font-bold uppercase ${
                uiLang === lang ? "bg-amber text-[#02113f]" : "text-muted"
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
        <button type="button" onClick={onOpenApi} aria-label={t("apiEngine")} className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-card text-muted">
          <KeyRound className="h-4 w-4" />
        </button>
        <button type="button" onClick={onOpenHistory} aria-label={t("history")} className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-card text-muted">
          <History className="h-4 w-4" />
          {historyCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber px-1 text-[10px] font-bold text-[#02113f]">
              {historyCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}

export function BottomNav({ activeTab, onChangeTab, onOpenApi, t }) {
  const items = [
    ...NAV_TABS.map(({ id, shortKey, icon }) => ({
      id,
      label: t(shortKey),
      icon,
      onClick: () => onChangeTab(id),
      active: activeTab === id,
    })),
    { id: "api", label: "API", icon: KeyRound, onClick: onOpenApi, active: false },
  ];
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-[#02113f]/92 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      aria-label="Studio workspace"
    >
      {items.map(({ id, label, icon: Icon, onClick, active }) => (
        <button
          key={id}
          type="button"
          onClick={onClick}
          aria-current={active ? "page" : undefined}
          className={`flex h-14 flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold ${
            active ? "text-amber" : "text-blue-100/70"
          }`}
        >
          <Icon className="h-5 w-5" />
          <span className="max-w-full truncate px-0.5">{label}</span>
        </button>
      ))}
    </nav>
  );
}

function ScoreBar({ label, pct, className, empty, target }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11.5px] font-medium text-muted">
        <span>{label}</span>
        <span className="tabular-nums text-faint">{empty ? `target ${target}%` : `${pct}%`}</span>
      </div>
      <div className="relative h-1.5 overflow-hidden rounded-full bg-white/10">
        {empty ? (
          <div
            className={`h-full rounded-full opacity-25 ${className}`}
            style={{ width: `${target}%` }}
            aria-hidden="true"
          />
        ) : (
          <div className={`h-full rounded-full ${className}`} style={{ width: `${pct}%` }} />
        )}
      </div>
    </div>
  );
}

export function PreviewAside({ scenes, telemetry, targetDuration, onExportJson, onTrySample, generating, uiLang, t }) {
  const hook = telemetry.hook;
  const hookPct = hook.strength === "Strong" ? 90 : hook.strength === "None" ? 0 : 45;
  const hasInsight = scenes.some((s) => s.role === "INSIGHT");
  const hasCta = scenes.some((s) => s.role === "CTA");
  const first = scenes[0];
  return (
    <aside className="flex flex-col gap-4 xl:sticky xl:top-5 xl:self-start">
      <div className="rounded-3xl border border-line bg-card p-4 backdrop-blur">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-bold text-ink">{t("previewTab")}</h2>
          <button
            type="button"
            onClick={onExportJson}
            disabled={scenes.length === 0}
            className="min-h-11 rounded-full bg-[#02113f]/80 px-3.5 py-1.5 text-[12px] font-semibold text-white ring-1 ring-line transition hover:bg-[#02113f] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Export.JSON
          </button>
        </div>
        <div className="relative mx-auto aspect-[9/16] w-full max-w-[240px] overflow-hidden rounded-[1.6rem] border border-line bg-white text-[#0f1e38] shadow-2xl shadow-blue-950/40">
          <div className="relative flex h-full flex-col p-4">
            {/* Hook sits on a solid navy panel so white text stays
                readable no matter how long the voiceover wraps. */}
            <div className="rounded-2xl bg-gradient-to-br from-[#02113f] via-[#003a9e] to-[#0064e0] p-3.5 shadow-lg shadow-blue-950/30">
              <span className="inline-block rounded-full bg-amber px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-[#02113f]">
                {first ? `HOOK · ${t("scene", { n: 1 })}` : "HOOK"}
              </span>
              <p className="font-display mt-3 line-clamp-6 text-[19px] font-extrabold leading-snug text-white">
                {first
                  ? first.voiceover
                  : uiLang === "id"
                    ? "Hook kuat di 3 detik pertama"
                    : "A strong hook in the first 3 seconds"}
              </p>
            </div>
            {!first && (
              <ol className="mt-3 flex flex-col gap-1.5" aria-label={uiLang === "id" ? "Cara kerja" : "How it works"}>
                {(uiLang === "id"
                  ? ["Tempel materi sumber", "Atur durasi & gaya", "Buat blueprint, lalu ekspor"]
                  : ["Paste source material", "Set duration & style", "Generate, then export"]
                ).map((step, i) => (
                  <li key={step} className="flex items-center gap-2 rounded-lg bg-[#eef5ff] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#1e3a5f]">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-[10px] font-extrabold text-white">{i + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
            )}
            <div className="mt-auto flex flex-col gap-2">
              {["CONTEXT", "INSIGHT", "CTA"].map((role) => {
                const scene = scenes.find((s) => s.role === role);
                const emptyText = {
                  CONTEXT: uiLang === "id" ? "Konteks yang bikin penonton paham" : "Context that makes it click",
                  INSIGHT: uiLang === "id" ? "Insight utama yang diingat" : "The insight they remember",
                  CTA: uiLang === "id" ? "Ajakan bertindak di akhir" : "The closing call to action",
                }[role];
                return (
                  <div key={role} className="rounded-xl bg-[#f1f6fd] px-3 py-2">
                    <p className="text-[10px] font-extrabold tracking-wider text-brand">{role}</p>
                    <p className="truncate text-[12px] text-[#475569]">
                      {scene ? scene.voiceover : emptyText}
                    </p>
                  </div>
                );
              })}
              <span className="self-center rounded-full bg-[#02113f] px-3 py-1.5 text-[11px] font-bold text-white">
                {first ? first.voiceover.split(/\s+/).slice(0, 3).join(" ") : "ShortFlow Studio"}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-line bg-card p-4 backdrop-blur">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[13px] font-bold text-ink">
            {uiLang === "id" ? "Skor Retensi" : "Retention Score"}
          </h2>
          <span className="text-[12px] font-bold text-emerald">
            {hook.strength === "None" ? "—" : t(hook.strength === "Strong" ? "hookStrong" : "hookWeak")}
          </span>
        </div>
        <div className="mt-3 flex flex-col gap-3">
          <ScoreBar label="Hook" pct={hookPct} className="bg-amber" empty={scenes.length === 0} target={90} />
          <ScoreBar label="Insight" pct={hasInsight ? 85 : 0} className="bg-emerald" empty={scenes.length === 0} target={85} />
          <ScoreBar label="CTA" pct={hasCta ? 80 : 0} className="bg-brand" empty={scenes.length === 0} target={80} />
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-faint">
          {scenes.length > 0
            ? `${scenes.length} scene · ${telemetry.totalSec.toFixed(1)}s / ${targetDuration}s`
            : uiLang === "id"
              ? "Bar pudar = target skor. Buat blueprint untuk melihat skor aslimu."
              : "Faded bars are score targets. Generate a blueprint to see your real score."}
        </p>
        <button
          type="button"
          onClick={onTrySample}
          disabled={generating}
          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-card-2 text-[13px] font-semibold text-muted transition-colors hover:border-amber/50 hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Wand2 className="h-4 w-4 text-amber" />
          {t("trySampleBlueprint")}
        </button>
      </div>
    </aside>
  );
}
