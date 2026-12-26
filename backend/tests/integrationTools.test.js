import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import { google } from "googleapis";
import { encrypt } from "../config/encrypt-decrypt.js";
import { Integration } from "../models/integration.model.js";
import {
  createCalculatorTool,
  createIntegrationTools,
} from "../utils/integrationTools.js";

const TEST_KEY = crypto.randomBytes(32).toString("hex");

const mockFindOne = (doc) => {
  const original = Integration.findOne;
  Integration.findOne = () => ({
    select: async () => doc,
  });
  return () => {
    Integration.findOne = original;
  };
};

test("calculator tool evaluates expression and returns JSON result", async () => {
  const tool = createCalculatorTool();
  const output = JSON.parse(await tool.invoke({ expression: "(12 + 8) * 2.5" }));
  assert.equal(output.result, 50);

  const errOutput = await tool.invoke({ expression: "5 / 0" });
  assert.match(errOutput, /Division by zero/);
});

test("read_emails returns formatted Gmail messages when Google is connected", async () => {
  const prevKey = process.env.ENCRYPTION_KEY;
  process.env.ENCRYPTION_KEY = TEST_KEY;
  const restoreFind = mockFindOne({
    tokens: { accessToken: encrypt("mock-google-token") },
    lastUsedAt: null,
    save: async () => {},
  });
  const origGmail = google.gmail;
  google.gmail = () => ({
    users: {
      messages: {
        list: async () => ({ data: { messages: [{ id: "m1" }] } }),
        get: async () => ({
          data: {
            snippet: "Hello from test",
            payload: {
              headers: [
                { name: "Subject", value: "Test Email" },
                { name: "From", value: "alice@example.com" },
                { name: "Date", value: "Fri, 25 Dec 2026 10:00:00 +0530" },
              ],
            },
          },
        }),
      },
    },
  });

  try {
    const tools = createIntegrationTools("user-1");
    const readEmails = tools.find((t) => t.name === "read_emails");
    const parsed = JSON.parse(await readEmails.invoke({ maxResults: 1 }));
    assert.equal(parsed.emails.length, 1);
    assert.equal(parsed.emails[0].subject, "Test Email");
    assert.equal(parsed.emails[0].from, "alice@example.com");
  } finally {
    google.gmail = origGmail;
    restoreFind();
    process.env.ENCRYPTION_KEY = prevKey;
  }
});

test("get_events_schedule returns formatted Google Calendar events", async () => {
  const prevKey = process.env.ENCRYPTION_KEY;
  process.env.ENCRYPTION_KEY = TEST_KEY;
  const restoreFind = mockFindOne({
    tokens: { accessToken: encrypt("mock-google-token") },
    lastUsedAt: null,
    save: async () => {},
  });
  const origCalendar = google.calendar;
  google.calendar = () => ({
    events: {
      list: async () => ({
        data: {
          items: [
            {
              id: "ev1",
              summary: "Standup",
              start: { dateTime: "2026-12-26T10:00:00+05:30" },
              end: { dateTime: "2026-12-26T10:30:00+05:30" },
            },
          ],
        },
      }),
    },
  });

  try {
    const tools = createIntegrationTools("user-1");
    const getSchedule = tools.find((t) => t.name === "get_events_schedule");
    const parsed = JSON.parse(await getSchedule.invoke({ maxResults: 5 }));
    assert.equal(parsed.events.length, 1);
    assert.equal(parsed.events[0].summary, "Standup");
  } finally {
    google.calendar = origCalendar;
    restoreFind();
    process.env.ENCRYPTION_KEY = prevKey;
  }
});

test("publish_instagram_image calls Meta Graph API container, publish, and permalink endpoints", async () => {
  const prevKey = process.env.ENCRYPTION_KEY;
  process.env.ENCRYPTION_KEY = TEST_KEY;
  const restoreFind = mockFindOne({
    providerAccountId: "ig-123",
    metadata: { instagramBusinessAccountId: "ig-123" },
    account: { username: "automateai_test" },
    tokens: { accessToken: encrypt("mock-meta-token") },
    lastUsedAt: null,
    save: async () => {},
  });
  const origFetch = globalThis.fetch;
  const calledUrls = [];
  globalThis.fetch = async (url) => {
    const str = String(url);
    calledUrls.push(str);
    if (str.includes("/media_publish?")) {
      return { ok: true, json: async () => ({ id: "post-999" }) };
    }
    if (str.includes("/post-999?")) {
      return {
        ok: true,
        json: async () => ({
          id: "post-999",
          permalink: "https://www.instagram.com/p/ABC123/",
        }),
      };
    }
    return { ok: true, json: async () => ({ id: "container-456" }) };
  };

  try {
    const tools = createIntegrationTools("user-1");
    const igTool = tools.find((t) => t.name === "publish_instagram_image");
    const parsed = JSON.parse(
      await igTool.invoke({
        imageUrl: "https://example.com/photo.jpg",
        caption: "Hello IG",
      }),
    );
    assert.equal(parsed.success, true);
    assert.equal(parsed.mediaId, "post-999");
    assert.equal(parsed.permalink, "https://www.instagram.com/p/ABC123/");
    assert.equal(parsed.username, "automateai_test");
    assert.equal(calledUrls.length, 3);
    assert.ok(calledUrls[0].includes("/ig-123/media?"));
    assert.ok(calledUrls[1].includes("/ig-123/media_publish?"));
    assert.ok(calledUrls[2].includes("/post-999?"));
  } finally {
    globalThis.fetch = origFetch;
    restoreFind();
    process.env.ENCRYPTION_KEY = prevKey;
  }
});

test("publish_instagram_image reports expired tokens and marks connection expired", async () => {
  const prevKey = process.env.ENCRYPTION_KEY;
  process.env.ENCRYPTION_KEY = TEST_KEY;
  const doc = {
    providerAccountId: "ig-123",
    metadata: { instagramBusinessAccountId: "ig-123" },
    status: "connected",
    tokens: {
      accessToken: encrypt("mock-meta-token"),
      expiresAt: new Date(Date.now() - 60_000),
    },
    save: async () => {},
  };
  const restoreFind = mockFindOne(doc);

  try {
    const tools = createIntegrationTools("user-1");
    const igTool = tools.find((t) => t.name === "publish_instagram_image");
    const result = await igTool.invoke({
      imageUrl: "https://example.com/photo.jpg",
    });
    assert.match(result, /expired/i);
    assert.equal(doc.status, "expired");
  } finally {
    restoreFind();
    process.env.ENCRYPTION_KEY = prevKey;
  }
});

test("integration tools return clear error message when provider is disconnected", async () => {
  const restoreFind = mockFindOne(null);
  try {
    const tools = createIntegrationTools("user-1");
    const readEmails = tools.find((t) => t.name === "read_emails");
    const result = await readEmails.invoke({});
    assert.match(result, /Google account is not connected/);

    const igTool = tools.find((t) => t.name === "publish_instagram_image");
    const igResult = await igTool.invoke({
      imageUrl: "https://example.com/photo.jpg",
    });
    assert.match(igResult, /Meta \/ Instagram account is not connected/);
  } finally {
    restoreFind();
  }
});
