const META_GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v21.0";

export const metaScopes = [
  "instagram_basic",
  "instagram_content_publish",
  "pages_show_list",
  "pages_read_engagement",
];

export const getMetaGraphBaseUrl = () =>
  `https://graph.facebook.com/${META_GRAPH_VERSION}`;

export const validateMetaEnv = () => {
  const missing = [];
  if (!process.env.META_APP_ID) missing.push("META_APP_ID");
  if (!process.env.META_APP_SECRET) missing.push("META_APP_SECRET");
  if (!process.env.META_REDIRECT_URI) missing.push("META_REDIRECT_URI");

  if (missing.length > 0) {
    throw new Error(`Missing Meta environment variables: ${missing.join(", ")}`);
  }
};

export const generateMetaAuthUrl = (state) => {
  validateMetaEnv();

  const params = new URLSearchParams({
    client_id: process.env.META_APP_ID,
    redirect_uri: process.env.META_REDIRECT_URI,
    scope: metaScopes.join(","),
    response_type: "code",
    state,
  });

  return `https://www.facebook.com/${META_GRAPH_VERSION}/dialog/oauth?${params.toString()}`;
};

const fetchMetaJson = async (url, options) => {
  const response = await fetch(url, options);
  const data = await response.json();

  if (!response.ok || data?.error) {
    const message =
      data?.error?.message || `Meta API request failed (${response.status})`;
    throw new Error(message);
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

  const shortLived = await fetchMetaJson(
    `${getMetaGraphBaseUrl()}/oauth/access_token?${shortLivedParams.toString()}`,
  );

  const longLivedParams = new URLSearchParams({
    grant_type: "fb_exchange_token",
    client_id: process.env.META_APP_ID,
    client_secret: process.env.META_APP_SECRET,
    fb_exchange_token: shortLived.access_token,
  });

  try {
    return await fetchMetaJson(
      `${getMetaGraphBaseUrl()}/oauth/access_token?${longLivedParams.toString()}`,
    );
  } catch {
    return shortLived;
  }
};

export const fetchInstagramBusinessAccount = async (accessToken) => {
  const params = new URLSearchParams({
    fields: "id,name,access_token,instagram_business_account{id,username,name}",
    access_token: accessToken,
  });

  const pagesData = await fetchMetaJson(
    `${getMetaGraphBaseUrl()}/me/accounts?${params.toString()}`,
  );

  const pages = Array.isArray(pagesData?.data) ? pagesData.data : [];
  const pageWithIg = pages.find((page) => page.instagram_business_account?.id);

  if (!pageWithIg) {
    throw new Error(
      "No Instagram Business or Creator account linked to your Facebook Pages.",
    );
  }

  return {
    pageId: pageWithIg.id,
    pageName: pageWithIg.name || "",
    pageAccessToken: pageWithIg.access_token || accessToken,
    instagramAccount: pageWithIg.instagram_business_account,
  };
};
