import { cn } from '@/components/shadcn/cn';

// O tom pinta só o ícone: o dono do projeto reprovou a caixa tingida do padrão
// do shadcn por parecer gerada por IA. O texto fica em tinta e diz o estado.
const corDoIcone = {
  neutral: 'sh:text-muted-foreground',
  warning: 'sh:text-warning',
  info: 'sh:text-info',
  primary: 'sh:text-primary-text',
  success: 'sh:text-success',
  danger: 'sh:text-danger',
};

function Badge({ className, tone = 'neutral', Icone, children, ...props }) {
  return (
    <span
      data-slot="badge"
      data-tone={tone}
      className={cn('sh:inline-flex sh:items-center sh:gap-1 sh:font-medium sh:whitespace-nowrap sh:text-foreground', className)}
      {...props}
    >
      {Icone && <Icone size={16} weight="bold" aria-hidden="true" className={cn('sh:shrink-0', corDoIcone[tone])} />}
      {children}
    </span>
  );
}

export { Badge, corDoIcone };
