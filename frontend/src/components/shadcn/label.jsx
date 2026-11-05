import { Label as LabelPrimitive } from 'radix-ui';
import { cn } from '@/components/shadcn/cn';

// `m-0` e a cor: o `label {}` global dá margem de 7px e usa --dark.
function Label({ className, ...props }) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn('sh:m-0 sh:text-sm sh:font-medium sh:text-foreground', className)}
      {...props}
    />
  );
}

export { Label };
