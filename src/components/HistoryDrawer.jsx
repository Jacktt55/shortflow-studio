import { useEffect } from "react";
import { X, Trash2, FolderOpen, Clock3, Layers } from "lucide-react";

function timeAgo(iso, t) {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return t("justNow");
  if (mins < 60) return t("minAgo", { n: mins });
  const hours = Math.floor(mins / 60);
  if (hours < 24) return t("hourAgo", { n: hours });
  const days = Math.floor(hours / 24);
  return t("dayAgo", { n: days });
}

export default function HistoryDrawer({ open, history, onClose, onLoad, onDelete, t }) {
  // Escape closes the drawer, like every standard dialog.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label={t("closeHistory")}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-[2px]"
      />
      <aside className="animate-slide-in absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-line bg-card shadow-2xl backdrop-blur-xl">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4">
          <span className="flex items-center gap-2 text-[14px] font-bold text-ink">
            <FolderOpen className="h-4 w-4 text-amber" />
            {t("savedProjects")}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:text-ink"
            title={t("close")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <Clock3 className="mb-3 h-8 w-8 text-faint" />
              <p className="text-[14px] font-semibold text-ink">{t("noSaved")}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">
                {t("noSavedHint")}
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {history.map((project) => (
                <li
                  key={project.id}
                  className="rounded-xl border border-line bg-canvas p-3.5"
                >
                  <div className="mb-1 flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onLoad(project)}
                      className="text-left text-[13.5px] font-semibold leading-snug text-ink hover:text-amber"
                      title={t("loadTitle")}
                    >
                      {project.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(project.id)}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line text-muted transition-colors hover:border-rose-400/50 hover:text-rose-300"
                      title={t("deleteProject")}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mb-2 flex flex-wrap items-center gap-2 text-[11.5px] text-faint">
                    <span className="inline-flex items-center gap-1">
                      <Clock3 className="h-3 w-3" />
                      {timeAgo(project.createdAt, t)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3 w-3" />
                      {t((project.scenes?.length || 0) === 1 ? "sceneOne" : "sceneMany", { n: project.scenes?.length || 0 })}
                    </span>
                    {project.settings?.targetDuration && (
                      <span>{t("target", { d: project.settings.targetDuration })}</span>
                    )}
                    {project.settings?.language && (
                      <span>{project.settings.language === "Indonesian" ? t("langIndonesian") : t("langEnglish")}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onLoad(project)}
                    className="inline-flex h-8 items-center rounded-lg bg-amber/15 px-3 text-[12.5px] font-semibold text-amber transition-colors hover:bg-amber/25"
                  >
                    {t("loadIntoWorkspace")}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="shrink-0 border-t border-line px-4 py-3 text-[11.5px] leading-relaxed text-faint">
          {t("storedNote")}
        </p>
      </aside>
    </div>
  );
}
