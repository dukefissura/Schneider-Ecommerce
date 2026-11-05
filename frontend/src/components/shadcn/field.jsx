import { Label } from '@/components/shadcn/label';
import { cn } from '@/components/shadcn/cn';

// Sem o role="group" do padrão: um grupo sem nome em cada campo só faz o leitor
// de tela falar mais, e o rótulo já está ligado ao controle.
function Field({ className, orientation = 'vertical', ...props }) {
  return (
    <div
      data-slot="field"
      data-orientation={orientation}
      className={cn(
        orientation === 'horizontal' ? 'sh:flex sh:min-h-(--adm-controle) sh:items-center sh:gap-2' : 'sh:flex sh:min-w-0 sh:flex-col sh:gap-1',
        className,
      )}
      {...props}
    />
  );
}

function FieldLabel({ className, ...props }) {
  return <Label data-slot="field-label" className={cn('sh:text-xs sh:font-bold sh:text-muted-foreground', className)} {...props} />;
}

function FieldDescription({ className, ...props }) {
  return <p data-slot="field-description" className={cn('sh:m-0 sh:text-(length:--adm-texto-denso) sh:text-muted-foreground', className)} {...props} />;
}

function FieldError({ className, ...props }) {
  return <p data-slot="field-error" role="alert" className={cn('sh:m-0 sh:text-(length:--adm-texto-denso) sh:font-semibold sh:text-danger-text', className)} {...props} />;
}

// Marca de obrigatório e de opcional, dentro do rótulo.
function FieldRequired() {
  return <span aria-hidden="true" className="sh:text-danger-text"> *</span>;
}

function FieldOptional() {
  return <span className="sh:font-normal"> (opcional)</span>;
}

export { Field, FieldDescription, FieldError, FieldLabel, FieldOptional, FieldRequired };
