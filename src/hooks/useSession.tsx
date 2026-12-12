'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import type { UserProfile } from '@/models';
import { authService, toastService } from '@/services';

interface SessionContextValue {
  user: UserProfile | null;
  loading: boolean;
  refreshSession: () => Promise<UserProfile | null>;
  setUser: (user: UserProfile | null) => void;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const refreshSession = useCallback(async () => {
    setLoading(true);
    try {
      const resolved = await authService.getMe();
      setUser(resolved);
      return resolved;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
    toastService.info('You have been signed out.');
    router.push('/login');
    router.refresh();
  }, [router]);

  return (
    <SessionContext.Provider value={{ user, loading, refreshSession, setUser, logout }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return ctx;
}
