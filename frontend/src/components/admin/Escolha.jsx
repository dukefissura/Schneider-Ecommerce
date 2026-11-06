import { useId } from 'react';
import { Checkbox as Base } from '@/components/shadcn/checkbox';
import { Field, FieldDescription } from '@/components/shadcn/field';
import { Label } from '@/components/shadcn/label';

/**
 * Caixa de seleção com rótulo clicável, com os parâmetros da loja. O `onChange`
 * recebe `{ target: { checked } }` como o do input nativo, para as telas seguirem
 * lendo `e.target.checked`: o controle do Radix é um botão e não tem esse evento.
 */
export function Checkbox({ label, hint, id, checked, onChange, className, ...resto }) {
  const gerado = useId();
  const campoId = id || `escolha-${gerado}`;
  return (
    <div className={className}>
      <Field orientation="horizontal">
        <Base
          id={campoId}
          checked={checked}
          onCheckedChange={(marcado) => onChange?.({ target: { checked: marcado === true } })}
          aria-describedby={hint ? `${campoId}-dica` : undefined}
          {...resto}
        />
        <Label htmlFor={campoId}>{label}</Label>
      </Field>
      {hint && <FieldDescription id={`${campoId}-dica`}>{hint}</FieldDescription>}
    </div>
  );
}
