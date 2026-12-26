import { useEffect } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Mail,
  Trash2,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";

const APP_ICONS = {
  calendar: Calendar,
  email: Mail,
  instagram: FaInstagram,
  upload: Upload,
  action: Zap,
};

const ActivityDrawer = ({ isOpen, onClose, activities = [], onClear }) => {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Recent Activity"
    >
      {/* Overlay */}
      <button
        type="button"
        aria-label="Close activity drawer"
        onClick={onClose}
        className="animate-fade-in fixed inset-0 bg-zinc-900/20 backdrop-blur-[2px]"
      />

      {/* Slide-in Panel */}
      <aside className="animate-slide-in-right relative z-10 flex h-full w-full flex-col border-l border-zinc-200 bg-white shadow-2xl sm:max-w-sm">
        <div className="flex items-center justify-between border-b border-zinc-200/80 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              Recent Activity
            </h2>
            <p className="text-xs text-zinc-500">
              Completed automations across your apps
            </p>
          </div>
          <div className="flex items-center gap-1">
            {activities.length > 0 && onClear && (
              <button
                type="button"
                onClick={onClear}
                aria-label="Clear activity"
                title="Clear activity"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {activities.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-50 text-zinc-400">
                <Clock className="h-5 w-5" />
              </div>
              <p className="mt-4 text-sm font-medium text-zinc-800">
                No activity yet.
              </p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                Your automations will appear here.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {activities.map((item) => {
                const Icon = APP_ICONS[item.type] || Zap;
                const isActive = item.status === "Active";
                return (
                  <li
                    key={item.id}
                    className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-3.5 transition hover:border-zinc-300 hover:bg-white"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 shadow-xs">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-medium text-zinc-900">
                            {item.title}
                          </p>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              isActive
                                ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80"
                                : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                            }`}
                          >
                            {!isActive && (
                              <CheckCircle2 className="h-2.5 w-2.5" />
                            )}
                            <span>{item.status || "Done"}</span>
                          </span>
                        </div>
                        {item.detail && (
                          <p className="mt-0.5 truncate text-xs text-zinc-500">
                            {item.detail}
                          </p>
                        )}
                        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-zinc-400">
                          <span>{item.app}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.time}</span>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
};

export default ActivityDrawer;
