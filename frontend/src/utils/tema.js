/**
 * Tema claro/escuro. Sem escolha salva, segue o sistema; a escolha fica no
 * localStorage (`tema`, listado na Política de Cookies) e o atributo
 * data-theme do <html> é o que o CSS lê. public/tema.js aplica o mesmo
 * atributo antes da pintura.
 */
const CHAVE = 'tema';

const sistemaEscuro = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;

export function temaEscolhido() {
  try {
    const t = localStorage.getItem(CHAVE);
    return t === 'escuro' || t === 'claro' ? t : null;
  } catch {
    return null;
  }
}

/** O tema que está valendo agora: o escolhido ou o do sistema. */
export const temaAtual = () => temaEscolhido() || (sistemaEscuro() ? 'escuro' : 'claro');

export function escolherTema(tema) {
  document.documentElement.setAttribute('data-theme', tema === 'escuro' ? 'dark' : 'light');
  try { localStorage.setItem(CHAVE, tema); } catch { /* vale só nesta página */ }
}
