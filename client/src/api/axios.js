import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("simpar_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally: redirect to login. A 401 from the login request itself
// means wrong credentials, so let the login page show its message instead.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isLoginAttempt = err.config?.url?.includes("/auth/login");
    if (err.response?.status === 401 && !isLoginAttempt) {
      localStorage.removeItem("simpar_token");
      localStorage.removeItem("simpar_user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export default api;
