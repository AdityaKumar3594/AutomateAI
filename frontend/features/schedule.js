import api from "../api.js";

export const getSchedules = async () => {
  const { data } = await api.get("/api/schedules");
  return data?.schedules || [];
};

export const createSchedule = async (payload) => {
  const { data } = await api.post("/api/schedules", payload);
  return data?.schedule;
};

export const updateSchedule = async (id, payload) => {
  const { data } = await api.put(`/api/schedules/${encodeURIComponent(id)}`, payload);
  return data?.schedule;
};

export const toggleSchedule = async (id, enabled) => {
  const { data } = await api.patch(
    `/api/schedules/${encodeURIComponent(id)}/toggle`,
    typeof enabled === "boolean" ? { enabled } : {},
  );
  return data?.schedule;
};

export const runScheduleNow = async (id) => {
  const { data } = await api.post(`/api/schedules/${encodeURIComponent(id)}/run`);
  return data?.schedule;
};

export const deleteSchedule = async (id) => {
  const { data } = await api.delete(`/api/schedules/${encodeURIComponent(id)}`);
  return data;
};
