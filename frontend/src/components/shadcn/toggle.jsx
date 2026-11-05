import { Toggle as TogglePrimitive } from 'radix-ui';
import { cn } from '@/components/shadcn/cn';

// Marcado por fio e peso, não só pela cor, igual às abas de Pedidos. O laranja
// é só o fio. `py-0` porque não há preflight e o `button {}` global tem padding.
function Toggle({ className, ...props }) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(
        'sh:inline-flex sh:min-h-(--adm-controle) sh:shrink-0 sh:items-center sh:justify-center sh:rounded-none sh:border-0 sh:border-b-2 sh:border-transparent sh:bg-transparent sh:px-3 sh:py-0 sh:text-sm sh:font-medium sh:whitespace-nowrap sh:text-muted-foreground sh:transition-colors sh:hover:text-foreground sh:focus-visible:outline-2 sh:focus-visible:-outline-offset-2 sh:focus-visible:outline-ring sh:data-[state=on]:border-primary sh:data-[state=on]:font-bold sh:data-[state=on]:text-foreground',
        className,
      )}
      {...props}
    />
  );
}

export { Toggle };
