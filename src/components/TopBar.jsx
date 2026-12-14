import { History, KeyRound, Zap, Workflow } from "lucide-react";

export default function TopBar({ onOpenHistory, onOpenApi, engineLabel, historyCount, uiLang, onChangeUiLang, t }) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-line bg-canvas px-4 sm:px-5">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber text-[#02113f]">
          <Zap className="h-4.5 w-4.5" strokeWidth={2.5} />
        </span>
        <div className="leading-none">
          <span className="text-[15px] font-bold tracking-tight text-ink">
            ShortFlow
          </span>
          <span className="ml-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-faint">
            Studio
          </span>
        </div>
        <span className="ml-2 hidden items-center gap-1 rounded-full border border-line bg-card px-2 py-0.5 text-[11px] font-medium text-muted md:inline-flex">
          <Workflow className="h-3 w-3 text-emerald" />
          {t("retentionEngine")}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div
          className="flex h-9 items-center rounded-lg border border-line bg-card p-1"
          role="group"
          aria-label={t("switchLanguage")}
          title={t("switchLanguage")}
        >
          {["en", "id"].map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => onChangeUiLang(lang)}
              aria-pressed={uiLang === lang}
              className={`flex h-7 w-9 items-center justify-center rounded-md text-[12px] font-bold uppercase transition-colors ${
                uiLang === lang
                  ? "bg-amber text-[#02113f]"
                  : "text-muted hover:text-ink"
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onOpenApi}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-card px-3 text-[13px] font-medium text-muted transition-colors hover:border-amber/50 hover:text-ink"
          title={t("apiEngineSettingsTitle")}
        >
          <KeyRound className="h-4 w-4" />
          <span className="hidden sm:inline">{t("apiEngine")}</span>
          <span className="hidden max-w-[180px] truncate rounded-full bg-card-2 px-2 py-0.5 text-[11px] text-emerald lg:inline">
            {engineLabel}
          </span>
        </button>
        <button
          type="button"
          onClick={onOpenHistory}
          className="relative inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-card px-3 text-[13px] font-medium text-muted transition-colors hover:border-amber/50 hover:text-ink"
          title={t("savedProjectsTitle")}
        >
          <History className="h-4 w-4" />
          <span className="hidden sm:inline">{t("history")}</span>
          {historyCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber px-1 text-[10px] font-bold text-[#02113f]">
              {historyCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
