const redirecionarWww = require('../redirecionarWww');

function chamar({ hostname, method = 'GET', originalUrl = '/', protocol = 'https' }) {
  const res = { redirect: jest.fn() };
  const next = jest.fn();
  redirecionarWww({ hostname, method, originalUrl, protocol }, res, next);
  return { res, next };
}

describe('redirecionarWww', () => {
  it('manda o www para o domínio principal mantendo caminho e query', () => {
    const { res, next } = chamar({ hostname: 'www.ferragemschneider.com.br', originalUrl: '/produto/torneira-12?cor=preta' });
    expect(next).not.toHaveBeenCalled();
    expect(res.redirect).toHaveBeenCalledWith(301, 'https://ferragemschneider.com.br/produto/torneira-12?cor=preta');
  });

  it('usa 308 fora de GET para não perder o corpo', () => {
    const { res } = chamar({ hostname: 'www.ferragemschneider.com.br', method: 'POST', originalUrl: '/api/x' });
    expect(res.redirect).toHaveBeenCalledWith(308, 'https://ferragemschneider.com.br/api/x');
  });

  it('não mexe no domínio principal nem no healthcheck interno', () => {
    for (const hostname of ['ferragemschneider.com.br', 'localhost', undefined]) {
      const { res, next } = chamar({ hostname });
      expect(next).toHaveBeenCalled();
      expect(res.redirect).not.toHaveBeenCalled();
    }
  });
});
