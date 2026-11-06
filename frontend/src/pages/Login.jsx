import { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Info, WarningCircle } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import PasswordField from '../components/PasswordField';
import SocialLogin, { CHAVE_DESTINO_SOCIAL } from '../components/SocialLogin';
import { mensagemDeErro } from '../utils/apiError';
import useDocumentTitle from '../utils/useDocumentTitle';
import './Auth.css';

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
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = safeRedirectPath(location.state?.from?.pathname);
  // O estado da rota de origem (ex.: "retirar na loja" e o cupom escolhidos
  // no carrinho) volta junto com o cliente.
  const fromState = location.state?.from?.state;
  const senhaRef = useRef(null);

  useDocumentTitle('Entrar');

  useEffect(() => {
    const code = new URLSearchParams(location.search).get('code');
    if (!code) return;

    // Troca o código de uso único (emitido no redirect do login social) pelo
    // JWT real via POST — o token nunca trafega na URL/histórico do navegador.
    (async () => {
      try {
        const { data } = await api.post('/auth/exchange', { code });
        if (data?.token) {
          localStorage.setItem('token', data.token);
          let destino = '/';
          try {
            destino = safeRedirectPath(sessionStorage.getItem(CHAVE_DESTINO_SOCIAL));
            sessionStorage.removeItem(CHAVE_DESTINO_SOCIAL);
          } catch { /* sem sessionStorage: home */ }
          window.location.replace(destino);
        }
      } catch {
        setError('Não foi possível concluir o login social. Tente de novo.');
      }
    })();
  }, [location.search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const novos = {};
    if (!email.trim()) novos.email = 'Informe o e-mail.';
    if (!senha) novos.senha = 'Informe a senha.';
    setErros(novos);
    if (novos.email) { document.getElementById('login-email')?.focus(); return; }
    if (novos.senha) { senhaRef.current?.focus(); return; }

    setLoading(true);
    try {
      await login(email.trim(), senha);
      navigate(from, { replace: true, state: fromState });
    } catch (err) {
      setError(err.response?.status === 429
        ? 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.'
        : mensagemDeErro(err, 'Não foi possível entrar. Tente de novo.'));
      senhaRef.current?.focus();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Entrar</h1>

        {from === '/checkout' && !error && (
          <p className="auth-notice" role="status">
            <Info size={18} aria-hidden="true" />
            Entre na sua conta para finalizar a compra. Seu carrinho continua salvo.
          </p>
        )}
        {error && (
          <p className="auth-notice auth-notice--error" role="alert">
            <WarningCircle size={18} aria-hidden="true" /> {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <Input
            id="login-email"
            label="E-mail"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(e) => { setEmail(e.target.value); setErros((x) => ({ ...x, email: undefined })); }}
            error={erros.email}
          />
          <PasswordField
            ref={senhaRef}
            label="Senha"
            value={senha}
            onChange={(e) => { setSenha(e.target.value); setErros((x) => ({ ...x, senha: undefined })); }}
            error={erros.senha}
            autoComplete="current-password"
          />
          <div className="auth-row">
            <Link to="/forgot-password" state={{ email }} className="auth-inline-link">
              Esqueci minha senha
            </Link>
          </div>
          <Button type="submit" size="lg" fullWidth loading={loading}>Entrar</Button>
        </form>

        <p className="auth-divider">ou</p>
        <SocialLogin destino={from} />

        <p className="auth-footer">
          Ainda não tem conta? <Link to="/register" state={location.state}>Criar conta</Link>
        </p>
      </div>
    </div>
  );
}
