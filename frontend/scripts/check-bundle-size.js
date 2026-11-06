/**
 * Orçamento de tamanho do build — roda no CI depois do `vite build`.
 *
 * Mede o que importa para a primeira pintura: o JS que o index.html carrega
 * de cara (script de entrada + modulepreload) e o CSS global. Medir só o
 * `index-*.js` enganava: um chunk à parte baixado em toda página (o de
 * ícones chegou a 193 kB) ficava fora da conta.
 *
 * Os tetos são o tamanho atual mais uma folga pequena: não dizem que o
 * bundle está bom, só impedem que piore em silêncio. Quando ele encolher,
 * baixe os tetos junto. A meta de JS inicial ≤ 300 kB (Etapa 8 do plano)
 * ficou de fora: o react-dom sozinho tem ~180 kB minificado. Depois da
 * Etapa 8 saíram os três pesos de ícone não usados, o axios e o CSS morto.
 * Cada chunk sob demanda também tem um teto.
 *
 * Mede bytes crus (não gzip): é o que o navegador precisa parsear e
 * executar, e o número que o Vite imprime na primeira coluna.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const KB = 1000;
const TETO_JS_INICIAL = 350 * KB; // hoje ~340 kB (index + vendor)
const TETO_CSS_GLOBAL = 60 * KB; // hoje ~55 kB
const TETO_CHUNK = 80 * KB; // qualquer chunk sob demanda; o maior (ProductDetail) tem ~64 kB
// Exceções com teto próprio, pelo prefixo do nome. O admin-ui junta o Radix
// por trás dos componentes shadcn (hoje ~102 kB) e só as telas do admin o
// pedem; se um dia entrar no index.html, o teto do JS inicial acusa.
const TETOS_POR_CHUNK = { 'admin-ui-': 110 * KB };

const dist = join(import.meta.dirname, '..', 'dist');
const assets = join(dist, 'assets');

let html;
let arquivos;
try {
  html = readFileSync(join(dist, 'index.html'), 'utf8');
  arquivos = readdirSync(assets);
} catch {
  console.error(`Build não encontrado em ${dist} — rode \`npm run build\` antes.`);
  process.exit(1);
}

const tamanho = (nome) => statSync(join(assets, nome)).size;
const fmt = (b) => `${(b / KB).toFixed(1)} kB`;

const iniciaisJs = [...new Set([...html.matchAll(/\/assets\/([^"']+\.js)/g)].map((m) => m[1]))];
const iniciaisCss = [...new Set([...html.matchAll(/\/assets\/([^"']+\.css)/g)].map((m) => m[1]))];

let estourou = false;
const conferir = (rotulo, bytes, teto) => {
  const ok = bytes <= teto;
  (ok ? console.log : console.error)(`${ok ? '✓' : '✗'} ${rotulo}: ${fmt(bytes)} (teto ${fmt(teto)})`);
  if (!ok) estourou = true;
};

if (iniciaisJs.length === 0) {
  // Sem script no index.html o orçamento pararia de medir em silêncio.
  console.error('✗ nenhum script encontrado no dist/index.html');
  estourou = true;
}

conferir(`JS inicial (${iniciaisJs.join(', ')})`, iniciaisJs.reduce((s, a) => s + tamanho(a), 0), TETO_JS_INICIAL);
conferir(`CSS global (${iniciaisCss.join(', ')})`, iniciaisCss.reduce((s, a) => s + tamanho(a), 0), TETO_CSS_GLOBAL);

// Chunks sob demanda: só os que estouram aparecem.
for (const a of arquivos.filter((n) => n.endsWith('.js') && !iniciaisJs.includes(n))) {
  const prefixo = Object.keys(TETOS_POR_CHUNK).find((p) => a.startsWith(p));
  const teto = prefixo ? TETOS_POR_CHUNK[prefixo] : TETO_CHUNK;
  if (prefixo || tamanho(a) > teto) conferir(`chunk ${a}`, tamanho(a), teto);
}

if (estourou) {
  console.error('\nOrçamento de bundle estourado. Veja frontend/scripts/check-bundle-size.js.');
  process.exit(1);
}
console.log('Orçamento de bundle respeitado.');
