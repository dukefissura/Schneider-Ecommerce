import { describe, it, expect } from 'vitest';
import { lerCsv } from './csv';

describe('lerCsv', () => {
  it('lê o CSV que o próprio admin exporta (BOM, ";" e vírgula decimal)', () => {
    const csv = '\uFEFFsku;nome;preço;estoque\r\nT1;"Torneira ""gourmet""; inox";389,00;4\r\n';
    expect(lerCsv(csv)).toEqual([{ sku: 'T1', nome: 'Torneira "gourmet"; inox', preco: '389,00', estoque: '4' }]);
  });

  it('aceita vírgula como separador e ignora linhas vazias', () => {
    expect(lerCsv('SKU,Estoque\nA,1\n\nB,2\n')).toEqual([{ sku: 'A', estoque: '1' }, { sku: 'B', estoque: '2' }]);
  });

  it('quebra de linha dentro de aspas não parte a linha', () => {
    expect(lerCsv('sku;nome\nA;"linha 1\nlinha 2"')).toEqual([{ sku: 'A', nome: 'linha 1\nlinha 2' }]);
  });
});
