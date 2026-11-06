/**
 * Plugin do Vite: tira dos ícones Phosphor os pesos que a loja não usa.
 *
 * Cada ícone do pacote é um Map com seis desenhos (thin, light, regular,
 * bold, fill, duotone) e o tree-shaking não separa entradas de um Map: quem
 * importa <Truck /> leva os seis. Só regular, bold e fill aparecem no código,
 * então os outros três são peso morto em toda página — eram ~40% dos ícones
 * no JS inicial.
 *
 * Usar `weight="thin"`, `"light"` ou `"duotone"` exige incluir o peso em
 * PESOS_USADOS; sem isso o ícone sai vazio. O teste em
 * src/test/pesos-phosphor.test.js falha se o código pedir um peso cortado.
 */

export const PESOS_USADOS = ['regular', 'bold', 'fill'];
const TODOS = ['thin', 'light', 'regular', 'bold', 'fill', 'duotone'];

const ARQUIVO_DE_ICONE = /@phosphor-icons[\\/]react[\\/]dist[\\/]defs[\\/][^\\/]+\.es\.js$/;

/** Intervalos [inicio, fim) das entradas `["peso", <desenho>]` a remover. */
function entradasCortadas(ast, cortar) {
  const intervalos = [];
  const visitar = (no) => {
    if (!no || typeof no !== 'object') return;
    if (no.type === 'NewExpression' && no.callee?.name === 'Map' && no.arguments[0]?.type === 'ArrayExpression') {
      const itens = no.arguments[0].elements;
      itens.forEach((item, i) => {
        const nome = item?.type === 'ArrayExpression' ? item.elements[0]?.value : null;
        if (!cortar.has(nome)) return;
        // Leva junto a vírgula que separa do vizinho.
        const fim = i < itens.length - 1 ? itens[i + 1].start : item.end;
        intervalos.push([item.start, fim]);
      });
      return;
    }
    Object.values(no).forEach((filho) => (Array.isArray(filho) ? filho.forEach(visitar) : visitar(filho)));
  };
  visitar(ast);
  return intervalos;
}

export default function pesosPhosphor(usados = PESOS_USADOS) {
  const cortar = new Set(TODOS.filter((p) => !usados.includes(p)));
  return {
    name: 'pesos-phosphor',
    enforce: 'pre',
    transform(codigo, id) {
      if (!ARQUIVO_DE_ICONE.test(id)) return null;
      const intervalos = entradasCortadas(this.parse(codigo), cortar);
      if (intervalos.length === 0) return null;
      let saida = codigo;
      intervalos.sort((a, b) => b[0] - a[0]).forEach(([ini, fim]) => { saida = saida.slice(0, ini) + saida.slice(fim); });
      // Remover entradas do fim deixa uma vírgula sobrando antes do "]" —
      // válido em JS, então não precisa de limpeza.
      return { code: saida, map: null };
    },
  };
}
