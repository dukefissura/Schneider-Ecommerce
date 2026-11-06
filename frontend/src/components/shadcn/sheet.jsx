import { Dialog as SheetPrimitive } from 'radix-ui';
import { cn } from '@/components/shadcn/cn';

function Sheet(props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

function SheetTitle({ className, ...props }) {
  return <SheetPrimitive.Title data-slot="sheet-title" className={className} {...props} />;
}

// Sem sombra: o véu já separa a gaveta do conteúdo. A área segura entra no
// padding para o entalhe do iPhone não cobrir a marca nem "Sair".
function SheetContent({ className, children, ...props }) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay data-slot="sheet-overlay" className="sh:fixed sh:inset-0 sh:z-(--z-drawer) sh:bg-overlay" />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        // Não há descrição: o título "Menu do painel" já diz o que é a gaveta.
        aria-describedby={undefined}
        // O Radix não põe este atributo, e é ele que cala os atalhos do admin.
        aria-modal="true"
        className={cn(
          'sh:fixed sh:inset-y-0 sh:left-0 sh:z-(--z-drawer) sh:flex sh:h-full sh:flex-col sh:pt-[env(safe-area-inset-top,0px)] sh:pb-[env(safe-area-inset-bottom,0px)]',
          className,
        )}
        {...props}
      >
        {children}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}

export { Sheet, SheetContent, SheetTitle };
