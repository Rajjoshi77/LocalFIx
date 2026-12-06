import { createContext, useContext, useEffect, useState, useCallback } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [providerProfile, setProviderProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    try {
      const res = await api.get("/auth/me");
      setUser(res.data.user);
      setProviderProfile(res.data.providerProfile);
    } catch {
      setUser(null);
      setProviderProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const register = async (data) => {
    const res = await api.post("/auth/register", data);
    localStorage.setItem("token", res.data.token);
    await loadSession();
    return res.data;
  };

  const login = async (data) => {
    const res = await api.post("/auth/login", data);
    localStorage.setItem("token", res.data.token);
    await loadSession();
    return res.data;
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      localStorage.removeItem("token");
      setUser(null);
      setProviderProfile(null);
    }
  };

  // Used by pages to keep the cached provider profile in sync after updates
  const updateProviderProfile = (profile) => setProviderProfile(profile);
  const updateUser = (updates) =>
    setUser((prev) => (prev ? { ...prev, ...updates } : prev));

  const value = {
    user,
    providerProfile,
    loading,
    isAuthenticated: !!user,
    register,
    login,
    logout,
    setProviderProfile: updateProviderProfile,
    setUser: updateUser,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
