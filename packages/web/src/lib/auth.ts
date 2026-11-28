import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import React from 'react';

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  tenantId: string;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  login: (accessToken: string, user: AuthUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setTokenState] = useState<string | null>(null);

  const login = useCallback((accessToken: string, authUser: AuthUser) => {
    setTokenState(accessToken);
    setUser(authUser);
  }, []);

  const logout = useCallback(() => {
    setTokenState(null);
    setUser(null);
  }, []);

  return React.createElement(
    AuthContext.Provider,
    { value: { user, token, login, logout } },
    children,
  );
}
