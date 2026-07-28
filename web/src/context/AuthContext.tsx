'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import api from '../services/api';

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'member';
  email_verified_at?: string;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  register: (name: string, email: string, password: string, role?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Load persisted session on client side
    const initAuth = async () => {
      try {
        const storedToken = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
          
          // Verify token is still valid with backend
          const response = await api.get('/api/user');
          setUser(response.data);
          localStorage.setItem('user', JSON.stringify(response.data));
        }
      } catch (err) {
        console.error('Session validation failed:', err);
        // Clear corrupt/expired state
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  // Simple route guard check
  useEffect(() => {
    if (!isLoading) {
      const publicPaths = ['/login', '/register'];
      const isPublic = publicPaths.includes(pathname || '');
      const loggedIn = !!token;

      if (!loggedIn && !isPublic) {
        router.replace('/login');
      } else if (loggedIn && isPublic) {
        router.replace('/dashboard');
      }
    }
  }, [token, isLoading, pathname, router]);

  const login = async (email: string, password: string) => {
    try {
      const response = await api.post('/api/auth/login', { email, password });
      const { user: loggedInUser, token: authToken } = response.data;

      // Update state
      setUser(loggedInUser);
      setToken(authToken);

      // Save credentials to localStorage
      localStorage.setItem('token', authToken);
      localStorage.setItem('user', JSON.stringify(loggedInUser));

      // Route based on role (PM -> web app, members only login via mobile, but we handle it gracefully here)
      router.push('/dashboard');
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Login failed. Please check credentials.';
      throw new Error(msg);
    }
  };

  const register = async (name: string, email: string, password: string, role = 'member') => {
    try {
      const response = await api.post('/api/auth/register', { name, email, password, role });
      const { user: registeredUser, token: authToken } = response.data;

      setUser(registeredUser);
      setToken(authToken);

      localStorage.setItem('token', authToken);
      localStorage.setItem('user', JSON.stringify(registeredUser));

      router.push('/dashboard');
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Registration failed.';
      throw new Error(msg);
    }
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      // Always clear state locally
      setUser(null);
      setToken(null);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      router.push('/login');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        isLoading,
        login,
        logout,
        register,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
