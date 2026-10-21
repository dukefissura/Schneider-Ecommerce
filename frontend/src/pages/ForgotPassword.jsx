import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import './Auth.css';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setEmail(e.target.value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const response = await api.post('/users/forgot-password', { email });
      setMessage(response.data.message);
      setSubmitted(true);
      setEmail('');
      
      // Redirect to login after 5 seconds
      setTimeout(() => {
        navigate('/login');
      }, 5000);
    } catch (err) {
      const errorMsg = err.response?.data?.details || err.response?.data?.message || 'Erro ao processar solicitação';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-form">
        <h1>Recuperar senha</h1>
        
        {error && <div className="alert alert-danger">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        {!submitted ? (
          <>
            <p className="form-info">
              Digite seu email abaixo e enviaremos um link para redefinir sua senha.
            </p>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={email}
                  onChange={handleChange}
                  placeholder="seu@email.com"
                  required
                />
              </div>

              <button type="submit" className="btn-primary btn-block" disabled={loading}>
                {loading ? 'Enviando...' : 'Enviar Link de Recuperação'}
              </button>
            </form>

            <p className="auth-link">
              Lembrou a senha? <Link to="/login">Entrar</Link>
            </p>
          </>
        ) : (
          <div className="success-message">
            <p>Se houver uma conta com esse e-mail, enviamos o link para criar uma nova senha.</p>
            <p>Verifique sua caixa de entrada para o link de recuperação de senha.</p>
            <small>Redirecionando para login em alguns segundos...</small>
          </div>
        )}
      </div>
    </div>
  );
}
