const fs = require('fs');
const path = require('path');

/* O MySQL de produção roda em Linux e diferencia maiúsculas em nome de tabela:
   `Reviews` e `reviews` são tabelas distintas, e as duas existem lá. SQL escrito
   à mão com a grafia errada não dá erro: lê a tabela vazia e devolve zero. Os
   testes com mock e o MySQL no Windows não têm como acusar isso, então a
   conferência é feita no código-fonte. */
const SRC = path.resolve(__dirname, '../..');

function arquivosJs(pasta) {
  return fs.readdirSync(pasta, { withFileTypes: true }).flatMap((item) => {
    const caminho = path.join(pasta, item.name);
    if (item.isDirectory()) return item.name === '__tests__' ? [] : arquivosJs(caminho);
    return item.name.endsWith('.js') ? [caminho] : [];
  });
}

const fontes = arquivosJs(SRC).map((caminho) => ({ caminho, texto: fs.readFileSync(caminho, 'utf8') }));

const tabelasDosModels = fontes
  .filter(({ caminho }) => path.dirname(caminho) === path.join(SRC, 'models'))
  .flatMap(({ texto }) => [...texto.matchAll(/tableName:\s*'(\w+)'/g)].map((m) => m[1]));

const CITACOES = [
  /\b(?:FROM|JOIN|ALTER TABLE)\s+`?(\w+)`?/g,
  /add(?:Column|Index)IfMissing\(\s*'(\w+)'/g,
];

/** Citações que apontam para uma tabela de model, mas com outra grafia. */
function grafiasErradas({ caminho, texto }) {
  const porMinuscula = new Map(tabelasDosModels.map((t) => [t.toLowerCase(), t]));
  return CITACOES.flatMap((regex) => [...texto.matchAll(regex)])
    .map((m) => m[1])
    .filter((nome) => porMinuscula.has(nome.toLowerCase()) && !tabelasDosModels.includes(nome))
    .map((nome) => `${path.relative(SRC, caminho)}: ${nome} (o model usa ${porMinuscula.get(nome.toLowerCase())})`);
}

describe('nomes de tabela', () => {
  it('encontra as tabelas dos models', () => {
    expect(tabelasDosModels).toEqual(expect.arrayContaining(['Reviews', 'orders', 'StoreSettings']));
  });

  it('SQL escrito à mão e migrações usam a grafia exata do model', () => {
    expect(fontes.flatMap(grafiasErradas)).toEqual([]);
  });

  it('a conferência acusa grafia diferente', () => {
    const errado = { caminho: path.join(SRC, 'x.js'), texto: 'SELECT 1 FROM reviews r' };
    expect(grafiasErradas(errado)).toHaveLength(1);
  });
});
