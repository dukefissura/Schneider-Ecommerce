import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('loading'); // loading | success | error
  const [message, setMessage] = useState('');
  const navigate = useNavigate();
  const { fetchUser } = useAuth();

  useEffect(() => {
    const token = searchParams.get('token');
    const email = searchParams.get('email');

    if (!token || !email) {
      setStatus('error');
      setMessage('Link de verificação inválido.');
      return;
    }

    api.get(`/users/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`)
      .then(res => {
        const { token: jwt, user } = res.data;
        if (jwt) {
          localStorage.setItem('token', jwt);
          api.defaults.headers.Authorization = `Bearer ${jwt}`;
        }
        setStatus('success');
        setMessage('E-mail verificado com sucesso! Redirecionando...');
        setTimeout(() => navigate('/'), 2500);
      })
      .catch(err => {
        setStatus('error');
        setMessage(err.response?.data?.message || 'Erro ao verificar e-mail.');
      });
  }, []);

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
