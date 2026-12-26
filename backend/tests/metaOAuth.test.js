import assert from "node:assert/strict";
import test from "node:test";
import {
  exchangeMetaCodeForToken,
  fetchInstagramBusinessAccount,
  generateMetaAuthUrl,
  validateMetaEnv,
} from "../config/metaOAuth.js";

const withMetaEnv = async (overrides, fn) => {
  const keys = [
    "META_APP_ID",
    "META_APP_SECRET",
    "META_REDIRECT_URI",
    "META_CONFIG_ID",
    "META_GRAPH_VERSION",
  ];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  Object.assign(process.env, {
    META_APP_ID: "1234567890",
    META_APP_SECRET: "test-secret",
    META_REDIRECT_URI: "https://example.ngrok-free.dev/api/integrations/instagram/callback",
    META_CONFIG_ID: "9876543210",
    META_GRAPH_VERSION: "v23.0",
    ...overrides,
  });

  try {
    return await fn();
  } finally {
    for (const k of keys) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  }
};

test("validateMetaEnv throws when required Unified Login env vars are missing", async () => {
  await withMetaEnv({ META_CONFIG_ID: "" }, async () => {
    assert.throws(() => validateMetaEnv(), /META_CONFIG_ID/);
  });
});

test("generateMetaAuthUrl builds Unified Login dialog URL with config_id and no legacy Page scopes", async () => {
  await withMetaEnv({}, async () => {
    const authUrl = new URL(generateMetaAuthUrl("signed-state-jwt"));

    assert.equal(authUrl.origin, "https://www.facebook.com");
    assert.equal(authUrl.pathname, "/v23.0/dialog/oauth");
    assert.equal(authUrl.searchParams.get("client_id"), "1234567890");
    assert.equal(authUrl.searchParams.get("config_id"), "9876543210");
    assert.equal(
      authUrl.searchParams.get("redirect_uri"),
      "https://example.ngrok-free.dev/api/integrations/instagram/callback",
    );
    assert.equal(authUrl.searchParams.get("response_type"), "code");
    assert.equal(authUrl.searchParams.get("override_default_response_type"), "true");
    assert.equal(authUrl.searchParams.get("state"), "signed-state-jwt");
    assert.equal(authUrl.searchParams.has("scope"), false);
  });
});

test("exchangeMetaCodeForToken exchanges authorization code via graph.facebook.com", async () => {
  const origFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(new URL(String(url)));
    return {
      ok: true,
      json: async () => ({
        access_token: "bisu-or-user-token",
        expires_in: 5184000,
      }),
    };
  };

  try {
    await withMetaEnv({}, async () => {
      const data = await exchangeMetaCodeForToken("auth-code-123");
      assert.equal(data.access_token, "bisu-or-user-token");
      assert.equal(calls.length, 1);
      assert.equal(calls[0].origin, "https://graph.facebook.com");
      assert.equal(calls[0].pathname, "/v23.0/oauth/access_token");
      assert.equal(calls[0].searchParams.get("code"), "auth-code-123");
    });
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("fetchInstagramBusinessAccount prefers /me/assigned_instagram_accounts", async () => {
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.ok(String(url).includes("/me/assigned_instagram_accounts?"));
    return {
      ok: true,
      json: async () => ({
        data: [
          {
            id: "17841400000000001",
            username: "creator_account",
            name: "Creator Name",
            account_type: "BUSINESS",
          },
        ],
      }),
    };
  };

  try {
    await withMetaEnv({}, async () => {
      const result = await fetchInstagramBusinessAccount("mock-token");
      assert.equal(result.instagramAccount.id, "17841400000000001");
      assert.equal(result.instagramAccount.username, "creator_account");
    });
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("fetchInstagramBusinessAccount falls back to /me/accounts when assigned list is empty", async () => {
  const origFetch = globalThis.fetch;
  const calledPaths = [];
  globalThis.fetch = async (url) => {
    const parsed = new URL(String(url));
    calledPaths.push(parsed.pathname);
    if (parsed.pathname.endsWith("/me/assigned_instagram_accounts")) {
      return { ok: true, json: async () => ({ data: [] }) };
    }
    return {
      ok: true,
      json: async () => ({
        data: [
          {
            id: "page-1",
            name: "My Page",
            access_token: "page-token",
            instagram_business_account: {
              id: "17841400000000002",
              username: "linked_ig",
              name: "Linked IG",
            },
          },
        ],
      }),
    };
  };

  try {
    await withMetaEnv({}, async () => {
      const result = await fetchInstagramBusinessAccount("mock-token");
      assert.deepEqual(calledPaths, [
        "/v23.0/me/assigned_instagram_accounts",
        "/v23.0/me/accounts",
      ]);
      assert.equal(result.instagramAccount.id, "17841400000000002");
      assert.equal(result.instagramAccount.username, "linked_ig");
    });
  } finally {
    globalThis.fetch = origFetch;
  }
});
