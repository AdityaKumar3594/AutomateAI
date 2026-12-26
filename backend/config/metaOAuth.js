const getMetaGraphVersion = () => process.env.META_GRAPH_VERSION || "v23.0";

// Unified Login (Facebook Login for Business) uses META_CONFIG_ID to define permissions
// in the Meta App Dashboard. Do not send legacy Facebook Page scopes in the auth URL.
export const metaScopes = [
  "instagram_basic",
  "instagram_content_publish",
];

export const getMetaGraphBaseUrl = () =>
  `https://graph.facebook.com/${getMetaGraphVersion()}`;

export const validateMetaEnv = () => {
  const missing = [];
  if (!process.env.META_APP_ID) missing.push("META_APP_ID");
  if (!process.env.META_APP_SECRET) missing.push("META_APP_SECRET");
  if (!process.env.META_REDIRECT_URI) missing.push("META_REDIRECT_URI");
  if (!process.env.META_CONFIG_ID) missing.push("META_CONFIG_ID");

  if (missing.length > 0) {
    throw new Error(`Missing Meta environment variables: ${missing.join(", ")}`);
  }
};

export const generateMetaAuthUrl = (state) => {
  validateMetaEnv();

  const version = getMetaGraphVersion();
  const params = new URLSearchParams({
    client_id: process.env.META_APP_ID,
    redirect_uri: process.env.META_REDIRECT_URI,
    config_id: process.env.META_CONFIG_ID,
    response_type: "code",
    override_default_response_type: "true",
    state,
  });

  return `https://www.facebook.com/${version}/dialog/oauth?${params.toString()}`;
};

const fetchMetaJson = async (url, options) => {
  const response = await fetch(url, options);
  let data = null;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Meta API returned a non-JSON response (${response.status})`);
  }

  if (!response.ok || data?.error) {
    const message =
      data?.error?.error_user_msg ||
      data?.error?.message ||
      data?.error_message ||
      `Meta API request failed (${response.status})`;
    const code = data?.error?.code ? ` (code ${data.error.code})` : "";
    throw new Error(`${message}${code}`);
  }

  return data;
};

export const exchangeMetaCodeForToken = async (code) => {
  validateMetaEnv();

  const shortLivedParams = new URLSearchParams({
    client_id: process.env.META_APP_ID,
    client_secret: process.env.META_APP_SECRET,
    redirect_uri: process.env.META_REDIRECT_URI,
    code,
  });

  console.info("[Meta OAuth] Exchanging authorization code for access token");
  const tokenData = await fetchMetaJson(
    `${getMetaGraphBaseUrl()}/oauth/access_token?${shortLivedParams.toString()}`,
  );

  if (!tokenData?.access_token) {
    throw new Error("Meta token response did not include an access_token.");
  }

  // Unified Login can return a Business Integration System User (BISU) token
  // that does not require fb_exchange_token. Attempt long-lived exchange only when
  // a short-lived expiry is reported, and gracefully keep the original token.
  const longLivedParams = new URLSearchParams({
    grant_type: "fb_exchange_token",
    client_id: process.env.META_APP_ID,
    client_secret: process.env.META_APP_SECRET,
    fb_exchange_token: tokenData.access_token,
  });

  if (tokenData.expires_in && Number(tokenData.expires_in) <= 7200) {
    try {
      const longLived = await fetchMetaJson(
        `${getMetaGraphBaseUrl()}/oauth/access_token?${longLivedParams.toString()}`,
      );
      if (longLived?.access_token) {
        console.info("[Meta OAuth] Upgraded short-lived token to long-lived token");
        return longLived;
      }
    } catch (error) {
      console.warn(
        `[Meta OAuth] Long-lived token exchange skipped: ${error.message}`,
      );
    }
  }

  return tokenData;
};

export const fetchInstagramBusinessAccount = async (accessToken) => {
  // 1. Primary path for Instagram API (Unified Login): assigned Instagram accounts
  const assignedParams = new URLSearchParams({
    fields: "id,username,name,account_type",
    access_token: accessToken,
  });

  try {
    console.info("[Meta OAuth] Querying /me/assigned_instagram_accounts");
    const assignedData = await fetchMetaJson(
      `${getMetaGraphBaseUrl()}/me/assigned_instagram_accounts?${assignedParams.toString()}`,
    );
    const assigned = Array.isArray(assignedData?.data) ? assignedData.data : [];
    const account = assigned.find((item) => item?.id);

    if (account) {
      console.info(
        `[Meta OAuth] Found assigned Instagram account: @${account.username || account.id}`,
      );
      return {
        pageId: "",
        pageName: "",
        pageAccessToken: accessToken,
        instagramAccount: {
          id: account.id,
          username: account.username || "",
          name: account.name || "",
          accountType: account.account_type || "",
        },
      };
    }
  } catch (error) {
    console.warn(
      `[Meta OAuth] /me/assigned_instagram_accounts failed, trying fallback: ${error.message}`,
    );
  }

  // 2. Fallback path for accounts linked via a Facebook Page
  const pageParams = new URLSearchParams({
    fields: "id,name,access_token,instagram_business_account{id,username,name}",
    access_token: accessToken,
  });

  console.info("[Meta OAuth] Trying /me/accounts fallback for linked Instagram account");
  try {
    const pagesData = await fetchMetaJson(
      `${getMetaGraphBaseUrl()}/me/accounts?${pageParams.toString()}`,
    );
    const pages = Array.isArray(pagesData?.data) ? pagesData.data : [];
    const pageWithIg = pages.find((page) => page.instagram_business_account?.id);

    if (pageWithIg) {
      const ig = pageWithIg.instagram_business_account;
      console.info(
        `[Meta OAuth] Found Instagram account via Page: @${ig.username || ig.id}`,
      );
      return {
        pageId: pageWithIg.id || "",
        pageName: pageWithIg.name || "",
        pageAccessToken: pageWithIg.access_token || accessToken,
        instagramAccount: {
          id: ig.id,
          username: ig.username || "",
          name: ig.name || "",
          accountType: "BUSINESS",
        },
      };
    }
  } catch (error) {
    console.warn(`[Meta OAuth] /me/accounts fallback failed: ${error.message}`);
  }

  throw new Error(
    "No Instagram Business or Creator account was returned for this login. In Meta Developer Dashboard / Business Suite, ensure your Instagram professional account is assigned to this app's Business Portfolio and your user has accepted the Tester invite (if in Development Mode).",
  );
};
