import { forwardRef, useId } from 'react';
import './Choice.css';

/** Caixa de selecao com rotulo clicavel e marca animada. */
export const Checkbox = forwardRef(function Checkbox({ label, hint, id, className = '', ...resto }, ref) {
  const gerado = useId();
  const campoId = id || `chk-${gerado}`;
  return (
    <div className={`ui-choice ${className}`}>
      <input ref={ref} type="checkbox" id={campoId} className="ui-choice-input"
        aria-describedby={hint ? `${campoId}-dica` : undefined} {...resto} />
      <label htmlFor={campoId} className="ui-choice-label">
        <span className="ui-choice-box ui-choice-box--check" aria-hidden="true" />
        <span>{label}</span>
      </label>
      {hint && <p id={`${campoId}-dica`} className="ui-choice-hint">{hint}</p>}
    </div>
  );
});

/**
 * Grupo de opcoes exclusivas. Usa fieldset/legend: o leitor de tela anuncia
 * a pergunta ("Forma de entrega") junto de cada opcao, o que um <div> com
 * titulo solto nao faz.
 *
 * @param {Array<{value:string, label:React.ReactNode, hint?:React.ReactNode, disabled?:boolean}>} options
 */
export function RadioGroup({ legend, name, value, onChange, options = [], error, className = '', inline = false }) {
  const gerado = useId();
  const erroId = error ? `rg-${gerado}-erro` : undefined;
  return (
    <fieldset
      className={`ui-radio-group${inline ? ' ui-radio-group--inline' : ''} ${className}`}
      aria-describedby={erroId}
      aria-invalid={error ? true : undefined}
    >
      {legend && <legend className="ui-radio-legend">{legend}</legend>}
      {options.map((o) => {
        const id = `rg-${gerado}-${o.value}`;
        return (
          <div key={o.value} className="ui-choice">
            <input
              type="radio"
              id={id}
              name={name}
              value={o.value}
              checked={String(value) === String(o.value)}
              onChange={() => onChange?.(o.value)}
              disabled={o.disabled}
              className="ui-choice-input"
            />
            <label htmlFor={id} className="ui-choice-label">
              <span className="ui-choice-box ui-choice-box--radio" aria-hidden="true" />
              <span className="ui-choice-text">
                {o.label}
                {o.hint && <small className="ui-choice-hint">{o.hint}</small>}
              </span>
            </label>
          </div>
        );
      })}
      {error && <p id={erroId} className="ui-field-error" role="alert">{error}</p>}
    </fieldset>
  );
}
