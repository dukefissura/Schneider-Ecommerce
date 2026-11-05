import { CircleNotch } from '@phosphor-icons/react';
import { cva } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/components/shadcn/cn';

// `p-0` porque não há preflight: o `button {}` global daria 10px 18px a botão
// de ícone. A altura segue --adm-controle, que já vira 44px no celular.
const buttonVariants = cva(
  'sh:relative sh:inline-flex sh:shrink-0 sh:items-center sh:justify-center sh:gap-2 sh:rounded-md sh:p-0 sh:text-sm sh:font-medium sh:whitespace-nowrap sh:transition-colors sh:focus-visible:outline-2 sh:focus-visible:outline-offset-2 sh:focus-visible:outline-ring sh:disabled:pointer-events-none sh:disabled:opacity-50 sh:[&_svg]:pointer-events-none sh:[&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'sh:bg-primary sh:text-primary-foreground sh:hover:bg-primary-hover',
        outline: 'sh:border sh:border-input sh:bg-background sh:text-muted-foreground sh:hover:text-foreground',
        ghost: 'sh:bg-transparent sh:text-muted-foreground sh:hover:bg-accent sh:hover:text-accent-foreground',
        danger: 'sh:bg-danger-strong sh:text-inverse sh:hover:opacity-90',
        link: 'sh:bg-transparent sh:text-primary-text sh:underline sh:underline-offset-3',
      },
      size: {
        default: 'sh:h-(--adm-controle) sh:px-4',
        sm: 'sh:h-(--adm-controle) sh:px-3',
        icon: 'sh:size-(--adm-controle)',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

// Carregando, o texto fica transparente em vez de sair: o botão não muda de
// largura e continua com o mesmo nome para o leitor de tela, que ouve aria-busy.
function Button({ className, variant = 'default', size = 'default', asChild = false, loading = false, disabled, children, ...props }) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={asChild ? undefined : disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          <span className="sh:inline-flex sh:items-center sh:gap-2 sh:opacity-0">{children}</span>
          <CircleNotch size={16} weight="bold" aria-hidden="true" className="sh:absolute sh:animate-spin sh:motion-reduce:animate-none" />
        </>
      ) : children}
    </Comp>
  );
}

export { Button, buttonVariants };
