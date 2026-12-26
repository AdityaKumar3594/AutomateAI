export const ALLOWED_TOOLS = [
  "calculator",
  "web_search",
  "read_emails",
  "send_email",
  "get_events_schedule",
  "create_calendar_event",
  "publish_instagram_image",
];

const ALLOWED_TOOL_SET = new Set(ALLOWED_TOOLS);

export const TOOL_NAME_ALIASES = {
  calculator: "calculator",
  math: "calculator",
  calc: "calculator",
  "web search": "web_search",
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
  "post instagram": "publish_instagram_image",
};

export const TOOL_PROVIDER_MAP = {
  read_emails: "google",
  send_email: "google",
  get_events_schedule: "google",
  create_calendar_event: "google",
  publish_instagram_image: "meta",
};

export function normalizeToolName(name) {
  if (typeof name !== "string") return "";
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
  if (!cleaned) return "";
  const aliased = TOOL_NAME_ALIASES[cleaned];
  if (aliased) return aliased;
  const underscore = cleaned.replace(/\s+/g, "_");
  return ALLOWED_TOOL_SET.has(underscore) ? underscore : "";
}

export function getCanonicalToolNames(rawToolNames = []) {
  if (!Array.isArray(rawToolNames)) return [];
  const seen = new Set();
  const result = [];
  for (const raw of rawToolNames) {
    const canonical = normalizeToolName(raw);
    if (canonical && ALLOWED_TOOL_SET.has(canonical) && !seen.has(canonical)) {
      seen.add(canonical);
      result.push(canonical);
    }
  }
  return result;
}

export function filterToolsForAgent(availableTools = [], agentToolNames = []) {
  if (!Array.isArray(availableTools) || availableTools.length === 0) {
    return [];
  }
  const canonicalNames = getCanonicalToolNames(agentToolNames);
  if (canonicalNames.length === 0) {
    return [];
  }

  const allowedSet = new Set(canonicalNames);
  return availableTools.filter((tool) => allowedSet.has(tool.name));
}

export function getRequiredProviders(agentToolNames = []) {
  const canonicalNames = getCanonicalToolNames(agentToolNames);
  if (canonicalNames.length === 0) {
    return [];
  }

  const providers = new Set();
  for (const canonical of canonicalNames) {
    const provider = TOOL_PROVIDER_MAP[canonical];
    if (provider) {
      providers.add(provider);
    }
  }

  return [...providers];
}
