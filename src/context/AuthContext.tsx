import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { setAuthToken } from '../services/api-client';

export type UserRole = 'rider' | 'driver' | null;

export type AuthState = {
  token: string | null;
  userId: string | null;
  role: UserRole;
};

type AuthContextValue = {
  auth: AuthState;
  setAuth: (state: AuthState) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STORAGE_KEY = 'mini-uber-auth';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuthState] = useState<AuthState>(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { token: null, userId: null, role: null };
    try {
      return JSON.parse(raw) as AuthState;
    } catch {
      return { token: null, userId: null, role: null };
    }
  });

  useEffect(() => {
    setAuthToken(auth.token);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
  }, [auth]);

  const logout = () => {
    setAuthToken(null);
    setAuthState({ token: null, userId: null, role: null });
    localStorage.removeItem(STORAGE_KEY);
  };

  const setAuth = (state: AuthState) => {
    setAuthState(state);
  };

  const value = useMemo(() => ({ auth, setAuth, logout }), [auth]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
