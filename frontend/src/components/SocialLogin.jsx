import { GoogleIcon, FacebookIcon } from './BrandIcons';

export const CHAVE_DESTINO_SOCIAL = 'login_destino';

/**
 * Botões de Google e Facebook (os únicos provedores configurados no
 * AuthController). O login social sai do site e volta para /login?code=…;
 * o destino fica guardado antes de sair — senão quem vinha do checkout caía
 * na home. O cadastro não guardava nada e usava outra cópia dos botões.
 */
export default function SocialLogin({ destino = '/' }) {
  const entrar = (provedor) => {
    try { sessionStorage.setItem(CHAVE_DESTINO_SOCIAL, destino); } catch { /* sem sessionStorage: volta para a home */ }
    window.location.href = `/api/auth/${provedor}`;
  };
  return (
    <div className="auth-social">
      <button type="button" className="auth-social-btn" onClick={() => entrar('google')}>
        <GoogleIcon size={20} /> Continuar com Google
      </button>
      <button type="button" className="auth-social-btn auth-social-btn--facebook" onClick={() => entrar('facebook')}>
        <FacebookIcon size={20} /> Continuar com Facebook
      </button>
    </div>
  );
}
