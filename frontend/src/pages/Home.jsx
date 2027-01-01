import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUp,
  Bot,
  CalendarClock,
  ChevronDown,
  Clock,
  LogOut,
  Paperclip,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import ReactMarkdown from "react-markdown";
import { useNavigate } from "react-router-dom";
import remarkGfm from "remark-gfm";
import { getAllAgents } from "../../features/agent.js";
import { getActivities } from "../../features/activity.js";
import {
  getChatHistory,
  streamChat,
  uploadChatImage,
} from "../../features/chat.js";
import { getIntegrations } from "../../features/integration.js";
import { logout } from "../../features/auth.js";
import { setAgents, setSelectedAgent } from "../redux/agentSlice.js";
import { setUserData } from "../redux/userSlice.js";
import ActionCard from "../components/ActionCard.jsx";
import ActivityDrawer from "../components/ActivityDrawer.jsx";
import ApprovalCard from "../components/ApprovalCard.jsx";
import { getSuggestionsForAgent } from "../data/agentTemplates.js";
import CreateAgent from "./CreateAgent.jsx";

const TOOL_PROVIDER_MAP = {
  "read emails": "google",
  read_emails: "google",
  "send emails": "google",
  "send email": "google",
  send_emails: "google",
  send_email: "google",
  "read calendar": "google",
  "get events schedule": "google",
  get_events_schedule: "google",
  "create calendar event": "google",
  "create calendar events": "google",
  create_calendar_event: "google",
  "publish instagram image": "meta",
  instagram: "meta",
  publish_instagram_image: "meta",
};

const getMissingProviders = (agent, connectedProviders) => {
  if (!agent?.tools?.length) return [];
  const required = new Set();
  for (const raw of agent.tools) {
    const key = String(raw || "").trim().toLowerCase().replace(/\s+/g, " ");
    const provider = TOOL_PROVIDER_MAP[key];
    if (provider && !connectedProviders.has(provider)) {
      required.add(provider);
    }
  }
  return [...required];
};

const generateThreadId = () =>
  typeof globalThis.crypto?.randomUUID === "function"
    ? globalThis.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const getAgentLabel = (agent) => agent?.name || "No Agent / Auto";
const getAgentKey = (agent) => agent?._id || "default";

const sanitizeTimelineForStorage = (items) =>
  (Array.isArray(items) ? items : []).slice(-150).map((item) => {
    if (item?.image?.url && item.image.url.startsWith("blob:")) {
      return { ...item, image: null };
    }
    return item;
  });

const readStoredTimeline = (key) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const formatActivityTime = (date = new Date()) =>
  new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);

const describeApprovedAction = (action) => {
  const args = action?.args || {};
  switch (action?.name) {
    case "create_calendar_event":
      return {
        type: "calendar_event",
        title: "Event Created",
        detail: args.summary || "Calendar event",
        app: "Google Calendar",
        time: formatActivityTime(),
        status: "Done",
      };
    case "send_email":
      return {
        type: "email_sent",
        title: "Email Sent",
        detail: args.subject || args.to || "Outgoing email",
        app: "Gmail",
        time: formatActivityTime(),
        status: "Done",
      };
    case "publish_instagram_image":
      return {
        type: "instagram_post",
        title: "Image Published",
        detail: args.caption ? args.caption.slice(0, 60) : "Instagram post",
        app: "Instagram",
        time: formatActivityTime(),
        status: "Done",
      };
    default:
      return {
        type: "action",
        title: (action?.name || "Action").replaceAll("_", " "),
        detail: "",
        app: "Automate AI",
        time: formatActivityTime(),
        status: "Done",
      };
  }
};

const parseAttachedImage = (content = "") => {
  if (typeof content !== "string") return { text: "", imageUrl: null };
  const match = content.match(
    /\s*\[Attached image URL[^\]]*:\s*(https?:\/\/[^\s\]]+)\]\s*/i,
  );
  if (!match) return { text: content, imageUrl: null };
  return {
    text: content.replace(match[0], "").trim(),
    imageUrl: match[1],
  };
};

const Home = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const userData = useSelector((state) => state.user.userData);
  const agents = useSelector((state) => state.agent.agents);
  const selectedAgent = useSelector((state) => state.agent.selectedAgent);

  const [activeView, setActiveView] = useState("home");
  const [isActivityOpen, setIsActivityOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAgentMenuOpen, setIsAgentMenuOpen] = useState(false);
  const [activityCount, setActivityCount] = useState(0);

  const [prompt, setPrompt] = useState("");
  const [attachedImage, setAttachedImage] = useState(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [messages, setMessages] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const [pendingApproval, setPendingApproval] = useState(null);
  const [threadId, setThreadId] = useState(null);
  const [integrations, setIntegrations] = useState([]);
  const [agentLoadError, setAgentLoadError] = useState("");

  const profileMenuRef = useRef(null);
  const agentMenuRef = useRef(null);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const messagesEndRef = useRef(null);

  const userKey = userData?._id || userData?.email || "anonymous";
  const sharedThreadStorageKey = `automateai:thread:${userKey}:shared`;
  const timelineStorageKey = `automateai:timeline:${userKey}`;
  const timelineHydratedRef = useRef(false);
  const selectedAgentRef = useRef(selectedAgent);
  selectedAgentRef.current = selectedAgent;

  // Remove legacy localStorage activity key (MongoDB is now the source of truth)
  useEffect(() => {
    try {
      localStorage.removeItem(`automateai:activity:${userKey}`);
    } catch {
      // ignore storage errors
    }
  }, [userKey]);

  // Fetch initial count for the subtle indicator dot in top bar
  useEffect(() => {
    let active = true;
    getActivities(10)
      .then((list) => {
        if (active && Array.isArray(list)) setActivityCount(list.length);
      })
      .catch(() => {
        // non-blocking
      });
    return () => {
      active = false;
    };
  }, [userKey]);

  useEffect(() => {
    if (agents !== null) return;

    let active = true;
    setAgentLoadError("");
    getAllAgents()
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data)) {
          dispatch(setAgents(data));
        } else {
          setAgentLoadError("Failed to load agents. Please refresh.");
        }
      })
      .catch(() => {
        if (active) {
          setAgentLoadError("Failed to load agents. Please refresh.");
        }
      });

    return () => {
      active = false;
    };
  }, [agents, dispatch]);

  useEffect(() => {
    let active = true;
    getIntegrations()
      .then((list) => {
        if (active && Array.isArray(list)) {
          setIntegrations(list);
        }
      })
      .catch(() => {
        // non-blocking
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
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

  // Single shared session timeline per user (does not clear when switching agents)
  useEffect(() => {
    let active = true;
    timelineHydratedRef.current = false;

    let conversationId = localStorage.getItem(sharedThreadStorageKey);
    if (!conversationId) {
      conversationId = generateThreadId();
      localStorage.setItem(sharedThreadStorageKey, conversationId);
    }

    setThreadId(conversationId);

    const currentAgent = selectedAgentRef.current;
    const storedTimeline = readStoredTimeline(timelineStorageKey);

    if (storedTimeline && storedTimeline.length > 0) {
      // If user navigated back with a different agent selected (e.g., from /agents),
      // keep the shared timeline and add/update a divider pill.
      const lastWithAgent = [...storedTimeline]
        .reverse()
        .find((m) => m?.agentId);
      const currentKey = getAgentKey(currentAgent);
      const currentLabel = getAgentLabel(currentAgent);
      let nextTimeline = storedTimeline;

      if (lastWithAgent && lastWithAgent.agentId !== currentKey) {
        const divider = {
          id: `divider-${Date.now()}`,
          role: "divider",
          agentId: currentKey,
          agentName: currentLabel,
        };
        const lastMsg = storedTimeline[storedTimeline.length - 1];
        nextTimeline =
          lastMsg?.role === "divider"
            ? [...storedTimeline.slice(0, -1), divider]
            : [...storedTimeline, divider];
      }

      setMessages(nextTimeline);
      timelineHydratedRef.current = true;
    } else {
      getChatHistory(currentAgent?._id, conversationId)
        .then((history) => {
          if (!active) return;
          const hydratedMessages = (history.messages || []).map((msg) =>
            msg.role === "assistant"
              ? {
                  ...msg,
                  agentId: getAgentKey(currentAgent),
                  agentName: getAgentLabel(currentAgent),
                }
              : msg,
          );
          setMessages(hydratedMessages);
          setPendingApproval(
            history.pendingApproval
              ? {
                  ...history.pendingApproval,
                  agentId: currentAgent?._id,
                  agentName: getAgentLabel(currentAgent),
                  threadId: conversationId,
                }
              : null,
          );
          timelineHydratedRef.current = true;
        })
        .catch(() => {
          if (active) timelineHydratedRef.current = true;
        });
    }

    return () => {
      active = false;
    };
  }, [sharedThreadStorageKey, timelineStorageKey]);

  // Persist shared timeline to localStorage so refreshes preserve dividers and agent badges
  useEffect(() => {
    if (!timelineHydratedRef.current) return;
    try {
      if (messages.length === 0) {
        localStorage.removeItem(timelineStorageKey);
      } else {
        localStorage.setItem(
          timelineStorageKey,
          JSON.stringify(sanitizeTimelineForStorage(messages)),
        );
      }
    } catch {
      // ignore storage quota errors
    }
  }, [messages, timelineStorageKey]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [prompt]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending, isUploadingImage, pendingApproval]);

  const connectedProviders = useMemo(() => {
    const set = new Set();
    for (const item of integrations) {
      if (item.status === "connected" && item.provider) {
        set.add(item.provider);
      }
    }
    return set;
  }, [integrations]);

  const missingProviders = useMemo(
    () => getMissingProviders(selectedAgent, connectedProviders),
    [selectedAgent, connectedProviders],
  );

  const suggestionChips = useMemo(
    () => getSuggestionsForAgent(selectedAgent),
    [selectedAgent],
  );

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      dispatch(setUserData(null));
      navigate("/", { replace: true });
    }
  };

  const handleResetSession = () => {
    const freshId = generateThreadId();
    localStorage.setItem(sharedThreadStorageKey, freshId);
    try {
      localStorage.removeItem(timelineStorageKey);
    } catch {
      // ignore storage errors
    }
    setThreadId(freshId);
    setMessages([]);
    setPendingApproval(null);
    setActiveView("home");
    setIsProfileOpen(false);
  };

  const handleSelectAgent = (nextAgent) => {
    const currentKey = getAgentKey(selectedAgent);
    const nextKey = getAgentKey(nextAgent);
    setIsAgentMenuOpen(false);

    if (currentKey === nextKey) return;

    dispatch(setSelectedAgent(nextAgent || ""));

    setMessages((prev) => {
      if (prev.length === 0) return prev;
      const divider = {
        id: `divider-${Date.now()}`,
        role: "divider",
        agentId: nextKey,
        agentName: getAgentLabel(nextAgent),
      };
      const lastMsg = prev[prev.length - 1];
      if (lastMsg?.role === "divider") {
        return [...prev.slice(0, -1), divider];
      }
      return [...prev, divider];
    });
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAttachedImage({
      name: file.name,
      url: URL.createObjectURL(file),
      file,
    });
    event.target.value = "";
  };

  const runStreamTurn = async ({
    message,
    targetAgentId,
    targetAgentName,
    targetThreadId,
    imageUrl,
    approvalDecision,
    editedActions,
  }) => {
    const assistantMsgId = Date.now() + 1;
    const resolvedAgentKey = targetAgentId || "default";
    const resolvedAgentName = targetAgentName || "No Agent / Auto";
    let assistantInserted = false;

    const appendToken = (delta) => {
      if (!delta) return;
      if (!assistantInserted) {
        assistantInserted = true;
        setMessages((prev) => [
          ...prev,
          {
            id: assistantMsgId,
            role: "assistant",
            content: delta,
            agentId: resolvedAgentKey,
            agentName: resolvedAgentName,
          },
        ]);
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, content: `${m.content}${delta}` }
              : m,
          ),
        );
      }
    };

    await streamChat({
      message,
      agentId: targetAgentId,
      threadId: targetThreadId,
      imageUrl,
      approvalDecision,
      editedActions,
      onToken: appendToken,
      onApproval: (approval) => {
        if (approval) {
          setPendingApproval({
            ...approval,
            agentId: targetAgentId,
            agentName: resolvedAgentName,
            threadId: targetThreadId,
          });
        }
      },
      onDone: (lastMessage) => {
        if (!assistantInserted && lastMessage) {
          assistantInserted = true;
          setMessages((prev) => [
            ...prev,
            {
              id: assistantMsgId,
              role: "assistant",
              content: lastMessage,
              agentId: resolvedAgentKey,
              agentName: resolvedAgentName,
            },
          ]);
        } else if (!assistantInserted) {
          setMessages((prev) => [
            ...prev,
            {
              id: assistantMsgId,
              role: "assistant",
              content: "Done.",
              agentId: resolvedAgentKey,
              agentName: resolvedAgentName,
            },
          ]);
        }
      },
      onError: (errMsg) => {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 2,
            role: "assistant",
            content: errMsg || "Something went wrong. Please try again.",
            agentId: resolvedAgentKey,
            agentName: resolvedAgentName,
          },
        ]);
      },
    });
  };

  const sendPrompt = async (overrideText) => {
    const rawText = typeof overrideText === "string" ? overrideText : prompt;
    const trimmed = rawText.trim();
    const currentImage = typeof overrideText === "string" ? null : attachedImage;

    if (
      (!trimmed && !currentImage) ||
      isSending ||
      isUploadingImage ||
      pendingApproval ||
      !threadId
    )
      return;

    const userMsg = {
      id: Date.now(),
      role: "user",
      content: trimmed,
      image: currentImage
        ? { name: currentImage.name, url: currentImage.url }
        : null,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (typeof overrideText !== "string") {
      setPrompt("");
      setAttachedImage(null);
    }
    setIsSending(true);

    let uploadedImageUrl = null;
    try {
      if (currentImage?.file) {
        setIsUploadingImage(true);
        const uploaded = await uploadChatImage(currentImage.file);
        uploadedImageUrl = uploaded?.url || null;
        if (uploadedImageUrl) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === userMsg.id && m.image
                ? { ...m, image: { ...m.image, url: uploadedImageUrl } }
                : m,
            ),
          );
          // Server-side uploadChatImage already logs to MongoDB Activity
          setActivityCount((c) => c + 1);
          setMessages((prev) => [
            ...prev,
            {
              id: Date.now() + 0.5,
              role: "action",
              action: {
                type: "image_upload",
                title: "Image Uploaded",
                detail: currentImage.name,
                app: "Cloudinary",
                time: formatActivityTime(),
                status: "Done",
              },
            },
          ]);
        }
      }
    } catch (uploadError) {
      const uploadMessage =
        uploadError?.response?.data?.message ||
        uploadError?.message ||
        "Image upload failed.";
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: uploadMessage,
        },
      ]);
      setIsUploadingImage(false);
      setIsSending(false);
      return;
    } finally {
      setIsUploadingImage(false);
    }

    try {
      await runStreamTurn({
        message: trimmed || "Analyze this image.",
        targetAgentId: selectedAgent?._id,
        targetAgentName: getAgentLabel(selectedAgent),
        targetThreadId: threadId,
        imageUrl: uploadedImageUrl,
      });
    } catch (error) {
      const errorMessage =
        error?.message || "Failed to execute request. Please try again.";
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: errorMessage,
          agentId: getAgentKey(selectedAgent),
          agentName: getAgentLabel(selectedAgent),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (event) => {
    event?.preventDefault();
    sendPrompt();
  };

  const handleApprovalDecision = async (approved, editedActions = null, isModified = false) => {
    if (!pendingApproval || isSending) return;

    const approvalSnapshot = pendingApproval;
    const actionsForCard =
      approved && isModified && Array.isArray(editedActions)
        ? editedActions
        : approvalSnapshot.actions;
    setIsSending(true);
    setPendingApproval(null);

    try {
      await runStreamTurn({
        targetAgentId: approvalSnapshot.agentId,
        targetAgentName: approvalSnapshot.agentName,
        targetThreadId: approvalSnapshot.threadId,
        approvalDecision: approved,
        editedActions:
          approved && isModified && Array.isArray(editedActions)
            ? editedActions
            : undefined,
      });

      // Server-side integration tools already persist Activity records to MongoDB.
      // Only render optimistic inline ActionCards here to avoid duplicate logs.
      if (approved && Array.isArray(actionsForCard)) {
        setActivityCount((c) => c + actionsForCard.length);
        const cards = actionsForCard.map((act) => ({
          id: `${Date.now()}-${act.id || act.name}`,
          role: "action",
          agentId: approvalSnapshot.agentId || "default",
          agentName: approvalSnapshot.agentName || "No Agent / Auto",
          action: {
            ...describeApprovedAction(act),
            agentName: approvalSnapshot.agentName || "No Agent / Auto",
          },
        }));
        setMessages((prev) => [...prev, ...cards]);
      }
    } catch (error) {
      const errorMessage =
        error?.message ||
        "Failed to submit your approval decision. Please try again.";
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: "assistant",
          content: errorMessage,
          agentId: approvalSnapshot.agentId || "default",
          agentName: approvalSnapshot.agentName || "No Agent / Auto",
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendPrompt();
    }
  };

  const userInitial =
    userData?.name?.trim()?.charAt(0)?.toUpperCase() ||
    userData?.email?.trim()?.charAt(0)?.toUpperCase() ||
    "A";

  const agentList = Array.isArray(agents) ? agents : [];

  return (
    <div className="flex min-h-screen w-full flex-col bg-zinc-950 text-zinc-50">
      {/* Minimal Sticky Top Bar */}
      <header className="sticky top-0 z-30 flex h-14 w-full items-center justify-between border-b border-zinc-800/80 bg-zinc-950/80 px-4 backdrop-blur-md sm:px-6">
        <button
          type="button"
          onClick={() => setActiveView("home")}
          className="flex items-center gap-2.5 text-left transition hover:opacity-85"
        >
          <img
            src="/automate-ai-logo.svg"
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 shrink-0 object-contain"
          />
          <span className="text-[15px] font-semibold tracking-tight text-zinc-50">
            Automate AI
          </span>
        </button>

        <div className="flex items-center gap-2">
          {/* Activity Drawer Trigger */}
          <button
            type="button"
            onClick={() => {
              setIsActivityOpen(true);
              setIsProfileOpen(false);
            }}
            aria-label="Open recent activity"
            title="Recent Activity"
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-50"
          >
            <Clock className="h-[18px] w-[18px]" />
            {activityCount > 0 && (
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-emerald-400 ring-2 ring-zinc-950" />
            )}
          </button>

          {/* Profile / Settings Menu */}
          <div className="relative" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => setIsProfileOpen((prev) => !prev)}
              aria-label="Open profile and settings menu"
              className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-zinc-700 bg-zinc-800 text-xs font-semibold text-zinc-50 transition hover:border-zinc-500"
            >
              {userData?.profilePicture ? (
                <img
                  src={userData.profilePicture}
                  alt={userData.name || "User avatar"}
                  width={32}
                  height={32}
                  className="h-full w-full object-cover"
                />
              ) : (
                userInitial
              )}
            </button>

            {isProfileOpen && (
              <div className="animate-fade-in-up absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 p-1.5 shadow-2xl shadow-black/50">
                <div className="border-b border-zinc-800 px-3 py-2.5">
                  <p className="truncate text-sm font-medium text-zinc-50">
                    {userData?.name || "User"}
                  </p>
                  {userData?.email && (
                    <p className="truncate text-xs text-zinc-400">
                      {userData.email}
                    </p>
                  )}
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false);
                      navigate("/agents");
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-50"
                  >
                    <Bot className="h-4 w-4 text-zinc-400" />
                    <span>My Agents</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false);
                      setActiveView("create");
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-50"
                  >
                    <Plus className="h-4 w-4 text-zinc-400" />
                    <span>Create Agent</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false);
                      navigate("/integrations");
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-50"
                  >
                    <SlidersHorizontal className="h-4 w-4 text-zinc-400" />
                    <span>Integrations</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false);
                      navigate("/schedules");
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-50"
                  >
                    <CalendarClock className="h-4 w-4 text-zinc-400" />
                    <span>Schedules</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetSession}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-50"
                  >
                    <RotateCcw className="h-4 w-4 text-zinc-400" />
                    <span>Clear view</span>
                  </button>
                </div>

                <div className="border-t border-zinc-800 pt-1">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-red-400 transition hover:bg-red-500/10 hover:text-red-300"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area — Full width, centered max-w-[800px] */}
      {activeView === "create" ? (
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
          <CreateAgent
            embedded
            onCancel={() => setActiveView("home")}
            onSuccess={() => navigate("/agents")}
          />
        </main>
      ) : (
        <main className="mx-auto flex w-full max-w-[800px] flex-1 flex-col px-4 sm:px-6">
          {/* Messages or Empty State */}
          <div className="flex flex-1 flex-col">
            {messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                <img
                  src="/automate-ai-logo.svg"
                  alt="Automate AI"
                  className="h-12 w-12 object-contain"
                />
                <h1 className="mt-5 text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
                  What should I automate today?
                </h1>
                <p className="mt-2 text-sm text-zinc-400">
                  Give me an instruction and I&apos;ll get it done.
                </p>

                <div className="mt-8 grid w-full max-w-xl gap-2.5 sm:grid-cols-2">
                  {suggestionChips.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => sendPrompt(chip.prompt)}
                      disabled={isSending || Boolean(pendingApproval)}
                      className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-left text-[13px] font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-50 disabled:opacity-50"
                    >
                      <span className="text-base leading-none">{chip.emoji}</span>
                      <span className="leading-snug">{chip.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex-1 space-y-5 py-6">
                {messages.map((msg) => {
                  if (msg.role === "divider") {
                    return (
                      <div
                        key={msg.id}
                        className="animate-fade-in-up my-3 flex items-center gap-3"
                      >
                        <div className="h-px flex-1 bg-zinc-800" />
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-[11px] font-medium text-zinc-400">
                          <Bot className="h-3 w-3 text-zinc-500" />
                          <span>Switched to {msg.agentName}</span>
                        </span>
                        <div className="h-px flex-1 bg-zinc-800" />
                      </div>
                    );
                  }

                  if (msg.role === "action") {
                    return (
                      <div key={msg.id} className="flex justify-start pl-10">
                        <ActionCard action={msg.action} />
                      </div>
                    );
                  }

                  if (msg.role === "user") {
                    const parsed = parseAttachedImage(msg.content);
                    const imageObj =
                      msg.image ||
                      (parsed.imageUrl
                        ? { name: "Attached image", url: parsed.imageUrl }
                        : null);
                    const displayText = msg.image ? msg.content : parsed.text;

                    return (
                      <div
                        key={msg.id}
                        className="animate-fade-in-up flex justify-end"
                      >
                        <div className="max-w-[85%] overflow-hidden rounded-2xl rounded-br-md border border-zinc-700/70 bg-zinc-800 px-4 py-2.5 text-sm leading-relaxed text-zinc-50 shadow-xs sm:max-w-lg">
                          {imageObj && (
                            <img
                              src={imageObj.url}
                              alt={imageObj.name}
                              className="mb-2 max-h-60 w-full rounded-xl object-cover"
                            />
                          )}
                          {displayText && (
                            <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                              {displayText}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  }

                  if (!msg.content || !msg.content.trim()) {
                    return null;
                  }

                  return (
                    <div
                      key={msg.id}
                      className="animate-fade-in-up flex items-start gap-3"
                    >
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-1">
                        <img
                          src="/automate-ai-logo.svg"
                          alt="Automate AI"
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1 break-words pt-0.5 text-[14px] leading-relaxed text-zinc-200 [overflow-wrap:anywhere]">
                        {msg.agentName && (
                          <div className="mb-1 flex items-center gap-1.5">
                            <span className="inline-flex items-center rounded-md border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
                              {msg.agentName}
                            </span>
                          </div>
                        )}
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            h1: ({ children }) => (
                              <h1 className="mb-2.5 mt-4 text-lg font-semibold text-zinc-50 first:mt-0">
                                {children}
                              </h1>
                            ),
                            h2: ({ children }) => (
                              <h2 className="mb-2 mt-4 text-base font-semibold text-zinc-50 first:mt-0">
                                {children}
                              </h2>
                            ),
                            h3: ({ children }) => (
                              <h3 className="mb-1.5 mt-3 text-sm font-semibold text-zinc-50 first:mt-0">
                                {children}
                              </h3>
                            ),
                            p: ({ children }) => (
                              <p className="mb-2.5 last:mb-0">{children}</p>
                            ),
                            ul: ({ children }) => (
                              <ul className="mb-2.5 list-disc space-y-1 pl-5 last:mb-0">
                                {children}
                              </ul>
                            ),
                            ol: ({ children }) => (
                              <ol className="mb-2.5 list-decimal space-y-1 pl-5 last:mb-0">
                                {children}
                              </ol>
                            ),
                            li: ({ children }) => (
                              <li className="text-zinc-200">{children}</li>
                            ),
                            strong: ({ children }) => (
                              <strong className="font-semibold text-zinc-50">
                                {children}
                              </strong>
                            ),
                            hr: () => (
                              <hr className="my-4 border-zinc-800" />
                            ),
                            blockquote: ({ children }) => (
                              <blockquote className="my-3 border-l-2 border-zinc-700 pl-3 text-zinc-400">
                                {children}
                              </blockquote>
                            ),
                            code: ({ className, children }) =>
                              className ? (
                                <code className="block overflow-x-auto rounded-xl bg-zinc-900 p-3 text-xs text-zinc-100">
                                  {children}
                                </code>
                              ) : (
                                <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-[12px] text-zinc-100">
                                  {children}
                                </code>
                              ),
                            pre: ({ children }) => (
                              <pre className="my-3 overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900">
                                {children}
                              </pre>
                            ),
                            table: ({ children }) => (
                              <div className="my-3 overflow-x-auto rounded-xl border border-zinc-800">
                                <table className="w-full border-collapse text-left text-xs">
                                  {children}
                                </table>
                              </div>
                            ),
                            thead: ({ children }) => (
                              <thead className="bg-zinc-900 text-zinc-100">
                                {children}
                              </thead>
                            ),
                            th: ({ children }) => (
                              <th className="border-b border-zinc-800 px-3 py-2 font-semibold">
                                {children}
                              </th>
                            ),
                            td: ({ children }) => (
                              <td className="border-b border-zinc-800/70 px-3 py-2 text-zinc-300">
                                {children}
                              </td>
                            ),
                            a: ({ href, children }) => (
                              <a
                                href={href}
                                target="_blank"
                                rel="noreferrer"
                                className="font-medium text-zinc-100 underline decoration-zinc-500 underline-offset-2 hover:decoration-zinc-100"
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
                  );
                })}

                {/* Editable Approval Confirmation Card */}
                {pendingApproval && (
                  <ApprovalCard
                    pendingApproval={pendingApproval}
                    isSending={isSending}
                    onReject={() => handleApprovalDecision(false)}
                    onApprove={(editedActions, isModified) =>
                      handleApprovalDecision(true, editedActions, isModified)
                    }
                  />
                )}

                {/* Typing / Automating Indicator */}
                {(isSending || isUploadingImage) && (
                  <div className="animate-fade-in-up flex items-center gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-1">
                      <img
                        src="/automate-ai-logo.svg"
                        alt="Automate AI"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="inline-flex items-center gap-2 text-sm text-zinc-400">
                      <span>
                        {isUploadingImage ? "Uploading file" : "Automating"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="automating-dot h-1.5 w-1.5 rounded-full bg-zinc-400" />
                        <span className="automating-dot h-1.5 w-1.5 rounded-full bg-zinc-400" />
                        <span className="automating-dot h-1.5 w-1.5 rounded-full bg-zinc-400" />
                      </span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Sticky Bottom Composer */}
          <div className="sticky bottom-0 w-full bg-gradient-to-t from-zinc-950 via-zinc-950/95 to-transparent pb-5 pt-3">
            {/* Integration Status Guard */}
            {missingProviders.length > 0 && (
              <div className="mb-2.5 flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span>
                    <strong>{selectedAgent?.name}</strong> requires{" "}
                    <strong>
                      {missingProviders
                        .map((p) => (p === "google" ? "Google" : "Meta"))
                        .join(" & ")}
                    </strong>{" "}
                    to be connected.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/integrations")}
                  className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-black transition hover:bg-zinc-200"
                >
                  Connect
                </button>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 shadow-lg shadow-black/30 transition focus-within:border-zinc-600"
            >
              {attachedImage && (
                <div className="mb-2 inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs text-zinc-200">
                  <img
                    src={attachedImage.url}
                    alt={attachedImage.name}
                    className="h-5 w-5 rounded object-cover"
                  />
                  <span className="max-w-[200px] truncate">
                    {attachedImage.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAttachedImage(null)}
                    aria-label="Remove attached file"
                    className="text-zinc-400 hover:text-zinc-50"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="flex items-end gap-2">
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
                  aria-label="Attach image"
                  title="Attach image"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-50 disabled:opacity-40"
                >
                  <Paperclip className="h-4 w-4" />
                </button>

                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    pendingApproval
                      ? "Approve or reject the pending action to continue..."
                      : "Tell me what to automate..."
                  }
                  disabled={Boolean(pendingApproval)}
                  className="max-h-40 flex-1 resize-none bg-transparent py-2 text-sm text-zinc-50 placeholder:text-zinc-500 focus:outline-none disabled:opacity-50"
                />

                <button
                  type="submit"
                  disabled={
                    (!prompt.trim() && !attachedImage) ||
                    isSending ||
                    isUploadingImage ||
                    Boolean(pendingApproval)
                  }
                  aria-label="Send instruction"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>

              {/* Subtle Agent Selector Pill */}
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative" ref={agentMenuRef}>
                    <button
                      type="button"
                      onClick={() => setIsAgentMenuOpen((prev) => !prev)}
                      disabled={Boolean(pendingApproval)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-50 disabled:opacity-50"
                    >
                      <Bot className="h-3.5 w-3.5 text-zinc-400" />
                      <span>
                        {selectedAgent?.name || "No Agent / Auto"}
                      </span>
                      <ChevronDown className="h-3 w-3 text-zinc-500" />
                    </button>

                    {isAgentMenuOpen && (
                      <div className="animate-fade-in-up absolute bottom-full left-0 z-40 mb-2 w-60 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 p-1.5 shadow-2xl shadow-black/50">
                        <button
                          type="button"
                          onClick={() => handleSelectAgent(null)}
                          className={`mb-0.5 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                            !selectedAgent?._id
                              ? "bg-zinc-800 text-zinc-50"
                              : "text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100"
                          }`}
                        >
                          <img
                            src="/automate-ai-logo.svg"
                            alt=""
                            className="h-3.5 w-3.5 shrink-0 object-contain"
                          />
                          <span>No Agent / Auto</span>
                        </button>

                        <div className="my-1 h-px bg-zinc-800" />

                        {agentList.length > 0 ? (
                          <div className="max-h-48 space-y-0.5 overflow-y-auto">
                            {agentList.map((agent) => {
                              const isSelected =
                                selectedAgent?._id === agent._id;
                              return (
                                <button
                                  key={agent._id}
                                  type="button"
                                  onClick={() => handleSelectAgent(agent)}
                                  className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                                    isSelected
                                      ? "bg-zinc-800 text-zinc-50"
                                      : "text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100"
                                  }`}
                                >
                                  <Bot className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                                  <span className="truncate">{agent.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="px-3 py-2 text-xs text-zinc-500">
                            No agents created yet
                          </p>
                        )}

                        <div className="my-1 h-px bg-zinc-800" />

                        <button
                          type="button"
                          onClick={() => {
                            setIsAgentMenuOpen(false);
                            setActiveView("create");
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Create New Agent</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Selected agent tool badges */}
                  {selectedAgent?._id &&
                    (Array.isArray(selectedAgent.tools) &&
                    selectedAgent.tools.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1">
                        {selectedAgent.tools.slice(0, 3).map((tool) => (
                          <span
                            key={tool}
                            className="rounded-md border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400"
                          >
                            {tool.replaceAll("_", " ")}
                          </span>
                        ))}
                        {selectedAgent.tools.length > 3 && (
                          <span className="rounded-md border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500">
                            +{selectedAgent.tools.length - 3}
                          </span>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigate(`/edit-agent/${selectedAgent._id}`)}
                        className="rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300 hover:bg-amber-500/20"
                      >
                        No tools selected
                      </button>
                    ))}

                  {agentLoadError && (
                    <span className="text-[11px] text-red-400">
                      {agentLoadError}
                    </span>
                  )}
                </div>

                <span className="text-[11px] text-zinc-400">
                  Enter to send · Shift+Enter for new line
                </span>
              </div>
            </form>
          </div>
        </main>
      )}

      {/* Right-Side Activity Drawer (MongoDB-backed) */}
      <ActivityDrawer
        isOpen={isActivityOpen}
        onClose={() => setIsActivityOpen(false)}
        onCountChange={setActivityCount}
      />
    </div>
  );
};

export default Home;
