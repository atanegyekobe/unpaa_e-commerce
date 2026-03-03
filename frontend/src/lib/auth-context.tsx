"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "@/lib/api";

type User = {
  id: string;
  name: string;
  email: string;
  role: "customer" | "admin";
};

type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  login: (token: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoading: true,
  login: async () => {},
  logout: () => {},
  refreshUser: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const token = window.localStorage.getItem("ellora_token");
      if (!token) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      const response = await api.get("/auth/me");
      setUser(response.data.user);
    } catch {
      setUser(null);
      window.localStorage.removeItem("ellora_token");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const load = async () => {
      await refreshUser();
    };

    load();
  }, [refreshUser]);

  const login = async (token: string) => {
    window.localStorage.setItem("ellora_token", token);
    await refreshUser();
  };

  const logout = () => {
    window.localStorage.removeItem("ellora_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
