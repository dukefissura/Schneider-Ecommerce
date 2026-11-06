import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, LinkBreak, WarningCircle } from '@phosphor-icons/react';
import api from '../services/api';
import Button from '../components/ui/Button';
import PasswordField from '../components/PasswordField';
import { validatePassword } from '../utils/passwordValidator';
import { mensagemDeErro } from '../utils/apiError';
import useDocumentTitle from '../utils/useDocumentTitle';
import './Auth.css';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const email = searchParams.get('email');

  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erros, setErros] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [pronto, setPronto] = useState(false);
  const senhaRef = useRef(null);
  const confirmaRef = useRef(null);

  useDocumentTitle('Criar nova senha');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const novos = {};
    if (!validatePassword(senha).valid) novos.senha = 'A senha ainda não atende a todos os requisitos abaixo.';
    if (!confirmacao) novos.confirmacao = 'Repita a senha.';
    else if (confirmacao !== senha) novos.confirmacao = 'As senhas não coincidem.';
    setErros(novos);
    if (novos.senha) { senhaRef.current?.focus(); return; }
    if (novos.confirmacao) { confirmaRef.current?.focus(); return; }

    setLoading(true);
    try {
      await api.post('/users/reset-password', { token, email, newPassword: senha, confirmPassword: confirmacao });
      // Sem voltar sozinho ao login em 3 s, como antes: o cliente decide.
      setPronto(true);
    } catch (err) {
      setError(mensagemDeErro(err, 'Não foi possível redefinir a senha. Tente de novo.'));
    } finally {
      setLoading(false);
    }
  };

  if (!token || !email) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-result auth-result--error" role="alert">
            <span className="auth-result-icon" aria-hidden="true"><LinkBreak size={32} /></span>
            <h1>Link incompleto</h1>
            <p>Abra de novo o link do e-mail ou peça um novo.</p>
          </div>
          <Button as={Link} to="/forgot-password" fullWidth>Pedir novo link</Button>
        </div>
      </div>
    );
  }

  if (pronto) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-result" role="status">
            <span className="auth-result-icon" aria-hidden="true"><CheckCircle size={32} /></span>
            <h1>Senha redefinida</h1>
            <p>Já pode entrar com a senha nova.</p>
          </div>
          <Button as={Link} to="/login" fullWidth>Entrar</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Criar nova senha</h1>
        <p className="auth-lead">Para a conta <strong>{email}</strong>.</p>

        {error && (
          <p className="auth-notice auth-notice--error" role="alert">
            <WarningCircle size={18} aria-hidden="true" />
            <span>{error} <Link to="/forgot-password" state={{ email }}>Pedir novo link</Link></span>
          </p>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <PasswordField
            ref={senhaRef}
            label="Nova senha"
            value={senha}
            onChange={(e) => { setSenha(e.target.value); setErros((x) => ({ ...x, senha: undefined })); }}
            error={erros.senha}
            autoComplete="new-password"
            requisitos
          />
          <PasswordField
            ref={confirmaRef}
            label="Repita a nova senha"
            value={confirmacao}
            onChange={(e) => { setConfirmacao(e.target.value); setErros((x) => ({ ...x, confirmacao: undefined })); }}
            error={erros.confirmacao}
            autoComplete="new-password"
          />
          <Button type="submit" size="lg" fullWidth loading={loading}>Salvar nova senha</Button>
        </form>
      </div>
    </div>
  );
}
