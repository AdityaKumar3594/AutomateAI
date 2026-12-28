import { Calculator, Calendar, Mail, Search, ShieldCheck, Bot, History, Zap, Image as ImageIcon, Clock, Lock } from "lucide-react";
import { FaInstagram } from "react-icons/fa";

export const TOOLS = {
  gmail: {
    name: "Gmail",
    icon: Mail,
    access: "Read · Send with approval",
    color: "#f28b82",
    desc: "Read your inbox, summarise threads, and draft or send mail on your instruction.",
    command: "Send an email to my team lead saying today’s report is ready for review",
    outcome: "Draft prepared → you approve → email sent and saved in Sent.",
    gate: "Approval required",
  },
  calendar: {
    name: "Google Calendar",
    icon: Calendar,
    access: "Read · Create with approval",
    color: "#8ab4f8",
    desc: "Check your schedule and create events or reminders — like a nudge before a coding contest.",
    command: "Remind me 1 hour before the next Codeforces round",
    outcome: "Contest found on the web → reminder event prepared → you approve → it lands on your calendar.",
    gate: "Approval required",
  },
  instagram: {
    name: "Instagram",
    icon: FaInstagram,
    access: "Publish with approval",
    color: "#f2a6c0",
    desc: "Publish images with a caption you review first. Nothing posts without your tap.",
    command: "Publish my latest product photo with a caption about the new launch",
    outcome: "Image + caption prepared → you review the exact post → it goes live.",
    gate: "Approval required",
  },
  search: {
    name: "Web Search",
    icon: Search,
    access: "Read only",
    color: "#fdd663",
    desc: "Look things up on the web — contest timings, prices, news — and bring back the answer.",
    command: "When is the next Codeforces round?",
    outcome: "Runs instantly. Read-only work never changes anything of yours.",
    gate: "Runs instantly",
  },
  calculator: {
    name: "Calculator",
    icon: Calculator,
    access: "Read only",
    color: "#81c995",
    desc: "Exact arithmetic for budgets, splits, and conversions. No guessing at numbers.",
    command: "Split ₹4,850 between 5 people with a 10% tip",
    outcome: "Exact answer, calculated — not guessed by a language model.",
    gate: "Runs instantly",
  },
};

export const TOOL_IDS = Object.keys(TOOLS);

export const STORY_STEPS = [
  {
    title: "Understand",
    body: "You speak plainly. “Remind me before the next Codeforces round.” No forms, no workflow builder, no syntax to learn.",
    meta: "INSTRUCTION RECEIVED",
  },
  {
    title: "Choose allowed tools",
    body: "The agent reaches only for tools you gave it. Contest Reminder holds Search and Calendar — your inbox is not even in the room.",
    meta: "SEARCH → CALENDAR",
  },
  {
    title: "The approval gate",
    body: "Anything that writes — sends, schedules, publishes — stops here. You see the exact action before it exists in the real world.",
    meta: "WAITING FOR YOU",
  },
  {
    title: "Execute",
    body: "One tap and the event is created, the email sent, the post published — in your real connected apps, not a simulation of them.",
    meta: "ACTION EXECUTED",
  },
  {
    title: "Activity",
    body: "Every executed and rejected action is logged. You can always answer “what did my agent do?” in one glance.",
    meta: "LOGGED TO HISTORY",
  },
];

export const FEATURES = [
  {
    icon: Bot,
    title: "Strict tool selection",
    body: "Create an agent per job and choose exactly which tools it may hold. Ask for anything else and it is blocked — not tempted, not persuaded. Blocked.",
  },
  {
    icon: ShieldCheck,
    title: "Human approval first",
    body: "Sending mail, creating events, publishing posts: every write action pauses at the gate with the full draft in front of you.",
  },
  {
    icon: History,
    title: "Memory that sticks",
    body: "Conversations are stateful, so “move that meeting to twelve” works in context — the agent remembers what “that” was.",
  },
  {
    icon: Zap,
    title: "Real-time streaming",
    body: "Watch the agent think and act step by step as it happens. No spinner, no surprise result you cannot trace.",
  },
  {
    icon: ImageIcon,
    title: "Image uploads",
    body: "Drop in a photo and have your agent publish it on Instagram with a caption you review before it goes live.",
  },
  {
    icon: Clock,
    title: "Full activity history",
    body: "Approved, rejected, executed — the whole record, kept. Accountability is a feature, not an afterthought.",
  },
];

export const USE_CASES = [
  {
    who: "Students",
    headline: "Never miss a round again.",
    body: "The agent searches for upcoming contests, works out an hour before start, and puts the reminder on your calendar — after your tap.",
    prompt: "Check upcoming coding contests and add a reminder 1 hour before the next Codeforces round",
    result: "Reminder added · Tomorrow 7:05 PM",
  },
  {
    who: "Creators",
    headline: "Post without opening five apps.",
    body: "Upload the photo, say the word. The agent writes the caption and holds the post at the gate until you approve the exact thing.",
    prompt: "Publish my latest product photo on Instagram with a caption about the new launch",
    result: "Post published · Instagram",
  },
  {
    who: "Professionals",
    headline: "Inbox and calendar, one sentence.",
    body: "Reports sent, meetings scheduled, clashes checked first. The busywork between your apps simply stops being yours.",
    prompt: "Send an email to my team lead saying today’s report is ready for review",
    result: "Email sent · Gmail",
  },
];

export const SAFETY_ITEMS = [
  {
    icon: ShieldCheck,
    title: "Approval before writes",
    body: "No email sends, no event is created, and no post publishes until you approve the exact action.",
  },
  {
    icon: Bot,
    title: "Least-privilege tools",
    body: "Each agent only holds the tools you selected. Ask it for anything else and it is blocked, not tempted.",
  },
  {
    icon: Lock,
    title: "Encrypted tokens",
    body: "OAuth tokens for your connected apps are stored encrypted, and every action is logged in your history.",
  },
];

export const FAQS = [
  [
    "Is Automate AI just another chatbot?",
    "No. A chatbot only talks. Automate AI agents act: they read your Gmail, create calendar events, and publish Instagram posts through your connected apps — after you approve anything that changes something.",
  ],
  [
    "What exactly needs my approval?",
    "Every write action: sending an email, creating a calendar event, and publishing an Instagram post. Read-only work like web search, checking your inbox, or calculating runs straight away.",
  ],
  [
    "Can I limit what an agent is allowed to do?",
    "Yes — that is the point of custom agents. You pick exactly which tools each agent may use. An agent without Gmail access simply cannot touch your email, even if asked.",
  ],
  [
    "How are my connected accounts protected?",
    "OAuth tokens for your connected apps are stored encrypted, and agents only ever get the tools you selected for them. Approval plus least-privilege access means nothing happens behind your back.",
  ],
  [
    "Does it remember our conversation?",
    "Yes. Conversations are stateful, so follow-ups like “move that meeting to 12” work in context. Responses stream in real time, and every action lands in your activity history.",
  ],
  [
    "Can I send images to my agent?",
    "Yes — upload an image and ask your agent to publish it on Instagram or use it in a task. Publishing still waits for your approval.",
  ],
];

export const NAV_LINKS = [
  ["The machine", "#machine"],
  ["Tools", "#tools"],
  ["Features", "#features"],
  ["Safety", "#safety"],
  ["FAQ", "#faq"],
];
