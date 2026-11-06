/**
 * Validação de entrada declarada na rota:
 *
 *   router.post('/', validar({ name: r.texto({ obrigatorio: true, max: 120 }) }), controller)
 *
 * Antes cada controller conferia (ou não) o corpo do seu jeito: tipo errado
 * virava 500, texto de 1 MB ia para o banco, e o formulário de produto
 * mandava '' em número opcional — `parseFloat('')` gravava NaN.
 *
 * - Normaliza o que passa: texto aparado, número de verdade (aceita "1,5"),
 *   opcional vazio ('' ou null) vira null. O controller recebe o corpo já
 *   limpo e continua com as regras de negócio dele.
 * - Campo não declarado passa intacto: a validação não muda o que cada
 *   controller aceita, só barra o que é inválido.
 * - Erro: 400 com `message` (o que as telas já mostram) e
 *   `error: { code: 'VALIDACAO', message, fields }`, um texto por campo,
 *   em português, para o formulário marcar o campo certo.
 */

const VAZIO = Symbol('vazio');
const vazio = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

/** Monta uma regra: `checar` recebe o valor presente e devolve [valor] ou [, erro]. */
const regra = (checar, { obrigatorio = false, rotulo } = {}) => {
  const fn = (valor) => {
    if (vazio(valor)) return obrigatorio ? [, 'Preencha este campo.'] : [valor === undefined ? undefined : VAZIO];
    return checar(valor);
  };
  fn.rotulo = rotulo;
  return fn;
};

// "CEP com 8 dígitos." + rótulo → "CEP: CEP com 8 dígitos."; sigla fica
// maiúscula, o resto vira continuação da frase.
const comRotulo = (rotulo, erro) => (rotulo ? `${rotulo}: ${/^[A-Z]{2,}/.test(erro) ? erro : erro[0].toLowerCase() + erro.slice(1)}` : erro);

const numero = (v) => (typeof v === 'number' ? v : Number(String(v).trim().replace(',', '.')));

function cpfValido(digitos) {
  if (!/^\d{11}$/.test(digitos) || /^(\d)\1{10}$/.test(digitos)) return false;
  const dv = (n) => {
    const soma = [...digitos.slice(0, n)].reduce((s, d, i) => s + Number(d) * (n + 1 - i), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return dv(9) === Number(digitos[9]) && dv(10) === Number(digitos[10]);
}

const r = {
  texto: ({ min = 0, max = 255, ...op } = {}) => regra((v) => {
    if (typeof v !== 'string' && typeof v !== 'number') return [, 'Texto inválido.'];
    const s = String(v).trim();
    if (s.length < min) return [, `Use pelo menos ${min} caracteres.`];
    if (s.length > max) return [, `Use no máximo ${max} caracteres.`];
    return [s];
  }, op),

  /** HTML ou texto longo: não apara (o sanitizador do controller cuida). */
  longo: ({ max = 20000, ...op } = {}) => regra((v) => {
    if (typeof v !== 'string') return [, 'Texto inválido.'];
    return v.length > max ? [, `Use no máximo ${max} caracteres.`] : [v];
  }, op),

  email: (op = {}) => regra((v) => {
    const s = String(v).trim().toLowerCase();
    return s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? [s] : [, 'E-mail inválido.'];
  }, op),

  /** Só presença e tamanho: a força da senha é regra do passwordValidator. */
  senha: (op = {}) => regra((v) => (typeof v === 'string' && v.length <= 200 ? [v] : [, 'Senha inválida.']), op),

  inteiro: ({ min = -Infinity, max = Infinity, ...op } = {}) => regra((v) => {
    const n = numero(v);
    if (!Number.isInteger(n)) return [, 'Use um número inteiro.'];
    if (n < min) return [, `O mínimo é ${min}.`];
    if (n > max) return [, `O máximo é ${max}.`];
    return [n];
  }, op),

  decimal: ({ min = -Infinity, max = Infinity, ...op } = {}) => regra((v) => {
    const n = numero(v);
    if (!Number.isFinite(n)) return [, 'Use um número.'];
    if (n < min) return [, `O mínimo é ${String(min).replace('.', ',')}.`];
    if (n > max) return [, `O máximo é ${String(max).replace('.', ',')}.`];
    return [n];
  }, op),

  booleano: (op = {}) => regra((v) => {
    if (typeof v === 'boolean') return [v];
    if (v === 'true' || v === 1 || v === '1') return [true];
    if (v === 'false' || v === 0 || v === '0') return [false];
    return [, 'Use sim ou não.'];
  }, op),

  umDe: (valores, op = {}) => regra((v) => (valores.includes(v) ? [v] : [, 'Opção inválida.']), op),

  data: (op = {}) => regra((v) => (Number.isNaN(new Date(v).getTime()) ? [, 'Data inválida.'] : [v]), op),

  cep: (op = {}) => regra((v) => {
    const d = String(v).replace(/\D/g, '');
    return d.length === 8 ? [String(v).trim()] : [, 'CEP com 8 dígitos.'];
  }, op),

  telefone: (op = {}) => regra((v) => {
    const d = String(v).replace(/\D/g, '');
    return d.length >= 10 && d.length <= 13 ? [String(v).trim()] : [, 'Telefone com DDD.'];
  }, op),

  cpf: (op = {}) => regra((v) => (cpfValido(String(v).replace(/\D/g, '')) ? [String(v).trim()] : [, 'CPF inválido.']), op),

  /** Id numérico (do produto, da categoria…) ou o texto aceito em `tambem`. */
  id: ({ tambem = [], ...op } = {}) => regra((v) => {
    if (tambem.includes(v)) return [v];
    const n = numero(v);
    return Number.isInteger(n) && n > 0 ? [n] : [, 'Identificador inválido.'];
  }, op),

  lista: (item, { min = 0, max = 200, ...op } = {}) => regra((v) => {
    if (!Array.isArray(v)) return [, 'Lista inválida.'];
    if (v.length < min) return [, min === 1 ? 'Inclua pelo menos um item.' : `Inclua pelo menos ${min} itens.`];
    if (v.length > max) return [, `No máximo ${max} itens.`];
    const saida = [];
    for (let i = 0; i < v.length; i += 1) {
      const [ok, erro] = item(v[i]);
      if (erro) return [, `Item ${i + 1}: ${erro}`];
      saida.push(ok === VAZIO ? null : ok);
    }
    return [saida];
  }, op),

  objeto: (esquema, op = {}) => regra((v) => {
    if (typeof v !== 'object' || Array.isArray(v)) return [, 'Formato inválido.'];
    const { corpo, campos } = aplicar(esquema, v);
    const primeiro = Object.keys(campos)[0];
    return primeiro ? [, comRotulo(esquema[primeiro].rotulo || primeiro, campos[primeiro])] : [corpo];
  }, op),

  /** Aceita qualquer coisa (o controller valida). Documenta o campo. */
  livre: () => (v) => [v],
};

function aplicar(esquema, corpo) {
  const saida = { ...corpo };
  const campos = {};
  for (const [nome, checar] of Object.entries(esquema)) {
    const [valor, erro] = checar(corpo?.[nome]);
    if (erro) campos[nome] = erro;
    else if (valor === VAZIO) saida[nome] = null;
    else if (valor !== undefined) saida[nome] = valor;
  }
  return { corpo: saida, campos };
}

function validar(esquema) {
  return (req, res, next) => {
    const { corpo, campos } = aplicar(esquema, req.body || {});
    const erros = Object.keys(campos);
    if (erros.length) {
      // Um campo só: a mensagem diz qual e o quê (telas que não marcam campo
      // mostram só ela). Vários: `fields` marca cada um no formulário.
      const message = erros.length === 1 ? comRotulo(esquema[erros[0]].rotulo, campos[erros[0]]) : 'Confira os campos marcados.';
      return res.status(400).json({ message, error: { code: 'VALIDACAO', message, fields: campos } });
    }
    req.body = corpo;
    return next();
  };
}

module.exports = { validar, r, _cpfValido: cpfValido };
