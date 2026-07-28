import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import './Auth.css';
import { FacebookLogo, GoogleLogo } from '@phosphor-icons/react';

/**
 * Aceita apenas caminhos internos como destino pos-login.
 * Rejeita URLs absolutas ("https://evil.com"), protocol-relative ("//evil.com")
 * e variantes com barra invertida ("/\evil.com", "\\evil.com") — todas formas
 * conhecidas de transformar um redirect interno em open redirect.
 */
const safeRedirectPath = (path) => {
  if (typeof path !== 'string' || !path.startsWith('/')) return '/';
  const normalized = path.replace(/\\/g, '/');
  if (normalized.startsWith('//')) return '/';
  return normalized;
};

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = safeRedirectPath(location.state?.from?.pathname);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const code = params.get('code');

    if (!code) return;

    // Troca o código de uso único (emitido no redirect do login social) pelo
    // JWT real via POST — o token nunca trafega na URL/histórico do navegador.
    (async () => {
      try {
        const { data } = await api.post('/auth/exchange', { code });
        if (data?.token) {
          localStorage.setItem('token', data.token);
          window.location.replace('/');
        }
      } catch (err) {
        setError('Não foi possível concluir o login social. Tente novamente.');
      }
    })();
  }, [location.search, navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(formData.email, formData.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao fazer login');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = (provider) => {
    window.location.href = `/api/auth/${provider}`;
  };

  return (
    <div className="auth-container">
      <div className="auth-form">
        <h1>Entrar</h1>
        {error && <div className="alert alert-danger">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Senha</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>
          <button type="submit" className="btn-primary btn-block" disabled={loading}>
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <div className="social-login">
          <p className="social-login-label">Ou entre com</p>
          <div className="social-buttons">
            <button
              type="button"
              className="social-button google"
              onClick={() => handleSocialLogin('google')}
            >
              <GoogleLogo /> Google
            </button>
            <button
              type="button"
              className="social-button facebook"
              onClick={() => handleSocialLogin('facebook')}
            >
              <FacebookLogo /> Facebook
            </button>
          </div>
        </div>

        <p className="auth-link">
          <Link to="/forgot-password">Esqueceu a senha?</Link>
        </p>
        <p className="auth-link">
          Não tem conta? <Link to="/register">Cadastre-se</Link>
        </p>
      </div>
    </div>
  );
}
