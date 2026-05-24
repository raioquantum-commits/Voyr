export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

const USER_ID_KEY = "tripora_user_id";

/**
 * Get the current user ID from localStorage.
 * Returns null if not authenticated or running server-side.
 */
export function getUserId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(USER_ID_KEY);
}

/**
 * Returns headers with x-user-id from the authenticated user.
 * Falls back to empty object if not authenticated.
 * Use this instead of hardcoding "demo-user".
 */
export function getAuthHeaders(): Record<string, string> {
  const userId = getUserId();
  return userId ? { "x-user-id": userId } : {};
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export const DESTINATION_IMAGES: Record<string, string> = {
  bali: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=400&q=80",
  maldives: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=80",
  dubai: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=400&q=80",
  switzerland: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=400&q=80",
  thailand: "https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=400&q=80",
  japan: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=400&q=80",
  europe: "https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=400&q=80",
  default: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=400&q=80",
};

export function getDestinationImage(destination: string | null): string {
  if (!destination) return DESTINATION_IMAGES.default;
  const key = Object.keys(DESTINATION_IMAGES).find((k) =>
    destination.toLowerCase().includes(k),
  );
  return key ? DESTINATION_IMAGES[key] : DESTINATION_IMAGES.default;
}
