import { CaretDown } from '@phosphor-icons/react';
import { corDoIcone } from '@/components/shadcn/badge';
import { cn } from '@/components/shadcn/cn';

/*
 * Linha de preencher, como na ficha de papel: a linha e a seta mostram que dá
 * para mudar e somem quando o campo está bloqueado. No celular fica em 16px
 * porque abaixo disso o Safari do iPhone dá zoom ao abrir o campo. Os `focus:`
 * vencem o `select:focus` global, que pintaria a borda de laranja.
 */
function NativeSelect({ className, tone = 'neutral', Icone, disabled, ...props }) {
  return (
    <span data-slot="native-select-wrapper" data-tone={tone} className="sh:relative sh:inline-flex sh:items-center">
      {Icone && (
        <Icone
          size={16}
          weight="bold"
          aria-hidden="true"
          className={cn('sh:pointer-events-none sh:absolute sh:left-0', corDoIcone[tone])}
        />
      )}
      <select
        data-slot="native-select"
        disabled={disabled}
        className={cn(
          'sh:m-0 sh:min-h-(--adm-controle) sh:w-auto sh:cursor-pointer sh:appearance-none sh:rounded-none sh:border-0 sh:border-b sh:border-input sh:bg-transparent sh:px-5 sh:py-0 sh:text-base sh:font-medium sh:text-foreground sh:md:text-(length:--adm-texto-denso)',
          'sh:hover:border-foreground sh:focus:border-input sh:focus:shadow-(--focus-ring) sh:focus:outline-none',
          'sh:disabled:cursor-not-allowed sh:disabled:border-transparent sh:disabled:pr-0 sh:disabled:text-muted-foreground sh:disabled:opacity-100',
          'sh:[&_option]:bg-background sh:[&_option]:text-foreground',
          className,
        )}
        {...props}
      />
      {!disabled && (
        <CaretDown
          size={12}
          weight="bold"
          aria-hidden="true"
          data-slot="native-select-icon"
          className="sh:pointer-events-none sh:absolute sh:right-0 sh:text-muted-foreground"
        />
      )}
    </span>
  );
}

export { NativeSelect };
