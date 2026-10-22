/**
 * Logger da aplicação.
 *
 * Em produção, uma linha JSON por evento (o Railway indexa e filtra por
 * campo); fora dela, texto legível. O logger anterior não imprimia NADA em
 * produção — nem erro —, então quem migrava um console.error para ele
 * apagava o rastro justamente onde precisava.
 *
 * LGPD: e-mail, CPF, telefone, senha e token nunca vão para o log. Campos
 * com esses nomes saem como "[oculto]" e e-mails/CPFs dentro de textos são
 * mascarados — o registro de erro não pode virar uma cópia do cadastro.
 *
 * Nível por LOG_LEVEL (error | warn | info | debug); padrão: info em
 * produção, debug em desenvolvimento, error nos testes.
 */
const { AsyncLocalStorage } = require('node:async_hooks');

const NIVEIS = { error: 0, warn: 1, info: 2, debug: 3 };
const contexto = new AsyncLocalStorage();

const ambiente = () => process.env.NODE_ENV || 'development';
const nivelAtual = () => {
  const pedido = process.env.LOG_LEVEL;
  if (pedido in NIVEIS) return NIVEIS[pedido];
  if (ambiente() === 'test') return NIVEIS.error;
  return ambiente() === 'production' ? NIVEIS.info : NIVEIS.debug;
};

const CAMPOS_SENSIVEIS = /^(e-?mail|cpf|cnpj|phone|telefone|celular|whatsapp|password|senha|newpassword|currentpassword|token|accesstoken|refreshtoken|authorization|cookie|secret|code)$/i;
const EMAIL = /([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g;
// Só o CPF formatado: 11 dígitos soltos também são id de pagamento do
// Mercado Pago, e mascará-los apagaria o rastro. Campo chamado cpf já sai
// oculto pelo nome.
const CPF = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g;

const mascararTexto = (s) => s.replace(EMAIL, '$1***@$2').replace(CPF, '[cpf]');

/** Cópia segura para o log: sem dado pessoal, sem ciclo, sem profundidade infinita. */
function limpar(valor, profundidade = 0, vistos = new WeakSet()) {
  if (valor === null || valor === undefined) return valor;
  if (typeof valor === 'string') return mascararTexto(valor);
  if (typeof valor !== 'object') return valor;
  if (valor instanceof Error) {
    return limpar({ erro: valor.name, mensagem: valor.message, codigo: valor.code, status: valor.status ?? valor.statusCode, pilha: valor.stack }, profundidade, vistos);
  }
  if (vistos.has(valor) || profundidade > 4) return '[...]';
  vistos.add(valor);
  if (Array.isArray(valor)) return valor.slice(0, 20).map((v) => limpar(v, profundidade + 1, vistos));
  return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, CAMPOS_SENSIVEIS.test(k) ? '[oculto]' : limpar(v, profundidade + 1, vistos)]));
}

function escrever(nivel, mensagem, extras) {
  if (NIVEIS[nivel] > nivelAtual()) return;
  const reqId = contexto.getStore()?.reqId;
  // Um objeto/erro vira campos do evento; vários argumentos viram `dados`.
  const dados = extras.length === 1 ? extras[0] : extras.length ? extras : undefined;
  const limpos = dados === undefined ? undefined : limpar(dados);
  const msg = mascararTexto(String(mensagem));
  const saida = nivel === 'error' ? console.error : nivel === 'warn' ? console.warn : console.log;

  if (ambiente() === 'production') {
    const campos = limpos && typeof limpos === 'object' && !Array.isArray(limpos) ? limpos : (limpos === undefined ? {} : { dados: limpos });
    saida(JSON.stringify({ t: new Date().toISOString(), nivel, msg, ...(reqId && { reqId }), ...campos }));
  } else {
    saida(`[${nivel}]${reqId ? ` (${reqId})` : ''} ${msg}`, ...(limpos === undefined ? [] : [limpos]));
  }
}

const logger = {
  error: (mensagem, ...extras) => escrever('error', mensagem, extras),
  warn: (mensagem, ...extras) => escrever('warn', mensagem, extras),
  info: (mensagem, ...extras) => escrever('info', mensagem, extras),
  debug: (mensagem, ...extras) => escrever('debug', mensagem, extras),
  /** Roda `fn` com o id da requisição disponível para todo log dentro dela. */
  comContexto: (dados, fn) => contexto.run(dados, fn),
  _limpar: limpar,
};

module.exports = logger;
