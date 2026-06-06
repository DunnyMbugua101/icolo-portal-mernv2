import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
});

// Attach the currently selected user's id to every request.
// (Stand-in for auth until we add JWT.)
api.interceptors.request.use((config) => {
  const id = localStorage.getItem("icolo_user_id");
  if (id) config.headers["x-user-id"] = id;
  return config;
});

export default api;
