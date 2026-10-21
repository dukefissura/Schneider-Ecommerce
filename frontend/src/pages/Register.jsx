import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import './Auth.css';
import { Eye, EyeSlash } from '@phosphor-icons/react';
import { GoogleIcon, FacebookIcon } from '../components/BrandIcons';

function PasswordStrength({ password }) {
  const checks = [
    { label: 'Mínimo 9 caracteres', ok: password.length >= 9 },
    { label: 'Letra maiúscula', ok: /[A-Z]/.test(password) },
    { label: 'Letra minúscula', ok: /[a-z]/.test(password) },
    { label: 'Número', ok: /\d/.test(password) },
    { label: 'Caractere especial (!@#...)', ok: /[^A-Za-z0-9]/.test(password) },
  ];
  const score = checks.filter(c => c.ok).length;
  const colors = ['#e74c3c', '#e67e22', '#f39c12', '#2ecc71', '#27ae60'];
  const labels = ['Muito fraca', 'Fraca', 'Razoável', 'Boa', 'Forte'];

  if (!password) return null;
  return (
    <div className="password-strength">
      <div className="strength-bar">
        <div className="strength-indicator" style={{ width: `${(score / 5) * 100}%`, background: colors[score - 1] || '#eee' }} />
      </div>
      <small style={{ color: colors[score - 1] }}>{labels[score - 1] || ''}</small>
      <ul className="strength-checklist">
        {checks.map(c => (
          <li key={c.label} className={c.ok ? 'ok' : ''}>{c.ok ? '✓' : '○'} {c.label}</li>
        ))}
      </ul>
    </div>
  );
}

export default function Register() {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '', phone: '', cpf: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const formatCPF = (v) => {
    return v.replace(/\D/g, '').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2').slice(0, 14);
  };

  const formatPhone = (v) => {
    return v.replace(/\D/g, '').replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d{4})$/, '$1-$2').slice(0, 15);
  };

  const handleSpecialChange = (e) => {
    const { name, value } = e.target;
    if (name === 'cpf') { setFormData(f => ({ ...f, cpf: formatCPF(value) })); return; }
    if (name === 'phone') { setFormData(f => ({ ...f, phone: formatPhone(value) })); return; }
    handleChange(e);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    setLoading(true);
    try {
      const { confirmPassword, ...data } = formData;
      await api.post('/users/register', {
        ...data,
        cpf: data.cpf.replace(/\D/g, ''),
        phone: data.phone.replace(/\D/g, ''),
      });
      setEmailSent(true);
    } catch (err) {
      setError(err.response?.data?.details || err.response?.data?.message || 'Erro ao registrar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = (provider) => {
    window.location.href = `/api/auth/${provider}`;
  };

  if (emailSent) {
    return (
      <div className="auth-container">
        <div className="auth-form" style={{ textAlign: 'center' }}>
          <div className="verify-icon success">✉</div>
          <h2>Confirme seu e-mail</h2>
          <p style={{ color: '#555', lineHeight: 1.6 }}>
            Enviamos um link de confirmação para <strong>{formData.email}</strong>.<br />
            Clique no link para ativar sua conta.
          </p>
          <p style={{ color: '#aaa', fontSize: 13, marginTop: 16 }}>
            Não recebeu? Verifique a caixa de spam.
          </p>
          <Link to="/login" className="auth-link" style={{ display: 'block', marginTop: 20 }}>Já verificou? Entrar</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-form">
        <h1>Criar conta</h1>
        <p className="form-info">Preencha os dados abaixo para se cadastrar</p>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="social-login">
          <div className="social-buttons">
            <button type="button" className="social-button google" onClick={() => handleSocialLogin('google')}>
              <GoogleIcon size={20} /> Continuar com Google
            </button>
            <button type="button" className="social-button facebook" onClick={() => handleSocialLogin('facebook')}>
              <FacebookIcon size={20} /> Continuar com Facebook
            </button>
          </div>
        </div>

        <div className="auth-divider"><span>ou cadastre com e-mail</span></div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Nome completo</label>
            <input type="text" id="name" name="name" value={formData.name} onChange={handleChange} placeholder="Seu nome completo" required autoComplete="name" />
          </div>

          <div className="form-group">
            <label htmlFor="email">E-mail</label>
            <input type="email" id="email" name="email" value={formData.email} onChange={handleChange} placeholder="voce@email.com" required autoComplete="email" />
          </div>

          <div className="form-group">
            <label htmlFor="password">Senha</label>
            <div className="password-input-wrapper">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Crie uma senha forte"
                required
                autoComplete="new-password"
              />
              <button type="button" className="toggle-password" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={showPassword}>
                {showPassword ? <EyeSlash /> : <Eye />}
              </button>
            </div>
            <PasswordStrength password={formData.password} />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirmar senha</label>
            <div className="password-input-wrapper">
              <input
                type={showConfirm ? 'text' : 'password'}
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Repita a senha"
                required
                autoComplete="new-password"
              />
              <button type="button" className="toggle-password" onClick={() => setShowConfirm(v => !v)} aria-label={showConfirm ? 'Ocultar confirmação da senha' : 'Mostrar confirmação da senha'} aria-pressed={showConfirm}>
                {showConfirm ? <EyeSlash /> : <Eye />}
              </button>
            </div>
            {formData.confirmPassword && formData.password !== formData.confirmPassword && (
              <small className="text-danger">As senhas não coincidem</small>
            )}
            {formData.confirmPassword && formData.password === formData.confirmPassword && formData.password && (
              <small className="text-success">✓ Senhas coincidem</small>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="phone">Telefone <span className="optional">(opcional)</span></label>
              <input type="tel" id="phone" name="phone" value={formData.phone} onChange={handleSpecialChange} placeholder="(55) 99999-9999" autoComplete="tel" />
            </div>
            <div className="form-group">
              <label htmlFor="cpf">CPF <span className="optional">(opcional)</span></label>
              <input type="text" id="cpf" name="cpf" value={formData.cpf} onChange={handleSpecialChange} placeholder="000.000.000-00" inputMode="numeric" />
            </div>
          </div>

          <button type="submit" className="btn-primary btn-block" disabled={loading}>
            {loading ? 'Criando conta...' : 'Criar conta'}
          </button>

          {/* Aviso de aceite no ponto da ação. Redigido para cobrir também a
              criação de conta por Google/Facebook, cujos botões ficam acima
              nesta mesma tela. */}
          <p className="auth-terms-notice">
            Ao criar sua conta, você concorda com os{' '}
            <Link to="/termos-de-uso">Termos de Uso</Link> e com a{' '}
            <Link to="/politica-de-privacidade">Política de Privacidade</Link>.
          </p>
        </form>

        <p className="auth-link" style={{ marginTop: 20 }}>
          Já tem conta? <Link to="/login">Entrar</Link>
        </p>
      </div>
    </div>
  );
}
