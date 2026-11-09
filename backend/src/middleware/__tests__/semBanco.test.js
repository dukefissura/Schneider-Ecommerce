const { criarPortaoSemBanco, esperarBanco } = require('../semBanco');

const chamar = (path, { pronto = false, liberar } = {}) => {
  const res = {
    headers: {},
    setHeader(k, v) { this.headers[k] = v; },
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    sendFile: jest.fn().mockReturnThis(),
  };
  const next = jest.fn();
  criarPortaoSemBanco({ bancoPronto: () => pronto, paginaManutencao: '/dist/manutencao.html', liberar })({ path }, res, next);
  return { res, next };
};

describe('criarPortaoSemBanco', () => {
  it('com o banco pronto, não interfere em nada', () => {
    const { res, next } = chamar('/api/products', { pronto: true });
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('API responde 503 com Retry-After, inclusive o webhook do Mercado Pago', () => {
    for (const rota of ['/api/products', '/api/payments/webhook', '/API/orders']) {
      const { res, next } = chamar(rota);
      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(503);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'MANUTENCAO' }));
      expect(res.headers['Retry-After']).toBe('3600');
    }
  });

  it('páginas e sitemap recebem a página de manutenção com 503', () => {
    for (const rota of ['/', '/products', '/produto/torneira-3', '/sitemap.xml']) {
      const { res } = chamar(rota);
      expect(res.status).toHaveBeenCalledWith(503);
      expect(res.sendFile).toHaveBeenCalledWith('/dist/manutencao.html', expect.any(Function));
    }
  });

  it('healthcheck e robots passam: o deploy precisa concluir', () => {
    for (const rota of ['/api/health', '/api/health/', '/robots.txt']) {
      expect(chamar(rota).next).toHaveBeenCalled();
    }
  });

  it('rota parecida com a do healthcheck não escapa', () => {
    expect(chamar('/api/health-admin').next).not.toHaveBeenCalled();
  });

  it('exceção de `liberar` passa e o resto continua fechado', () => {
    // Modo manutenção com o banco no ar: o aviso de pagamento ainda precisa
    // chegar, senão o pedido pago fica pendente até a manutenção acabar.
    const liberar = (req) => req.path === '/api/payments/webhook';
    expect(chamar('/api/payments/webhook', { liberar }).next).toHaveBeenCalled();
    expect(chamar('/api/products', { liberar }).next).not.toHaveBeenCalled();
    expect(chamar('/', { liberar }).res.sendFile).toHaveBeenCalled();
  });
});

describe('esperarBanco', () => {
  it('tenta de novo até conseguir e avisa cada falha', async () => {
    const iniciar = jest.fn()
      .mockRejectedValueOnce(new Error('ECONNREFUSED'))
      .mockRejectedValueOnce(new Error('ENOTFOUND'))
      .mockResolvedValueOnce();
    const aoFalhar = jest.fn();

    await esperarBanco(iniciar, { intervaloMs: 1, aoFalhar });

    expect(iniciar).toHaveBeenCalledTimes(3);
    expect(aoFalhar).toHaveBeenCalledTimes(2);
  });
});
