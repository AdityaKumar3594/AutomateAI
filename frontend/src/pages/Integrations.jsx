import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Mail,
  Plug,
  Unplug,
  Workflow,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  connectGoogleIntegration,
  connectMetaIntegration,
  disconnectIntegration,
  getIntegrations,
} from "../../features/integration.js";

const PROVIDERS = [
  {
    id: "google",
    name: "Google Workspace",
    description:
      "Connect Gmail and Google Calendar so your agents can read/send emails and manage your schedule.",
    services: ["Gmail", "Google Calendar"],
    icon: Mail,
    secondaryIcon: Calendar,
  },
  {
    id: "meta",
    name: "Meta / Instagram",
    description:
      "Connect your Instagram Business account via Meta Graph API to publish images and captions.",
    services: ["Instagram Business"],
    icon: FaInstagram,
  },
];

const Integrations = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [connections, setConnections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyProvider, setBusyProvider] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);

  const loadIntegrations = async () => {
    try {
      const list = await getIntegrations();
      setConnections(list);
    } catch (error) {
      setStatusMessage({
        type: "error",
        text:
          error?.response?.data?.message ||
          "Failed to load connected integrations.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadIntegrations();
  }, []);

  useEffect(() => {
    const googleStatus = searchParams.get("google");
    const metaStatus = searchParams.get("meta");
    const reason = searchParams.get("reason");

    if (googleStatus === "connected") {
      setStatusMessage({
        type: "success",
        text: "Google account connected successfully.",
      });
      setSearchParams({}, { replace: true });
    } else if (googleStatus === "error") {
      setStatusMessage({
        type: "error",
        text: reason || "Google authorization failed.",
      });
      setSearchParams({}, { replace: true });
    } else if (metaStatus === "connected") {
      setStatusMessage({
        type: "success",
        text: "Meta / Instagram account connected successfully.",
      });
      setSearchParams({}, { replace: true });
    } else if (metaStatus === "error") {
      setStatusMessage({
        type: "error",
        text: reason || "Meta authorization failed.",
      });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleConnect = async (providerId) => {
    setBusyProvider(providerId);
    setStatusMessage(null);

    try {
      const authUrl =
        providerId === "google"
          ? await connectGoogleIntegration()
          : await connectMetaIntegration();

      if (!authUrl) {
        throw new Error("OAuth URL was not returned by the server.");
      }

      window.location.href = authUrl;
    } catch (error) {
      setStatusMessage({
        type: "error",
        text:
          error?.response?.data?.message ||
          error.message ||
          `Failed to start ${providerId} connection.`,
      });
      setBusyProvider(null);
    }
  };

  const handleDisconnect = async (providerId) => {
    setBusyProvider(providerId);
    setStatusMessage(null);

    try {
      await disconnectIntegration(providerId);
      setConnections((prev) =>
        prev.filter((item) => item.provider !== providerId),
      );
      setStatusMessage({
        type: "success",
        text: `${providerId === "google" ? "Google" : "Meta"} disconnected.`,
      });
    } catch (error) {
      setStatusMessage({
        type: "error",
        text:
          error?.response?.data?.message ||
          `Failed to disconnect ${providerId}.`,
      });
    } finally {
      setBusyProvider(null);
    }
  };

  return (
    <div className="relative isolate min-h-screen w-full overflow-x-hidden bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,#2b2f3a_0%,#191b21_55%,#121317_100%)] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.35)_100%)]" />

      {/* Top Bar */}
      <header className="relative z-10 flex w-full items-center justify-between px-6 py-5 sm:px-10">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex items-center gap-3 text-left transition hover:opacity-90"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-black shadow-sm">
            <Workflow className="h-5 w-5" />
          </div>
          <span className="text-sm font-medium tracking-tight text-white">
            Automate AI
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate("/")}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to chat</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto w-full max-w-4xl px-6 pb-16 pt-6 sm:px-10">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-indigo-300/80">
            <Plug className="h-3.5 w-3.5" />
            <span>Connected Apps</span>
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Integrations
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Connect Google and Meta accounts so your AI agents can automate
            emails, calendar events, and Instagram publishing.
          </p>
        </div>

        {statusMessage && (
          <div
            role="status"
            className={`mt-6 rounded-xl border px-4 py-3 text-sm ${
              statusMessage.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-red-500/30 bg-red-500/10 text-red-300"
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {PROVIDERS.map((provider) => {
            const Icon = provider.icon;
            const connection = connections.find(
              (item) =>
                item.provider === provider.id && item.status === "connected",
            );
            const isConnected = Boolean(connection);
            const isBusy = busyProvider === provider.id;

            return (
              <div
                key={provider.id}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#14151a]/90 p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-950 shadow-sm">
                      <Icon className="h-6 w-6" />
                    </div>

                    {isConnected ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Connected</span>
                      </span>
                    ) : (
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-slate-400">
                        Not connected
                      </span>
                    )}
                  </div>

                  <h2 className="mt-5 text-lg font-semibold text-white">
                    {provider.name}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-400">
                    {provider.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {provider.services.map((service) => (
                      <span
                        key={service}
                        className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-slate-300"
                      >
                        {service}
                      </span>
                    ))}
                  </div>

                  {isConnected && (
                    <p className="mt-4 truncate text-xs text-slate-400">
                      Account:{" "}
                      <span className="text-slate-200">
                        {connection.account?.email ||
                          (connection.account?.username
                            ? `@${connection.account.username}`
                            : connection.account?.displayName ||
                              connection.providerAccountId)}
                      </span>
                    </p>
                  )}
                </div>

                <div className="mt-6 border-t border-white/10 pt-4">
                  {isConnected ? (
                    <button
                      type="button"
                      disabled={isBusy || isLoading}
                      onClick={() => handleDisconnect(provider.id)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                    >
                      <Unplug className="h-4 w-4" />
                      <span>
                        {isBusy ? "Disconnecting..." : "Disconnect"}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy || isLoading}
                      onClick={() => handleConnect(provider.id)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-slate-200 disabled:opacity-50"
                    >
                      <Plug className="h-4 w-4" />
                      <span>
                        {isBusy ? "Connecting..." : `Connect ${provider.name}`}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};

export default Integrations;
