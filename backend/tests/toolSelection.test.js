import assert from "node:assert/strict";
import test from "node:test";
import {
  filterToolsForAgent,
  getCanonicalToolNames,
  getRequiredProviders,
  normalizeToolName,
} from "../utils/toolSelection.js";

const ALL_TOOLS = [
  { name: "calculator" },
  { name: "web_search" },
  { name: "read_emails" },
  { name: "send_email" },
  { name: "get_events_schedule" },
  { name: "create_calendar_event" },
  { name: "publish_instagram_image" },
];

test("normalizes UI labels, underscores, hyphens, and aliases to canonical names", () => {
  assert.equal(normalizeToolName("Calculator"), "calculator");
  assert.equal(normalizeToolName("Web Search"), "web_search");
  assert.equal(normalizeToolName("Read Emails"), "read_emails");
  assert.equal(normalizeToolName("read-email"), "read_emails");
  assert.equal(normalizeToolName("read_email"), "read_emails");
  assert.equal(normalizeToolName("gmail"), "read_emails");
  assert.equal(normalizeToolName("Send Emails"), "send_email");
  assert.equal(normalizeToolName("send-email"), "send_email");
  assert.equal(normalizeToolName("calendar"), "get_events_schedule");
  assert.equal(normalizeToolName("Read Calendar"), "get_events_schedule");
  assert.equal(normalizeToolName("Create Calendar Events"), "create_calendar_event");
  assert.equal(normalizeToolName("instagram"), "publish_instagram_image");
  assert.equal(normalizeToolName("Publish Instagram Image"), "publish_instagram_image");
  assert.equal(normalizeToolName("nonexistent_tool"), "");
});

test("empty, missing, or invalid tool selection returns [] (strict filtering)", () => {
  assert.deepEqual(filterToolsForAgent(ALL_TOOLS, []), []);
  assert.deepEqual(filterToolsForAgent(ALL_TOOLS, undefined), []);
  assert.deepEqual(filterToolsForAgent(ALL_TOOLS, null), []);
  assert.deepEqual(filterToolsForAgent(ALL_TOOLS, ["unknown_tool"]), []);
});

test("['send email'] returns only send_email tool", () => {
  const filtered = filterToolsForAgent(ALL_TOOLS, ["send email"]);
  assert.deepEqual(
    filtered.map((t) => t.name),
    ["send_email"],
  );
});

test("['instagram'] returns only publish_instagram_image tool", () => {
  const filtered = filterToolsForAgent(ALL_TOOLS, ["instagram"]);
  assert.deepEqual(
    filtered.map((t) => t.name),
    ["publish_instagram_image"],
  );
});

test("deduplicates aliases into single canonical tool names", () => {
  const canonical = getCanonicalToolNames([
    "send email",
    "Send Emails",
    "send_email",
    "send-email",
    "unknown_xyz",
    "Read Email",
    "gmail",
  ]);
  assert.deepEqual(canonical, ["send_email", "read_emails"]);
});

test("identifies required OAuth providers for selected tools", () => {
  assert.deepEqual(getRequiredProviders(["Calculator", "Web Search"]), []);
  assert.deepEqual(getRequiredProviders(["Read Emails", "Read Calendar"]), ["google"]);
  assert.deepEqual(getRequiredProviders(["instagram"]), ["meta"]);
  assert.deepEqual(
    getRequiredProviders(["Send Emails", "Publish Instagram Image"]),
    ["google", "meta"],
  );
});
