import { Switch as SwitchPrimitive } from 'radix-ui';
import { cn } from '@/components/shadcn/cn';

// Ligado em verde e não em laranja: o laranja fica para item ativo, ação e foco.
// A área de toque (`after:`) chega a 44px sem aumentar o desenho.
function Switch({ className, ...props }) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'sh:group sh:relative sh:inline-flex sh:h-5 sh:w-9 sh:shrink-0 sh:items-center sh:rounded-full sh:border-0 sh:p-0 sh:transition-colors sh:after:absolute sh:after:-inset-x-1 sh:after:-inset-y-3',
        'sh:focus-visible:outline-2 sh:focus-visible:outline-offset-2 sh:focus-visible:outline-ring sh:disabled:cursor-not-allowed sh:disabled:opacity-50',
        'sh:data-[state=checked]:bg-success-strong sh:data-[state=unchecked]:bg-input',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="sh:pointer-events-none sh:block sh:size-4 sh:translate-x-0.5 sh:rounded-full sh:bg-background sh:transition-transform sh:motion-reduce:transition-none sh:data-[state=checked]:translate-x-[18px]"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
