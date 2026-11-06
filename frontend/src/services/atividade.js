/* Contador de cargas em andamento (requisicoes da API e chunks de rota),
   lido pela barra de progresso do topo. Fica fora do React porque quem
   incrementa e o interceptor do axios. */

let pendentes = 0;
const ouvintes = new Set();

const avisar = () => ouvintes.forEach((ouvir) => ouvir());

export function iniciarAtividade() {
  pendentes += 1;
  avisar();
}

export function terminarAtividade() {
  pendentes = Math.max(0, pendentes - 1);
  avisar();
}

export const lerAtividade = () => pendentes;

export function assinarAtividade(ouvir) {
  ouvintes.add(ouvir);
  return () => ouvintes.delete(ouvir);
}
