import { cn } from '@/components/shadcn/cn';

/*
 * Compartilhado com Textarea e NativeSelect. No celular fica em 16px porque
 * abaixo disso o Safari do iPhone dá zoom ao focar. `m-0` porque o `input {}`
 * global dá margem, e os `focus:` vencem o `input:focus` global, que pintaria a
 * borda de laranja e um halo.
 */
const campoClasses = [
  'sh:m-0 sh:w-full sh:min-w-0 sh:rounded-md sh:border sh:border-input sh:bg-background sh:px-2 sh:py-1 sh:font-sans sh:text-base sh:text-foreground sh:transition-colors sh:md:text-sm',
  'sh:placeholder:text-input sh:enabled:hover:border-foreground',
  'sh:focus:border-foreground sh:focus:shadow-(--focus-ring) sh:focus:outline-none',
  'sh:aria-invalid:border-danger sh:disabled:cursor-not-allowed sh:disabled:bg-accent sh:disabled:text-muted-foreground',
].join(' ');

function Input({ className, type = 'text', ...props }) {
  return (
    <input
      data-slot="input"
      type={type}
      className={cn(campoClasses, 'sh:h-(--adm-controle)', className)}
      {...props}
    />
  );
}

export { Input, campoClasses };
