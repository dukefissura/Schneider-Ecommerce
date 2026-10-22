import { describe, it, expect } from 'vitest';
import { escreverCsv, lerCsv, numeroCsv } from './csv';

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

describe('escreverCsv', () => {
  it('usa ; e BOM, escapa aspas e neutraliza fórmula', () => {
    const csv = escreverCsv(['nome', 'valor'], [['=HYPERLINK("x")', numeroCsv(1234.5)], ['Ana; Bia', '0,00']]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""x"")";1234,50`);
    expect(csv).toContain('"Ana; Bia";0,00');
  });

  it('volta igual pelo leitor', () => {
    const csv = escreverCsv(['Período', 'Valor'], [['out/2026', '10,50']]);
    expect(lerCsv(csv)).toEqual([{ periodo: 'out/2026', valor: '10,50' }]);
  });
});
