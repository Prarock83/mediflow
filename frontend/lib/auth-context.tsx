"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from "react";
import { useRouter } from "next/navigation";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  /**
   * Verify existing session by calling GET /api/auth/me.
   * The httpOnly cookie is sent automatically by the browser.
   * Returns true if authenticated, false otherwise.
   */
  const checkAuth = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        method: "GET",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });

      if (!res.ok) {
        setUser(null);
        return false;
      }

      // /me only gives id + role; get full user from localStorage cache if available
      const cached = typeof window !== "undefined"
        ? localStorage.getItem("mediflow_user")
        : null;

      if (cached) {
        try {
          setUser(JSON.parse(cached));
          return true;
        } catch {
          // ignore corrupt cache
        }
      }

      // Minimal user from /me response
      const json = await res.json();
      setUser({ id: json.data.id, name: "", email: "", role: json.data.role });
      return true;
    } catch {
      setUser(null);
      return false;
    }
  }, []);

  // On mount, verify session
  useEffect(() => scheduleEffect(() => {
    checkAuth().finally(() => setIsLoading(false));
  }), [checkAuth]);

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json?.message || "Login failed");
    }

    const json = await res.json();
    const authUser: AuthUser = {
      id: json.data.user.id,
      name: json.data.user.name,
      email: json.data.user.email,
      role: json.data.user.role,
    };

    // Cache user object (not token — token is in httpOnly cookie)
    if (typeof window !== "undefined") {
      localStorage.setItem("mediflow_user", JSON.stringify(authUser));
    }

    setUser(authUser);
    return authUser;
  };

  const logout = async (): Promise<void> => {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Even if the request fails, clear client state
    }

    if (typeof window !== "undefined") {
      localStorage.removeItem("mediflow_user");
    }

    setUser(null);
    router.push("/login");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
