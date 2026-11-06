/**
 * Junta a lista gravada de cards da home com a lista padrao, pela imagem.
 *
 * Fica na ordem do padrao, mas o item que ja estava gravado vence (o lojista
 * pode ter trocado link ou texto); o que o lojista acrescentou e nao existe
 * no padrao vai para o fim, sem perda.
 */
const imagemDoBanner = (b) => b?.image || b?.slides?.[0]?.image;

function mesclarBanners(atual, padrao) {
  const porImagem = new Map(atual.map((b) => [imagemDoBanner(b), b]));
  const doPadrao = new Set(padrao.map(imagemDoBanner));
  return [
    ...padrao.map((b) => porImagem.get(imagemDoBanner(b)) || b),
    ...atual.filter((b) => !doPadrao.has(imagemDoBanner(b))),
  ];
}

module.exports = { mesclarBanners, imagemDoBanner };
