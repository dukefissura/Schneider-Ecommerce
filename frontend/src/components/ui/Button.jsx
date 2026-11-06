import { forwardRef } from 'react';
import Spinner from './Spinner';
import './Button.css';

/**
 * Botao da loja.
 *
 * - `variant`: primary | secondary | ghost | danger | link
 * - `size`: sm | md | lg
 * - `loading`: mostra o spinner, marca aria-busy e bloqueia novo clique sem
 *   mudar a largura (o texto fica invisivel, nao some do layout) — antes
 *   cada tela trocava o texto por "Salvando..." e o botao pulava de tamanho;
 * - `as`: renderiza como outro componente (ex.: Link do router) mantendo o
 *   visual.
 */
const Button = forwardRef(function Button({
  as: Componente = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  iconLeft = null,
  iconRight = null,
  className = '',
  children,
  type,
  ...resto
}, ref) {
  const eBotao = Componente === 'button';
  const classes = [
    'ui-btn',
    `ui-btn--${variant}`,
    `ui-btn--${size}`,
    fullWidth && 'ui-btn--full',
    loading && 'is-loading',
    className,
  ].filter(Boolean).join(' ');

  return (
    <Componente
      ref={ref}
      className={classes}
      type={eBotao ? type || 'button' : undefined}
      disabled={eBotao ? disabled || loading : undefined}
      aria-disabled={!eBotao && (disabled || loading) ? true : undefined}
      aria-busy={loading || undefined}
      {...resto}
    >
      <span className="ui-btn-content">
        {iconLeft && <span className="ui-btn-icon" aria-hidden="true">{iconLeft}</span>}
        {children}
        {iconRight && <span className="ui-btn-icon" aria-hidden="true">{iconRight}</span>}
      </span>
      {loading && <Spinner size="sm" className="ui-btn-spinner" label="Carregando" />}
    </Componente>
  );
});

export default Button;
