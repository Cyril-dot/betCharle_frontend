import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

interface User {
  userId: string;
  fullName: string;
  email: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (data: { token: string; refreshToken: string; userId: string; fullName: string; email: string; role: string }) => void;
  adminLogin: (data: { token: string; refreshToken: string; adminId: string; fullName: string; email: string; role: string }) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem("auth_token");
    const savedUser = localStorage.getItem("auth_user");
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setIsLoading(false);
  }, []);

  const login = useCallback((data: any) => {
    localStorage.setItem("auth_token", data.token);
    localStorage.setItem("auth_refresh_token", data.refreshToken);
    const u = { userId: data.userId, fullName: data.fullName, email: data.email, role: data.role };
    localStorage.setItem("auth_user", JSON.stringify(u));
    setToken(data.token);
    setUser(u);
  }, []);

  const adminLogin = useCallback((data: any) => {
    localStorage.setItem("auth_token", data.token);
    localStorage.setItem("auth_refresh_token", data.refreshToken);
    const u = { userId: data.adminId, fullName: data.fullName, email: data.email, role: data.role };
    localStorage.setItem("auth_user", JSON.stringify(u));
    setToken(data.token);
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_refresh_token");
    localStorage.removeItem("auth_user");
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        isAdmin: user?.role === "ADMIN",
        login,
        adminLogin,
        logout,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
