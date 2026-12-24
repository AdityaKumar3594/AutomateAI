import { google } from "googleapis";
import jwt from "jsonwebtoken";
import { encrypt } from "../config/encrypt-decrypt.js";
import { createGoogleOAuthClient, scopes } from "../config/googleOAuth.js";
import {
  exchangeMetaCodeForToken,
  fetchInstagramBusinessAccount,
  generateMetaAuthUrl,
  metaScopes,
} from "../config/metaOAuth.js";
import { Integration } from "../models/integration.model.js";

const getFrontendUrl = () => process.env.FRONTEND_URL || "http://localhost:5173";

export const getIntegrations = async (req, res) => {
  try {
    const integrations = await Integration.find({ userId: req.user._id }).sort({
      updatedAt: -1,
    });

    return res.status(200).json({
      success: true,
      integrations,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `get integrations error: ${error.message || error}`,
    });
  }
};

export const disconnectIntegration = async (req, res) => {
  try {
    const { provider } = req.params;
    const deleted = await Integration.findOneAndDelete({
      userId: req.user._id,
      provider,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Integration not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: `${provider} disconnected`,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `disconnect integration error: ${error.message || error}`,
    });
  }
};

export const connectGoogle = async (req, res) => {
  try {
    const userId = req.user._id;
    const oauthClient = createGoogleOAuthClient();

    const state = jwt.sign(
      {
        userId,
        purpose: "google-oauth",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "10m",
      },
    );

    const url = oauthClient.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: scopes,
      state,
    });

    return res.status(200).json({
      success: true,
      url,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `connect google error: ${error.message || error}`,
    });
  }
};

export const googleCallback = async (req, res) => {
  try {
    const { code, state, error } = req.query;
    if (error) {
      return res.redirect(
        `${getFrontendUrl()}/integrations?google=error&reason=${encodeURIComponent(error)}`,
      );
    }

    if (!code || !state) {
      return res.status(400).json({ message: "Missing OAuth code or state" });
    }

    const decoded = jwt.verify(state, process.env.JWT_SECRET);

    if (decoded.purpose !== "google-oauth") {
      return res.status(400).json({ message: "Invalid oauth state" });
    }

    const oauthClient = createGoogleOAuthClient();
    const { tokens } = await oauthClient.getToken(code);
    oauthClient.setCredentials(tokens);

    const oauth2 = google.oauth2({
      version: "v2",
      auth: oauthClient,
    });

    const { data: profile } = await oauth2.userinfo.get();

    if (!profile.id || !profile.email) {
      return res
        .status(400)
        .json({ message: "Unable to identify google account" });
    }

    const filter = {
      userId: decoded.userId,
      provider: "google",
      providerAccountId: profile.id,
    };

    let connection = await Integration.findOne(filter).select(
      "+tokens.accessToken +tokens.refreshToken",
    );

    if (!connection) {
      connection = new Integration({
        ...filter,
        services: [],
        tokens: {},
      });
    }

    connection.services = [
      ...new Set([
        ...(connection.services || []),
        "gmail",
        "google_calendar",
      ]),
    ];

    connection.account = {
      ...connection.account?.toObject?.(),
      email: profile.email,
      displayName: profile.name || "",
    };

    connection.scopes = tokens.scope ? tokens.scope.split(" ") : scopes;

    if (tokens.access_token) {
      connection.tokens.accessToken = encrypt(tokens.access_token);
    }
    if (tokens.refresh_token) {
      connection.tokens.refreshToken = encrypt(tokens.refresh_token);
    }
    if (tokens.expiry_date) {
      connection.tokens.expiresAt = new Date(tokens.expiry_date);
    }

    connection.status = "connected";
    connection.connectedAt = new Date();

    await connection.save();

    return res.redirect(`${getFrontendUrl()}/integrations?google=connected`);
  } catch (error) {
    return res.status(500).json({
      message: `google callback error: ${error.message || error}`,
    });
  }
};

export const connectMeta = async (req, res) => {
  try {
    const userId = req.user._id;

    const state = jwt.sign(
      {
        userId,
        purpose: "meta-oauth",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "10m",
      },
    );

    const url = generateMetaAuthUrl(state);

    return res.status(200).json({
      success: true,
      url,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `connect meta error: ${error.message || error}`,
    });
  }
};

export const metaCallback = async (req, res) => {
  try {
    const { code, state, error, error_description: errorDescription } = req.query;
    if (error) {
      return res.redirect(
        `${getFrontendUrl()}/integrations?meta=error&reason=${encodeURIComponent(errorDescription || error)}`,
      );
    }

    if (!code || !state) {
      return res.status(400).json({ message: "Missing OAuth code or state" });
    }

    const decoded = jwt.verify(state, process.env.JWT_SECRET);

    if (decoded.purpose !== "meta-oauth") {
      return res.status(400).json({ message: "Invalid oauth state" });
    }

    const tokenData = await exchangeMetaCodeForToken(code);
    const userAccessToken = tokenData.access_token;

    if (!userAccessToken) {
      return res
        .status(400)
        .json({ message: "Unable to obtain Meta access token" });
    }

    const { pageId, pageName, pageAccessToken, instagramAccount } =
      await fetchInstagramBusinessAccount(userAccessToken);

    const filter = {
      userId: decoded.userId,
      provider: "meta",
      providerAccountId: instagramAccount.id,
    };

    let connection = await Integration.findOne(filter).select(
      "+tokens.accessToken +tokens.refreshToken",
    );

    if (!connection) {
      connection = new Integration({
        ...filter,
        services: [],
        tokens: {},
      });
    }

    connection.services = [
      ...new Set([...(connection.services || []), "instagram"]),
    ];

    connection.account = {
      ...connection.account?.toObject?.(),
      username: instagramAccount.username || "",
      displayName: instagramAccount.name || pageName || "",
    };

    connection.scopes = metaScopes;
    connection.tokens.accessToken = encrypt(pageAccessToken || userAccessToken);

    if (tokenData.expires_in) {
      connection.tokens.expiresAt = new Date(
        Date.now() + Number(tokenData.expires_in) * 1000,
      );
    }

    connection.metadata = {
      ...(connection.metadata || {}),
      pageId,
      pageName,
      instagramBusinessAccountId: instagramAccount.id,
    };

    connection.status = "connected";
    connection.connectedAt = new Date();

    await connection.save();

    return res.redirect(`${getFrontendUrl()}/integrations?meta=connected`);
  } catch (error) {
    return res.redirect(
      `${getFrontendUrl()}/integrations?meta=error&reason=${encodeURIComponent(error.message || "Meta callback error")}`,
    );
  }
};
