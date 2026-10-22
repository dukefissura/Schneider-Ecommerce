const cachePublico = require('../cachePublico');

const resposta = () => {
  const headers = {};
  return {
    headers,
    statusCode: 200,
    setHeader(k, v) { headers[k.toLowerCase()] = v; },
    vary(k) { headers.vary = k; },
    writeHead: jest.fn(),
  };
};

describe('cachePublico', () => {
  it('leitura anônima fica em cache público com revalidação', () => {
    const res = resposta();
    cachePublico()({ method: 'GET', headers: {} }, res, jest.fn());
    expect(res.headers['cache-control']).toBe('public, max-age=60, stale-while-revalidate=300');
  });

  it('erro não fica em cache', () => {
    const res = resposta();
    cachePublico()({ method: 'GET', headers: {} }, res, jest.fn());
    res.statusCode = 500;
    res.writeHead(500);
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('com token: privada, e Vary: Authorization separa da cópia anônima', () => {
    const res = resposta();
    cachePublico()({ method: 'GET', headers: { authorization: 'Bearer x' } }, res, jest.fn());
    expect(res.headers['cache-control']).toBe('private, no-store');
    expect(res.headers.vary).toBe('Authorization');
  });

  it('escrita passa sem cabeçalho de cache', () => {
    const res = resposta();
    const next = jest.fn();
    cachePublico()({ method: 'POST', headers: {} }, res, next);
    expect(next).toHaveBeenCalled();
    expect(res.headers['cache-control']).toBeUndefined();
  });
});
