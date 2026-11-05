import { useRef, useSyncExternalStore } from 'react';
import Modal from './Modal';
import Button from './Button';
import { assinar, lerEstado, responderConfirmacao } from './feedback';

/**
 * Desenha a confirmacao pedida por `confirmar()` na loja: o App monta fora do
 * admin, onde quem desenha e o admin/Confirmacao. A vitrine /admin/ui monta o seu.
 *
 * O foco inicial vai para "Cancelar" quando a acao e destrutiva: um Enter
 * reflexo nao apaga nada.
 */
export default function ConfirmHost() {
  const { confirmacao } = useSyncExternalStore(assinar, lerEstado, lerEstado);
  const cancelarRef = useRef(null);
  // A ultima confirmacao continua desenhada durante a animacao de saida;
  // sem isto o titulo sumia antes de a janela fechar.
  const ultima = useRef(null);
  if (confirmacao) ultima.current = confirmacao;
  const c = confirmacao || ultima.current;

  return (
    <Modal
      open={Boolean(confirmacao)}
      onClose={() => responderConfirmacao(false)}
      title={c?.title}
      size="sm"
      role="alertdialog"
      initialFocus={c?.danger ? cancelarRef : undefined}
      footer={c && (
        <>
          <Button ref={cancelarRef} variant="secondary" onClick={() => responderConfirmacao(false)}>
            {c.cancelLabel || 'Cancelar'}
          </Button>
          <Button variant={c.danger ? 'danger' : 'primary'} onClick={() => responderConfirmacao(true)}>
            {c.confirmLabel || 'Confirmar'}
          </Button>
        </>
      )}
    >
      {c?.message && <div className="ui-confirm-message">{c.message}</div>}
    </Modal>
  );
}
