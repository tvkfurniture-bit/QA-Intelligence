import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api';
import { Organisation, User } from '../types';

interface AuthContextValue {
  user: User | null;
  org: Organisation | null;
  loading: boolean;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  isOrgAdmin: boolean;
  isApprover: boolean;
  isViewer: boolean;
  login: (email: string, password: string) => Promise<User>;
  registerWithInvite: (payload: {
    invite_token: string;
    email: string;
    name: string;
    password: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [org, setOrg] = useState<Organisation | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setOrg(null);
      setLoading(false);
      return;
    }

    try {
      const res = await api.me();
      setUser(res.user);
      setOrg(res.org);
    } catch {
      setStoredToken('');
      setUser(null);
      setOrg(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (email: string, password: string) => {
    const session = await api.login(email, password);
    setStoredToken(session.token);
    setUser(session.user);
    setOrg(session.org);
    return session.user;
  }, []);

  const registerWithInvite = useCallback(
    async (payload: { invite_token: string; email: string; name: string; password: string }) => {
      const session = await api.registerWithInvite(payload);
      setStoredToken(session.token);
      setUser(session.user);
      setOrg(session.org);
      return session.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await api.logout();
      }
    } catch {
      // Clear local session regardless of server/network status
    } finally {
      setStoredToken('');
      setUser(null);
      setOrg(null);
    }
  }, []);

  const value: AuthContextValue = {
    user,
    org,
    loading,
    isAuthenticated: Boolean(user),
    isSuperAdmin: user?.role === 'SUPER_ADMIN',
    isOrgAdmin: user?.role === 'ORG_ADMIN',
    isApprover: user?.role === 'INSPECTOR' || user?.role === 'ORG_ADMIN',
    isViewer: user?.role === 'VIEWER',
    login,
    registerWithInvite,
    logout,
    refreshSession
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return ctx;
}
