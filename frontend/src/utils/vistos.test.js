import { beforeEach, describe, expect, it } from 'vitest';
import { lerVistos, limparVistos, registrarVisto } from './vistos';

describe('vistos recentemente', () => {
  beforeEach(() => localStorage.clear());

  it('mais recente primeiro, sem repetir, no máximo 12', () => {
    [1, 2, 3, 2].forEach(registrarVisto);
    expect(lerVistos()).toEqual([2, 3, 1]);
    for (let i = 10; i < 30; i += 1) registrarVisto(i);
    expect(lerVistos()).toHaveLength(12);
    expect(lerVistos()[0]).toBe(29);
  });

  it('ignora lixo no armazenamento e limpa', () => {
    localStorage.setItem('vistos', '{quebrado');
    expect(lerVistos()).toEqual([]);
    registrarVisto('5');
    limparVistos();
    expect(lerVistos()).toEqual([]);
  });
});
