import { clsx } from 'clsx';

// O shadcn usa também o tailwind-merge, que resolve conflito quando quem chama
// passa outra classe Tailwind. Aqui isso não acontece: utilitário só existe
// nesta pasta, e as telas passam classe própria. Ele pesava mais de 30 kB,
// quase metade do que o shadcn somou ao pacote do admin.
export const cn = clsx;
