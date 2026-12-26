import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Pencil,
  Plus,
  Search,
  Trash2,
  Workflow,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { deleteAgent, getAllAgents } from "../../features/agent.js";
import { setAgents, setSelectedAgent } from "../redux/agentSlice.js";

const Agents = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const selectedAgent = useSelector((state) => state.agent.selectedAgent);
  const [agents, setLocalAgents] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let active = true;

    getAllAgents()
      .then((data) => {
        if (active && Array.isArray(data)) {
          setLocalAgents(data);
          dispatch(setAgents(data));
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [dispatch]);

  const filteredAgents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return agents;

    return agents.filter(
      (agent) =>
        agent.name?.toLowerCase().includes(query) ||
        agent.instructions?.toLowerCase().includes(query) ||
        agent.knowledgeBase?.toLowerCase().includes(query),
    );
  }, [agents, searchQuery]);

  const handleDelete = async (id) => {
    setDeletingId(id);
    const result = await deleteAgent(id);
    setDeletingId(null);

    if (result) {
      const updated = agents.filter((agent) => agent._id !== id);
      setLocalAgents(updated);
      dispatch(setAgents(updated));
      if (selectedAgent?._id === id) {
        dispatch(setSelectedAgent(""));
      }
    }
  };

  const handleUseAgent = (agent) => {
    dispatch(setSelectedAgent(agent));
    navigate("/");
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-zinc-950 text-zinc-50">
      {/* Top Bar */}
      <header className="flex w-full items-center justify-between border-b border-zinc-800/80 px-6 py-4 sm:px-10">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex items-center gap-2.5 text-left transition hover:opacity-85"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-black shadow-sm">
            <Workflow className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-zinc-50">
            Automate AI
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate("/")}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to chat</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl px-6 pb-16 pt-8 sm:px-10">
        {/* Hero Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-zinc-400">
              <Bot className="h-3.5 w-3.5" />
              <span>Agent Workspace</span>
            </div>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-50 sm:text-4xl">
              My Agents
            </h1>
            <p className="mt-1.5 text-sm text-zinc-400">
              Manage your AI agents and choose one to get started.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/create-agent")}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black shadow-sm transition hover:bg-zinc-200 sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Create agent</span>
          </button>
        </div>

        {/* Search & Count */}
        <div className="mt-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search agents..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2.5 pl-10 pr-4 text-sm text-zinc-50 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
            />
          </div>

          <span className="text-xs font-medium text-zinc-400">
            {filteredAgents.length}{" "}
            {filteredAgents.length === 1 ? "Agent" : "Agents"}
          </span>
        </div>

        {/* Agents List / Empty State */}
        <div className="mt-6">
          {isLoading ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 px-6 py-20 text-center text-sm text-zinc-400">
              Loading agents...
            </div>
          ) : filteredAgents.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/60 px-6 py-20 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-black shadow-lg">
                <Bot className="h-6 w-6" />
              </div>
              <h2 className="mt-5 text-base font-semibold text-zinc-50">
                {searchQuery.trim() ? "No matching agents" : "No agents yet"}
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                {searchQuery.trim()
                  ? "Try a different search term."
                  : "Create your first AI agent to get started."}
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredAgents.map((agent) => (
                <div
                  key={agent._id}
                  className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-900 p-6 transition hover:border-zinc-700"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-black shadow-sm">
                        <Bot className="h-6 w-6" />
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/edit-agent/${agent._id}`)}
                          aria-label={`Edit ${agent.name || "agent"}`}
                          className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-50"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(agent._id)}
                          disabled={deletingId === agent._id}
                          aria-label={`Delete ${agent.name || "agent"}`}
                          className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <h3 className="mt-5 text-lg font-semibold text-zinc-50">
                      {agent.name || "Untitled Agent"}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm text-zinc-400">
                      {agent.instructions || agent.knowledgeBase}
                    </p>
                    {Array.isArray(agent.tools) && agent.tools.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {agent.tools.slice(0, 4).map((tool) => (
                          <span
                            key={tool}
                            className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[10px] font-medium text-zinc-300"
                          >
                            {tool.replaceAll("_", " ")}
                          </span>
                        ))}
                        {agent.tools.length > 4 && (
                          <span className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                            +{agent.tools.length - 4}
                          </span>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigate(`/edit-agent/${agent._id}`)}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 transition hover:bg-amber-500/20"
                      >
                        No tools selected - Edit agent
                      </button>
                    )}
                  </div>

                  <div>
                    <div className="my-5 h-px bg-zinc-800" />
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-zinc-500">My Agents</span>
                      <button
                        type="button"
                        onClick={() => handleUseAgent(agent)}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-50 transition hover:text-zinc-300"
                      >
                        <span>Use agent</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Agents;
