import { useId } from 'react';
import { Field, FieldDescription, FieldError, FieldLabel, FieldOptional, FieldRequired } from '@/components/shadcn/field';
import { Input as InputBase } from '@/components/shadcn/input';
import { NativeSelect } from '@/components/shadcn/native-select';
import { Textarea as TextareaBase } from '@/components/shadcn/textarea';

/** Liga rótulo, dica e erro ao controle; compartilhado pelos três campos. */
function useCampo({ id, hint, error, required }) {
  const gerado = useId();
  const campoId = id || `campo-${gerado}`;
  // Com erro a dica sai da tela: apontar para ela deixaria um id sem elemento.
  const dicaId = hint && !error ? `${campoId}-dica` : undefined;
  const erroId = error ? `${campoId}-erro` : undefined;
  return {
    campoId,
    dicaId,
    erroId,
    controle: {
      id: campoId,
      required,
      'aria-invalid': error ? true : undefined,
      'aria-describedby': [erroId, dicaId].filter(Boolean).join(' ') || undefined,
    },
  };
}

function Moldura({ campoId, label, hint, error, dicaId, erroId, required, optional, className, children }) {
  return (
    <Field className={className}>
      {label && (
        <FieldLabel htmlFor={campoId}>
          {label}
          {required && <FieldRequired />}
          {optional && <FieldOptional />}
        </FieldLabel>
      )}
      {children}
      {hint && !error && <FieldDescription id={dicaId}>{hint}</FieldDescription>}
      {error && <FieldError id={erroId}>{error}</FieldError>}
    </Field>
  );
}

/* Mesmos parâmetros do Field da loja, para as telas só trocarem o import. A
   máscara ficou de fora porque nenhuma tela do admin a usa. */
export function Input({ id, label, hint, error, required, optional, className, ...resto }) {
  const { campoId, dicaId, erroId, controle } = useCampo({ id, hint, error, required });
  return (
    <Moldura {...{ campoId, label, hint, error, dicaId, erroId, required, optional, className }}>
      <InputBase {...controle} {...resto} />
    </Moldura>
  );
}

export function Textarea({ id, label, hint, error, required, optional, className, rows = 4, ...resto }) {
  const { campoId, dicaId, erroId, controle } = useCampo({ id, hint, error, required });
  return (
    <Moldura {...{ campoId, label, hint, error, dicaId, erroId, required, optional, className }}>
      <TextareaBase rows={rows} {...controle} {...resto} />
    </Moldura>
  );
}

/** @param {Array<{value:string, label:string}>} options */
export function Select({ id, label, hint, error, required, optional, className, options = [], placeholder, children, ...resto }) {
  const { campoId, dicaId, erroId, controle } = useCampo({ id, hint, error, required });
  return (
    <Moldura {...{ campoId, label, hint, error, dicaId, erroId, required, optional, className }}>
      <NativeSelect variante="campo" {...controle} {...resto}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        {children}
      </NativeSelect>
    </Moldura>
  );
}
