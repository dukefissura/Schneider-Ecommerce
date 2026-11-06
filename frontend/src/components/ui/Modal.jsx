import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from '@phosphor-icons/react';
import { useFocusTrap, useScrollLock, prefereMenosMovimento } from './a11y';
import useSwipe from '../../utils/useSwipe';
import './Modal.css';

const DURACAO_SAIDA_MS = 180;

/**
 * Mantem o conteudo montado durante a animacao de saida e so desmonta
 * depois dela. Sem isso o fechamento era um corte seco.
 */
function usePresenca(aberto) {
  const [montado, setMontado] = useState(aberto);
  const [saindo, setSaindo] = useState(false);

  useEffect(() => {
    if (aberto) {
      setMontado(true);
      setSaindo(false);
      return undefined;
    }
    if (!montado) return undefined;
    if (prefereMenosMovimento()) {
      setMontado(false);
      return undefined;
    }
    setSaindo(true);
    const t = setTimeout(() => { setMontado(false); setSaindo(false); }, DURACAO_SAIDA_MS);
    return () => clearTimeout(t);
  }, [aberto, montado]);

  return { montado, saindo };
}

const PUXAR_PARA_FECHAR_PX = 60;

/**
 * Gesto de fechar das gavetas no celular: a lateral fecha deslizando para
 * fora da tela; a de baixo, puxando a alça para baixo (o corpo dela rola na
 * vertical, então o gesto fica só no cabeçalho). O botão "Fechar" e o Esc
 * continuam valendo — o gesto é atalho, não o único caminho.
 */
function useGestoDeFechar(variant, onClose) {
  const lateral = useSwipe({
    onSwipeRight: variant === 'drawer-right' ? onClose : undefined,
    onSwipeLeft: variant === 'drawer-left' ? onClose : undefined,
  });
  const inicioY = useRef(null);
  const deBaixo = {
    onTouchStart: (e) => { inicioY.current = e.touches.length === 1 ? e.touches[0].clientY : null; },
    onTouchEnd: (e) => {
      const y0 = inicioY.current;
      inicioY.current = null;
      if (y0 !== null && e.changedTouches[0].clientY - y0 >= PUXAR_PARA_FECHAR_PX) onClose?.();
    },
    onTouchCancel: () => { inicioY.current = null; },
  };
  if (!onClose) return { painel: {}, cabecalho: {} };
  if (variant === 'drawer-right' || variant === 'drawer-left') return { painel: lateral, cabecalho: {} };
  if (variant === 'drawer-bottom') return { painel: {}, cabecalho: deBaixo };
  return { painel: {}, cabecalho: {} };
}

/**
 * Janela modal (role="dialog", aria-modal).
 *
 * Prende o foco, fecha com Esc e com clique no fundo (`fecharNoFundo`),
 * devolve o foco a quem abriu e trava a rolagem da pagina.
 *
 * @param {'modal'|'drawer-right'|'drawer-left'|'drawer-bottom'} [variant]
 */
export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  variant = 'modal',
  closeOnBackdrop = true,
  initialFocus,
  role = 'dialog',
  className = '',
}) {
  const { montado, saindo } = usePresenca(open);
  const painelRef = useRef(null);
  const tituloId = useId();
  const descricaoId = useId();
  const gesto = useGestoDeFechar(variant, onClose);

  useFocusTrap(painelRef, open && montado, { aoEsc: onClose, focoInicial: initialFocus });
  useScrollLock(open && montado);

  if (!montado) return null;

  return createPortal(
    <div className={`ui-modal-root ui-modal-root--${variant}${saindo ? ' is-leaving' : ''}`}>
      <div
        className="ui-modal-backdrop"
        aria-hidden="true"
        onMouseDown={closeOnBackdrop ? onClose : undefined}
      />
      <div
        ref={painelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={title ? tituloId : undefined}
        aria-describedby={description ? descricaoId : undefined}
        tabIndex={-1}
        className={`ui-modal ui-modal--${size} ${className}`}
        {...gesto.painel}
      >
        {variant === 'drawer-bottom' && <div className="ui-modal-handle" aria-hidden="true" {...gesto.cabecalho} />}
        {(title || onClose) && (
          <header className="ui-modal-header" {...gesto.cabecalho}>
            {title && <h2 id={tituloId} className="ui-modal-title">{title}</h2>}
            {onClose && (
              <button type="button" className="ui-modal-close" onClick={onClose} aria-label="Fechar">
                <X size={20} aria-hidden="true" />
              </button>
            )}
          </header>
        )}
        <div className="ui-modal-body">
          {description && <p id={descricaoId} className="ui-modal-description">{description}</p>}
          {children}
        </div>
        {footer && <footer className="ui-modal-footer">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

/** Painel lateral: o mesmo Modal com outra entrada. */
export function Drawer({ side = 'right', ...props }) {
  return <Modal variant={`drawer-${side}`} {...props} />;
}
