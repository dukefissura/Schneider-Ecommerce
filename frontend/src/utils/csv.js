/**
 * Lê uma planilha CSV como lista de objetos (chaves = cabeçalho em minúsculas,
 * sem acento). Aceita ";" (Excel em português) ou "," — decide pela primeira
 * linha —, campos entre aspas com aspas dobradas dentro, quebra de linha
 * dentro de aspas e o BOM que o Excel grava no começo.
 */
export function lerCsv(texto) {
  const limpo = String(texto || '').replace(/^\uFEFF/, '');
  const primeira = limpo.split(/\r?\n/, 1)[0] || '';
  const sep = (primeira.match(/;/g) || []).length >= (primeira.match(/,/g) || []).length ? ';' : ',';

  const linhas = [];
  let campo = '';
  let linha = [];
  let aspas = false;
  for (let i = 0; i < limpo.length; i += 1) {
    const c = limpo[i];
    if (aspas) {
      if (c === '"' && limpo[i + 1] === '"') { campo += '"'; i += 1; } else if (c === '"') aspas = false; else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) { linha.push(campo); campo = ''; } else if (c === '\n' || c === '\r') {
      if (c === '\r' && limpo[i + 1] === '\n') i += 1;
      linha.push(campo); campo = '';
      if (linha.some((v) => v.trim() !== '')) linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  linha.push(campo);
  if (linha.some((v) => v.trim() !== '')) linhas.push(linha);
  if (linhas.length === 0) return [];

  const chave = (s) => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '_');
  const cabecalho = linhas[0].map(chave);
  return linhas.slice(1).map((l) => Object.fromEntries(cabecalho.map((h, i) => [h, (l[i] ?? '').trim()])));
}

const campo = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  // Fórmula no início vira texto: abrir o arquivo no Excel não executa nada
  // (um nome de cliente "=HYPERLINK(...)" viraria link clicável).
  const seguro = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[";\n\r]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
};

/**
 * Monta um CSV no formato que o Excel em português abre direto: ";" como
 * separador, BOM no começo, CRLF. O mesmo do export de produtos no servidor.
 *
 * @param {string[]} cabecalho
 * @param {Array<Array<string|number|null>>} linhas
 */
export function escreverCsv(cabecalho, linhas) {
  return `\uFEFF${[cabecalho, ...linhas].map((l) => l.map(campo).join(';')).join('\r\n')}\r\n`;
}

/** Decimal com vírgula, como a planilha em português espera. */
export const numeroCsv = (v) => (Math.round((Number(v) || 0) * 100) / 100).toFixed(2).replace('.', ',');

/** Oferece o texto como download, sem passar pelo servidor. */
export function baixarCsv(nome, conteudo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  URL.revokeObjectURL(url);
}
