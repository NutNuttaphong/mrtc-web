import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, clearLegacyStoredToken } from '../api/client';
import { AuthResponse, UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  setSession: (auth: AuthResponse) => void;
  updateUserState: (profile: UserProfile) => void;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    clearLegacyStoredToken();
    try {
      const session = await apiFetch<{ authenticated: boolean; user: UserProfile | null }>(
        '/auth/session',
      );
      setUser(session.authenticated ? session.user : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const setSession = useCallback((auth: AuthResponse) => {
    clearLegacyStoredToken();
    setUser(auth.user);
  }, []);

  const updateUserState = useCallback((profile: UserProfile) => {
    setUser(profile);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // Even if session already expired, still clear client state cleanly
    } finally {
      clearLegacyStoredToken();
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, setSession, updateUserState, refreshProfile, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
