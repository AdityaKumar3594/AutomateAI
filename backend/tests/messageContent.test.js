import assert from "node:assert/strict";
import test from "node:test";
import {
  limitMessageContent,
  MAX_CHAR,
} from "../utils/messageContent.js";

test("leaves short and exactly-limit strings unchanged", () => {
  const shortMessage = "a".repeat(100);
  const exactMessage = "b".repeat(MAX_CHAR);

  assert.equal(limitMessageContent(shortMessage), shortMessage);
  assert.equal(limitMessageContent(exactMessage), exactMessage);
});

test("truncates strings longer than the limit and appends the indicator", () => {
  const message = "c".repeat(5000);

  assert.equal(
    limitMessageContent(message),
    `${message.slice(0, MAX_CHAR)}... [Content truncated]`,
  );
});

test("leaves non-string values unchanged", () => {
  const object = { text: "unchanged" };
  const array = ["unchanged"];

  for (const value of [42, object, array, null, undefined]) {
    assert.equal(limitMessageContent(value), value);
  }
});
