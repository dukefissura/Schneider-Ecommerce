import { Tabs as TabsPrimitive } from 'radix-ui';
import { cn } from '@/components/shadcn/cn';

function Tabs(props) {
  return <TabsPrimitive.Root data-slot="tabs" {...props} />;
}

// Só a versão de linha do shadcn: a de caixa cinza é a cara de template que a
// ficha de balcão quer evitar.
function TabsList({ className, ...props }) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn('sh:flex sh:flex-wrap sh:gap-1 sh:border-b sh:border-border', className)}
      {...props}
    />
  );
}

// Marcada por fio e peso, igual ao Toggle. `-mb-px` assenta o fio laranja sobre o da lista.
function TabsTrigger({ className, ...props }) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        'sh:-mb-px sh:inline-flex sh:min-h-(--adm-controle) sh:items-center sh:justify-center sh:rounded-none sh:border-0 sh:border-b-2 sh:border-transparent sh:bg-transparent sh:px-3 sh:py-0 sh:text-sm sh:font-medium sh:whitespace-nowrap sh:text-muted-foreground sh:transition-colors sh:hover:text-foreground',
        'sh:focus-visible:outline-2 sh:focus-visible:-outline-offset-2 sh:focus-visible:outline-ring sh:data-[state=active]:border-primary sh:data-[state=active]:font-bold sh:data-[state=active]:text-foreground',
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({ className, ...props }) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn('sh:focus-visible:outline-2 sh:focus-visible:-outline-offset-2 sh:focus-visible:outline-ring', className)}
      {...props}
    />
  );
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
