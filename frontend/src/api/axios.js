import axios from "axios";
import { t } from "../i18n";

// The long timeout below is for the free server, which can need a minute or two to start.
// Dev (npm run dev): backend on the same host, port 8080, so a phone on the same Wi-Fi also works.
// Production build: the backend serves this app, so the API is on the same origin.
const fallback = import.meta.env.DEV ? `${window.location.protocol}//${window.location.hostname}:8080` : window.location.origin;
export const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || fallback;

const api = axios.create({ baseURL: `${API_ORIGIN}/api/v1`, timeout: 150000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("wr_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config.url.includes("/auth/login")) {
      localStorage.removeItem("wr_token");
      localStorage.removeItem("wr_user");
      if (!window.location.pathname.startsWith("/login")) window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

/** Friendly message from any API error. */
export const errMsg = (e) =>
  t(e?.response?.data?.message || (e?.code === "ERR_NETWORK" ? "Server is not reachable. Is the backend running?" : "Something went wrong"));

export const photoUrl = (path) => (path ? `${API_ORIGIN}${path}` : null);

export default api;
