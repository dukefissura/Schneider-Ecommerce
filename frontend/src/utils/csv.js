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
