import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Pencil,
  Play,
  Plus,
  Trash2,
  XCircle,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { getAllAgents } from "../../features/agent.js";
import {
  createSchedule,
  deleteSchedule,
  getSchedules,
  runScheduleNow,
  toggleSchedule,
  updateSchedule,
} from "../../features/schedule.js";
import { setAgents } from "../redux/agentSlice.js";

const DAYS_OF_WEEK = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const INITIAL_FORM = {
  name: "",
  prompt: "",
  agentId: "",
  frequency: "daily",
  intervalMinutes: 60,
  timeOfDay: "09:00",
  dayOfWeek: 1,
};

const formatScheduleSummary = (s) => {
  if (s.frequency === "interval") return `Every ${s.intervalMinutes} min`;
  if (s.frequency === "hourly") return "Every hour";
  if (s.frequency === "weekly") {
    return `${DAYS_OF_WEEK[s.dayOfWeek] || "Monday"} at ${s.timeOfDay}`;
  }
  return `Daily at ${s.timeOfDay}`;
};

const formatDateTime = (value) => {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return "—";
  }
};

const STATUS_META = {
  success: {
    label: "Success",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    icon: CheckCircle2,
  },
  needs_approval: {
    label: "Needs Approval",
    className: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    icon: AlertTriangle,
  },
  error: {
    label: "Failed",
    className: "border-red-500/30 bg-red-500/10 text-red-300",
    icon: XCircle,
  },
  running: {
    label: "Running",
    className: "border-zinc-700 bg-zinc-800 text-zinc-200",
    icon: Loader2,
  },
  never: {
    label: "Not run yet",
    className: "border-zinc-800 bg-zinc-950 text-zinc-400",
    icon: CalendarClock,
  },
};

const Schedules = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const agents = useSelector((state) => state.agent.agents);

  const [schedules, setSchedules] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [runningId, setRunningId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setIsLoading(true);

    Promise.all([
      getSchedules(),
      agents === null ? getAllAgents() : Promise.resolve(agents),
    ])
      .then(([list, agentList]) => {
        if (!active) return;
        setSchedules(list);
        if (agents === null && Array.isArray(agentList)) {
          dispatch(setAgents(agentList));
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.response?.data?.message || "Failed to load schedules.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [agents, dispatch]);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setError("");
    setShowForm(true);
  };

  const openEditForm = (schedule) => {
    setEditingId(schedule._id);
    setForm({
      name: schedule.name || "",
      prompt: schedule.prompt || "",
      agentId: schedule.agentId?._id || "",
      frequency: schedule.frequency || "daily",
      intervalMinutes: schedule.intervalMinutes || 60,
      timeOfDay: schedule.timeOfDay || "09:00",
      dayOfWeek: schedule.dayOfWeek ?? 1,
    });
    setError("");
    setShowForm(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!form.name.trim() || !form.prompt.trim()) {
      setError("Name and prompt are required.");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        prompt: form.prompt.trim(),
        agentId: form.agentId || null,
        intervalMinutes: Number(form.intervalMinutes) || 60,
        dayOfWeek: Number(form.dayOfWeek) || 0,
      };

      if (editingId) {
        const updated = await updateSchedule(editingId, payload);
        setSchedules((prev) =>
          prev.map((item) => (item._id === updated._id ? updated : item)),
        );
        setNotice("Schedule updated.");
      } else {
        const created = await createSchedule(payload);
        setSchedules((prev) => [created, ...prev]);
        setNotice("Schedule created.");
      }
      setShowForm(false);
      setEditingId(null);
      setForm(INITIAL_FORM);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to save schedule.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = async (schedule) => {
    try {
      const updated = await toggleSchedule(schedule._id, !schedule.enabled);
      setSchedules((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item)),
      );
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update schedule.");
    }
  };

  const handleRunNow = async (schedule) => {
    setError("");
    setNotice("");
    setRunningId(schedule._id);
    try {
      const updated = await runScheduleNow(schedule._id);
      setSchedules((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item)),
      );
      setNotice(`Executed "${schedule.name}".`);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to run schedule.");
    } finally {
      setRunningId(null);
    }
  };

  const handleDelete = async (schedule) => {
    setError("");
    setNotice("");
    try {
      await deleteSchedule(schedule._id);
      setSchedules((prev) => prev.filter((item) => item._id !== schedule._id));
      setNotice(`Deleted "${schedule.name}".`);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to delete schedule.");
    }
  };

  const agentList = Array.isArray(agents) ? agents : [];

  return (
    <main className="min-h-screen w-full bg-zinc-950 text-zinc-50">
      <header className="sticky top-0 z-20 flex h-14 w-full items-center justify-between border-b border-zinc-800/80 bg-zinc-950/80 px-4 backdrop-blur-md sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/app")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-50"
            aria-label="Back to workspace"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <img
            src="/automate-ai-logo.svg"
            alt="Automate AI"
            className="h-6 w-6 object-contain"
          />
          <span className="text-sm font-semibold tracking-tight text-zinc-50">
            Schedules
          </span>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-semibold text-black transition hover:bg-zinc-200"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Schedule</span>
        </button>
      </header>

      <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
            Scheduled Automations
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Run any agent automatically on a recurring schedule (Asia/Kolkata
            timezone). Actions that require approval are safely paused instead of
            auto-executed.
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300"
          >
            {error}
          </p>
        )}

        {notice && (
          <p className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
            {notice}
          </p>
        )}

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="mb-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-5 sm:p-6"
          >
            <h2 className="text-base font-semibold text-zinc-100">
              {editingId ? "Edit Schedule" : "Create Schedule"}
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Schedule Name
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Morning Inbox Brief"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Agent
                </label>
                <select
                  value={form.agentId}
                  onChange={(e) => setForm((f) => ({ ...f, agentId: e.target.value }))}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-zinc-600 focus:outline-none"
                >
                  <option value="">No Agent / Auto</option>
                  {agentList.map((agent) => (
                    <option key={agent._id} value={agent._id}>
                      {agent.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Prompt
              </label>
              <textarea
                rows={3}
                value={form.prompt}
                onChange={(e) => setForm((f) => ({ ...f, prompt: e.target.value }))}
                placeholder="e.g. Summarize my unread emails from the last 24 hours and list urgent items."
                className="w-full resize-y rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
              />
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Frequency
                </label>
                <select
                  value={form.frequency}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, frequency: e.target.value }))
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-zinc-600 focus:outline-none"
                >
                  <option value="interval">Every N minutes</option>
                  <option value="hourly">Hourly</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>

              {form.frequency === "interval" && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Interval (minutes)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={1440}
                    value={form.intervalMinutes}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, intervalMinutes: e.target.value }))
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-zinc-600 focus:outline-none"
                  />
                </div>
              )}

              {(form.frequency === "daily" || form.frequency === "weekly") && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Time (24h, IST)
                  </label>
                  <input
                    type="time"
                    value={form.timeOfDay}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, timeOfDay: e.target.value }))
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-zinc-600 focus:outline-none"
                  />
                </div>
              )}

              {form.frequency === "weekly" && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Day of Week
                  </label>
                  <select
                    value={form.dayOfWeek}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, dayOfWeek: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-zinc-600 focus:outline-none"
                  >
                    {DAYS_OF_WEEK.map((day, idx) => (
                      <option key={day} value={idx}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2 border-t border-zinc-800 pt-4">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
                className="rounded-xl px-4 py-2 text-xs font-medium text-zinc-400 transition hover:text-zinc-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-50"
              >
                {isSaving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Create Schedule"}
              </button>
            </div>
          </form>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-sm text-zinc-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading schedules...
          </div>
        ) : schedules.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-10 text-center">
            <CalendarClock className="mx-auto h-8 w-8 text-zinc-500" />
            <h2 className="mt-3 text-base font-medium text-zinc-100">
              No scheduled automations yet
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Create your first recurring task like a daily email summary or
              calendar brief.
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Schedule</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {schedules.map((schedule) => {
              const statusMeta =
                STATUS_META[schedule.lastStatus] || STATUS_META.never;
              const StatusIcon = statusMeta.icon;
              const isRunning =
                runningId === schedule._id || schedule.lastStatus === "running";

              return (
                <article
                  key={schedule._id}
                  className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-zinc-50">
                          {schedule.name}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusMeta.className}`}
                        >
                          <StatusIcon
                            className={`h-3 w-3 ${
                              schedule.lastStatus === "running"
                                ? "animate-spin"
                                : ""
                            }`}
                          />
                          <span>{statusMeta.label}</span>
                        </span>
                      </div>

                      <p className="mt-1.5 text-sm text-zinc-300">
                        {schedule.prompt}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="h-3.5 w-3.5" />
                          {formatScheduleSummary(schedule)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Bot className="h-3.5 w-3.5" />
                          {schedule.agentId?.name || "No Agent / Auto"}
                        </span>
                        <span>Next: {schedule.enabled ? formatDateTime(schedule.nextRunAt) : "Paused"}</span>
                        {schedule.runCount > 0 && (
                          <span>Runs: {schedule.runCount}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggle(schedule)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                          schedule.enabled
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                            : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:bg-zinc-800"
                        }`}
                      >
                        {schedule.enabled ? "Enabled" : "Paused"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRunNow(schedule)}
                        disabled={isRunning}
                        title="Run now"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-950 text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-50"
                      >
                        {isRunning ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Play className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditForm(schedule)}
                        title="Edit schedule"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-950 text-zinc-300 transition hover:bg-zinc-800"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(schedule)}
                        title="Delete schedule"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-950 text-red-400 transition hover:bg-red-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {schedule.lastOutput && (
                    <div className="mt-3 rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                      <div className="mb-1 flex items-center justify-between text-[11px] text-zinc-500">
                        <span>Last output</span>
                        <span>{formatDateTime(schedule.lastRunAt)}</span>
                      </div>
                      <p className="whitespace-pre-wrap text-xs leading-relaxed text-zinc-300">
                        {schedule.lastOutput}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};

export default Schedules;
