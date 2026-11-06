import { describe, it, expect } from 'vitest';
import { MAX_PARCELAS, installmentPlanFor, pixDiscountForItems, pixPercentFor, pixPriceFor } from './pricing';

describe('pricing (espelho do valor cobrado)', () => {
  it('desconto PIX: vazio usa o da loja; zero no produto é zero mesmo', () => {
    expect(pixPercentFor({ pixDiscountPercent: null }, '5')).toBe(5);
    expect(pixPercentFor({ pixDiscountPercent: '' }, 5)).toBe(5);
    expect(pixPercentFor({ pixDiscountPercent: '0' }, 5)).toBe(0);
    expect(pixPercentFor({ pixDiscountPercent: '10.00' }, 5)).toBe(10);
  });

  it('preço no PIX é o preço menos o desconto arredondado ao centavo, como o servidor cobra', () => {
    expect(pixPriceFor('389.00', 5)).toBe(369.55);
    // Desconto de 62,5 centavos vira 63: o servidor cobra 11,87, não 11,88.
    expect(pixPriceFor('12.50', 5)).toBe(11.87);
  });

  it('desconto do carrinho arredonda por linha, como o servidor', () => {
    const itens = [{ price: '12.50', quantity: 3, pixDiscountPercent: null }, { price: '389', quantity: 1, pixDiscountPercent: '0' }];
    expect(pixDiscountForItems(itens, 5)).toBe(1.88);
  });

  it('parcelas nunca passam do teto do Mercado Pago', () => {
    expect(installmentPlanFor({}, 1300, { installmentDivider: 65 }).count).toBe(MAX_PARCELAS);
    expect(installmentPlanFor({ maxInstallments: 24 }, 1300, {}).count).toBe(MAX_PARCELAS);
    expect(installmentPlanFor({}, 130, { installmentDivider: 65 })).toMatchObject({ count: 2, value: 65, hasFee: false });
  });

  it('com juros usa a Tabela Price', () => {
    const plano = installmentPlanFor({ maxInstallments: 3, installmentFeePercent: '2' }, 300, {});
    expect(plano).toMatchObject({ count: 3, hasFee: true, value: 104.03 });
  });
});
