import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface AuthContextType {
  isAuthenticated: boolean;
  login: (username:string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const sha256 = async (str: string): Promise<ArrayBuffer> => {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  return crypto.subtle.digest('SHA-256', data);
};

const constantTimeCompare = (a: ArrayBuffer, b: ArrayBuffer): boolean => {
  const viewA = new Uint8Array(a);
  const viewB = new Uint8Array(b);
  let diff = viewA.length ^ viewB.length;
  for (let i = 0; i < viewA.length && i < viewB.length; i++) {
    diff |= viewA[i] ^ viewB[i];
  }
  return diff === 0;
}

// Demo credentials - in production, use a real backend
const ADMIN_CREDENTIALS = {
  username: 'admin',
  password: 'admin123',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const authStatus = localStorage.getItem('isAuthenticated');
    if (authStatus === 'true') {
      setIsAuthenticated(true);
    }
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    const usernameHash = await sha256(username);
    const passwordHash = await sha256(password);
    const adminUsernameHash = await sha256(ADMIN_CREDENTIALS.username);
    const adminPasswordHash = await sha256(ADMIN_CREDENTIALS.password);

    const usernameMatch = constantTimeCompare(usernameHash, adminUsernameHash);
    const passwordMatch = constantTimeCompare(passwordHash, adminPasswordHash);

    const success = !!((usernameMatch ? 1 : 0) & (passwordMatch ? 1 : 0));
    if (success) {
      setIsAuthenticated(true);
      localStorage.setItem('isAuthenticated', 'true');
    } else {
      setIsAuthenticated(false);
      localStorage.removeItem('isAuthenticated');
    }
    return success;
  };

  const logout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('isAuthenticated');
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
