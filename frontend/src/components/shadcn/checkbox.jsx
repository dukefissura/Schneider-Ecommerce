import { Check, Minus } from '@phosphor-icons/react';
import { Checkbox as CheckboxPrimitive } from 'radix-ui';
import { cn } from '@/components/shadcn/cn';

// A área de toque (`after:`) cresce sem aumentar o desenho e chega a 44px no
// celular: o -inset conta a partir de dentro da borda de 1px, daí os 13px.
// `p-0` porque não há preflight.
function Checkbox({ className, checked, ...props }) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      checked={checked}
      className={cn(
        'sh:relative sh:size-5 sh:shrink-0 sh:rounded-sm sh:border sh:border-input sh:bg-background sh:p-0 sh:text-primary-foreground sh:after:absolute sh:after:-inset-[13px] sh:md:size-4',
        'sh:hover:border-foreground sh:focus-visible:outline-2 sh:focus-visible:outline-offset-2 sh:focus-visible:outline-ring sh:disabled:cursor-not-allowed sh:disabled:opacity-50',
        'sh:data-[state=checked]:border-primary sh:data-[state=checked]:bg-primary sh:data-[state=indeterminate]:border-primary sh:data-[state=indeterminate]:bg-primary',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className="sh:grid sh:place-content-center">
        {checked === 'indeterminate' ? <Minus size={12} weight="bold" aria-hidden="true" /> : <Check size={12} weight="bold" aria-hidden="true" />}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
