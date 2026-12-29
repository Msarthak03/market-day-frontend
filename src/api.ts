import axios from "axios";
import { QueryClient } from "@tanstack/react-query";
import { z } from "zod";
export const client = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 15000 },
    mutations: { retry: false },
  },
});
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  withCredentials: true,
  timeout: 20000,
});
api.interceptors.response.use(
  (r) => r,
  async (e) => {
    if (axios.isAxiosError(e)) {
      const status = e.response?.status;
      if (status === 401 && e.config?.url !== "/auth/signin") {
        // A missing cart can reach Spring's protected error dispatcher.
        if (
          e.config?.url === "/carts/users/cart" &&
          (await api.get("/auth/username", { responseType: "text" })).data
        ) {
          throw new Error("Cart unavailable. Add a product or try again.");
        }
        client.clear();
        client.setQueryData(["session"], null);
      }
      const data = e.response?.data;
      const detail =
        typeof data === "string"
          ? data
          : data?.message ||
            data?.Message ||
            Object.entries(data || {})
              .map(([k, v]) => k + " " + v)
              .join(", ");
      return Promise.reject(
        new Error(
          !status
            ? "Connection failed. Check your network."
            : status >= 500
              ? "Server error. Please check again later."
              : String(detail || e.message).slice(0, 240),
        ),
      );
    }
    return Promise.reject(e);
  },
);
export const user = z.object({
  id: z.number(),
  username: z.string(),
  roles: z.array(z.string()),
});
export async function session() {
  const name = (await api.get("/auth/username", { responseType: "text" })).data;
  return name ? user.parse((await api.get("/auth/user")).data) : null;
}
