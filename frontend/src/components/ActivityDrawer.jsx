import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Mail,
  RefreshCw,
  Trash2,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import {
  clearActivities,
  deleteActivity,
  getActivities,
} from "../../features/activity.js";

const APP_META = {
  google_calendar: { icon: Calendar, label: "Google Calendar" },
  gmail: { icon: Mail, label: "Gmail" },
  instagram: { icon: FaInstagram, label: "Instagram" },
  cloudinary: { icon: Upload, label: "Cloudinary" },
  system: { icon: Zap, label: "System" },
};

const TYPE_ICONS = {
  calendar_event: Calendar,
  reminder: Bell,
  email_sent: Mail,
  instagram_post: FaInstagram,
  image_upload: Upload,
  other: Zap,
};

const formatRelativeTime = (isoDate) => {
  if (!isoDate) return "";
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(date);
};

const ActivityDrawer = ({ isOpen, onClose, onCountChange }) => {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isClearing, setIsClearing] = useState(false);

  const loadActivities = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const data = await getActivities(50);
      setItems(data);
      onCountChange?.(data.length);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Failed to load recent activity. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [onCountChange]);

  useEffect(() => {
    if (!isOpen) return;
    loadActivities();
  }, [isOpen, loadActivities]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleDelete = async (id) => {
    const previous = items;
    const next = items.filter((item) => item._id !== id);
    setItems(next);
    onCountChange?.(next.length);

    try {
      await deleteActivity(id);
    } catch (err) {
      setItems(previous);
      onCountChange?.(previous.length);
      setError(err?.response?.data?.message || "Failed to delete activity.");
    }
  };

  const handleClearAll = async () => {
    if (items.length === 0 || isClearing) return;
    const previous = items;
    setIsClearing(true);
    setItems([]);
    onCountChange?.(0);

    try {
      await clearActivities();
    } catch (err) {
      setItems(previous);
      onCountChange?.(previous.length);
      setError(err?.response?.data?.message || "Failed to clear activity.");
    } finally {
      setIsClearing(false);
    }
  };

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
        className="animate-fade-in fixed inset-0 bg-black/60 backdrop-blur-[2px]"
      />

      {/* Slide-in Panel */}
      <aside className="animate-slide-in-right relative z-10 flex h-full w-full flex-col border-l border-zinc-800 bg-zinc-900 text-zinc-50 shadow-2xl sm:max-w-sm">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-50">
              Recent Activity
            </h2>
            <p className="text-xs text-zinc-400">
              Completed automations across your apps
            </p>
          </div>
          <div className="flex items-center gap-1">
            {items.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                disabled={isClearing}
                aria-label="Clear all activity"
                className="rounded-lg px-2 py-1 text-xs font-medium text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-50"
              >
                Clear all
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {isLoading ? (
            <div className="space-y-2.5" aria-busy="true">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="animate-pulse rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <div className="h-8 w-8 shrink-0 rounded-lg bg-zinc-800" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-2/3 rounded bg-zinc-800" />
                      <div className="h-3 w-1/2 rounded bg-zinc-800/70" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 text-red-400">
                <AlertCircle className="h-5 w-5" />
              </div>
              <p className="mt-4 text-sm font-medium text-zinc-100">
                Couldn&apos;t load activity
              </p>
              <p className="mt-1 text-xs text-zinc-400">{error}</p>
              <button
                type="button"
                onClick={loadActivities}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-medium text-black transition hover:bg-zinc-200"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950 text-zinc-500">
                <Clock className="h-5 w-5" />
              </div>
              <p className="mt-4 text-sm font-medium text-zinc-200">
                No activity yet.
              </p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                Your automations will appear here.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {items.map((item) => {
                const appMeta = APP_META[item.app] || APP_META.system;
                const Icon = TYPE_ICONS[item.type] || appMeta.icon || Zap;
                const isFailed = item.status === "failed";

                return (
                  <li
                    key={item._id}
                    className="group rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5 transition hover:border-zinc-700 hover:bg-zinc-950"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-sm font-medium text-zinc-50">
                            {item.title}
                          </p>
                          <div className="flex shrink-0 items-center gap-1">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                isFailed
                                  ? "bg-red-500/15 text-red-400 ring-1 ring-red-500/30"
                                  : "bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30"
                              }`}
                            >
                              {!isFailed && (
                                <CheckCircle2 className="h-2.5 w-2.5" />
                              )}
                              <span>{isFailed ? "Failed" : "Done"}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDelete(item._id)}
                              aria-label={`Delete ${item.title}`}
                              className="rounded p-1 text-zinc-500 opacity-0 transition hover:bg-zinc-800 hover:text-red-400 group-hover:opacity-100 focus:opacity-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {item.description && (
                          <p className="mt-0.5 truncate text-xs text-zinc-400">
                            {item.description}
                          </p>
                        )}

                        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-zinc-500">
                          <span>{appMeta.label}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeTime(item.createdAt)}</span>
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
