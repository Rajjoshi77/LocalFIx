import axios from "axios";

// In production the API lives on its own origin (Render); locally Vite proxies /api.
const API_BASE = import.meta.env.VITE_API_URL || "";

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  withCredentials: true,
});

// Uploaded files live on the API origin in production (Render disk) or Cloudinary
// (absolute URLs, left untouched). Prefix relative /uploads paths so images load
// cross-origin from the Vercel frontend.
const absolutizeUploads = (data) => {
  if (typeof data === "string") {
    return data.startsWith("/uploads/") ? `${API_BASE}${data}` : data;
  }
  if (Array.isArray(data)) return data.map(absolutizeUploads);
  if (data && typeof data === "object") {
    for (const key of Object.keys(data)) data[key] = absolutizeUploads(data[key]);
    return data;
  }
  return data;
};

// Attach JWT to every request if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401, clear session state and redirect to login
// (except for the initial /auth/me session check – public pages must stay public)
api.interceptors.response.use(
  (res) => {
    absolutizeUploads(res.data);
    return res;
  },
  (err) => {
    if (err.response?.status === 401 && !err.config?.url?.includes("/auth/me")) {
      localStorage.removeItem("token");
      if (!window.location.pathname.includes("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  }
);

export const getErrorMessage = (err) =>
  err.response?.data?.message || err.message || "Something went wrong";

export default api;
