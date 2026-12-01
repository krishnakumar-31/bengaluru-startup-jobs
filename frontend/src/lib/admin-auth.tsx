"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { useRouter } from "next/navigation";
import { AdminProfileResponse } from "@/types";

interface AdminAuthContextType {
  admin: AdminProfileResponse | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAdmin: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(
  undefined
);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminProfileResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();

  const refreshAdmin = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/admin/auth/me", {
        headers: { "Cache-Control": "no-cache" },
      });
      if (res.ok) {
        const data = await res.json();
        setAdmin(data);
      } else {
        setAdmin(null);
      }
    } catch {
      setAdmin(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAdmin();
  }, [refreshAdmin]);

  const login = async (username: string, password: string) => {
    const res = await fetch("/api/v1/admin/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || "Authentication failed");
    }

    await refreshAdmin();
    router.push("/admin/dashboard");
  };

  const logout = async () => {
    try {
      const csrfCookie = document.cookie
        .split("; ")
        .find((row) => row.startsWith("admin_csrf="))
        ?.split("=")[1];

      await fetch("/api/v1/admin/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(csrfCookie ? { "x-csrf-token": csrfCookie } : {}),
        },
      });
    } catch (err) {
      console.error("Logout request error:", err);
    } finally {
      setAdmin(null);
      router.push("/admin/login");
    }
  };

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        isLoading,
        login,
        logout,
        refreshAdmin,
        refreshProfile: refreshAdmin,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextType {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error("useAdminAuth must be used within an AdminAuthProvider");
  }
  return context;
}
