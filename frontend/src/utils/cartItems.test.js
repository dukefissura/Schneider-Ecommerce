import { describe, it, expect } from 'vitest';
import {
  adicionarItem,
  aplicarCatalogo,
  definirQuantidade,
  estaEsgotado,
  itensCompraveis,
  mesclarCarrinhos,
  normalizarItem,
  paraServidor,
  precoMudou,
  subtotal,
} from './cartItems';

const torneira = { id: 1, name: 'Torneira', price: '89.90', stock: 5, description: '<p>longa</p>' };
const broca = { id: 2, name: 'Broca', price: 10, stock: 100 };

describe('cartItems', () => {
  it('normaliza o preço que chega como string do DECIMAL e descarta a descrição', () => {
    const item = normalizarItem(torneira, 2);
    expect(item.price).toBe(89.9);
    expect(item.description).toBeUndefined();
    expect(item.priceAtAdd).toBe(89.9);
  });

  describe('adicionarItem', () => {
    it('soma quantidades do mesmo produto', () => {
      let r = adicionarItem([], torneira, 2);
      r = adicionarItem(r.items, torneira, 1);
      expect(r.items).toHaveLength(1);
      expect(r.items[0].quantity).toBe(3);
      expect(r.added).toBe(1);
    });

    it('para no estoque e informa quanto realmente entrou', () => {
      const r1 = adicionarItem([], torneira, 4);
      const r2 = adicionarItem(r1.items, torneira, 3);
      expect(r2.items[0].quantity).toBe(5);
      expect(r2.added).toBe(1);
      const r3 = adicionarItem(r2.items, torneira, 1);
      expect(r3.added).toBe(0);
    });

    it('não adiciona produto sem estoque', () => {
      const r = adicionarItem([], { ...torneira, stock: 0 }, 1);
      expect(r.items).toEqual([]);
      expect(r.added).toBe(0);
    });

    it('mantém o preço de quando entrou mesmo que o produto chegue com preço novo', () => {
      const r1 = adicionarItem([], torneira, 1);
      const r2 = adicionarItem(r1.items, { ...torneira, price: 99.9 }, 1);
      expect(r2.items[0].price).toBe(99.9);
      expect(r2.items[0].priceAtAdd).toBe(89.9);
      expect(precoMudou(r2.items[0])).toBe(true);
    });
  });

  describe('definirQuantidade', () => {
    it('limita ao estoque e remove com zero', () => {
      const { items } = adicionarItem([], torneira, 1);
      expect(definirQuantidade(items, 1, 50)[0].quantity).toBe(5);
      expect(definirQuantidade(items, 1, 0)).toEqual([]);
    });
  });

  describe('mesclarCarrinhos (login)', () => {
    it('soma o carrinho de visitante ao da conta respeitando o estoque', () => {
      const conta = adicionarItem([], torneira, 3).items;
      const visitante = [...adicionarItem([], torneira, 4).items, ...adicionarItem([], broca, 2).items];
      const final = mesclarCarrinhos(conta, visitante);
      expect(final.find((i) => i.id === 1).quantity).toBe(5);
      expect(final.find((i) => i.id === 2).quantity).toBe(2);
    });

    it('carrinho vazio de um lado devolve o outro intacto', () => {
      const visitante = adicionarItem([], broca, 2).items;
      expect(mesclarCarrinhos([], visitante)).toEqual(visitante);
    });
  });

  describe('aplicarCatalogo', () => {
    it('atualiza preço e estoque, tira produto que saiu e mantém o esgotado', () => {
      const items = [...adicionarItem([], torneira, 2).items, ...adicionarItem([], broca, 1).items];
      const r = aplicarCatalogo(items, [{ ...torneira, price: '79.90', stock: 0 }]);
      expect(r).toHaveLength(1);
      expect(r[0].price).toBe(79.9);
      expect(estaEsgotado(r[0])).toBe(true);
      expect(itensCompraveis(r)).toEqual([]);
    });
  });

  it('subtotal soma em centavos para não acumular erro binário', () => {
    const items = [{ ...normalizarItem({ id: 1, price: 0.1 }), quantity: 3 }];
    expect(subtotal(items)).toBe(0.3);
  });

  it('envia ao servidor só id e quantidade', () => {
    const { items } = adicionarItem([], torneira, 2);
    expect(paraServidor(items)).toEqual([{ productId: 1, quantity: 2 }]);
  });
});
