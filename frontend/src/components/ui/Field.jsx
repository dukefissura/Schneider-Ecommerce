import { forwardRef, useId } from 'react';
import { formatarCep, formatarCpf, formatarTelefone } from '../../utils/masks';
import './Field.css';

/* Teclado e preenchimento automatico por mascara. Antes so 7 dos 136 campos
   tinham autoComplete e 1 tinha inputMode: o celular abria o teclado de
   letras para CEP e CPF, e o navegador nao sugeria o endereco salvo. */
const MASCARAS = {
  cep: { formatar: formatarCep, inputMode: 'numeric', autoComplete: 'postal-code', maxLength: 9, placeholder: '00000-000' },
  cpf: { formatar: formatarCpf, inputMode: 'numeric', autoComplete: 'off', maxLength: 14, placeholder: '000.000.000-00' },
  telefone: { formatar: formatarTelefone, inputMode: 'tel', autoComplete: 'tel', maxLength: 15, placeholder: '(00) 00000-0000', type: 'tel' },
};

/** Liga rotulo, dica e erro ao controle; compartilhado pelos tres campos. */
function useCampo({ id, hint, error }) {
  const gerado = useId();
  const campoId = id || `campo-${gerado}`;
  const dicaId = hint ? `${campoId}-dica` : undefined;
  const erroId = error ? `${campoId}-erro` : undefined;
  const descritoPor = [erroId, dicaId].filter(Boolean).join(' ') || undefined;
  return { campoId, dicaId, erroId, descritoPor };
}

function Moldura({ campoId, label, hint, error, dicaId, erroId, required, opcional, className, children }) {
  return (
    <div className={`ui-field${error ? ' has-error' : ''}${className ? ` ${className}` : ''}`}>
      {label && (
        <label htmlFor={campoId} className="ui-field-label">
          {label}
          {required && <span className="ui-field-required" aria-hidden="true"> *</span>}
          {opcional && <span className="ui-field-optional"> (opcional)</span>}
        </label>
      )}
      {children}
      {hint && !error && <p id={dicaId} className="ui-field-hint">{hint}</p>}
      {error && <p id={erroId} className="ui-field-error" role="alert">{error}</p>}
    </div>
  );
}

/**
 * Campo de texto.
 *
 * @param {'cep'|'cpf'|'telefone'} [mask] formata a cada tecla e define
 *        inputMode/autoComplete adequados
 */
export const Input = forwardRef(function Input({
  id, label, hint, error, mask, required, optional, className, onChange, type = 'text', ...resto
}, ref) {
  const { campoId, dicaId, erroId, descritoPor } = useCampo({ id, hint, error });
  const m = mask ? MASCARAS[mask] : null;

  const aoMudar = (e) => {
    if (m) e.target.value = m.formatar(e.target.value);
    onChange?.(e);
  };

  return (
    <Moldura {...{ campoId, label, hint, error, dicaId, erroId, required, opcional: optional, className }}>
      <input
        ref={ref}
        id={campoId}
        type={m?.type || type}
        inputMode={m?.inputMode}
        autoComplete={m?.autoComplete}
        maxLength={m?.maxLength}
        placeholder={m?.placeholder}
        className="ui-input"
        aria-invalid={error ? true : undefined}
        aria-describedby={descritoPor}
        aria-required={required || undefined}
        required={required}
        onChange={aoMudar}
        {...resto}
      />
    </Moldura>
  );
});

export const Textarea = forwardRef(function Textarea({
  id, label, hint, error, required, optional, className, rows = 4, ...resto
}, ref) {
  const { campoId, dicaId, erroId, descritoPor } = useCampo({ id, hint, error });
  return (
    <Moldura {...{ campoId, label, hint, error, dicaId, erroId, required, opcional: optional, className }}>
      <textarea
        ref={ref}
        id={campoId}
        rows={rows}
        className="ui-input ui-textarea"
        aria-invalid={error ? true : undefined}
        aria-describedby={descritoPor}
        required={required}
        {...resto}
      />
    </Moldura>
  );
});

/** @param {Array<{value:string, label:string}>} options */
export const Select = forwardRef(function Select({
  id, label, hint, error, required, optional, className, options = [], placeholder, children, ...resto
}, ref) {
  const { campoId, dicaId, erroId, descritoPor } = useCampo({ id, hint, error });
  return (
    <Moldura {...{ campoId, label, hint, error, dicaId, erroId, required, opcional: optional, className }}>
      <select
        ref={ref}
        id={campoId}
        className="ui-input ui-select"
        aria-invalid={error ? true : undefined}
        aria-describedby={descritoPor}
        required={required}
        {...resto}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        {children}
      </select>
    </Moldura>
  );
});
