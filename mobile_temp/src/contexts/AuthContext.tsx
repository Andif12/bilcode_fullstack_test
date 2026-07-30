import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { apiService } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Initialize session
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const storedToken = localStorage.getItem('auth_token');
        const storedUser = localStorage.getItem('auth_user');

        if (storedToken) {
          setToken(storedToken);
          apiService.setToken(storedToken);

          if (storedUser) {
            try {
              setUser(JSON.parse(storedUser));
            } catch {
              // ignore JSON parse fail
            }
          }

          try {
            // Fetch fresh user profile to validate session
            const freshUser = await apiService.get<User>('/user');
            setUser(freshUser);
            localStorage.setItem('auth_user', JSON.stringify(freshUser));
          } catch (error: any) {
            console.error('Session validation failed:', error);
            handleLogoutLocal();
          }
        }
      } catch (error) {
        console.error('Auth initialization failed:', error);
        handleLogoutLocal();
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    const handleUnauthorized = () => {
      handleLogoutLocal();
    };

    window.addEventListener('auth-unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth-unauthorized', handleUnauthorized);
    };
  }, []);

  const handleLogoutLocal = () => {
    setUser(null);
    setToken(null);
    apiService.setToken(null);
    localStorage.removeItem('auth_user');
  };

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const response = await apiService.post<{ user: User; token: string }>('/auth/login', {
        email,
        password,
      });
      
      const { user: loggedInUser, token: authToken } = response;

      if (loggedInUser.role !== 'member') {
        throw new Error('Access denied. Only project members can log in.');
      }

      setUser(loggedInUser);
      setToken(authToken);
      apiService.setToken(authToken);
      
      localStorage.setItem('auth_user', JSON.stringify(loggedInUser));
    } catch (error) {
      handleLogoutLocal();
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await apiService.post('/auth/logout');
    } catch (error) {
      console.warn('Backend logout failed, clearing local session:', error);
    } finally {
      handleLogoutLocal();
      setLoading(false);
    }
  };

  const isAuthenticated = !!token && !!user;

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
};
