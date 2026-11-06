import { cn } from '@/components/shadcn/cn';

// Sem `whitespace-nowrap` do padrão: nome de produto quebra linha em vez de
// empurrar a tabela para fora da tela. Fios no lugar do fundo cinza no cabeçalho.
function Table({ className, ...props }) {
  return (
    <div data-slot="table-container" className="sh:relative sh:w-full sh:overflow-x-auto">
      <table
        data-slot="table"
        className={cn('sh:w-full sh:border-collapse sh:text-(length:--adm-texto-denso)', className)}
        {...props}
      />
    </div>
  );
}

function TableHeader({ className, ...props }) {
  return (
    <thead
      data-slot="table-header"
      className={cn('sh:[&_tr]:border-foreground sh:[&_tr]:hover:bg-transparent', className)}
      {...props}
    />
  );
}

function TableBody({ className, ...props }) {
  return <tbody data-slot="table-body" className={cn('sh:[&_tr:last-child]:border-0', className)} {...props} />;
}

function TableRow({ className, ...props }) {
  return (
    <tr
      data-slot="table-row"
      className={cn('sh:border-b sh:border-border sh:transition-colors sh:hover:bg-accent', className)}
      {...props}
    />
  );
}

function TableHead({ className, ...props }) {
  return (
    <th
      data-slot="table-head"
      className={cn('sh:px-3 sh:py-1 sh:text-left sh:align-middle sh:text-xs sh:font-bold sh:text-muted-foreground sh:first:pl-0 sh:last:pr-0', className)}
      {...props}
    />
  );
}

function TableCell({ className, ...props }) {
  return (
    <td
      data-slot="table-cell"
      className={cn('sh:h-(--adm-linha) sh:px-3 sh:py-1 sh:align-middle sh:text-foreground sh:first:pl-0 sh:last:pr-0', className)}
      {...props}
    />
  );
}

export { Table, TableBody, TableCell, TableHead, TableHeader, TableRow };
