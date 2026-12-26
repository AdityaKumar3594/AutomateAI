export const TOOL_NAME_ALIASES = {
  calculator: "calculator",
  math: "calculator",
  "web search": "web_search",
  web_search: "web_search",
  search: "web_search",
  "read emails": "read_emails",
  read_emails: "read_emails",
  "send emails": "send_email",
  "send email": "send_email",
  send_emails: "send_email",
  send_email: "send_email",
  "read calendar": "get_events_schedule",
  "calendar events": "get_events_schedule",
  "get events schedule": "get_events_schedule",
  get_events_schedule: "get_events_schedule",
  "create calendar event": "create_calendar_event",
  "create calendar events": "create_calendar_event",
  create_calendar_event: "create_calendar_event",
  "publish instagram image": "publish_instagram_image",
  "instagram publish": "publish_instagram_image",
  instagram: "publish_instagram_image",
  publish_instagram_image: "publish_instagram_image",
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
  const cleaned = name.trim().toLowerCase().replace(/\s+/g, " ");
  if (!cleaned) return "";
  return TOOL_NAME_ALIASES[cleaned] || cleaned;
}

export function filterToolsForAgent(availableTools = [], agentToolNames = []) {
  if (!Array.isArray(agentToolNames) || agentToolNames.length === 0) {
    return availableTools;
  }

  const allowedSet = new Set(
    agentToolNames.map(normalizeToolName).filter(Boolean),
  );

  if (allowedSet.size === 0) {
    return availableTools;
  }

  return availableTools.filter((tool) => allowedSet.has(tool.name));
}

export function getRequiredProviders(agentToolNames = []) {
  if (!Array.isArray(agentToolNames) || agentToolNames.length === 0) {
    return [];
  }

  const providers = new Set();
  for (const rawName of agentToolNames) {
    const canonical = normalizeToolName(rawName);
    const provider = TOOL_PROVIDER_MAP[canonical];
    if (provider) {
      providers.add(provider);
    }
  }

  return [...providers];
}
