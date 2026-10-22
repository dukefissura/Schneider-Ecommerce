import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { EnvelopeSimple, WarningCircle } from '@phosphor-icons/react';
import api from '../services/api';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import PasswordField from '../components/PasswordField';
import SocialLogin from '../components/SocialLogin';
import { validatePassword } from '../utils/passwordValidator';
import { cpfValido } from '../utils/masks';
import { camposDoErro, mensagemDeErro } from '../utils/apiError';
import useDocumentTitle from '../utils/useDocumentTitle';
import './Auth.css';

const VAZIO = { name: '', email: '', password: '', confirmPassword: '', phone: '', cpf: '' };

/** Erros por campo, na ordem da tela (o primeiro recebe o foco). */
function validar(f) {
  const e = {};
  if (f.name.trim().length < 3) e.name = 'Informe seu nome completo.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Confira o e-mail: o formato não é válido.';
  if (!validatePassword(f.password).valid) e.password = 'A senha ainda não atende a todos os requisitos abaixo.';
  if (!f.confirmPassword) e.confirmPassword = 'Repita a senha.';
  else if (f.confirmPassword !== f.password) e.confirmPassword = 'As senhas não coincidem.';
  const tel = f.phone.replace(/\D/g, '');
  if (tel && tel.length < 10) e.phone = 'Informe o telefone com DDD.';
  if (f.cpf && !cpfValido(f.cpf)) e.cpf = 'Confira o CPF.';
  return e;
}

export default function Register() {
  const [form, setForm] = useState(VAZIO);
  const [erros, setErros] = useState({});
  const [error, setError] = useState('');
  const [emailEmUso, setEmailEmUso] = useState(false);
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState('');
  const refs = { password: useRef(null), confirmPassword: useRef(null) };

  useDocumentTitle('Criar conta');

  const mudar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (erros[campo]) setErros((x) => ({ ...x, [campo]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setEmailEmUso(false);
    const novos = validar(form);
    setErros(novos);
    const primeiro = Object.keys(novos)[0];
    if (primeiro) {
      (refs[primeiro]?.current || document.getElementById(`cad-${primeiro}`))?.focus();
      return;
    }

    setLoading(true);
    try {
      await api.post('/users/register', {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        cpf: form.cpf.replace(/\D/g, ''),
        phone: form.phone.replace(/\D/g, ''),
      });
      setEmailSent(form.email.trim());
    } catch (err) {
      setError(mensagemDeErro(err, 'Não foi possível criar a conta. Tente de novo.'));
      setErros(camposDoErro(err));
      setEmailEmUso(err.response?.data?.code === 'EMAIL_EM_USO');
    } finally {
      setLoading(false);
    }
  };

  if (emailSent) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-result" role="status">
            <span className="auth-result-icon" aria-hidden="true"><EnvelopeSimple size={32} /></span>
            <h1>Confirme seu e-mail</h1>
            <p>Enviamos um link para <strong>{emailSent}</strong>. Abra o e-mail e toque no link para ativar a conta.</p>
            <p>Não chegou em alguns minutos? Procure na caixa de spam ou lixo eletrônico.</p>
          </div>
          <Button as={Link} to="/login" variant="secondary" fullWidth>Já confirmei, quero entrar</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card auth-card--wide">
        <h1 className="auth-title">Criar conta</h1>
        <p className="auth-lead">Com a conta você acompanha pedidos e salva endereços para a próxima compra.</p>

        {error && (
          <p className="auth-notice auth-notice--error" role="alert">
            <WarningCircle size={18} aria-hidden="true" />
            <span>
              {error}
              {emailEmUso && (
                <> <Link to="/login">Entrar</Link> ou <Link to="/forgot-password" state={{ email: form.email }}>recuperar a senha</Link>.</>
              )}
            </span>
          </p>
        )}

        <SocialLogin />
        <p className="auth-divider">ou cadastre com e-mail</p>

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <Input id="cad-name" label="Nome completo" autoComplete="name" value={form.name} onChange={mudar('name')} error={erros.name} />
          <Input
            id="cad-email"
            label="E-mail"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={form.email}
            onChange={mudar('email')}
            error={erros.email}
          />
          <PasswordField
            ref={refs.password}
            label="Senha"
            value={form.password}
            onChange={mudar('password')}
            error={erros.password}
            autoComplete="new-password"
            requisitos
          />
          <PasswordField
            ref={refs.confirmPassword}
            label="Repita a senha"
            value={form.confirmPassword}
            onChange={mudar('confirmPassword')}
            error={erros.confirmPassword}
            autoComplete="new-password"
          />
          <div className="auth-grid-2">
            <Input id="cad-phone" label="Telefone" optional mask="telefone" value={form.phone} onChange={mudar('phone')} error={erros.phone} />
            <Input
              id="cad-cpf"
              label="CPF"
              optional
              mask="cpf"
              value={form.cpf}
              onChange={mudar('cpf')}
              error={erros.cpf}
              hint="Agiliza o PIX: ele é pedido na hora de pagar."
            />
          </div>

          <Button type="submit" size="lg" fullWidth loading={loading}>Criar conta</Button>

          {/* Aceite no ponto da ação. Redigido para cobrir também a criação
              de conta por Google/Facebook, cujos botões ficam acima. */}
          <p className="auth-terms">
            Ao criar sua conta, você concorda com os <Link to="/termos-de-uso">Termos de Uso</Link> e
            com a <Link to="/politica-de-privacidade">Política de Privacidade</Link>.
          </p>
        </form>

        <p className="auth-footer">
          Já tem conta? <Link to="/login">Entrar</Link>
        </p>
      </div>
    </div>
  );
}
