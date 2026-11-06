import { forwardRef, useId, useState } from 'react';
import { Check, Circle, Eye, EyeSlash, WarningCircle } from '@phosphor-icons/react';
import { validatePassword } from '../utils/passwordValidator';
import './PasswordField.css';

/**
 * Campo de senha das telas de conta (entrar, cadastro, redefinir, perfil).
 *
 * Cada tela tinha o seu: o cadastro anunciava "mínimo 9 caracteres" e aceitava
 * qualquer símbolo, enquanto o servidor exige 10 e uma lista fixa de símbolos
 * — a tela aprovava a senha e a API recusava. Os requisitos agora vêm de
 * utils/passwordValidator, que espelha o servidor.
 *
 * - `requisitos`: mostra a lista ao vivo (cadastro e senha nova)
 * - Avisa Caps Lock ligado: a causa mais comum de "senha incorreta".
 */
const PasswordField = forwardRef(function PasswordField({
  id, label, value, onChange, error, hint, requisitos = false, autoComplete = 'current-password', className = '', ...resto
}, ref) {
  const gerado = useId();
  const campoId = id || `senha-${gerado}`;
  const [visivel, setVisivel] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  const detalhes = requisitos ? validatePassword(value || '').details : null;
  const ids = [
    error && `${campoId}-erro`,
    capsLock && `${campoId}-caps`,
    hint && !error && `${campoId}-dica`,
    detalhes && `${campoId}-req`,
  ].filter(Boolean).join(' ') || undefined;

  // getModifierState so existe em evento de teclado/mouse; o blur desliga o
  // aviso para ele nao ficar preso na tela depois de sair do campo.
  const lerCaps = (e) => setCapsLock(Boolean(e.getModifierState?.('CapsLock')));

  return (
    <div className={`ui-field pw-field${error ? ' has-error' : ''} ${className}`}>
      <label htmlFor={campoId} className="ui-field-label">{label}</label>
      <div className="pw-wrap">
        <input
          ref={ref}
          id={campoId}
          type={visivel ? 'text' : 'password'}
          className="ui-input pw-input"
          value={value}
          onChange={onChange}
          onKeyUp={lerCaps}
          onKeyDown={lerCaps}
          onBlur={() => setCapsLock(false)}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={ids}
          {...resto}
        />
        <button
          type="button"
          className="pw-toggle"
          onClick={() => setVisivel((v) => !v)}
          aria-pressed={visivel}
          aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
        >
          {visivel ? <EyeSlash size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
        </button>
      </div>
      {capsLock && (
        <p id={`${campoId}-caps`} className="pw-caps" role="status">
          <WarningCircle size={16} aria-hidden="true" /> Caps Lock está ligado.
        </p>
      )}
      {error && <p id={`${campoId}-erro`} className="ui-field-error" role="alert">{error}</p>}
      {hint && !error && <p id={`${campoId}-dica`} className="ui-field-hint">{hint}</p>}
      {detalhes && (
        <ul id={`${campoId}-req`} className="pw-req" aria-label="Requisitos da senha">
          {Object.entries(detalhes).map(([chave, r]) => (
            <li key={chave} className={r.met ? 'is-ok' : ''}>
              {r.met ? <Check size={14} weight="bold" aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
              {r.message}
              <span className="visually-hidden">{r.met ? ' — atendido' : ' — falta'}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});

export default PasswordField;
