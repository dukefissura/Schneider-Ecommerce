import { useSyncExternalStore } from 'react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from '@/components/shadcn/alert-dialog';
import { assinar, lerEstado, responderConfirmacao } from '../ui/feedback';
import useFocoDeVolta from './useFocoDeVolta';

/**
 * Desenha a confirmação pedida por `confirmar()` nas telas do admin. Precisa ser
 * do Radix: aberta sobre uma janela dele, a confirmação da loja ficaria sem
 * clique e sem foco, porque ele trava tudo o que está fora das próprias camadas.
 *
 * O foco inicial vai para "Cancelar" (padrão do AlertDialog): um Enter reflexo
 * não apaga nada.
 */
export default function Confirmacao() {
  const { confirmacao: c } = useSyncExternalStore(assinar, lerEstado, lerEstado);
  const foco = useFocoDeVolta();

  return (
    <AlertDialog open={Boolean(c)} onOpenChange={(aberta) => { if (!aberta) responderConfirmacao(false); }}>
      {c && (
        <AlertDialogContent
          aoClicarFora={() => responderConfirmacao(false)}
          onOpenAutoFocus={foco.guardar}
          onCloseAutoFocus={foco.devolver}
        >
          <AlertDialogTitle>{c.title}</AlertDialogTitle>
          <AlertDialogDescription>{c.message}</AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>{c.cancelLabel || 'Cancelar'}</AlertDialogCancel>
            <AlertDialogAction variant={c.danger ? 'danger' : 'default'} onClick={() => responderConfirmacao(true)}>
              {c.confirmLabel || 'Confirmar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      )}
    </AlertDialog>
  );
}
