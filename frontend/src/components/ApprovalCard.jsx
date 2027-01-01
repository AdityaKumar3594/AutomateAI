import { useEffect, useMemo, useState } from "react";
import { Calendar, Mail, RotateCcw, Zap } from "lucide-react";
import { FaInstagram } from "react-icons/fa";

const ACTION_CONFIG = {
  send_email: {
    label: "Send Email",
    icon: Mail,
    fields: [
      { key: "to", label: "To", type: "text", placeholder: "recipient@example.com" },
      { key: "subject", label: "Subject", type: "text", placeholder: "Email subject" },
      { key: "body", label: "Body", type: "textarea", rows: 5, placeholder: "Email body..." },
    ],
  },
  create_calendar_event: {
    label: "Create Calendar Event",
    icon: Calendar,
    fields: [
      { key: "summary", label: "Event Title", type: "text", placeholder: "Meeting title" },
      { key: "start", label: "Start", type: "text", placeholder: "ISO date/time", fallbackKeys: ["startTime"] },
      { key: "end", label: "End", type: "text", placeholder: "ISO date/time", fallbackKeys: ["endTime"] },
      { key: "location", label: "Location", type: "text", placeholder: "Optional location" },
      { key: "description", label: "Description", type: "textarea", rows: 3, placeholder: "Event description..." },
    ],
  },
  publish_instagram_image: {
    label: "Publish Instagram Image",
    icon: FaInstagram,
    fields: [
      { key: "caption", label: "Caption", type: "textarea", rows: 4, placeholder: "Write caption..." },
      { key: "imageUrl", label: "Image URL", type: "text", placeholder: "https://...", fallbackKeys: ["image_url"] },
    ],
  },
};

const resolveFieldKey = (args, field) => {
  if (args && Object.prototype.hasOwnProperty.call(args, field.key)) return field.key;
  if (field.fallbackKeys) {
    for (const alt of field.fallbackKeys) {
      if (args && Object.prototype.hasOwnProperty.call(args, alt)) return alt;
    }
  }
  return field.key;
};

const cloneActions = (actions) =>
  (Array.isArray(actions) ? actions : []).map((action) => ({
    ...action,
    args: action?.args && typeof action.args === "object" ? { ...action.args } : {},
  }));

const ApprovalCard = ({ pendingApproval, isSending, onApprove, onReject }) => {
  const originalActions = useMemo(
    () => cloneActions(pendingApproval?.actions),
    [pendingApproval],
  );
  const [draftActions, setDraftActions] = useState(originalActions);

  useEffect(() => {
    setDraftActions(originalActions);
  }, [originalActions]);

  const isModified = useMemo(
    () => JSON.stringify(draftActions) !== JSON.stringify(originalActions),
    [draftActions, originalActions],
  );

  const updateField = (actionIndex, key, value) => {
    setDraftActions((prev) =>
      prev.map((action, idx) =>
        idx === actionIndex
          ? { ...action, args: { ...action.args, [key]: value } }
          : action,
      ),
    );
  };

  if (!pendingApproval) return null;

  return (
    <section className="animate-fade-in-up rounded-2xl border border-zinc-800 bg-zinc-900 p-4 shadow-sm sm:ml-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-zinc-100">
            {pendingApproval.message}
          </p>
          <p className="mt-0.5 text-xs text-zinc-400">
            Review or edit the fields below before approving.
          </p>
        </div>
        {isModified && (
          <button
            type="button"
            onClick={() => setDraftActions(originalActions)}
            disabled={isSending}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <div className="mt-3 space-y-3">
        {draftActions.map((action, index) => {
          const config = ACTION_CONFIG[action.name];
          const Icon = config?.icon || Zap;
          const title = config?.label || action.name.replaceAll("_", " ");
          const imagePreviewUrl =
            action.name === "publish_instagram_image"
              ? action.args?.imageUrl || action.args?.image_url
              : null;

          return (
            <div
              key={action.id || `${action.name}-${index}`}
              className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-200">
                  <Icon className="h-3.5 w-3.5 text-zinc-400" />
                  <span>{title}</span>
                </div>
                {pendingApproval.agentName && (
                  <span className="rounded-md border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
                    {pendingApproval.agentName}
                  </span>
                )}
              </div>

              {imagePreviewUrl && (
                <div className="mt-3 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900">
                  <img
                    src={imagePreviewUrl}
                    alt="Instagram preview"
                    className="max-h-52 w-full object-cover"
                  />
                </div>
              )}

              {config ? (
                <div className="mt-3 space-y-2.5">
                  {config.fields.map((field) => {
                    const actualKey = resolveFieldKey(action.args, field);
                    const value = action.args?.[actualKey] ?? "";
                    const inputId = `approval-${index}-${actualKey}`;

                    return (
                      <div key={field.key}>
                        <label
                          htmlFor={inputId}
                          className="mb-1 block text-[11px] font-medium text-zinc-400"
                        >
                          {field.label}
                        </label>
                        {field.type === "textarea" ? (
                          <textarea
                            id={inputId}
                            rows={field.rows || 3}
                            value={String(value)}
                            disabled={isSending}
                            placeholder={field.placeholder}
                            onChange={(event) =>
                              updateField(index, actualKey, event.target.value)
                            }
                            className="w-full resize-y rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none disabled:opacity-50"
                          />
                        ) : (
                          <input
                            id={inputId}
                            type="text"
                            value={String(value)}
                            disabled={isSending}
                            placeholder={field.placeholder}
                            onChange={(event) =>
                              updateField(index, actualKey, event.target.value)
                            }
                            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none disabled:opacity-50"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-xs text-zinc-400">
                  {JSON.stringify(action.args ?? {}, null, 2)}
                </pre>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-zinc-500">
          {isModified ? "Edited — changes will be applied on approval." : "No changes made."}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReject}
            disabled={isSending}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-50"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={() => onApprove(draftActions, isModified)}
            disabled={isSending}
            className="rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-50"
          >
            {isModified ? "Approve Edited & Execute" : "Approve & Execute"}
          </button>
        </div>
      </div>
    </section>
  );
};

export default ApprovalCard;
