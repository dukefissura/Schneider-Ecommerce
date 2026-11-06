import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { parseAst } from 'rollup/parseAst';
import pesosPhosphor, { PESOS_USADOS } from '../../scripts/pesos-phosphor.js';

const arquivos = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? arquivos(p) : /\.jsx?$/.test(n) ? [p] : [];
});

describe('pesos dos ícones Phosphor', () => {
  it('o código só pede pesos que o build mantém', () => {
    const pedidos = new Set();
    for (const arquivo of arquivos(join(dirname(fileURLToPath(import.meta.url)), '..'))) {
      const texto = readFileSync(arquivo, 'utf8');
      for (const [, literal, expressao] of texto.matchAll(/weight=(?:"(\w+)"|\{([^}]*)\})/g)) {
        if (literal) pedidos.add(literal);
        for (const [, p] of (expressao || '').matchAll(/'(\w+)'/g)) pedidos.add(p);
      }
    }
    expect([...pedidos].filter((p) => !PESOS_USADOS.includes(p))).toEqual([]);
  });

  it('remove só as entradas dos pesos cortados', () => {
    const codigo = 'const e = new Map([["bold", a(1)], ["duotone", a(2)], ["fill", a(3)], ["light", a(4)], ["regular", a(5)], ["thin", a(6)]]);';
    const plugin = pesosPhosphor();
    const { code } = plugin.transform.call({ parse: parseAst }, codigo, '/x/node_modules/@phosphor-icons/react/dist/defs/Truck.es.js');
    const mapa = new Function('a', `${code}; return e;`)((n) => n);
    expect([...mapa.keys()]).toEqual(['bold', 'fill', 'regular']);
  });
});
