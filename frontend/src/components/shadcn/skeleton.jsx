import { cn } from '@/components/shadcn/cn';

// --border em vez do --bg-secondary do padrão: sobre a folha branca, o tom
// mais claro quase não aparecia.
function Skeleton({ className, ...props }) {
  return (
    <div
      data-slot="skeleton"
      className={cn('sh:animate-pulse sh:rounded-md sh:bg-border sh:motion-reduce:animate-none', className)}
      {...props}
    />
  );
}

export { Skeleton };
