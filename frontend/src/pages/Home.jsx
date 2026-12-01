import { useEffect, useRef, useState } from "react";
import {
  Bot,
  LogOut,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Workflow,
  Zap,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../../features/auth.js";
import { setUserData } from "../redux/userSlice.js";

const NAV_ITEMS = [
  { id: "agents", label: "My Agents", icon: Bot },
  { id: "create", label: "Create New Agent", icon: Plus },
  { id: "integrations", label: "Integration", icon: SlidersHorizontal },
];

const INTEGRATIONS = [
  {
    name: "Webhooks",
    description: "Trigger workflows from any external HTTP event.",
    status: "Ready",
  },
  {
    name: "Gmail",
    description: "Read incoming emails and automate replies.",
    status: "Connect",
  },
  {
    name: "Slack",
    description: "Post updates and respond in team channels.",
    status: "Connect",
  },
  {
    name: "Google Sheets",
    description: "Append rows and sync structured records.",
    status: "Connect",
  },
];

const Home = () => {
  const dispatch = useDispatch();
  const userData = useSelector((state) => state.user.userData);

  const [activeTab, setActiveTab] = useState("agents");
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [agentName, setAgentName] = useState("");
  const [agentTrigger, setAgentTrigger] = useState("Webhook");
  const [agentPrompt, setAgentPrompt] = useState("");
  const [agents, setAgents] = useState([]);

  const navMenuRef = useRef(null);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (navMenuRef.current && !navMenuRef.current.contains(event.target)) {
        setIsNavOpen(false);
      }
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      dispatch(setUserData(null));
    }
  };

  const handleCreateAgent = (event) => {
    event.preventDefault();
    if (!agentName.trim()) return;

    setAgents((prev) => [
      {
        id: Date.now(),
        name: agentName.trim(),
        trigger: agentTrigger,
        prompt: agentPrompt.trim() || "No instructions provided yet.",
        status: "Draft",
      },
      ...prev,
    ]);
    setAgentName("");
    setAgentPrompt("");
    setActiveTab("agents");
  };

  const userInitial =
    userData?.name?.trim()?.charAt(0)?.toUpperCase() ||
    userData?.email?.trim()?.charAt(0)?.toUpperCase() ||
    "A";

  return (
    <div className="relative isolate min-h-screen w-full overflow-x-hidden bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,#2b2f3a_0%,#191b21_55%,#121317_100%)] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.35)_100%)]" />

      {/* Top Navigation */}
      <header className="relative z-30 flex w-full items-center justify-between px-6 py-5">
        <button
          type="button"
          onClick={() => setActiveTab("agents")}
          className="flex items-center gap-3 text-left transition hover:opacity-90"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-black shadow-sm">
            <Workflow className="h-5 w-5" />
          </div>
          <span className="text-base font-medium tracking-tight text-white">
            Automate AI
          </span>
        </button>

        <div className="flex items-center gap-3">
          {/* Workflow Menu */}
          <div className="relative" ref={navMenuRef}>
            <button
              type="button"
              onClick={() => {
                setIsNavOpen((prev) => !prev);
                setIsProfileOpen(false);
              }}
              aria-label="Open automation menu"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-sm transition hover:bg-slate-200"
            >
              <Workflow className="h-5 w-5" />
            </button>

            {isNavOpen && (
              <div className="absolute right-0 mt-3 w-56 overflow-hidden rounded-2xl border border-white/10 bg-[#1c1e24]/95 p-1.5 shadow-2xl backdrop-blur-md">
                {NAV_ITEMS.map((item, index) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <div key={item.id}>
                      {index > 0 && (
                        <div className="my-1 h-px bg-white/10" />
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setIsNavOpen(false);
                        }}
                        className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                          isActive
                            ? "bg-white text-black"
                            : "text-slate-200 hover:bg-white hover:text-black"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* User Avatar Menu */}
          <div className="relative" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => {
                setIsProfileOpen((prev) => !prev);
                setIsNavOpen(false);
              }}
              aria-label="Open user menu"
              className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#e65100] text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
            >
              {userData?.profilePicture ? (
                <img
                  src={userData.profilePicture}
                  alt={userData.name || "User avatar"}
                  className="h-full w-full object-cover"
                />
              ) : (
                userInitial
              )}
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 mt-3 w-64 overflow-hidden rounded-2xl border border-white/10 bg-[#1c1e24]/95 p-2 shadow-2xl backdrop-blur-md">
                <div className="border-b border-white/10 px-3 py-2.5">
                  <p className="truncate text-sm font-medium text-white">
                    {userData?.name || "User"}
                  </p>
                  {userData?.email && (
                    <p className="truncate text-xs text-slate-400">
                      {userData.email}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1.5 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-red-400 transition hover:bg-white/10 hover:text-red-300"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="relative z-10 w-full px-6 py-10">
        {activeTab === "agents" && (
          <section className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-white">
                  My Agents
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Build, manage, and run your AI automation workflows.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("create")}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-black transition hover:bg-slate-200"
              >
                <Plus className="h-4 w-4" />
                <span>Create New Agent</span>
              </button>
            </div>

            {agents.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-16 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-white">
                  <Bot className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-medium text-white">
                  No agents created yet
                </h2>
                <p className="mt-1 max-w-md text-sm text-slate-400">
                  Create your first AI agent to connect triggers, prompts, and
                  integrations into an automated pipeline.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("create")}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-slate-200"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Build your first agent</span>
                </button>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {agents.map((agent) => (
                  <div
                    key={agent.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition hover:border-white/20"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white">
                          <Zap className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-white">
                            {agent.name}
                          </h3>
                          <p className="text-xs text-slate-400">
                            Trigger: {agent.trigger}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-slate-300">
                        {agent.status}
                      </span>
                    </div>
                    <p className="mt-3 line-clamp-2 text-sm text-slate-300">
                      {agent.prompt}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "create" && (
          <section className="w-full rounded-2xl border border-white/10 bg-[#1c1e24]/80 p-6 backdrop-blur-md">
            <h1 className="text-xl font-semibold text-white">
              Create New Agent
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Define a trigger and instructions for your new automation agent.
            </p>

            <form onSubmit={handleCreateAgent} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-200">
                  Agent Name
                </label>
                <input
                  type="text"
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                  placeholder="e.g. Support Email Triage"
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#121317] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-white/30 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-200">
                  Trigger
                </label>
                <select
                  value={agentTrigger}
                  onChange={(e) => setAgentTrigger(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#121317] px-3.5 py-2.5 text-sm text-white focus:border-white/30 focus:outline-none"
                >
                  <option value="Webhook">Webhook</option>
                  <option value="Schedule">Schedule</option>
                  <option value="New Email">New Email</option>
                  <option value="Manual">Manual</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-200">
                  Instructions
                </label>
                <textarea
                  rows={4}
                  value={agentPrompt}
                  onChange={(e) => setAgentPrompt(e.target.value)}
                  placeholder="Describe what this agent should do when triggered..."
                  className="w-full rounded-xl border border-white/10 bg-[#121317] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-white/30 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("agents")}
                  className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-slate-200"
                >
                  Save Agent
                </button>
              </div>
            </form>
          </section>
        )}

        {activeTab === "integrations" && (
          <section className="space-y-6">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-white">
                Integration
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Connect external apps and services to power your automations.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {INTEGRATIONS.map((integration) => (
                <div
                  key={integration.name}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-5"
                >
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      {integration.name}
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                      {integration.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="shrink-0 rounded-xl border border-white/15 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white hover:text-black"
                  >
                    {integration.status}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default Home;
