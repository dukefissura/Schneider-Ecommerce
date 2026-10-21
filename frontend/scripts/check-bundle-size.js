/**
 * Orçamento de tamanho do build — roda no CI depois do `vite build`.
 *
 * Os tetos abaixo são o tamanho atual mais uma folga pequena: eles não dizem
 * que o bundle está bom (não está — ver Etapa 8 do plano), só impedem que ele
 * piore sem ninguém perceber. Quando a Etapa 8 enxugar o bundle, baixe os
 * tetos junto, até a meta: `index` ≤ 200 kB e CSS global ≤ 60 kB.
 *
 * Mede bytes crus (não gzip) porque é o que o navegador precisa parsear e
 * executar; é também o número que o Vite imprime na primeira coluna.
 */
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const KB = 1000;

const ORCAMENTO = [
  // Bundle de entrada: tudo que a primeira pintura carrega antes de qualquer
  // rota lazy. Hoje 283 kB.
  { nome: 'JS de entrada (index-*.js)', padrao: /^index-.*\.js$/, teto: 300 * KB },
  // CSS global: index.css + components.css, baixado em toda página. Hoje 89 kB.
  { nome: 'CSS global (index-*.css)', padrao: /^index-.*\.css$/, teto: 95 * KB },
  // Qualquer outro chunk. O maior hoje é o de ícones, 161 kB. São ~40
  // arquivos, então só os que estouram aparecem na saída.
  { nome: 'demais chunks JS', padrao: /^(?!index-).*\.js$/, teto: 170 * KB, silencioso: true },
];

const pastaAssets = join(import.meta.dirname, '..', 'dist', 'assets');

let arquivos;
try {
  arquivos = readdirSync(pastaAssets);
} catch {
  console.error(`Pasta ${pastaAssets} não encontrada — rode \`npm run build\` antes.`);
  process.exit(1);
}

let estourou = false;
for (const { nome, padrao, teto, silencioso } of ORCAMENTO) {
  const alvos = arquivos.filter((a) => padrao.test(a));
  if (alvos.length === 0) {
    // Um padrão que não casa com nada é o orçamento deixando de medir em
    // silêncio (ex.: o Vite mudou o nome do chunk). Melhor falhar.
    console.error(`✗ ${nome}: nenhum arquivo casou com ${padrao}`);
    estourou = true;
    continue;
  }
  for (const arquivo of alvos) {
    const tamanho = statSync(join(pastaAssets, arquivo)).size;
    const ok = tamanho <= teto;
    const linha = `${ok ? '✓' : '✗'} ${arquivo}: ${(tamanho / KB).toFixed(1)} kB (teto ${teto / KB} kB)`;
    if (ok) {
      if (!silencioso) console.log(linha);
    } else {
      console.error(linha);
      estourou = true;
    }
  }
}

if (estourou) {
  console.error('\nOrçamento de bundle estourado. Veja frontend/scripts/check-bundle-size.js.');
  process.exit(1);
}
console.log('Orçamento de bundle respeitado.');
