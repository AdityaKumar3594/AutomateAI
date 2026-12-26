import api from "../api.js";

export const getActivities = async (limit = 50) => {
  const { data } = await api.get("/api/activity", {
    params: { limit },
  });
  return data?.data || [];
};

export const createActivity = async (payload) => {
  const { data } = await api.post("/api/activity", payload);
  return data?.data;
};

export const deleteActivity = async (id) => {
  const { data } = await api.delete(`/api/activity/${encodeURIComponent(id)}`);
  return data?.data;
};

export const clearActivities = async () => {
  const { data } = await api.delete("/api/activity");
  return data?.data;
};
