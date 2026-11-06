import { campoClasses } from '@/components/shadcn/input';
import { cn } from '@/components/shadcn/cn';

function Textarea({ className, ...props }) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(campoClasses, 'sh:min-h-18 sh:resize-y sh:leading-normal', className)}
      {...props}
    />
  );
}

export { Textarea };
