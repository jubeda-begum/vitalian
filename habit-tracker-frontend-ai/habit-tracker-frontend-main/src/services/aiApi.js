import api from "./api";

export const fetchAIStatus = () => api.get("/api/ai/status").then((r) => r.data);

export const fetchInsights = (refresh = false) =>
  api
    .get("/api/ai/insights", { params: refresh ? { refresh: 1 } : {} })
    .then((r) => r.data);

export const askCoach = (message, history = []) =>
  api.post("/api/ai/coach", { message, history }).then((r) => r.data);

export const suggestHabits = (goal) =>
  api.post("/api/ai/suggest-habits", { goal }).then((r) => r.data);

export const parseQuickLog = (text) =>
  api.post("/api/ai/quick-log", { text }).then((r) => r.data);

/** Friendly message from an axios error (the backend always sends { message }). */
export const aiErrorMessage = (err) =>
  err?.response?.data?.message ||
  (err?.request ? "Can't reach the server. Is the backend running?" : "Something went wrong. Please try again.");

/** Open the floating AI coach from anywhere, optionally with a question pre-filled and sent. */
export const openCoach = (prompt) =>
  window.dispatchEvent(new CustomEvent("ai-coach:open", { detail: { prompt } }));
