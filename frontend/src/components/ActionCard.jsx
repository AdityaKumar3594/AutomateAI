import {
  Calendar,
  Check,
  ImagePlus,
  Mail,
  Upload,
  Zap,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";

const ACTION_META = {
  calendar: {
    icon: Calendar,
    app: "Google Calendar",
    accent: "bg-zinc-100 text-zinc-700",
  },
  email: {
    icon: Mail,
    app: "Gmail",
    accent: "bg-zinc-100 text-zinc-700",
  },
  instagram: {
    icon: FaInstagram,
    app: "Instagram",
    accent: "bg-zinc-100 text-zinc-700",
  },
  upload: {
    icon: Upload,
    app: "Cloudinary",
    accent: "bg-zinc-100 text-zinc-700",
  },
  image: {
    icon: ImagePlus,
    app: "Cloudinary",
    accent: "bg-zinc-100 text-zinc-700",
  },
  action: {
    icon: Zap,
    app: "Automate AI",
    accent: "bg-zinc-100 text-zinc-700",
  },
};

const ActionCard = ({ action }) => {
  if (!action) return null;

  const meta = ACTION_META[action.type] || ACTION_META.action;
  const Icon = meta.icon;

  return (
    <div className="animate-fade-in-up inline-flex w-full max-w-lg items-center gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70">
        <Check className="h-4 w-4 stroke-[2.5]" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium text-zinc-900">
            {action.title}
          </p>
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500">
          {action.detail && (
            <>
              <span className="truncate">{action.detail}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          {action.time && (
            <>
              <span>{action.time}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span className="inline-flex items-center gap-1 font-medium text-zinc-600">
            <Icon className="h-3 w-3" />
            <span>{action.app || meta.app}</span>
          </span>
        </div>
      </div>

      <span className="shrink-0 rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-600">
        {action.status || "Done"}
      </span>
    </div>
  );
};

export default ActionCard;
