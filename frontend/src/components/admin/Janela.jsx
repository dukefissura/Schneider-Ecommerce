import { X } from '@phosphor-icons/react';
import { Button } from '@/components/shadcn/button';
import { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/shadcn/dialog';
import useFocoDeVolta from './useFocoDeVolta';

/**
 * Janela do admin sobre o Dialog do shadcn, com os mesmos parâmetros do Modal da
 * loja: as telas só trocam o import.
 *
 * Só o fundo fecha a janela. O Radix fecharia com qualquer clique fora dela, e
 * um aviso (toast) na tela faria perder o formulário que estava sendo preenchido.
 */
export default function Janela({ open, onClose, title, description, children, footer, size = 'md', closeOnBackdrop = true, initialFocus, className }) {
  const foco = useFocoDeVolta();

  const aoAbrir = (evento) => {
    foco.guardar();
    if (initialFocus?.current) {
      evento.preventDefault();
      initialFocus.current.focus({ preventScroll: true });
    }
  };

  const aoInteragirFora = (evento) => {
    const noFundo = evento.detail.originalEvent.target?.dataset?.slot === 'dialog-overlay';
    if (!closeOnBackdrop || !noFundo) evento.preventDefault();
  };

  return (
    <Dialog open={open} onOpenChange={(aberta) => { if (!aberta) onClose?.(); }}>
      <DialogContent
        tamanho={size}
        className={className}
        onOpenAutoFocus={aoAbrir}
        onCloseAutoFocus={foco.devolver}
        onInteractOutside={aoInteragirFora}
        // Sem descrição, o Radix avisaria no console a cada abertura.
        {...(description ? {} : { 'aria-describedby': undefined })}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {onClose && (
            <DialogClose asChild>
              <Button variant="ghost" size="icon" aria-label="Fechar"><X size={18} aria-hidden="true" /></Button>
            </DialogClose>
          )}
        </DialogHeader>
        <DialogBody>
          {description && <DialogDescription>{description}</DialogDescription>}
          {children}
        </DialogBody>
        {footer && <DialogFooter>{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}
