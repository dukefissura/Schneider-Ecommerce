import { AlertDialog as AlertDialogPrimitive } from 'radix-ui';
import { Button } from '@/components/shadcn/button';
import { cn } from '@/components/shadcn/cn';

function AlertDialog(props) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />;
}

// O Radix não fecha pelo fundo. A confirmação do projeto sempre fechou, e clicar
// fora vale como cancelar: quem usa passa `aoClicarFora`.
function AlertDialogContent({ className, aoClicarFora, children, ...props }) {
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Overlay data-slot="alert-dialog-overlay" className="sh:fixed sh:inset-0 sh:z-(--z-modal) sh:bg-overlay" onClick={aoClicarFora} />
      <AlertDialogPrimitive.Content
        data-slot="alert-dialog-content"
        aria-modal="true"
        className={cn(
          'sh:fixed sh:inset-0 sh:z-(--z-modal) sh:m-auto sh:flex sh:h-fit sh:max-h-[calc(100dvh-2rem)] sh:w-[calc(100%-2rem)] sh:max-w-[420px] sh:flex-col sh:gap-3 sh:overflow-y-auto sh:rounded-md sh:border sh:border-border sh:bg-background sh:p-4 sh:text-foreground sh:outline-none',
          className,
        )}
        {...props}
      >
        {children}
      </AlertDialogPrimitive.Content>
    </AlertDialogPrimitive.Portal>
  );
}

function AlertDialogTitle({ className, ...props }) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn('sh:m-0 sh:font-display sh:text-lg sh:font-semibold sh:text-foreground', className)}
      {...props}
    />
  );
}

// `asChild` com div: a mensagem pode trazer lista ou parágrafos, que não cabem num <p>.
function AlertDialogDescription({ className, children, ...props }) {
  return (
    <AlertDialogPrimitive.Description data-slot="alert-dialog-description" asChild {...props}>
      <div className={cn('sh:text-sm sh:text-muted-foreground', className)}>{children}</div>
    </AlertDialogPrimitive.Description>
  );
}

function AlertDialogFooter({ className, ...props }) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn('sh:flex sh:flex-col-reverse sh:gap-2 sh:[&>*]:w-full sh:sm:flex-row sh:sm:justify-end sh:sm:[&>*]:w-auto', className)}
      {...props}
    />
  );
}

function AlertDialogAction({ className, variant = 'default', ...props }) {
  return (
    <Button variant={variant} asChild className={className}>
      <AlertDialogPrimitive.Action data-slot="alert-dialog-action" {...props} />
    </Button>
  );
}

function AlertDialogCancel({ className, ...props }) {
  return (
    <Button variant="outline" asChild className={className}>
      <AlertDialogPrimitive.Cancel data-slot="alert-dialog-cancel" {...props} />
    </Button>
  );
}

export { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle };
