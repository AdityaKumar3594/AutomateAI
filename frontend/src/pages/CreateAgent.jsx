import { useEffect, useState } from "react";
import { Bot, Check } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { createAgent, getAgentById, updateAgent } from "../../features/agent.js";
import { AGENT_TEMPLATES } from "../data/agentTemplates.js";

export const AVAILABLE_TOOLS = [
  {
    id: "calculator",
    name: "Calculator",
    description: "Perform safe mathematical calculations",
  },
  {
    id: "web_search",
    name: "Web Search",
    description: "Search for information on the web",
  },
  {
    id: "read_emails",
    name: "Read Emails",
    description: "Read and summarize Gmail messages (requires Google)",
    provider: "google",
  },
  {
    id: "send_email",
    name: "Send Emails",
    description: "Send emails via Gmail with approval (requires Google)",
    provider: "google",
  },
  {
    id: "get_events_schedule",
    name: "Read Calendar",
    description: "View upcoming Google Calendar events (requires Google)",
    provider: "google",
  },
  {
    id: "create_calendar_event",
    name: "Create Calendar Events",
    description: "Schedule calendar events with approval (requires Google)",
    provider: "google",
  },
  {
    id: "publish_instagram_image",
    name: "Publish Instagram Image",
    description: "Publish images to Instagram with approval (requires Meta)",
    provider: "meta",
  },
];

const TOOL_ALIASES = {
  calculator: "calculator",
  math: "calculator",
  "web search": "web_search",
  web_search: "web_search",
  search: "web_search",
  "read emails": "read_emails",
  "read email": "read_emails",
  email: "read_emails",
  emails: "read_emails",
  gmail: "read_emails",
  "send emails": "send_email",
  "send email": "send_email",
  "read calendar": "get_events_schedule",
  calendar: "get_events_schedule",
  "calendar events": "get_events_schedule",
  "get events schedule": "get_events_schedule",
  "create calendar event": "create_calendar_event",
  "create calendar events": "create_calendar_event",
  "publish instagram image": "publish_instagram_image",
  "instagram publish": "publish_instagram_image",
  instagram: "publish_instagram_image",
};

const normalizeToCanonicalTools = (tools = []) => {
  if (!Array.isArray(tools)) return [];
  const validIds = new Set(AVAILABLE_TOOLS.map((t) => t.id));
  const seen = new Set();
  const result = [];
  for (const raw of tools) {
    if (typeof raw !== "string") continue;
    const cleaned = raw
      .trim()
      .toLowerCase()
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ");
    const canonical = TOOL_ALIASES[cleaned] || cleaned.replace(/\s+/g, "_");
    if (validIds.has(canonical) && !seen.has(canonical)) {
      seen.add(canonical);
      result.push(canonical);
    }
  }
  return result;
};

const CreateAgent = ({ onCancel, onSuccess, embedded = false, initialAgent = null } = {}) => {
  const navigate = useNavigate();
  const { id: routeAgentId } = useParams();
  const editingId = initialAgent?._id || routeAgentId || null;
  const isEditMode = Boolean(editingId);

  const [name, setName] = useState(initialAgent?.name || "");
  const [instructions, setInstructions] = useState(initialAgent?.instructions || "");
  const [knowledgeBase, setKnowledgeBase] = useState(initialAgent?.knowledgeBase || "");
  const [selectedTools, setSelectedTools] = useState(() =>
    normalizeToCanonicalTools(initialAgent?.tools || []),
  );
  const [isLoadingAgent, setIsLoadingAgent] = useState(Boolean(routeAgentId && !initialAgent));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!routeAgentId || initialAgent) return;

    let active = true;
    setIsLoadingAgent(true);
    setError("");

    getAgentById(routeAgentId)
      .then((agent) => {
        if (!active || !agent) return;
        setName(agent.name || "");
        setInstructions(agent.instructions || "");
        setKnowledgeBase(agent.knowledgeBase || "");
        setSelectedTools(normalizeToCanonicalTools(agent.tools));
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err?.response?.data?.message || "Failed to load agent details.",
        );
      })
      .finally(() => {
        if (active) setIsLoadingAgent(false);
      });

    return () => {
      active = false;
    };
  }, [routeAgentId, initialAgent]);

  const applyTemplate = (template) => {
    setName(template.name);
    setInstructions(template.instructions);
    setKnowledgeBase(template.knowledgeBase);
    setSelectedTools(normalizeToCanonicalTools(template.tools));
    setError("");
  };

  const toggleTool = (toolId) => {
    setSelectedTools((prev) =>
      prev.includes(toolId)
        ? prev.filter((item) => item !== toolId)
        : [...prev, toolId],
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedInstructions = instructions.trim();
    const trimmedKnowledgeBase = knowledgeBase.trim();

    if (!trimmedName || !trimmedInstructions || !trimmedKnowledgeBase) {
      setError("Please fill in Agent Name, Instructions, and Knowledge Base.");
      return;
    }

    if (selectedTools.length === 0) {
      setError("Select at least one tool for this agent.");
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = isEditMode
        ? await updateAgent(editingId, {
            name: trimmedName,
            knowledgeBase: trimmedKnowledgeBase,
            instructions: trimmedInstructions,
            tools: selectedTools,
          })
        : await createAgent(
            trimmedName,
            trimmedKnowledgeBase,
            trimmedInstructions,
            selectedTools,
          );

      if (onSuccess) {
        onSuccess(saved);
        return;
      }

      navigate("/agents");
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          `Failed to ${isEditMode ? "update" : "create"} agent. Please try again.`,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const content = (
    <div className="mx-auto w-full max-w-2xl">
      <header>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-black shadow-lg">
          <Bot className="h-6 w-6" />
        </div>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-zinc-50">
          {isEditMode ? "Edit agent" : "Create an agent"}
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          {isEditMode
            ? "Update your agent's instructions, knowledge base, and allowed tools."
            : "Configure your AI agent and define what it can do."}
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-sm sm:p-8"
      >
        {!isEditMode && !isLoadingAgent && (
          <div className="mb-6 border-b border-zinc-800 pb-6">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
              Start from a template
            </h2>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {AGENT_TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => applyTemplate(template)}
                  className="flex items-start gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-left transition hover:border-zinc-700 hover:bg-zinc-800/70"
                >
                  <span className="mt-0.5 text-lg leading-none">{template.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-zinc-100">
                      {template.name}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {template.summary}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {isLoadingAgent ? (
          <p className="py-10 text-center text-sm text-slate-400">
            Loading agent details...
          </p>
        ) : (
          <div className="space-y-6">
            <div>
              <label
                htmlFor="agent-name"
                className="block text-sm font-medium text-slate-200"
              >
                Agent Name
              </label>
              <input
                id="agent-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Research Assistant"
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#1c1d24] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-white/30 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="agent-instructions"
                className="block text-sm font-medium text-slate-200"
              >
                Instructions
              </label>
              <input
                id="agent-instructions"
                type="text"
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
                placeholder="Instructions"
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#1c1d24] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-white/30 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="agent-knowledge-base"
                className="block text-sm font-medium text-slate-200"
              >
                Knowledge Base
              </label>
              <textarea
                id="agent-knowledge-base"
                rows={5}
                value={knowledgeBase}
                onChange={(event) => setKnowledgeBase(event.target.value)}
                placeholder="You are a helpful AI assistant. Your job is to..."
                className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-[#1c1d24] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-white/30 focus:outline-none"
              />
            </div>

            <div>
              <h2 className="text-sm font-medium text-slate-200">Tools</h2>
              <p className="mt-1 text-xs text-slate-400">
                Select the capabilities available to your agent. Only selected
                tools will be bound during execution.
              </p>

              <div className="mt-3 divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-[#181920]/70">
                {AVAILABLE_TOOLS.map((tool) => {
                  const isSelected = selectedTools.includes(tool.id);
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggleTool(tool.id)}
                      className={`flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors ${
                        isSelected
                          ? "bg-white/[0.06]"
                          : "hover:bg-white/[0.03]"
                      }`}
                    >
                      <div>
                        <div className="text-sm font-medium text-white">
                          {tool.name}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {tool.description}
                        </div>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isSelected
                            ? "border-white bg-white text-slate-950"
                            : "border-white/25 bg-transparent"
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
          <button
            type="button"
            onClick={() => (onCancel ? onCancel() : navigate("/agents"))}
            className="rounded-xl px-4 py-2 text-sm font-medium text-slate-400 transition-colors hover:text-white"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSubmitting || isLoadingAgent}
            className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting
              ? isEditMode
                ? "Saving..."
                : "Creating..."
              : isEditMode
                ? "Save Changes"
                : "Create Agent"}
          </button>
        </div>
      </form>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <main className="min-h-screen w-full bg-zinc-950 px-4 py-10 text-zinc-50 sm:px-6 lg:px-8">
      {content}
    </main>
  );
};

export default CreateAgent;
