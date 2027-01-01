import test from "node:test";
import assert from "node:assert/strict";
import { AIMessage } from "@langchain/core/messages";
import {
  applyEditedActionsToMessage,
  sanitizeEditedActionArgs,
} from "../utils/approvalActions.js";

test("sanitizeEditedActionArgs allows only safe fields for send_email", () => {
  const original = { to: "a@example.com", subject: "Old", body: "Hello" };
  const edited = {
    to: "b@example.com",
    subject: "Updated",
    body: "Hi there",
    evilProp: "drop table",
  };

  const result = sanitizeEditedActionArgs("send_email", original, edited);
  assert.deepEqual(result, {
    to: "b@example.com",
    subject: "Updated",
    body: "Hi there",
  });
});

test("applyEditedActionsToMessage updates matching approval tool call and preserves id", () => {
  const message = new AIMessage({
    id: "msg-123",
    content: "",
    tool_calls: [
      {
        id: "tc-1",
        name: "send_email",
        args: { to: "boss@company.com", subject: "Draft", body: "Original body" },
      },
      {
        id: "tc-2",
        name: "calculator",
        args: { expression: "2+2" },
      },
    ],
  });

  const allowed = new Set(["send_email", "create_calendar_event", "publish_instagram_image"]);
  const updated = applyEditedActionsToMessage(
    message,
    [
      {
        id: "tc-1",
        name: "send_email",
        args: { to: "boss@company.com", subject: "Final Subject", body: "Edited body" },
      },
      {
        id: "tc-2",
        name: "calculator",
        args: { expression: "999" },
      },
    ],
    allowed,
  );

  assert.ok(updated);
  assert.equal(updated.id, "msg-123");
  assert.equal(updated.tool_calls[0].args.subject, "Final Subject");
  assert.equal(updated.tool_calls[0].args.body, "Edited body");
  assert.equal(updated.tool_calls[1].args.expression, "2+2");
});

test("applyEditedActionsToMessage returns null when no edits change args", () => {
  const message = new AIMessage({
    id: "msg-123",
    content: "",
    tool_calls: [
      {
        id: "tc-1",
        name: "publish_instagram_image",
        args: { caption: "Same caption", imageUrl: "https://example.com/a.jpg" },
      },
    ],
  });

  const allowed = new Set(["publish_instagram_image"]);
  const updated = applyEditedActionsToMessage(
    message,
    [
      {
        id: "tc-1",
        name: "publish_instagram_image",
        args: { caption: "Same caption", imageUrl: "https://example.com/a.jpg" },
      },
    ],
    allowed,
  );

  assert.equal(updated, null);
});
