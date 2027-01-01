import { AIMessage } from "@langchain/core/messages";

const EDITABLE_FIELDS_BY_TOOL = {
  send_email: new Set(["to", "subject", "body", "cc", "bcc"]),
  create_calendar_event: new Set([
    "summary",
    "description",
    "start",
    "end",
    "startTime",
    "endTime",
    "location",
    "attendees",
  ]),
  publish_instagram_image: new Set(["caption", "imageUrl", "image_url"]),
};

export const sanitizeEditedActionArgs = (toolName, originalArgs = {}, editedArgs = {}) => {
  const allowedFields = EDITABLE_FIELDS_BY_TOOL[toolName];
  if (!allowedFields || !editedArgs || typeof editedArgs !== "object" || Array.isArray(editedArgs)) {
    return originalArgs;
  }

  const nextArgs = { ...(originalArgs && typeof originalArgs === "object" ? originalArgs : {}) };
  for (const [key, value] of Object.entries(editedArgs)) {
    if (!allowedFields.has(key)) continue;
    if (typeof value === "string" || Array.isArray(value)) {
      nextArgs[key] = value;
    }
  }
  return nextArgs;
};

export const applyEditedActionsToMessage = (
  lastMessage,
  editedActions,
  allowedToolNames,
) => {
  if (!lastMessage || !Array.isArray(editedActions) || editedActions.length === 0) {
    return null;
  }

  const toolCalls = Array.isArray(lastMessage.tool_calls) ? lastMessage.tool_calls : [];
  if (toolCalls.length === 0) return null;

  let changed = false;
  const updatedToolCalls = toolCalls.map((toolCall) => {
    if (!allowedToolNames.has(toolCall.name)) return toolCall;

    const editMatch = editedActions.find(
      (item) =>
        (item?.id && toolCall.id && item.id === toolCall.id) ||
        (!item?.id && item?.name === toolCall.name),
    );
    if (!editMatch?.args) return toolCall;

    const sanitizedArgs = sanitizeEditedActionArgs(
      toolCall.name,
      toolCall.args,
      editMatch.args,
    );

    if (JSON.stringify(sanitizedArgs) !== JSON.stringify(toolCall.args)) {
      changed = true;
      return {
        ...toolCall,
        args: sanitizedArgs,
      };
    }

    return toolCall;
  });

  if (!changed) return null;

  return new AIMessage({
    id: lastMessage.id,
    content: lastMessage.content ?? "",
    tool_calls: updatedToolCalls,
    additional_kwargs: lastMessage.additional_kwargs || {},
    response_metadata: lastMessage.response_metadata || {},
  });
};
