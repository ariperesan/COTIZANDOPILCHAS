import React, { createContext, useContext, useState } from 'react';

interface AuthContextType {
  isAdminLoggedIn: boolean;
  loginAdmin: (password: string) => boolean;
  logoutAdmin: () => void;
  staffUser: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ADMIN_STORAGE_KEY = 'cp_admin_session_v1';
const VALID_PASSWORDS = ['pilchas2026', 'dragoncourt', 'adminpilchas'];

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem(ADMIN_STORAGE_KEY) === 'true';
  });
  const [staffUser, setStaffUser] = useState<string | null>(() => {
    return localStorage.getItem(ADMIN_STORAGE_KEY) === 'true' ? 'Staff Cotizando Pilchas' : null;
  });

  const loginAdmin = (password: string): boolean => {
    const cleanPass = password.trim().toLowerCase();
    if (VALID_PASSWORDS.includes(cleanPass)) {
      setIsAdminLoggedIn(true);
      setStaffUser('Staff Cotizando Pilchas');
      localStorage.setItem(ADMIN_STORAGE_KEY, 'true');
      return true;
    }
    return false;
  };

  const logoutAdmin = () => {
    setIsAdminLoggedIn(false);
    setStaffUser(null);
    localStorage.removeItem(ADMIN_STORAGE_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        isAdminLoggedIn,
        loginAdmin,
        logoutAdmin,
        staffUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
