import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { criarCliente } from './http';

// XHR falso: guarda o que foi enviado e responde quando o teste mandar.
let ultimo;
class XhrFalso {
  constructor() {
    this.cabecalhos = {};
    this.upload = {};
    this.responseType = '';
    ultimo = this;
  }
  open(metodo, url) { this.metodo = metodo; this.url = url; }
  setRequestHeader(k, v) { this.cabecalhos[k] = v; }
  getAllResponseHeaders() { return 'Content-Type: application/json\r\nX-Total: 3\r\n'; }
  send(corpo) { this.corpo = corpo; }
  abort() { this.onabort?.(); }
  responder(status, corpo) {
    this.status = status;
    this.response = typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
    this.onload();
  }
}

beforeEach(() => vi.stubGlobal('XMLHttpRequest', XhrFalso));
afterEach(() => vi.unstubAllGlobals());

const espera = () => new Promise((r) => setTimeout(r, 0));

describe('criarCliente', () => {
  it('monta a URL com params (sem os vazios) e devolve o JSON já lido', async () => {
    const api = criarCliente({ baseURL: '/api' });
    api.defaults.headers['Content-Type'] = 'application/json';
    const p = api.get('/products', { params: { q: 'torneira', page: 2, categoria: undefined, ids: [1, 2] } });
    await espera();
    expect(ultimo.cabecalhos['Content-Type']).toBeUndefined();
    expect(ultimo.metodo).toBe('GET');
    expect(ultimo.url).toBe('/api/products?q=torneira&page=2&ids%5B%5D=1&ids%5B%5D=2');
    ultimo.responder(200, { data: [1] });
    const r = await p;
    expect(r.data).toEqual({ data: [1] });
    expect(r.headers['x-total']).toBe('3');
  });

  it('envia JSON com os cabeçalhos padrão; FormData sem Content-Type', async () => {
    const api = criarCliente({ headers: { 'Content-Type': 'application/json' } });
    api.defaults.headers.Authorization = 'Bearer abc';
    api.post('/orders', { itens: 1 });
    await espera();
    expect(ultimo.corpo).toBe('{"itens":1}');
    expect(ultimo.cabecalhos).toEqual({ 'Content-Type': 'application/json', Authorization: 'Bearer abc' });

    api.defaults.headers.Authorization = '';
    const fd = new FormData();
    api.post('/upload', fd);
    await espera();
    expect(ultimo.corpo).toBe(fd);
    expect(ultimo.cabecalhos).toEqual({});
  });

  it('erro de status traz response; erro de rede traz só request', async () => {
    const api = criarCliente();
    const p = api.get('/x');
    await espera();
    ultimo.responder(409, { message: 'Estoque mudou.' });
    await expect(p).rejects.toMatchObject({ response: { status: 409, data: { message: 'Estoque mudou.' } } });

    const q = api.get('/y');
    await espera();
    ultimo.onerror();
    const erro = await q.catch((e) => e);
    expect(erro.response).toBeUndefined();
    expect(erro.request).toBeDefined();
    expect(erro.code).toBe('ERR_NETWORK');
  });

  it('interceptadores rodam em ordem e podem refazer o pedido', async () => {
    const api = criarCliente();
    api.interceptors.request.use((c) => { c.headers.Authorization = 'Bearer t'; return c; });
    let tentativas = 0;
    api.interceptors.response.use((r) => r, (e) => {
      tentativas += 1;
      return tentativas < 2 ? api.request(e.config) : Promise.reject(e);
    });
    const p = api.get('/z');
    await espera();
    expect(ultimo.cabecalhos.Authorization).toBe('Bearer t');
    ultimo.responder(503, {});
    await espera(); await espera();
    ultimo.responder(200, { ok: true });
    await expect(p).resolves.toMatchObject({ data: { ok: true } });
  });

  it('cancelamento vira CanceledError', async () => {
    const api = criarCliente();
    const controle = new AbortController();
    const p = api.get('/busca', { signal: controle.signal });
    await espera();
    controle.abort();
    await expect(p).rejects.toMatchObject({ name: 'CanceledError', code: 'ERR_CANCELED' });
  });

  it('repassa o progresso do envio', async () => {
    const api = criarCliente();
    const progresso = vi.fn();
    api.post('/fotos', new FormData(), { onUploadProgress: progresso });
    await espera();
    ultimo.upload.onprogress({ loaded: 50, total: 100, lengthComputable: true });
    expect(progresso).toHaveBeenCalledWith({ loaded: 50, total: 100 });
  });
});
