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
  calendar: { icon: Calendar, app: "Google Calendar" },
  calendar_event: { icon: Calendar, app: "Google Calendar" },
  reminder: { icon: Calendar, app: "Google Calendar" },
  email: { icon: Mail, app: "Gmail" },
  email_sent: { icon: Mail, app: "Gmail" },
  instagram: { icon: FaInstagram, app: "Instagram" },
  instagram_post: { icon: FaInstagram, app: "Instagram" },
  upload: { icon: Upload, app: "Cloudinary" },
  image_upload: { icon: Upload, app: "Cloudinary" },
  image: { icon: ImagePlus, app: "Cloudinary" },
  action: { icon: Zap, app: "Automate AI" },
};

const ActionCard = ({ action }) => {
  if (!action) return null;

  const meta = ACTION_META[action.type] || ACTION_META.action;
  const Icon = meta.icon;

  return (
    <div className="animate-fade-in-up inline-flex w-full max-w-lg items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3 shadow-sm">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
        <Check className="h-4 w-4 stroke-[2.5]" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-zinc-50">
          {action.title}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400">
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
          <span className="inline-flex items-center gap-1 font-medium text-zinc-300">
            <Icon className="h-3 w-3" />
            <span>{action.app || meta.app}</span>
          </span>
          {action.agentName && (
            <>
              <span aria-hidden="true">·</span>
              <span className="rounded border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
                {action.agentName}
              </span>
            </>
          )}
        </div>
      </div>

      <span className="shrink-0 rounded-full border border-zinc-800 bg-zinc-800/80 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
        {action.status || "Done"}
      </span>
    </div>
  );
};

export default ActionCard;
