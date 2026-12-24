import api from "../api.js";

export const getIntegrations = async () => {
  const { data } = await api.get("/api/integrations");
  return data?.integrations || [];
};

export const connectGoogleIntegration = async () => {
  const { data } = await api.get("/api/integrations/google/connect");
  return data?.url;
};

export const connectMetaIntegration = async () => {
  const { data } = await api.get("/api/integrations/meta/connect");
  return data?.url;
};

export const disconnectIntegration = async (provider) => {
  const { data } = await api.delete(`/api/integrations/${provider}`);
  return data;
};
