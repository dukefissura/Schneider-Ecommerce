import { useEffect, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../services/api';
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

  useEffect(() => () => clearTimeout(redirectTimerRef.current), []);

  useEffect(() => {
    if (requestedRef.current) return;
    requestedRef.current = true;

    const token = searchParams.get('token');
    const email = searchParams.get('email');

    if (!token || !email) {
      setStatus('error');
      setMessage('Link de verificação inválido.');
      return;
    }

    api.get(`/users/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`)
      .then(res => {
        if (res.data?.token) localStorage.setItem('token', res.data.token);
        setStatus('success');
        setMessage('E-mail verificado com sucesso! Redirecionando...');
        // Recarrega em vez de navegar pela SPA: o AuthProvider só lê o token
        // do localStorage ao montar, então um navigate('/') levava o cliente
        // para a home deslogado até o próximo F5. Mesmo caminho do login
        // social em Login.jsx.
        redirectTimerRef.current = setTimeout(() => window.location.replace('/'), 2500);
      })
      .catch(err => {
        setStatus('error');
        setMessage(err.response?.data?.message || 'Erro ao verificar e-mail.');
      });
  }, [searchParams]);

  return (
    <div className="auth-container">
      <div className="auth-form" style={{ textAlign: 'center' }}>
        {status === 'loading' && (
          <>
            <div className="verify-spinner" />
            <h2>Verificando seu e-mail...</h2>
            <p style={{ color: '#888' }}>Aguarde um instante.</p>
          </>
        )}
        {status === 'success' && (
          <>
            <div className="verify-icon success">✓</div>
            <h2>Conta ativada!</h2>
            <p style={{ color: '#555' }}>{message}</p>
          </>
        )}
        {status === 'error' && (
          <>
            <div className="verify-icon error">✕</div>
            <h2>Link inválido</h2>
            <p style={{ color: '#e74c3c' }}>{message}</p>
            <Link to="/register" className="btn-primary btn-block" style={{ marginTop: 20 }}>
              Cadastrar novamente
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
