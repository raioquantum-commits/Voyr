"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { getAdminHeaders, resolveApiUrl } from "../lib/api-url";
import { fetchWithAuth } from "../lib/utils";

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: { email: string } | null;
}

export type ApiFetch = (path: string, init?: RequestInit) => Promise<Response>;

interface AuthContextValue extends AuthState {
  login: (email: string) => Promise<void>;
  verifyOtp: (email: string, otp: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  refreshAccessToken: () => Promise<void>;
  logout: () => Promise<void>;
  apiFetch: ApiFetch;
  adminFetch: ApiFetch;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";
const ACCESS_TOKEN_KEY = "tripora_access_token";
const REFRESH_TOKEN_KEY = "tripora_refresh_token";
const USER_KEY = "tripora_user";
const USER_ID_KEY = "tripora_user_id";

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const decoded = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function getStoredTokens() {
  if (typeof window === "undefined") return { accessToken: null, refreshToken: null };
  return {
    accessToken: localStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
  };
}

function storeTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  // Extract userId from JWT payload and store it
  const payload = decodeJwtPayload(accessToken);
  if (payload?.sub && typeof payload.sub === "string") {
    localStorage.setItem(USER_ID_KEY, payload.sub);
  }
}

function clearTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(USER_ID_KEY);
}

function getStoredUser(): { email: string } | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    console.warn("Corrupted user data in localStorage");
    return null;
  }
}

function storeUser(user: { email: string }) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function getStoredUserId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(USER_ID_KEY);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    isAuthenticated: false,
    isLoading: true,
    user: null,
  });

  useEffect(() => {
    const { accessToken } = getStoredTokens();
    const user = getStoredUser();
    const userId = getStoredUserId();
    if (accessToken && user && userId) {
      setState({ isAuthenticated: true, isLoading: false, user });
    } else {
      if (accessToken && user) {
        // Token exists but no userId — extract from JWT
        const payload = decodeJwtPayload(accessToken);
        if (payload?.sub && typeof payload.sub === 'string') {
          localStorage.setItem(USER_ID_KEY, payload.sub);
        }
      }
      setState({ isAuthenticated: false, isLoading: false, user: null });
    }
  }, []);

  const login = useCallback(async (email: string) => {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || "Failed to send OTP");
    }
  }, []);

  const verifyOtp = useCallback(async (email: string, otp: string) => {
    const res = await fetch(`${API_BASE_URL}/auth/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || "Invalid or expired OTP");
    }
    const { access_token, refresh_token } = await res.json();
    storeTokens(access_token, refresh_token);
    storeUser({ email });
    setState({ isAuthenticated: true, isLoading: false, user: { email } });
  }, []);

  const loginWithGoogle = useCallback(async (credential: string) => {
    const res = await fetch(`${API_BASE_URL}/auth/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credential }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || "Google sign in failed");
    }
    const { access_token, refresh_token } = await res.json();
    storeTokens(access_token, refresh_token);
    
    // Extract email from payload
    const payload = decodeJwtPayload(access_token);
    const email = payload?.email as string || "user@gmail.com";
    
    storeUser({ email });
    setState({ isAuthenticated: true, isLoading: false, user: { email } });
  }, []);

  const refreshAccessToken = useCallback(async () => {
    const { refreshToken } = getStoredTokens();
    if (!refreshToken) {
      clearTokens();
      setState({ isAuthenticated: false, isLoading: false, user: null });
      throw new Error("No refresh token available");
    }
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!res.ok) {
      clearTokens();
      setState({ isAuthenticated: false, isLoading: false, user: null });
      throw new Error("Session expired. Please log in again.");
    }
    const { access_token } = await res.json();
    localStorage.setItem(ACCESS_TOKEN_KEY, access_token);
    // Re-extract userId from refreshed token
    const payload = decodeJwtPayload(access_token);
    if (payload?.sub && typeof payload.sub === 'string') {
      localStorage.setItem(USER_ID_KEY, payload.sub);
    }
  }, []);

  const apiFetch = useCallback<ApiFetch>(
    (path, init = {}) => fetchWithAuth(resolveApiUrl(path), init, refreshAccessToken),
    [refreshAccessToken],
  );

  const adminFetch = useCallback<ApiFetch>(
    (path, init = {}) => {
      const headers = {
        ...getAdminHeaders(),
        ...(init.headers as Record<string, string> | undefined),
      };
      return apiFetch(path, { ...init, headers });
    },
    [apiFetch],
  );

  const logout = useCallback(async () => {
    const { refreshToken } = getStoredTokens();
    if (refreshToken) {
      try {
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refreshToken }),
        });
      } catch (err) {
        console.error("Failed to revoke refresh token", err);
      }
    }
    clearTokens();
    setState({ isAuthenticated: false, isLoading: false, user: null });
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      login,
      verifyOtp,
      loginWithGoogle,
      refreshAccessToken,
      logout,
      apiFetch,
      adminFetch,
    }),
    [state, login, verifyOtp, loginWithGoogle, refreshAccessToken, logout, apiFetch, adminFetch],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}

/** Authenticated API client bound to the current session. */
export function useApi() {
  const { apiFetch, adminFetch } = useAuth();
  return { apiFetch, adminFetch };
}
