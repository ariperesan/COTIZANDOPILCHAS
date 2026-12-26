import React, { createContext, useContext, useEffect, useState } from 'react';
import { client, NotConnectedError, supabase } from '../db/supabase';

export type LoginResult = 'ok' | 'datos_incorrectos' | 'sin_permiso' | 'sin_conexion' | 'sin_configurar';

interface AuthContextType {
  isAdminLoggedIn: boolean;
  loginAdmin: (email: string, password: string) => Promise<LoginResult>;
  logoutAdmin: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Solo decide qué se muestra. Lo que se puede leer o cambiar lo controla la base. */
async function isStaff(userId: string): Promise<boolean> {
  const { data, error } = await client().from('staff').select('user_id').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return !!data;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);

  useEffect(() => {
    localStorage.removeItem('cp_admin_session_v1'); // sesión de la versión con clave fija
    if (!supabase) return;
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return;
      const ok = await isStaff(data.session.user.id).catch(() => false);
      if (alive) setIsAdminLoggedIn(ok);
    });
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') setIsAdminLoggedIn(false);
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const loginAdmin = async (email: string, password: string): Promise<LoginResult> => {
    try {
      const { data, error } = await client().auth.signInWithPassword({ email: email.trim(), password });
      if (error) return error.status === 400 ? 'datos_incorrectos' : 'sin_conexion';
      if (!(await isStaff(data.user.id))) {
        await client().auth.signOut({ scope: 'local' });
        return 'sin_permiso';
      }
      setIsAdminLoggedIn(true);
      return 'ok';
    } catch (e) {
      return e instanceof NotConnectedError ? 'sin_configurar' : 'sin_conexion';
    }
  };

  const logoutAdmin = async () => {
    setIsAdminLoggedIn(false);
    await supabase?.auth.signOut({ scope: 'local' });
  };

  return <AuthContext.Provider value={{ isAdminLoggedIn, loginAdmin, logoutAdmin }}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
