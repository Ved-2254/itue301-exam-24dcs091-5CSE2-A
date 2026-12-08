import { createContext, useContext, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);
const STORAGE_KEY = 'swiftparcel.auth';

// Restore the session after a page refresh.
const readStored = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { customer: null, token: null, role: null };
  } catch {
    return { customer: null, token: null, role: null };
  }
};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStored); // { customer, token, role }

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    const next = { customer: data.data, token: data.token, role: data.data.role };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setAuth(next);
    return next;
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setAuth({ customer: null, token: null, role: null });
  };

  return <AuthContext.Provider value={{ ...auth, login, logout }}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
