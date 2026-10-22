import { beforeEach, describe, expect, it, vi } from 'vitest';
import { escolherTema, temaAtual, temaEscolhido } from './tema';

const sistema = (escuro) => vi.stubGlobal('matchMedia', () => ({ matches: escuro }));

describe('tema', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    vi.unstubAllGlobals();
  });

  it('sem escolha segue o sistema e não grava nada', () => {
    sistema(true);
    expect(temaEscolhido()).toBeNull();
    expect(temaAtual()).toBe('escuro');
    expect(localStorage.getItem('tema')).toBeNull();
  });

  it('a escolha vale sobre o sistema e põe data-theme no <html>', () => {
    sistema(true);
    escolherTema('claro');
    expect(temaAtual()).toBe('claro');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    escolherTema('escuro');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('tema')).toBe('escuro');
  });
});
