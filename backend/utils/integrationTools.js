import { DynamicStructuredTool } from "@langchain/core/tools";
import { google } from "googleapis";
import { z } from "zod";
import { decrypt, encrypt } from "../config/encrypt-decrypt.js";
import { createGoogleOAuthClient } from "../config/googleOAuth.js";
import { getMetaGraphBaseUrl } from "../config/metaOAuth.js";
import { Integration } from "../models/integration.model.js";
import { evaluateExpression } from "./calculator.js";
import { recordServerActivity } from "./activityLogger.js";

export const createCalculatorTool = () =>
  new DynamicStructuredTool({
    name: "calculator",
    description:
      "Safely evaluate arithmetic expressions (supports +, -, *, /, %, ^, parentheses, pi, e, and functions sqrt, abs, round, floor, ceil, min, max, pow).",
    schema: z.object({
      expression: z
        .string()
        .describe("The mathematical expression to evaluate, e.g. '(12 + 8) * 3.5'"),
    }),
    func: async ({ expression }) => {
      try {
        const result = evaluateExpression(expression);
        return JSON.stringify({ expression, result });
      } catch (error) {
        return `Error evaluating expression: ${error.message}`;
      }
    },
  });

const getGoogleAuthClient = async (userId) => {
  if (!userId) {
    throw new Error("User ID is required to access Google integrations.");
  }

  const connection = await Integration.findOne({
    userId,
    provider: "google",
    status: "connected",
  }).select("+tokens.accessToken +tokens.refreshToken");

  if (!connection || !connection.tokens?.accessToken) {
    throw new Error(
      "Google account is not connected. Please connect Google in Integrations.",
    );
  }

  const oauthClient = createGoogleOAuthClient();
  const credentials = {
    access_token: decrypt(connection.tokens.accessToken),
  };

  if (connection.tokens.refreshToken) {
    credentials.refresh_token = decrypt(connection.tokens.refreshToken);
  }
  if (connection.tokens.expiresAt) {
    credentials.expiry_date = connection.tokens.expiresAt.getTime();
  }

  oauthClient.setCredentials(credentials);

  oauthClient.on("tokens", async (newTokens) => {
    try {
      if (newTokens.access_token) {
        connection.tokens.accessToken = encrypt(newTokens.access_token);
      }
      if (newTokens.refresh_token) {
        connection.tokens.refreshToken = encrypt(newTokens.refresh_token);
      }
      if (newTokens.expiry_date) {
        connection.tokens.expiresAt = new Date(newTokens.expiry_date);
      }
      connection.lastUsedAt = new Date();
      await connection.save();
    } catch (err) {
      console.error("Failed to persist refreshed Google tokens:", err);
    }
  });

  connection.lastUsedAt = new Date();
  await connection.save();

  return oauthClient;
};

const getMetaConnection = async (userId) => {
  if (!userId) {
    throw new Error("User ID is required to access Meta integrations.");
  }

  const connection = await Integration.findOne({
    userId,
    provider: "meta",
    status: "connected",
  }).select("+tokens.accessToken");

  if (!connection || !connection.tokens?.accessToken) {
    throw new Error(
      "Meta / Instagram account is not connected. Please connect Meta in Integrations.",
    );
  }

  const igAccountId =
    connection.metadata?.instagramBusinessAccountId ||
    connection.providerAccountId;

  if (!igAccountId) {
    throw new Error("Instagram Business Account ID not found for connection.");
  }

  if (
    connection.tokens?.expiresAt &&
    new Date(connection.tokens.expiresAt).getTime() <= Date.now()
  ) {
    connection.status = "expired";
    await connection.save();
    throw new Error(
      "Your Instagram access token has expired. Please reconnect Instagram in Integrations.",
    );
  }

  connection.lastUsedAt = new Date();
  await connection.save();

  return {
    accessToken: decrypt(connection.tokens.accessToken),
    igAccountId,
    username: connection.account?.username || "",
  };
};

const getHeader = (headers = [], name) =>
  headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value || "";

export const createIntegrationTools = (userId, context = {}) => [
  new DynamicStructuredTool({
    name: "read_emails",
    description:
      "Read and summarize recent emails from the user's connected Gmail account.",
    schema: z.object({
      query: z
        .string()
        .optional()
        .describe("Optional Gmail search query (e.g. 'is:unread', 'from:boss')"),
      maxResults: z
        .number()
        .int()
        .min(1)
        .max(20)
        .optional()
        .describe("Maximum number of emails to fetch (default 5)"),
    }),
    func: async ({ query = "", maxResults = 5 }) => {
      try {
        const auth = await getGoogleAuthClient(userId);
        const gmail = google.gmail({ version: "v1", auth });

        const listRes = await gmail.users.messages.list({
          userId: "me",
          q: query || undefined,
          maxResults,
        });

        const messageRefs = listRes.data.messages || [];
        if (messageRefs.length === 0) {
          return JSON.stringify({ emails: [], message: "No matching emails found." });
        }

        const emails = await Promise.all(
          messageRefs.map(async ({ id }) => {
            const msg = await gmail.users.messages.get({
              userId: "me",
              id,
              format: "metadata",
              metadataHeaders: ["Subject", "From", "Date"],
            });
            const headers = msg.data.payload?.headers || [];
            return {
              id,
              subject: getHeader(headers, "Subject") || "(No Subject)",
              from: getHeader(headers, "From"),
              date: getHeader(headers, "Date"),
              snippet: msg.data.snippet || "",
            };
          }),
        );

        return JSON.stringify({ emails }, null, 2);
      } catch (error) {
        return `Error reading emails: ${error.message}`;
      }
    },
  }),

  new DynamicStructuredTool({
    name: "send_email",
    description:
      "Send an email from the user's connected Gmail account.",
    schema: z.object({
      to: z.string().describe("Recipient email address"),
      subject: z.string().describe("Email subject line"),
      body: z.string().describe("Plain text email body"),
    }),
    func: async ({ to, subject, body }) => {
      try {
        const auth = await getGoogleAuthClient(userId);
        const gmail = google.gmail({ version: "v1", auth });

        const rawMessage = [
          `To: ${to}`,
          `Subject: ${subject}`,
          "Content-Type: text/plain; charset=utf-8",
          "",
          body,
        ].join("\r\n");

        const encodedMessage = Buffer.from(rawMessage)
          .toString("base64")
          .replace(/\+/g, "-")
          .replace(/\//g, "_")
          .replace(/=+$/, "");

        const res = await gmail.users.messages.send({
          userId: "me",
          requestBody: { raw: encodedMessage },
        });

        await recordServerActivity({
          userId,
          type: "email_sent",
          title: "Email Sent",
          description: subject ? `${subject} (to ${to})` : `To ${to}`,
          app: "gmail",
          status: "success",
          metadata: {
            messageId: res.data.id,
            to,
            subject,
          },
          agentId: context.agentId || null,
          threadId: context.threadId || null,
        });

        return JSON.stringify({
          success: true,
          messageId: res.data.id,
          to,
          subject,
        });
      } catch (error) {
        return `Error sending email: ${error.message}`;
      }
    },
  }),

  new DynamicStructuredTool({
    name: "get_events_schedule",
    description:
      "Retrieve upcoming events and schedule from the user's connected Google Calendar.",
    schema: z.object({
      timeMin: z
        .string()
        .optional()
        .describe("ISO 8601 start timestamp (defaults to now)"),
      timeMax: z
        .string()
        .optional()
        .describe("Optional ISO 8601 end timestamp"),
      maxResults: z
        .number()
        .int()
        .min(1)
        .max(25)
        .optional()
        .describe("Maximum number of events to fetch (default 10)"),
    }),
    func: async ({ timeMin, timeMax, maxResults = 10 }) => {
      try {
        const auth = await getGoogleAuthClient(userId);
        const calendar = google.calendar({ version: "v3", auth });

        const res = await calendar.events.list({
          calendarId: "primary",
          timeMin: timeMin || new Date().toISOString(),
          ...(timeMax ? { timeMax } : {}),
          maxResults,
          singleEvents: true,
          orderBy: "startTime",
        });

        const events = (res.data.items || []).map((event) => ({
          id: event.id,
          summary: event.summary || "(No Title)",
          start: event.start?.dateTime || event.start?.date,
          end: event.end?.dateTime || event.end?.date,
          location: event.location || "",
          description: event.description || "",
        }));

        return JSON.stringify({ events }, null, 2);
      } catch (error) {
        return `Error fetching calendar events: ${error.message}`;
      }
    },
  }),

  new DynamicStructuredTool({
    name: "create_calendar_event",
    description:
      "Create a new event on the user's connected Google Calendar.",
    schema: z.object({
      summary: z.string().describe("Title of the event"),
      startTime: z
        .string()
        .describe("ISO 8601 start datetime, e.g. 2026-12-25T10:00:00+05:30"),
      endTime: z
        .string()
        .optional()
        .describe("ISO 8601 end datetime (defaults to 30 minutes after start)"),
      description: z.string().optional().describe("Optional event description"),
      location: z.string().optional().describe("Optional event location"),
    }),
    func: async ({ summary, startTime, endTime, description, location }) => {
      try {
        const auth = await getGoogleAuthClient(userId);
        const calendar = google.calendar({ version: "v3", auth });

        const startDate = new Date(startTime);
        const resolvedEnd =
          endTime || new Date(startDate.getTime() + 30 * 60 * 1000).toISOString();

        const res = await calendar.events.insert({
          calendarId: "primary",
          requestBody: {
            summary,
            description,
            location,
            start: {
              dateTime: startTime,
              timeZone: "Asia/Kolkata",
            },
            end: {
              dateTime: resolvedEnd,
              timeZone: "Asia/Kolkata",
            },
          },
        });

        await recordServerActivity({
          userId,
          type: "calendar_event",
          title: "Event Created",
          description: res.data.summary || summary,
          app: "google_calendar",
          status: "success",
          metadata: {
            eventId: res.data.id,
            htmlLink: res.data.htmlLink,
            start: startTime,
            end: resolvedEnd,
          },
          agentId: context.agentId || null,
          threadId: context.threadId || null,
        });

        return JSON.stringify({
          success: true,
          eventId: res.data.id,
          htmlLink: res.data.htmlLink,
          summary: res.data.summary,
          start: res.data.start,
          end: res.data.end,
        });
      } catch (error) {
        return `Error creating calendar event: ${error.message}`;
      }
    },
  }),

  new DynamicStructuredTool({
    name: "publish_instagram_image",
    description:
      "Publish a publicly accessible image with a caption to the user's connected Instagram Business account.",
    schema: z.object({
      imageUrl: z
        .string()
        .url()
        .describe("Publicly accessible HTTPS URL of the image to publish"),
      caption: z.string().optional().describe("Caption for the Instagram post"),
    }),
    func: async ({ imageUrl, caption = "" }) => {
      try {
        const { accessToken, igAccountId, username } =
          await getMetaConnection(userId);
        const baseUrl = getMetaGraphBaseUrl();

        console.info(
          `[Instagram Publish] Creating media container for account=${igAccountId} user=${userId}`,
        );
        const containerParams = new URLSearchParams({
          image_url: imageUrl,
          caption,
          access_token: accessToken,
        });

        const containerRes = await fetch(
          `${baseUrl}/${igAccountId}/media?${containerParams.toString()}`,
          { method: "POST" },
        );
        const containerData = await containerRes.json();

        if (!containerRes.ok || containerData?.error || !containerData?.id) {
          throw new Error(
            containerData?.error?.error_user_msg ||
              containerData?.error?.message ||
              "Failed to create Instagram media container.",
          );
        }

        console.info(
          `[Instagram Publish] Publishing container id=${containerData.id} for account=${igAccountId}`,
        );
        const publishParams = new URLSearchParams({
          creation_id: containerData.id,
          access_token: accessToken,
        });

        const publishRes = await fetch(
          `${baseUrl}/${igAccountId}/media_publish?${publishParams.toString()}`,
          { method: "POST" },
        );
        const publishData = await publishRes.json();

        if (!publishRes.ok || publishData?.error || !publishData?.id) {
          throw new Error(
            publishData?.error?.error_user_msg ||
              publishData?.error?.message ||
              "Failed to publish Instagram media.",
          );
        }

        let permalink = "";
        try {
          const mediaParams = new URLSearchParams({
            fields: "id,permalink",
            access_token: accessToken,
          });
          const mediaRes = await fetch(
            `${baseUrl}/${publishData.id}?${mediaParams.toString()}`,
          );
          const mediaData = await mediaRes.json();
          if (mediaRes.ok && mediaData?.permalink) {
            permalink = mediaData.permalink;
          }
        } catch (permalinkErr) {
          console.warn(
            `[Instagram Publish] Permalink lookup failed for media=${publishData.id}: ${permalinkErr.message}`,
          );
        }

        console.info(
          `[Instagram Publish] Published mediaId=${publishData.id} permalink=${permalink || "unavailable"}`,
        );

        await recordServerActivity({
          userId,
          type: "instagram_post",
          title: "Instagram Post Published",
          description: caption ? caption.slice(0, 140) : username ? `Posted to @${username}` : "Published image",
          app: "instagram",
          status: "success",
          metadata: {
            mediaId: publishData.id,
            ...(permalink ? { permalink } : {}),
            ...(username ? { username } : {}),
          },
          agentId: context.agentId || null,
          threadId: context.threadId || null,
        });

        return JSON.stringify({
          success: true,
          mediaId: publishData.id,
          ...(permalink ? { permalink } : {}),
          username,
          caption,
        });
      } catch (error) {
        return `Error publishing to Instagram: ${error.message}`;
      }
    },
  }),
];
