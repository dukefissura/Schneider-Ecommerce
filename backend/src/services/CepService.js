/**
 * Endereco a partir do CEP, para preencher o formulario do checkout.
 *
 * A consulta sai do servidor, nao do navegador: a CSP continua sem liberar
 * dominios de terceiros, e o ViaCEP recebe so o CEP — nunca o IP ou qualquer
 * dado do cliente. O CEP nao e gravado; fica num cache em memoria (so o CEP
 * e o endereco publico do logradouro, que nao identifica ninguem) para nao
 * repetir a consulta. A Politica de Privacidade lista o ViaCEP.
 */

const VIACEP = 'https://viacep.com.br/ws';
const TEMPO_LIMITE_MS = 4000;
const MAX_CACHE = 500;

const cache = new Map();

const normalizarCep = (cep) => {
  const digitos = String(cep || '').replace(/\D/g, '');
  return digitos.length === 8 ? digitos : null;
};

/**
 * @returns {Promise<{cep:string, street:string, neighborhood:string, city:string, state:string}|null>}
 *   null quando o CEP nao existe. Lanca em falha de rede/tempo-limite, para
 *   a rota responder 503 (o cliente preenche a mao) em vez de "nao existe".
 */
async function buscarEndereco(cep) {
  const limpo = normalizarCep(cep);
  if (!limpo) return null;
  if (cache.has(limpo)) return cache.get(limpo);

  const resp = await fetch(`${VIACEP}/${limpo}/json/`, { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) });
  if (!resp.ok) throw new Error(`ViaCEP respondeu ${resp.status}`);
  const dados = await resp.json();

  const endereco = dados.erro ? null : {
    cep: limpo,
    street: dados.logradouro || '',
    neighborhood: dados.bairro || '',
    city: dados.localidade || '',
    state: dados.uf || '',
  };

  // Map guarda a ordem de insercao: o primeiro e o mais antigo.
  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
  cache.set(limpo, endereco);
  return endereco;
}

module.exports = { buscarEndereco, normalizarCep, _cache: cache };
