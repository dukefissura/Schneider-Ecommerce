import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { EnvelopeSimple, WarningCircle } from '@phosphor-icons/react';
import api from '../services/api';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import { mensagemDeErro } from '../utils/apiError';
import useDocumentTitle from '../utils/useDocumentTitle';
import './Auth.css';

export default function ForgotPassword() {
  const location = useLocation();
  // Vem preenchido quando o cliente clicou em "Esqueci minha senha" no login.
  const [email, setEmail] = useState(location.state?.email || '');
  const [erroCampo, setErroCampo] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [enviado, setEnviado] = useState('');

  useDocumentTitle('Recuperar senha');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErroCampo('Confira o e-mail: o formato não é válido.');
      document.getElementById('rec-email')?.focus();
      return;
    }
    setLoading(true);
    try {
      await api.post('/users/forgot-password', { email: email.trim() });
      setEnviado(email.trim());
    } catch (err) {
      setError(err.response?.status === 429
        ? 'Muitos pedidos seguidos. Espere alguns minutos e tente de novo.'
        : mensagemDeErro(err, 'Não foi possível enviar agora. Tente de novo.'));
    } finally {
      setLoading(false);
    }
  };

  // Sem redirecionar sozinho: antes a tela voltava ao login em 5 s, no meio
  // da leitura das instruções.
  if (enviado) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-result" role="status">
            <span className="auth-result-icon" aria-hidden="true"><EnvelopeSimple size={32} /></span>
            <h1>Confira seu e-mail</h1>
            {/* A resposta é a mesma exista ou não a conta: dizer "não achamos
                esse e-mail" revelaria quem é cliente da loja. */}
            <p>Se houver uma conta com <strong>{enviado}</strong>, enviamos um link para criar uma nova senha.</p>
            <p>Não chegou em alguns minutos? Procure na caixa de spam ou lixo eletrônico.</p>
          </div>
          <Button as={Link} to="/login" variant="secondary" fullWidth>Voltar para entrar</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Recuperar senha</h1>
        <p className="auth-lead">Informe o e-mail da sua conta. Enviaremos um link para você criar uma senha nova.</p>

        {error && (
          <p className="auth-notice auth-notice--error" role="alert">
            <WarningCircle size={18} aria-hidden="true" /> {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <Input
            id="rec-email"
            label="E-mail"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(e) => { setEmail(e.target.value); setErroCampo(''); }}
            error={erroCampo || undefined}
          />
          <Button type="submit" size="lg" fullWidth loading={loading}>Enviar link</Button>
        </form>

        <p className="auth-footer">
          Lembrou a senha? <Link to="/login">Entrar</Link>
        </p>
      </div>
    </div>
  );
}
