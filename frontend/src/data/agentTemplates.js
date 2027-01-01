export const AGENT_TEMPLATES = [
  {
    id: "email-assistant",
    emoji: "📧",
    name: "Email Assistant",
    summary: "Read, summarize, and send Gmail messages with approval.",
    instructions:
      "Help manage my Gmail inbox concisely. Summarize unread emails and draft or send replies when asked.",
    knowledgeBase:
      "You are my personal Email Assistant. Keep replies polite, concise, and clear. Summarize long threads into bullet points with action items. Always use the approval flow before sending any email.",
    tools: ["read_emails", "send_email"],
  },
  {
    id: "instagram-creator",
    emoji: "📸",
    name: "Instagram Creator",
    summary: "Write captions, research trends, and publish posts.",
    instructions:
      "Help me plan and publish engaging Instagram posts with concise captions and relevant context.",
    knowledgeBase:
      "You are my Instagram Content Assistant. When an image is uploaded, analyze it first and suggest a crisp, authentic caption. Never publish unless I explicitly ask to post it.",
    tools: ["publish_instagram_image", "web_search"],
  },
  {
    id: "meeting-scheduler",
    emoji: "📅",
    name: "Meeting Scheduler",
    summary: "Check availability and schedule Google Calendar events.",
    instructions:
      "Manage my Google Calendar schedule, check upcoming events, and create meetings with approval.",
    knowledgeBase:
      "You are my Scheduling Assistant working in Asia/Kolkata timezone. Check existing events to avoid conflicts when possible, default meeting duration to 30 minutes, and keep event titles clear.",
    tools: ["get_events_schedule", "create_calendar_event"],
  },
  {
    id: "study-helper",
    emoji: "🧠",
    name: "Study & Research Helper",
    summary: "Search the web and solve math problems accurately.",
    instructions:
      "Explain concepts simply, research current information online, and solve calculations step by step.",
    knowledgeBase:
      "You are a focused Study and Research Assistant. Use the calculator tool for numeric computations and web search for up-to-date facts. Keep explanations structured and easy to revise.",
    tools: ["web_search", "calculator"],
  },
];

export const DEFAULT_SUGGESTIONS = [
  {
    emoji: "⏰",
    label: "Remind me at 10 PM about my exam",
    prompt: "Remind me at 10 PM about my exam",
  },
  {
    emoji: "📅",
    label: "Schedule a meeting tomorrow at 11 AM",
    prompt: "Schedule a meeting tomorrow at 11 AM",
  },
  {
    emoji: "📧",
    label: "Send an email to my manager",
    prompt: "Send an email to my manager",
  },
  {
    emoji: "🔎",
    label: "Research the latest AI news today",
    prompt: "Research the latest AI news today",
  },
];

const TOOL_SUGGESTIONS = {
  read_emails: {
    emoji: "📬",
    label: "Summarize my latest unread emails",
    prompt: "Summarize my latest unread emails",
  },
  send_email: {
    emoji: "📧",
    label: "Draft and send a follow-up email",
    prompt: "Send a follow-up email to my manager about today's progress",
  },
  get_events_schedule: {
    emoji: "🗓️",
    label: "What's on my calendar today?",
    prompt: "Check my calendar events for today",
  },
  create_calendar_event: {
    emoji: "📅",
    label: "Schedule a 30-min meeting tomorrow at 11 AM",
    prompt: "Schedule a 30-minute meeting tomorrow at 11 AM",
  },
  publish_instagram_image: {
    emoji: "📸",
    label: "Write a caption for my uploaded image",
    prompt: "Write a short, engaging Instagram caption for my image",
  },
  web_search: {
    emoji: "🔎",
    label: "Search the latest updates on AI agents",
    prompt: "Search the web for the latest updates on AI agents",
  },
  calculator: {
    emoji: "🧮",
    label: "Calculate 18% GST on ₹24,500",
    prompt: "Calculate 18% GST on 24500 and the total amount",
  },
};

export const getSuggestionsForAgent = (agent) => {
  if (!agent?._id || !Array.isArray(agent.tools) || agent.tools.length === 0) {
    return DEFAULT_SUGGESTIONS;
  }

  const chips = [];
  const seenLabels = new Set();

  for (const rawTool of agent.tools) {
    const key = String(rawTool || "")
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_");
    const chip = TOOL_SUGGESTIONS[key];
    if (chip && !seenLabels.has(chip.label)) {
      seenLabels.add(chip.label);
      chips.push(chip);
    }
  }

  if (chips.length === 0) return DEFAULT_SUGGESTIONS;

  for (const fallback of DEFAULT_SUGGESTIONS) {
    if (chips.length >= 4) break;
    if (!seenLabels.has(fallback.label)) {
      seenLabels.add(fallback.label);
      chips.push(fallback);
    }
  }

  return chips.slice(0, 4);
};
