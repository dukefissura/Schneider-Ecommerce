import { cva } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/components/shadcn/cn';

// `p-0` porque não há preflight: o `button {}` global daria 10px 18px a botão
// de ícone. A altura segue --adm-controle, que já vira 44px no celular.
const buttonVariants = cva(
  'sh:inline-flex sh:shrink-0 sh:items-center sh:justify-center sh:gap-2 sh:rounded-md sh:p-0 sh:text-sm sh:font-medium sh:whitespace-nowrap sh:transition-colors sh:focus-visible:outline-2 sh:focus-visible:outline-offset-2 sh:focus-visible:outline-ring sh:disabled:pointer-events-none sh:disabled:opacity-50 sh:[&_svg]:pointer-events-none sh:[&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'sh:bg-primary sh:text-primary-foreground sh:hover:bg-primary-hover',
        outline: 'sh:border sh:border-input sh:bg-background sh:text-muted-foreground sh:hover:text-foreground',
        ghost: 'sh:bg-transparent sh:text-muted-foreground sh:hover:bg-accent sh:hover:text-accent-foreground',
      },
      size: {
        default: 'sh:h-(--adm-controle) sh:px-4',
        icon: 'sh:size-(--adm-controle)',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

function Button({ className, variant = 'default', size = 'default', asChild = false, ...props }) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
