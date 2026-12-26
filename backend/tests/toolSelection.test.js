import assert from "node:assert/strict";
import test from "node:test";
import {
  filterToolsForAgent,
  getRequiredProviders,
  normalizeToolName,
} from "../utils/toolSelection.js";

test("normalizes UI labels and legacy aliases to canonical tool names", () => {
  assert.equal(normalizeToolName("Calculator"), "calculator");
  assert.equal(normalizeToolName("Web Search"), "web_search");
  assert.equal(normalizeToolName("Read Emails"), "read_emails");
  assert.equal(normalizeToolName("Send Emails"), "send_email");
  assert.equal(normalizeToolName("send_emails"), "send_email");
  assert.equal(normalizeToolName("Read Calendar"), "get_events_schedule");
  assert.equal(normalizeToolName("Create Calendar Events"), "create_calendar_event");
  assert.equal(normalizeToolName("Publish Instagram Image"), "publish_instagram_image");
});

test("filters tools strictly to agent-configured list", () => {
  const allTools = [
    { name: "calculator" },
    { name: "web_search" },
    { name: "read_emails" },
    { name: "send_email" },
    { name: "get_events_schedule" },
    { name: "create_calendar_event" },
    { name: "publish_instagram_image" },
  ];

  const filtered = filterToolsForAgent(allTools, ["Calculator", "Send Emails"]);
  assert.deepEqual(
    filtered.map((t) => t.name),
    ["calculator", "send_email"],
  );
});

test("returns all tools when agent tool list is empty", () => {
  const allTools = [{ name: "calculator" }, { name: "web_search" }];
  assert.equal(filterToolsForAgent(allTools, []).length, 2);
  assert.equal(filterToolsForAgent(allTools, undefined).length, 2);
});

test("identifies required OAuth providers for selected tools", () => {
  assert.deepEqual(getRequiredProviders(["Calculator", "Web Search"]), []);
  assert.deepEqual(getRequiredProviders(["Read Emails", "Read Calendar"]), ["google"]);
  assert.deepEqual(getRequiredProviders(["Publish Instagram Image"]), ["meta"]);
  assert.deepEqual(
    getRequiredProviders(["Send Emails", "Publish Instagram Image"]),
    ["google", "meta"],
  );
});
