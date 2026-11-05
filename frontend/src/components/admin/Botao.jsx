import { Button } from '@/components/shadcn/button';

const VARIANTES = { primary: 'default', secondary: 'outline', ghost: 'ghost', danger: 'danger', link: 'link' };
const TAMANHOS = { sm: 'sm', md: 'default', lg: 'default', icon: 'icon' };

/**
 * Botão do admin sobre o shadcn, com os mesmos parâmetros do Button da loja: as
 * telas só trocam o import, e nenhum clique, `loading` ou `form` muda.
 */
export default function Botao({ variant = 'primary', size = 'md', iconLeft = null, iconRight = null, type = 'button', children, ...resto }) {
  return (
    <Button variant={VARIANTES[variant]} size={TAMANHOS[size]} type={type} {...resto}>
      {iconLeft && <span aria-hidden="true" className="adm-botao-icone">{iconLeft}</span>}
      {children}
      {iconRight && <span aria-hidden="true" className="adm-botao-icone">{iconRight}</span>}
    </Button>
  );
}
