import { API_BASE_URL, getAuthHeaders } from "./utils";

export function resolveApiUrl(path: string): string {
  if (path.startsWith("http")) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}

export function getAdminHeaders(): Record<string, string> {
  const adminId = process.env.NEXT_PUBLIC_ADMIN_ID || "admin";
  return {
    ...getAuthHeaders(),
    "x-admin-id": adminId,
  };
}
