import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiClient, tokenManager, type User } from '../utils/api';
import { HttpError } from '../utils/api/client';

export type { User };

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  checkAuthStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasSession, setHasSession] = useState(false);

  const checkAuthStatus = useCallback(async () => {
    try {
      setIsLoading(true);

      const token = await tokenManager.get();
      setHasSession(!!token);
      if (!token) {
        setUser(null);
        return;
      }

      try {
        const userData = await apiClient.getCurrentUser();
        setUser(userData ?? null);
        if (userData) await tokenManager.saveUser(userData).catch(() => {});
      } catch (error) {
        if (error instanceof HttpError && error.status === 401) {
          setUser(null);
          setHasSession(false);
          await tokenManager.remove();
        } else {
          const cachedUser = await tokenManager.getUser().catch(() => null);
          if (cachedUser) setUser(cachedUser);
        }
      }
    } catch (error) {
      console.error('Auth check failed:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const loginResponse = await apiClient.login(email, password);
    setUser(loginResponse.user);
    setHasSession(true);
    await tokenManager.saveUser(loginResponse.user).catch(() => {});
    return loginResponse.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.logout();
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      setUser(null);
      setHasSession(false);
    }
  }, []);

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      isLoading,
      isAuthenticated: hasSession,
      login,
      logout,
      checkAuthStatus,
    }),
    [user, isLoading, hasSession, login, logout, checkAuthStatus]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
