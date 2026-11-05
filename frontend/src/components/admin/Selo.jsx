import { CaretDown } from '@phosphor-icons/react';

/*
 * Estado em texto de tinta com ícone colorido. Sem caixa tingida nem borda da
 * mesma cor: o dono do projeto reprovou esse visual por parecer gerado por IA.
 * O ícone muda de forma e de cor; o texto diz o estado.
 */
export default function Selo({ tone = 'neutral', Icone, children }) {
  return (
    <span className="adm-selo" data-tone={tone}>
      {Icone && <Icone size={16} weight="bold" aria-hidden="true" />}
      {children}
    </span>
  );
}

/** O mesmo estado num select nativo, desenhado como linha de preencher da ficha. */
export function SeletorComSelo({ tone = 'neutral', Icone, children, ...propsDoSelect }) {
  return (
    <span className="adm-selo-campo" data-tone={tone}>
      {Icone && <Icone size={16} weight="bold" aria-hidden="true" className="adm-selo-icone" />}
      <select {...propsDoSelect}>{children}</select>
      <CaretDown size={12} weight="bold" aria-hidden="true" className="adm-selo-seta" />
    </span>
  );
}
