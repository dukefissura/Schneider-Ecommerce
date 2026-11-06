import { Dialog as DialogPrimitive } from 'radix-ui';
import { cn } from '@/components/shadcn/cn';

const LARGURAS = {
  sm: 'sh:max-w-[420px]',
  md: 'sh:max-w-[560px]',
  lg: 'sh:max-w-[820px]',
};

function Dialog(props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogClose(props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

/*
 * `aria-modal` é explícito porque o Radix só esconde o fundo com aria-hidden, e
 * os atalhos do admin procuram esse atributo para ficar quietos com janela
 * aberta. Centrado por margem e não por translate, que borra texto em largura
 * ímpar. Sem sombra: o véu já separa a janela do conteúdo.
 */
function DialogContent({ className, tamanho = 'md', children, ...props }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay data-slot="dialog-overlay" className="sh:fixed sh:inset-0 sh:z-(--z-modal) sh:bg-overlay" />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        data-size={tamanho}
        aria-modal="true"
        className={cn(
          'sh:fixed sh:inset-0 sh:z-(--z-modal) sh:m-auto sh:flex sh:h-fit sh:max-h-[calc(100dvh-2rem)] sh:w-[calc(100%-2rem)] sh:flex-col sh:rounded-md sh:border sh:border-border sh:bg-background sh:text-foreground sh:outline-none',
          LARGURAS[tamanho],
          className,
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

function DialogHeader({ className, ...props }) {
  return (
    <div
      data-slot="dialog-header"
      className={cn('sh:flex sh:shrink-0 sh:items-center sh:justify-between sh:gap-3 sh:border-b sh:border-foreground sh:py-2 sh:pr-2 sh:pl-4', className)}
      {...props}
    />
  );
}

function DialogTitle({ className, ...props }) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn('sh:m-0 sh:font-display sh:text-lg sh:font-semibold sh:text-foreground', className)}
      {...props}
    />
  );
}

function DialogDescription({ className, ...props }) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn('sh:mt-0 sh:mb-3 sh:text-sm sh:text-muted-foreground', className)}
      {...props}
    />
  );
}

// O corpo rola sozinho: título e botões ficam à vista em formulário comprido.
function DialogBody({ className, ...props }) {
  return (
    <div
      data-slot="dialog-body"
      className={cn('sh:min-h-0 sh:flex-1 sh:overflow-y-auto sh:overscroll-contain sh:p-4', className)}
      {...props}
    />
  );
}

// Em tela estreita os botões empilham com a ação principal em cima, ao alcance do dedo.
function DialogFooter({ className, ...props }) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        'sh:flex sh:shrink-0 sh:flex-col-reverse sh:gap-2 sh:border-t sh:border-border sh:px-4 sh:py-3 sh:pb-[calc(var(--space-3)+env(safe-area-inset-bottom,0px))] sh:[&>*]:w-full sh:sm:flex-row sh:sm:flex-wrap sh:sm:justify-end sh:sm:[&>*]:w-auto',
        className,
      )}
      {...props}
    />
  );
}

export { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle };
