const { mesclarBanners } = require('../mesclarBanners');
const { DEFAULTS } = require('../../controllers/StoreSettingController');

const mini = (imagem, extra = {}) => ({ title: imagem, link: '/products', slides: [{ image: imagem }], ...extra });

describe('mesclarBanners', () => {
  it('devolve os cards que faltam na ordem do padrão', () => {
    const padrao = [mini('a'), mini('b'), mini('c'), mini('d')];
    const atual = [mini('a'), mini('b')];
    expect(mesclarBanners(atual, padrao).map((b) => b.slides[0].image)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('mantém a edição do lojista no card que já existia', () => {
    const padrao = [mini('a'), mini('b')];
    const atual = [mini('b', { link: '/products?categoryId=3' })];
    expect(mesclarBanners(atual, padrao)[1].link).toBe('/products?categoryId=3');
  });

  it('não perde card que o lojista acrescentou fora do padrão', () => {
    const padrao = [{ id: 1, image: 'x' }];
    const atual = [{ id: 9, image: 'meu' }];
    expect(mesclarBanners(atual, padrao).map((b) => b.image)).toEqual(['x', 'meu']);
  });

  it('com a produção de hoje volta a 4 cards pequenos e 4 médios', () => {
    const miniHoje = JSON.parse(DEFAULTS.home_mini_banners).slice(0, 2);
    const medioHoje = [{ id: 2, image: '/banners/prancheta-2.png', alt: 'Parcele suas compras', link: '/products' }];
    expect(mesclarBanners(miniHoje, JSON.parse(DEFAULTS.home_mini_banners))).toHaveLength(4);
    const medios = mesclarBanners(medioHoje, JSON.parse(DEFAULTS.home_medium_banners));
    expect(medios.map((b) => b.id)).toEqual([1, 2, 3, 4]);
  });
});
