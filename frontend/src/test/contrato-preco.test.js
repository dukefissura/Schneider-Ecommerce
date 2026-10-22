import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';
import { MAX_PARCELAS, pixDiscountForItems, pixPriceFor, round2 } from '../utils/pricing';

/*
 * Contrato: o desconto PIX que a loja mostra (utils/pricing.js) é o mesmo
 * que o servidor cobra (backend/src/utils/precoPix.js, usado por
 * PaymentController.resolvePixAmount). A loja já anunciou "5% OFF no PIX"
 * sem cobrar; este teste quebra se as duas contas se separarem.
 */
const require = createRequire(import.meta.url);
const servidor = require('../../../backend/src/utils/precoPix.js');

// Gerador com semente fixa: os mesmos casos em toda execução.
function sorteio(semente) {
  let s = semente;
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
}

describe('contrato de preço loja × servidor', () => {
  it('mesmo teto de parcelas', () => {
    expect(MAX_PARCELAS).toBe(servidor.MAX_PARCELAS);
  });

  it('preço PIX do card = preço − desconto que o servidor dá a uma unidade', () => {
    const r = sorteio(7);
    for (let c = 0; c < 2000; c += 1) {
      const preco = (Math.round(r() * 300000) / 100).toFixed(2);
      const percentual = [1, 2.5, 5, 7.5, 10, 12.5, 15, 33.33][Math.floor(r() * 8)];
      const cobrado = round2(parseFloat(preco) - servidor.descontoPixDosItens([{ subtotal: preco, pixDiscountPercent: percentual }], 0));
      expect(pixPriceFor(preco, percentual)).toBe(cobrado);
    }
  });

  it('desconto PIX igual ao centavo em 2.000 carrinhos sorteados', () => {
    const r = sorteio(42);
    const percentuais = [null, '', '0', '0.00', '5', '5.00', '7.5', '10', '12.50', 3];
    for (let c = 0; c < 2000; c += 1) {
      const loja = [0, 5, '5', '7.5', 10][Math.floor(r() * 5)];
      const itens = Array.from({ length: 1 + Math.floor(r() * 5) }, () => ({
        // Preço como o DECIMAL chega do banco: string com 2 casas.
        price: (Math.round(r() * 200000) / 100).toFixed(2),
        quantity: 1 + Math.floor(r() * 12),
        pixDiscountPercent: percentuais[Math.floor(r() * percentuais.length)],
      }));
      // O pedido grava o subtotal da linha arredondado ao centavo (OrderController).
      const doPedido = itens.map((i) => ({ subtotal: round2(parseFloat(i.price) * i.quantity), pixDiscountPercent: i.pixDiscountPercent }));
      const naLoja = pixDiscountForItems(itens, loja);
      const cobrado = servidor.descontoPixDosItens(doPedido, loja);
      if (naLoja !== cobrado) throw new Error(`Divergência: loja ${naLoja} × servidor ${cobrado} em ${JSON.stringify({ loja, itens })}`);
    }
  });
});
