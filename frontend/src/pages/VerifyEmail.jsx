import { useEffect, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle, LinkBreak } from '@phosphor-icons/react';
import api from '../services/api';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import { mensagemDeErro } from '../utils/apiError';
import useDocumentTitle from '../utils/useDocumentTitle';
import './Auth.css';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('loading'); // loading | success | error
  const [message, setMessage] = useState('');
  // O token de verificação é de uso único. O StrictMode do dev executa o
  // efeito duas vezes, e a segunda chamada respondia "link inválido" por cima
  // do sucesso. A ref sobrevive a essa remontagem simulada.
  const requestedRef = useRef(false);
  const redirectTimerRef = useRef(null);

  useDocumentTitle('Confirmar e-mail');

  useEffect(() => () => clearTimeout(redirectTimerRef.current), []);

  useEffect(() => {
    if (requestedRef.current) return;
    requestedRef.current = true;

    const token = searchParams.get('token');
    const email = searchParams.get('email');

    if (!token || !email) {
      setStatus('error');
      setMessage('O link está incompleto. Abra de novo o link do e-mail.');
      return;
    }

    api.get(`/users/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`)
      .then(res => {
        if (res.data?.token) localStorage.setItem('token', res.data.token);
        setStatus('success');
        setMessage('E-mail confirmado. Você será levado à loja em instantes.');
        // Recarrega em vez de navegar pela SPA: o AuthProvider só lê o token
        // do localStorage ao montar, então um navigate('/') levava o cliente
        // para a home deslogado até o próximo F5. Mesmo caminho do login
        // social em Login.jsx.
        redirectTimerRef.current = setTimeout(() => window.location.replace('/'), 2500);
      })
      .catch(err => {
        setStatus('error');
        setMessage(mensagemDeErro(err, 'O link é inválido ou já foi usado.'));
      });
  }, [searchParams]);

  return (
    <div className="auth-page">
      <div className="auth-card">
        {status === 'loading' && (
          <div className="auth-result auth-result--neutral" role="status">
            <Spinner size="lg" label="Verificando seu e-mail" />
            <h1>Verificando seu e-mail…</h1>
          </div>
        )}
        {status === 'success' && (
          <div className="auth-result" role="status">
            <span className="auth-result-icon" aria-hidden="true"><CheckCircle size={32} /></span>
            <h1>Conta ativada</h1>
            <p>{message}</p>
          </div>
        )}
        {status === 'error' && (
          <>
            <div className="auth-result auth-result--error" role="alert">
              <span className="auth-result-icon" aria-hidden="true"><LinkBreak size={32} /></span>
              <h1>Não foi possível ativar a conta</h1>
              <p>{message}</p>
            </div>
            {/* O link de ativação é de uso único: se já foi usado, a conta
                provavelmente já está ativa e basta entrar. */}
            <Button as={Link} to="/login" fullWidth>Entrar</Button>
            <Button as={Link} to="/register" variant="ghost" fullWidth>Criar conta de novo</Button>
          </>
        )}
      </div>
    </div>
  );
}
