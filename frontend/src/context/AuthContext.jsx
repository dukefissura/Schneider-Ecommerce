import React, { createContext, useState, useEffect } from 'react';
import api from '../services/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token') || null);

  useEffect(() => {
    if (token) {
      api.defaults.headers.Authorization = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUser = async () => {
    try {
      const response = await api.get('/users/profile');
      if (response.data && response.data.id) {
        setUser(response.data);
      } else {
        throw new Error('Invalid user data');
      }
    } catch (error) {
      const status = error?.response?.status;
      // Only clear session when token is invalid/expired.
      if (status === 401 || status === 403) {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const register = async (data) => {
    setLoading(true);
    try {
      const response = await api.post('/users/register', data);
      // Backend returns no token on registration — email verification is required.
      // Only set auth state if a token is returned (e.g., social login path).
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
        setToken(response.data.token);
        setUser(response.data.user);
        api.defaults.headers.Authorization = `Bearer ${response.data.token}`;
      }
      return response.data;
    } finally {
      // O erro sobe para quem chamou tratar; o finally garante que o loading
      // seja desligado nos dois caminhos (antes havia um catch que apenas
      // relançava o erro, sem efeito algum).
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    setLoading(true);
    try {
      const response = await api.post('/users/login', { email, password });
      localStorage.setItem('token', response.data.token);
      setToken(response.data.token);
      setUser(response.data.user);
      api.defaults.headers.Authorization = `Bearer ${response.data.token}`;
      return response.data;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    // Revoga o token no servidor (best-effort, não bloqueia o logout local
    // se a chamada falhar/network estiver offline).
    api.post('/users/logout').catch(() => {});
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    api.defaults.headers.Authorization = '';
  };

  const isAdmin = () => user?.role === 'admin';

  // Depois de salvar o perfil: sem isto o cabecalho e os formularios
  // continuavam com o nome antigo ate recarregar a pagina.
  const atualizarUsuario = (dados) => setUser((atual) => (atual ? { ...atual, ...dados } : atual));

  return (
    <AuthContext.Provider value={{ user, loading, token, register, login, logout, isAdmin, atualizarUsuario }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => React.useContext(AuthContext);
