import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Bot,
  ChevronDown,
  ImagePlus,
  LogOut,
  Plus,
  SlidersHorizontal,
  Workflow,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import ReactMarkdown from "react-markdown";
import { useNavigate } from "react-router-dom";
import remarkGfm from "remark-gfm";
import { getAllAgents } from "../../features/agent.js";
import { agentchat, chat, getChatHistory } from "../../features/chat.js";
import { logout } from "../../features/auth.js";
import { setAgents, setSelectedAgent } from "../redux/agentSlice.js";
import { setUserData } from "../redux/userSlice.js";
import CreateAgent from "./CreateAgent.jsx";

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
  const navigate = useNavigate();
  const userData = useSelector((state) => state.user.userData);
  const agents = useSelector((state) => state.agent.agents);
  const selectedAgent = useSelector((state) => state.agent.selectedAgent);

  const [activeTab, setActiveTab] = useState("home");
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAgentMenuOpen, setIsAgentMenuOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [attachedImage, setAttachedImage] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const [pendingApproval, setPendingApproval] = useState(null);
  const [threadId, setThreadId] = useState(null);

  const navMenuRef = useRef(null);
  const profileMenuRef = useRef(null);
  const agentMenuRef = useRef(null);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (agents !== null) return;

    let active = true;
    getAllAgents().then((data) => {
      if (active && Array.isArray(data)) {
        dispatch(setAgents(data));
      }
    });

    return () => {
      active = false;
    };
  }, [agents, dispatch]);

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
      if (
        agentMenuRef.current &&
        !agentMenuRef.current.contains(event.target)
      ) {
        setIsAgentMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    let active = true;
    setPendingApproval(null);

    const userKey = userData?._id || userData?.email || "anonymous";
    const storageKey = `automateai:thread:${userKey}:${selectedAgent?._id || "default"}`;
    let conversationId = localStorage.getItem(storageKey);
    if (!conversationId) {
      conversationId =
        typeof globalThis.crypto?.randomUUID === "function"
          ? globalThis.crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(storageKey, conversationId);
    }

    setThreadId(conversationId);

    getChatHistory(selectedAgent?._id, conversationId).then((history) => {
      if (active) {
        setMessages(history.messages);
        setPendingApproval(
          history.pendingApproval
            ? {
                ...history.pendingApproval,
                agentId: selectedAgent?._id,
                threadId: conversationId,
              }
            : null,
        );
      }
    });

    return () => {
      active = false;
    };
  }, [selectedAgent?._id, userData?._id, userData?.email]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      dispatch(setUserData(null));
    }
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAttachedImage({
      name: file.name,
      url: URL.createObjectURL(file),
    });
    event.target.value = "";
  };

  const handleSendMessage = async (event) => {
    event?.preventDefault();
    const trimmed = prompt.trim();
    if (
      (!trimmed && !attachedImage) ||
      isSending ||
      pendingApproval ||
      !threadId
    ) return;

    const userMsg = {
      id: Date.now(),
      role: "user",
      content: trimmed,
      image: attachedImage,
    };

    setMessages((prev) => [...prev, userMsg]);
    setPrompt("");
    setAttachedImage(null);
    setIsSending(true);

    try {
      const data = selectedAgent?._id
        ? await agentchat(
            trimmed || "Analyze this image.",
            selectedAgent._id,
            threadId,
          )
        : await chat(trimmed || "Analyze this image.", threadId);

      if (data?.pendingApproval) {
        setPendingApproval({
          ...data.pendingApproval,
          agentId: selectedAgent._id,
          threadId,
        });
        return;
      }

      const assistantMsg = {
        id: Date.now() + 1,
        role: "assistant",
        content: data?.lastMessage || "No response received.",
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (error) {
      const errorMessage =
        error?.response?.data?.message ||
        "Failed to get a response. Please try again.";
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: errorMessage,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleApprovalDecision = async (approved) => {
    if (!pendingApproval || isSending) return;

    setIsSending(true);
    try {
      const data = await agentchat(
        undefined,
        pendingApproval.agentId,
        pendingApproval.threadId,
        approved,
      );

      if (data?.pendingApproval) {
        setPendingApproval({
          ...data.pendingApproval,
          agentId: pendingApproval.agentId,
          threadId: pendingApproval.threadId,
        });
        return;
      }

      setPendingApproval(null);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: "assistant",
          content: data?.lastMessage || "No response received.",
        },
      ]);
    } catch (error) {
      const errorMessage =
        error?.response?.data?.message ||
        "Failed to submit your approval decision. Please try again.";
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: "assistant",
          content: errorMessage,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const userInitial =
    userData?.name?.trim()?.charAt(0)?.toUpperCase() ||
    userData?.email?.trim()?.charAt(0)?.toUpperCase() ||
    "A";

  const agentList = Array.isArray(agents) ? agents : [];

  return (
    <div className="relative isolate flex min-h-screen w-full flex-col overflow-x-hidden bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,#2b2f3a_0%,#191b21_55%,#121317_100%)] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.35)_100%)]" />

      {/* Top Navigation */}
      <header className="relative z-30 flex w-full items-center justify-between px-6 py-5">
        <button
          type="button"
          onClick={() => setActiveTab("home")}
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
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white shadow-sm transition hover:bg-white/20"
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
                          setIsNavOpen(false);
                          if (item.id === "agents") {
                            navigate("/agents");
                            return;
                          }
                          if (item.id === "integrations") {
                            navigate("/integrations");
                            return;
                          }
                          setActiveTab(item.id);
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
      <main className="relative z-10 flex flex-1 flex-col px-6 pb-8 pt-4">
        {activeTab === "home" && (
          <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-between">
            {messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-black shadow-lg">
                  <Workflow className="h-7 w-7" />
                </div>
                <p className="mt-6 text-sm font-medium text-indigo-300/90">
                  Hi, {userData?.name || "there"}
                </p>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  Can I help you with anything?
                </h1>
                <p className="mt-2.5 max-w-md text-xs text-slate-400 sm:text-sm">
                  Ask questions, automate tasks, or upload an image to prepare
                  an Instagram post.
                </p>
              </div>
            ) : (
              <div className="flex-1 space-y-6 overflow-y-auto py-6">
                {messages.map((msg) =>
                  msg.role === "user" ? (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-lg rounded-2xl bg-[#23252d] px-4 py-2.5 text-sm text-white shadow-sm">
                        {msg.image && (
                          <img
                            src={msg.image.url}
                            alt={msg.image.name}
                            className="mb-2 max-h-48 rounded-xl object-cover"
                          />
                        )}
                        {msg.content && <p>{msg.content}</p>}
                      </div>
                    </div>
                  ) : (
                    <div key={msg.id} className="flex items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-black shadow-sm">
                        <Workflow className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1 pt-0.5 text-sm leading-relaxed text-slate-200">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            h1: ({ children }) => (
                              <h1 className="mb-3 mt-4 text-xl font-bold text-white first:mt-0">
                                {children}
                              </h1>
                            ),
                            h2: ({ children }) => (
                              <h2 className="mb-2.5 mt-4 text-lg font-semibold text-white first:mt-0">
                                {children}
                              </h2>
                            ),
                            h3: ({ children }) => (
                              <h3 className="mb-2 mt-3 text-base font-semibold text-white first:mt-0">
                                {children}
                              </h3>
                            ),
                            p: ({ children }) => (
                              <p className="mb-3 last:mb-0">{children}</p>
                            ),
                            ul: ({ children }) => (
                              <ul className="mb-3 list-disc space-y-1 pl-5 last:mb-0">
                                {children}
                              </ul>
                            ),
                            ol: ({ children }) => (
                              <ol className="mb-3 list-decimal space-y-1 pl-5 last:mb-0">
                                {children}
                              </ol>
                            ),
                            li: ({ children }) => (
                              <li className="text-slate-200">{children}</li>
                            ),
                            strong: ({ children }) => (
                              <strong className="font-semibold text-white">
                                {children}
                              </strong>
                            ),
                            hr: () => <hr className="my-4 border-white/10" />,
                            blockquote: ({ children }) => (
                              <blockquote className="my-3 border-l-2 border-indigo-400/60 pl-3 text-slate-300">
                                {children}
                              </blockquote>
                            ),
                            code: ({ className, children }) =>
                              className ? (
                                <code className="block overflow-x-auto rounded-xl bg-[#111216] p-3 text-xs text-slate-200">
                                  {children}
                                </code>
                              ) : (
                                <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-indigo-200">
                                  {children}
                                </code>
                              ),
                            pre: ({ children }) => (
                              <pre className="my-3 overflow-x-auto rounded-xl border border-white/10 bg-[#111216]">
                                {children}
                              </pre>
                            ),
                            table: ({ children }) => (
                              <div className="my-3 overflow-x-auto rounded-xl border border-white/10">
                                <table className="w-full border-collapse text-left text-xs">
                                  {children}
                                </table>
                              </div>
                            ),
                            thead: ({ children }) => (
                              <thead className="bg-white/[0.06] text-white">
                                {children}
                              </thead>
                            ),
                            th: ({ children }) => (
                              <th className="border-b border-white/10 px-3 py-2 font-semibold">
                                {children}
                              </th>
                            ),
                            td: ({ children }) => (
                              <td className="border-b border-white/10 px-3 py-2 text-slate-300">
                                {children}
                              </td>
                            ),
                            a: ({ href, children }) => (
                              <a
                                href={href}
                                target="_blank"
                                rel="noreferrer"
                                className="text-indigo-300 underline hover:text-indigo-200"
                              >
                                {children}
                              </a>
                            ),
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                    </div>
                  ),
                )}
                {pendingApproval && (
                  <section className="rounded-2xl border border-amber-400/30 bg-amber-400/5 p-4">
                    <p className="text-sm font-medium text-amber-200">
                      {pendingApproval.message}
                    </p>
                    <div className="mt-3 space-y-3">
                      {pendingApproval.actions?.map((action) => (
                        <div
                          key={action.id || action.name}
                          className="rounded-xl bg-black/20 p-3"
                        >
                          <p className="text-sm font-medium text-white">
                            {action.name.replaceAll("_", " ")}
                          </p>
                          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-xs text-slate-300">
                            {JSON.stringify(action.args ?? {}, null, 2)}
                          </pre>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleApprovalDecision(false)}
                        disabled={isSending}
                        className="rounded-xl border border-white/15 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApprovalDecision(true)}
                        disabled={isSending}
                        className="rounded-xl bg-amber-300 px-3 py-2 text-xs font-semibold text-black transition hover:bg-amber-200 disabled:opacity-50"
                      >
                        Approve and continue
                      </button>
                    </div>
                  </section>
                )}
                {isSending && (
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-black shadow-sm">
                      <Workflow className="h-4 w-4" />
                    </div>
                    <p className="pt-1 text-sm text-slate-400">Thinking...</p>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}

            {/* Chat Input Box */}
            <form
              onSubmit={handleSendMessage}
              className="mx-auto mt-4 w-full max-w-2xl rounded-2xl border border-white/10 bg-[#1a1b20]/95 p-3.5 shadow-2xl backdrop-blur-md"
            >
              {attachedImage && (
                <div className="mb-2.5 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-1.5 text-xs text-slate-300">
                  <span className="max-w-[200px] truncate">
                    {attachedImage.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAttachedImage(null)}
                    aria-label="Remove attached image"
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <textarea
                rows={2}
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  pendingApproval
                    ? "Approve or reject the pending action to continue..."
                    : "Ask me anything..."
                }
                disabled={Boolean(pendingApproval)}
                className="w-full resize-none bg-transparent px-1 text-sm text-white placeholder:text-slate-500 focus:outline-none disabled:opacity-50"
              />

              <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={Boolean(pendingApproval)}
                    aria-label="Upload image"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                  >
                    <ImagePlus className="h-4 w-4" />
                  </button>

                  {/* Agent Selector Dropdown */}
                  <div className="relative" ref={agentMenuRef}>
                    <button
                      type="button"
                      onClick={() => setIsAgentMenuOpen((prev) => !prev)}
                      disabled={Boolean(pendingApproval)}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#23252d] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
                    >
                      <Bot className="h-3.5 w-3.5 text-slate-300" />
                      <span>
                        {selectedAgent?.name || "Agent Not Selected"}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                    </button>

                    {isAgentMenuOpen && (
                      <div className="absolute bottom-full left-0 z-40 mb-2 w-56 overflow-hidden rounded-2xl border border-white/10 bg-[#1c1e24]/95 p-1.5 shadow-2xl backdrop-blur-md">
                        {agentList.length > 0 ? (
                          <div className="max-h-48 space-y-0.5 overflow-y-auto">
                            {agentList.map((agent) => {
                              const isSelected =
                                selectedAgent?._id === agent._id;
                              return (
                                <button
                                  key={agent._id}
                                  type="button"
                                  onClick={() => {
                                    dispatch(setSelectedAgent(agent));
                                    setIsAgentMenuOpen(false);
                                  }}
                                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                                    isSelected
                                      ? "bg-white/15 text-white"
                                      : "text-slate-200 hover:bg-white/10"
                                  }`}
                                >
                                  <Bot className="h-3.5 w-3.5 shrink-0 text-indigo-300" />
                                  <span className="truncate">{agent.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="px-3 py-2 text-xs text-slate-500">
                            No agents created yet
                          </p>
                        )}

                        <div className="my-1.5 h-px bg-white/10" />

                        <button
                          type="button"
                          onClick={() => {
                            setIsAgentMenuOpen(false);
                            setActiveTab("create");
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Create New Agent</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={
                    (!prompt.trim() && !attachedImage) ||
                    isSending ||
                    Boolean(pendingApproval)
                  }
                  aria-label="Send message"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === "create" && (
          <CreateAgent
            embedded
            onCancel={() => setActiveTab("home")}
            onSuccess={() => navigate("/agents")}
          />
        )}

        {activeTab === "integrations" && (
          <section className="mx-auto w-full max-w-4xl space-y-6 py-6">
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
