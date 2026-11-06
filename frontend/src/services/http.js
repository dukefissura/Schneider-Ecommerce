/**
 * Cliente HTTP mínimo, com a mesma forma que o axios tinha aqui: `get`,
 * `post`, `put`, `patch`, `delete`, `defaults.headers`, interceptadores,
 * resposta `{ data, status, headers }` e erro com `response`/`request`.
 *
 * O axios era ~35 kB do JS que toda página baixa antes de pintar, para usar
 * só isto. XHR em vez de fetch porque o envio de fotos mostra progresso
 * (`onUploadProgress`), que o fetch não dá.
 */

export class ErroHttp extends Error {
  constructor(mensagem, { code, config, request, response } = {}) {
    super(mensagem);
    this.name = code === 'ERR_CANCELED' ? 'CanceledError' : 'ErroHttp';
    this.code = code;
    this.config = config;
    this.request = request;
    this.response = response;
  }
}

function montarUrl(config) {
  const absoluta = /^https?:\/\//i.test(config.url);
  const base = absoluta ? config.url : `${config.baseURL || ''}${config.url}`;
  const busca = new URLSearchParams();
  Object.entries(config.params || {}).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    // Mesmo formato do axios para lista (k[]=a&k[]=b), que o Express entende.
    if (Array.isArray(v)) v.forEach((item) => busca.append(`${k}[]`, item));
    else busca.append(k, v instanceof Date ? v.toISOString() : v);
  });
  const qs = busca.toString();
  return qs ? `${base}${base.includes('?') ? '&' : '?'}${qs}` : base;
}

const lerCabecalhos = (xhr) => Object.fromEntries(
  xhr.getAllResponseHeaders().trim().split(/[\r\n]+/).filter(Boolean).map((linha) => {
    const i = linha.indexOf(':');
    return [linha.slice(0, i).trim().toLowerCase(), linha.slice(i + 1).trim()];
  }),
);

function enviar(config) {
  return new Promise((resolver, rejeitar) => {
    const xhr = new XMLHttpRequest();
    xhr.open(config.method.toUpperCase(), montarUrl(config), true);
    xhr.timeout = config.timeout || 0;
    xhr.responseType = config.responseType === 'blob' ? 'blob' : 'text';

    let corpo = config.data;
    const cabecalhos = { ...config.headers };
    const binario = typeof FormData !== 'undefined' && corpo instanceof FormData;
    if (binario || (typeof Blob !== 'undefined' && corpo instanceof Blob)) {
      // O navegador põe o Content-Type com o boundary do multipart.
      delete cabecalhos['Content-Type'];
    } else if (corpo !== undefined && corpo !== null && typeof corpo !== 'string') {
      corpo = JSON.stringify(corpo);
    } else if (corpo === undefined || corpo === null) {
      // Sem corpo, sem Content-Type (como o axios): GET com esse cabeçalho
      // vira requisição "não simples" e paga um preflight de CORS.
      delete cabecalhos['Content-Type'];
    }
    Object.entries(cabecalhos).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') xhr.setRequestHeader(k, v);
    });

    if (config.onUploadProgress && xhr.upload) {
      xhr.upload.onprogress = (e) => config.onUploadProgress({ loaded: e.loaded, total: e.lengthComputable ? e.total : undefined });
    }

    const falhar = (mensagem, code, response) => rejeitar(new ErroHttp(mensagem, { code, config, request: xhr, response }));

    xhr.onload = () => {
      let data = xhr.response;
      if (xhr.responseType === 'text') {
        try { data = data ? JSON.parse(data) : data; } catch { /* texto puro */ }
      }
      const resposta = { data, status: xhr.status, statusText: xhr.statusText, headers: lerCabecalhos(xhr), config, request: xhr };
      if (xhr.status >= 200 && xhr.status < 300) resolver(resposta);
      else falhar(`Request failed with status code ${xhr.status}`, xhr.status >= 500 ? 'ERR_BAD_RESPONSE' : 'ERR_BAD_REQUEST', resposta);
    };
    xhr.onerror = () => falhar('Network Error', 'ERR_NETWORK');
    xhr.ontimeout = () => falhar(`timeout of ${config.timeout}ms exceeded`, 'ECONNABORTED');
    xhr.onabort = () => falhar('canceled', 'ERR_CANCELED');

    if (config.signal) {
      if (config.signal.aborted) { falhar('canceled', 'ERR_CANCELED'); return; }
      config.signal.addEventListener('abort', () => xhr.abort(), { once: true });
    }
    xhr.send(corpo ?? null);
  });
}

export function criarCliente({ baseURL = '', headers = {}, timeout = 0 } = {}) {
  const defaults = { baseURL, timeout, headers: { ...headers } };
  const pilhas = { request: [], response: [] };
  const registrar = (lista) => ({ use: (ok, falha) => { lista.push({ ok, falha }); return lista.length - 1; } });

  const cliente = {
    defaults,
    interceptors: { request: registrar(pilhas.request), response: registrar(pilhas.response) },

    request(config) {
      // A repetição (retry) reenvia o config já montado; os cabeçalhos dele
      // ganham dos padrões, como no axios.
      const montado = {
        ...config,
        method: (config.method || 'get').toLowerCase(),
        baseURL: config.baseURL ?? defaults.baseURL,
        timeout: config.timeout ?? defaults.timeout,
        headers: { ...defaults.headers, ...config.headers },
      };
      let promessa = Promise.resolve(montado);
      pilhas.request.forEach(({ ok, falha }) => { promessa = promessa.then(ok, falha); });
      promessa = promessa.then(enviar);
      pilhas.response.forEach(({ ok, falha }) => { promessa = promessa.then(ok, falha); });
      return promessa;
    },
  };

  ['get', 'delete', 'head'].forEach((method) => {
    cliente[method] = (url, config = {}) => cliente.request({ ...config, method, url });
  });
  ['post', 'put', 'patch'].forEach((method) => {
    cliente[method] = (url, data, config = {}) => cliente.request({ ...config, method, url, data });
  });
  return cliente;
}
