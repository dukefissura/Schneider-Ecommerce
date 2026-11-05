import { Button } from '@/components/shadcn/button';
import { cn } from '@/components/shadcn/cn';

function Pagination({ className, ...props }) {
  return <nav data-slot="pagination" aria-label="Paginação" className={cn('sh:flex sh:justify-end', className)} {...props} />;
}

function PaginationContent({ className, ...props }) {
  return <ul data-slot="pagination-content" className={cn('sh:m-0 sh:flex sh:list-none sh:flex-wrap sh:items-center sh:gap-1 sh:p-0', className)} {...props} />;
}

function PaginationItem(props) {
  return <li data-slot="pagination-item" {...props} />;
}

// Botão e não link: a página fica na URL pelo `mudar` de cada tela. A atual se
// marca por inversão e peso: o laranja fica para item ativo do menu, ação e foco.
function PaginationButton({ className, isActive = false, ...props }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-current={isActive ? 'page' : undefined}
      data-active={isActive || undefined}
      className={cn('sh:data-active:bg-foreground sh:data-active:font-bold sh:data-active:text-background sh:data-active:hover:bg-foreground sh:data-active:hover:text-background', className)}
      {...props}
    />
  );
}

function PaginationEllipsis({ className, ...props }) {
  return (
    <span aria-hidden="true" data-slot="pagination-ellipsis" className={cn('sh:inline-flex sh:size-(--adm-controle) sh:items-center sh:justify-center sh:text-muted-foreground', className)} {...props}>
      …
    </span>
  );
}

export { Pagination, PaginationButton, PaginationContent, PaginationEllipsis, PaginationItem };
