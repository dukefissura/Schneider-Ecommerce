import { Badge } from '@/components/shadcn/badge';
import { NativeSelect } from '@/components/shadcn/native-select';

/*
 * Estado em texto de tinta com ícone colorido. Sem caixa tingida nem borda da
 * mesma cor: o dono do projeto reprovou esse visual por parecer gerado por IA.
 * O ícone muda de forma e de cor; o texto diz o estado.
 */
export default function Selo({ tone, Icone, children }) {
  return <Badge tone={tone} Icone={Icone}>{children}</Badge>;
}

/** O mesmo estado num select nativo, desenhado como linha de preencher da ficha. */
export function SeletorComSelo({ tone, Icone, children, ...propsDoSelect }) {
  return <NativeSelect tone={tone} Icone={Icone} {...propsDoSelect}>{children}</NativeSelect>;
}
