export const MAX_CHAR = 4000;

export function limitMessageContent(msg) {
  if (typeof msg !== "string" || msg.length <= MAX_CHAR) {
    return msg;
  }

  return `${msg.slice(0, MAX_CHAR)}... [Content truncated]`;
}

export function limitMessagesContent(messages) {
  return messages.map((message) => {
    if (
      !message ||
      typeof message !== "object" ||
      typeof message.content !== "string"
    ) {
      return message;
    }

    return Object.assign(
      Object.create(Object.getPrototypeOf(message)),
      message,
      { content: limitMessageContent(message.content) },
    );
  });
}
