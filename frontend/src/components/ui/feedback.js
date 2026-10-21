/* Avisos (toast) e confirmacoes, sem um quarto Context.

   O CLAUDE.md limita o estado global a tres providers. Avisos e confirmacoes
   sao disparados de qualquer lugar (inclusive de fora de componentes, como um
   interceptor), entao vivem num pequeno armazem de modulo que os hosts
   (<Toaster/> e <ConfirmHost/>, montados uma vez no App) leem com
   useSyncExternalStore. */

let proximoId = 1;
const ouvintes = new Set();
let estado = { toasts: [], confirmacao: null };

const emitir = (novo) => {
  estado = { ...estado, ...novo };
  ouvintes.forEach((ouvir) => ouvir());
};

export const assinar = (ouvir) => {
  ouvintes.add(ouvir);
  return () => ouvintes.delete(ouvir);
};

export const lerEstado = () => estado;

export const DURACAO_TOAST_MS = 5000;
const MAX_TOASTS = 4;

/**
 * Mostra um aviso.
 *
 * @param {string} mensagem
 * @param {{ tone?: 'info'|'success'|'error'|'warning', action?: {label:string, onClick:Function},
 *           secondaryAction?: {label:string, onClick:Function}, duration?: number }} [opcoes]
 * @returns {number} id, para fechar antes da hora com dismissToast
 */
export function toast(mensagem, opcoes = {}) {
  const id = proximoId++;
  const item = { id, mensagem, tone: 'info', duration: DURACAO_TOAST_MS, ...opcoes };
  emitir({ toasts: [...estado.toasts, item].slice(-MAX_TOASTS) });
  return id;
}

toast.success = (mensagem, opcoes) => toast(mensagem, { ...opcoes, tone: 'success' });
toast.error = (mensagem, opcoes) => toast(mensagem, { ...opcoes, tone: 'error', duration: opcoes?.duration ?? 8000 });
toast.warning = (mensagem, opcoes) => toast(mensagem, { ...opcoes, tone: 'warning' });
toast.info = (mensagem, opcoes) => toast(mensagem, { ...opcoes, tone: 'info' });

export function dismissToast(id) {
  emitir({ toasts: estado.toasts.filter((t) => t.id !== id) });
}

/**
 * Pede confirmacao e resolve com true/false. Substitui window.confirm, que
 * travava a pagina, nao seguia o visual da loja e nao dizia o que ia ser
 * apagado em letra legivel.
 *
 * @param {{ title: string, message?: React.ReactNode, confirmLabel?: string,
 *           cancelLabel?: string, danger?: boolean }} opcoes
 * @returns {Promise<boolean>}
 */
export function confirmar(opcoes) {
  // Uma confirmacao por vez: se outra estiver aberta, a anterior e cancelada.
  estado.confirmacao?.resolver(false);
  return new Promise((resolver) => {
    emitir({ confirmacao: { ...opcoes, resolver } });
  });
}

export function responderConfirmacao(valor) {
  const atual = estado.confirmacao;
  if (!atual) return;
  emitir({ confirmacao: null });
  atual.resolver(valor);
}
