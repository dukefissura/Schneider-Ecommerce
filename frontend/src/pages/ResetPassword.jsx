import { useState, useEffect } from 'react';
import { Eye, EyeSlash } from '@phosphor-icons/react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import api from '../services/api';
import { getPasswordStrength } from '../utils/passwordValidator';
import './Auth.css';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get('token');
  const email = searchParams.get('email');

  const [formData, setFormData] = useState({
    newPassword: '',
    confirmPassword: '',
  });
  const [passwords, setPasswords] = useState({
    newPassword: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPasswords, setShowPasswords] = useState({
    newPassword: false,
    confirmPassword: false,
  });

  // Validar se token e email estão presentes
  useEffect(() => {
    if (!token || !email) {
      setError('Link inválido. Por favor, solicite um novo link de recuperação.');
    }
  }, [token, email]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setPasswords({ ...passwords, [name]: value });
  };

  const validatePasswords = () => {
    if (!formData.newPassword || !formData.confirmPassword) {
      setError('Por favor, preencha todos os campos');
      return false;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      setError('As senhas não coincidem');
      return false;
    }

    if (formData.newPassword.length < 10) {
      setError('A senha deve ter no mínimo 10 caracteres');
      return false;
    }

    // Check for required characters
    const hasUppercase = /[A-Z]/.test(formData.newPassword);
    const hasLowercase = /[a-z]/.test(formData.newPassword);
    const hasNumber = /[0-9]/.test(formData.newPassword);
    const hasSpecial = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(formData.newPassword);

    if (!hasUppercase) {
      setError('A senha deve conter pelo menos uma letra maiúscula');
      return false;
    }

    if (!hasLowercase) {
      setError('A senha deve conter pelo menos uma letra minúscula');
      return false;
    }

    if (!hasNumber) {
      setError('A senha deve conter pelo menos um número');
      return false;
    }

    if (!hasSpecial) {
      setError('A senha deve conter pelo menos um caractere especial (!@#$%^&*)');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validatePasswords()) {
      return;
    }

    setLoading(true);

    try {
      const response = await api.post('/users/reset-password', {
        token,
        email,
        newPassword: formData.newPassword,
        confirmPassword: formData.confirmPassword,
      });

      setSuccess(response.data.message);
      setFormData({ newPassword: '', confirmPassword: '' });
      setPasswords({ newPassword: '', confirmPassword: '' });

      // Redirect to login after 3 seconds
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (err) {
      const errorMsg = err.response?.data?.details || err.response?.data?.message || 'Erro ao redefinir senha';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const toggleShowPassword = (field) => {
    setShowPasswords({ ...showPasswords, [field]: !showPasswords[field] });
  };

  const getPasswordStrengthColor = (password) => {
    if (!password) return '#ccc';
    const strength = getPasswordStrength(password);
    switch (strength) {
      case 'weak':
        return '#dc3545';
      case 'fair':
        return '#ffc107';
      case 'good':
        return '#17a2b8';
      case 'strong':
        return '#28a745';
      default:
        return '#ccc';
    }
  };

  const getPasswordStrengthLabel = (password) => {
    if (!password) return 'Nenhuma';
    const strength = getPasswordStrength(password);
    const labels = {
      weak: 'Fraca',
      fair: 'Moderada',
      good: 'Boa',
      strong: 'Forte',
    };
    return labels[strength] || 'Desconhecida';
  };

  if (!token || !email) {
    return (
      <div className="auth-container">
        <div className="auth-form">
          <h1>Link inválido</h1>
          <div className="alert alert-danger">
            Este link de recuperação é inválido ou expirou. Por favor, solicite um novo link.
          </div>
          <Link to="/forgot-password" className="btn-primary btn-block">
            Solicitar Novo Link
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-form">
        <h1>Redefinir senha</h1>

        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="newPassword">Nova senha</label>
            <div className="password-input-wrapper">
              <input
                type={showPasswords.newPassword ? 'text' : 'password'}
                id="newPassword"
                name="newPassword"
                value={formData.newPassword}
                onChange={handleChange}
                placeholder="Digite sua nova senha"
                required
              />
              <button
                type="button"
                className="toggle-password"
                onClick={() => toggleShowPassword('newPassword')}
                aria-label={showPasswords.newPassword ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {showPasswords.newPassword ? <EyeSlash aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </button>
            </div>
            {formData.newPassword && (
              <div className="password-strength">
                <div className="strength-bar">
                  <div
                    className="strength-indicator"
                    style={{
                      width: `${(getPasswordStrength(formData.newPassword).length / 6) * 100}%`,
                      backgroundColor: getPasswordStrengthColor(formData.newPassword),
                    }}
                  ></div>
                </div>
                <small>
                  Força da senha: <span style={{ color: getPasswordStrengthColor(formData.newPassword) }}>
                    {getPasswordStrengthLabel(formData.newPassword)}
                  </span>
                </small>
              </div>
            )}
            <small className="password-requirements">
              <p>A senha deve conter:</p>
              <ul>
                <li>Mínimo 10 caracteres</li>
                <li>Pelo menos uma letra maiúscula (A-Z)</li>
                <li>Pelo menos uma letra minúscula (a-z)</li>
                <li>Pelo menos um número (0-9)</li>
                <li>Pelo menos um caractere especial (!@#$%^&*)</li>
              </ul>
            </small>
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirmar senha</label>
            <div className="password-input-wrapper">
              <input
                type={showPasswords.confirmPassword ? 'text' : 'password'}
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirme sua nova senha"
                required
              />
              <button
                type="button"
                className="toggle-password"
                onClick={() => toggleShowPassword('confirmPassword')}
                aria-label={showPasswords.confirmPassword ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {showPasswords.confirmPassword ? <EyeSlash aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </button>
            </div>
            {formData.confirmPassword && (
              <small className={formData.newPassword === formData.confirmPassword ? 'text-success' : 'text-danger'}>
                {formData.newPassword === formData.confirmPassword ? '✓ Senhas coincidem' : '✗ Senhas não coincidem'}
              </small>
            )}
          </div>

          <button type="submit" className="btn-primary btn-block" disabled={loading}>
            {loading ? 'Redefinindo...' : 'Redefinir senha'}
          </button>
        </form>

        <p className="auth-link">
          Lembrou a senha? <Link to="/login">Entrar</Link>
        </p>
      </div>
    </div>
  );
}
