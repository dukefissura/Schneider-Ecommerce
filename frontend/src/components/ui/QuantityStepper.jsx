import { useEffect, useState } from 'react';
import { Minus, Plus } from '@phosphor-icons/react';
import './QuantityStepper.css';

/**
 * Seletor de quantidade com limite (estoque).
 *
 * O campo aceita digitacao livre e so confirma no blur/Enter: antes, apagar
 * o "1" para digitar "12" jogava o valor direto para 1 (o minimo) no meio da
 * digitacao.
 */
export default function QuantityStepper({ value, onChange, min = 1, max = Infinity, label = 'Quantidade', size = 'md', disabled = false }) {
  const [rascunho, setRascunho] = useState(String(value));
  useEffect(() => { setRascunho(String(value)); }, [value]);

  const limitar = (n) => Math.min(Math.max(n, min), Number.isFinite(max) ? max : n);

  const confirmar = () => {
    const n = parseInt(rascunho, 10);
    const final = Number.isNaN(n) ? value : limitar(n);
    setRascunho(String(final));
    if (final !== value) onChange(final);
  };

  return (
    <div className={`ui-qty ui-qty--${size}`} role="group" aria-label={label}>
      <button
        type="button"
        className="ui-qty-btn"
        onClick={() => onChange(limitar(value - 1))}
        disabled={disabled || value <= min}
        aria-label={`Diminuir ${label.toLowerCase()}`}
      >
        <Minus size={16} weight="bold" aria-hidden="true" />
      </button>
      <input
        className="ui-qty-input"
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={rascunho}
        onChange={(e) => setRascunho(e.target.value.replace(/\D/g, '').slice(0, 4))}
        onBlur={confirmar}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); confirmar(); } }}
        aria-label={label}
        disabled={disabled}
      />
      <button
        type="button"
        className="ui-qty-btn"
        onClick={() => onChange(limitar(value + 1))}
        disabled={disabled || value >= max}
        aria-label={`Aumentar ${label.toLowerCase()}`}
        title={value >= max ? 'Quantidade máxima em estoque' : undefined}
      >
        <Plus size={16} weight="bold" aria-hidden="true" />
      </button>
    </div>
  );
}
