import { X } from '@phosphor-icons/react';
import './Badge.css';

/**
 * Selo curto de estado ("Esgotado", "Pago").
 * @param {'neutral'|'primary'|'success'|'danger'|'warning'|'info'} tone
 */
export default function Badge({ tone = 'neutral', children, className = '' }) {
  return <span className={`ui-badge ui-badge--${tone} ${className}`}>{children}</span>;
}

/** Etiqueta removivel, usada nos filtros ativos da listagem. */
export function Tag({ children, onRemove, removeLabel }) {
  return (
    <span className="ui-tag">
      {children}
      {onRemove && (
        <button type="button" className="ui-tag-remove" onClick={onRemove} aria-label={removeLabel || `Remover ${children}`}>
          <X size={12} weight="bold" aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
