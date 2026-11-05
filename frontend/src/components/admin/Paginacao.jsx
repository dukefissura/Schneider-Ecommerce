import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { Pagination as Base, PaginationButton, PaginationContent, PaginationEllipsis, PaginationItem } from '@/components/shadcn/pagination';
import { paginasVisiveis } from '../ui/Navigation';

/** Paginação do admin: mesmos parâmetros e mesma conta de páginas da loja. */
export function Pagination({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <Base>
      <PaginationContent>
        <PaginationItem>
          <PaginationButton aria-label="Página anterior" disabled={page <= 1} onClick={() => onChange?.(page - 1)}>
            <CaretLeft size={16} aria-hidden="true" />
          </PaginationButton>
        </PaginationItem>
        {paginasVisiveis(page, totalPages).map((p, i) => (
          <PaginationItem key={p === '…' ? `e${i}` : p}>
            {p === '…'
              ? <PaginationEllipsis />
              : <PaginationButton aria-label={`Página ${p}`} isActive={p === page} onClick={() => onChange?.(p)}>{p}</PaginationButton>}
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationButton aria-label="Próxima página" disabled={page >= totalPages} onClick={() => onChange?.(page + 1)}>
            <CaretRight size={16} aria-hidden="true" />
          </PaginationButton>
        </PaginationItem>
      </PaginationContent>
    </Base>
  );
}
