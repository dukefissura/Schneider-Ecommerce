import { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import './Auth.css';
import { EnvelopeSimple, Eye, EyeSlash, Lock } from '@phosphor-icons/react';
import { GoogleIcon, FacebookIcon } from '../components/BrandIcons';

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

const CHAVE_DESTINO_SOCIAL = 'login_destino';

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = safeRedirectPath(location.state?.from?.pathname);
  // O estado da rota de origem (ex.: "retirar na loja" escolhido no carrinho)
  // volta junto com o cliente.
  const fromState = location.state?.from?.state;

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
          // O login social sai do site e volta: o destino foi guardado antes
          // de sair (handleSocialLogin), senao o cliente que vinha do
          // checkout caia na home.
          const destino = safeRedirectPath(sessionStorage.getItem(CHAVE_DESTINO_SOCIAL));
          sessionStorage.removeItem(CHAVE_DESTINO_SOCIAL);
          window.location.replace(destino);
        }
      } catch {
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
      navigate(from, { replace: true, state: fromState });
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao fazer login');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = (provider) => {
    sessionStorage.setItem(CHAVE_DESTINO_SOCIAL, from);
    window.location.href = `/api/auth/${provider}`;
  };

  return (
    <div className="auth-container">
      <div className="auth-form">
        <h1>Entrar</h1>
        {from === '/checkout' && !error && (
          <div className="alert alert-info" role="status">
            Entre na sua conta para finalizar a compra. Seu carrinho continua salvo.
          </div>
        )}
        {error && <div className="alert alert-danger">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">E-mail</label>
            {/* Ícone dentro do campo: o padding à esquerda do input abre o
                espaço para ele, que é decorativo (aria-hidden) porque o
                <label> já nomeia o campo. */}
            <div className="input-with-icon">
              <EnvelopeSimple className="input-icon" size={18} aria-hidden="true" />
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="seu@email.com"
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password">Senha</label>
            <div className="input-with-icon">
              <Lock className="input-icon" size={18} aria-hidden="true" />
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Sua senha"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="input-action"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="auth-form-row">
            <Link to="/forgot-password" className="auth-inline-link">
              Esqueceu a senha?
            </Link>
          </div>

          <button type="submit" className="btn-primary btn-block" disabled={loading}>
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <div className="social-login">
          <p className="social-login-label">ou continue com</p>
          {/* Empilhados e de largura total, como no padrão de referência.
              Apenas Google e Facebook: são os únicos provedores configurados
              no backend (AuthController). */}
          <div className="social-buttons social-buttons--stacked">
            <button
              type="button"
              className="social-button google"
              onClick={() => handleSocialLogin('google')}
            >
              <GoogleIcon size={20} /> Continuar com Google
            </button>
            <button
              type="button"
              className="social-button facebook"
              onClick={() => handleSocialLogin('facebook')}
            >
              <FacebookIcon size={20} /> Continuar com Facebook
            </button>
          </div>
        </div>

        <p className="auth-link">
          Não tem conta? <Link to="/register">Cadastre-se</Link>
        </p>
      </div>
    </div>
  );
}
