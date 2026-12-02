import { useState } from "react";
import { Bot, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createAgent } from "../../features/agent.js";

const AVAILABLE_TOOLS = [
  {
    id: "calculator",
    name: "Calculator",
    description: "Perform mathematical calculations",
  },
  {
    id: "web_search",
    name: "Web Search",
    description: "Search for information on the web",
  },
  {
    id: "read_emails",
    name: "Read Emails",
    description: "Read and summarize emails",
  },
  {
    id: "send_emails",
    name: "Send Emails",
    description: "Draft and send emails",
  },
];

const CreateAgent = ({ onCancel, onSuccess, embedded = false } = {}) => {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [instructions, setInstructions] = useState("");
  const [knowledgeBase, setKnowledgeBase] = useState("");
  const [selectedTools, setSelectedTools] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const toggleTool = (toolName) => {
    setSelectedTools((prev) =>
      prev.includes(toolName)
        ? prev.filter((item) => item !== toolName)
        : [...prev, toolName],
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

    setIsSubmitting(true);
    try {
      const created = await createAgent(
        trimmedName,
        trimmedKnowledgeBase,
        trimmedInstructions,
        selectedTools,
      );

      if (onSuccess) {
        onSuccess(created);
        return;
      }

      navigate("/agents");
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Failed to create agent. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const content = (
    <div className="mx-auto w-full max-w-2xl">
      <header>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-950 shadow-lg">
          <Bot className="h-6 w-6" />
        </div>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-white">
          Create an agent
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Configure your AI agent and define what it can do.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="mt-8 rounded-2xl border border-white/10 bg-[#14151a] p-6 shadow-2xl sm:p-8"
      >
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
              Select the capabilities available to your agent.
            </p>

            <div className="mt-3 divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-[#181920]/70">
              {AVAILABLE_TOOLS.map((tool) => {
                const isSelected = selectedTools.includes(tool.name);
                return (
                  <button
                    key={tool.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleTool(tool.name)}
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
            disabled={isSubmitting}
            className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Creating..." : "Create Agent"}
          </button>
        </div>
      </form>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <main className="min-h-screen w-full bg-[#0d0e12] px-4 py-10 text-slate-100 sm:px-6 lg:px-8">
      {content}
    </main>
  );
};

export default CreateAgent;
