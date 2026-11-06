const logger = require('../logger');

describe('logger', () => {
  const ambiente = { ...process.env };
  afterEach(() => { process.env = { ...ambiente }; jest.restoreAllMocks(); });

  it('não deixa dado pessoal chegar ao log', () => {
    const limpo = logger._limpar({
      email: 'ana@exemplo.com',
      cpf: '123.456.789-09',
      password: 'segredo',
      pedido: { id: 7, obs: 'cliente ana@exemplo.com, CPF 123.456.789-09, pagamento 12345678901' },
      headers: { authorization: 'Bearer abc' },
    });
    expect(limpo).toEqual({
      email: '[oculto]', cpf: '[oculto]', password: '[oculto]',
      pedido: { id: 7, obs: 'cliente a***@exemplo.com, CPF [cpf], pagamento 12345678901' },
      headers: { authorization: '[oculto]' },
    });
  });

  it('em produção escreve JSON com nível, mensagem e o id da requisição', () => {
    process.env.NODE_ENV = 'production';
    process.env.LOG_LEVEL = 'info';
    const saida = jest.spyOn(console, 'error').mockImplementation(() => {});
    logger.comContexto({ reqId: 'abc12345' }, () => logger.error('Falha no pagamento', new Error('timeout de b@c.com')));
    const linha = JSON.parse(saida.mock.calls[0][0]);
    expect(linha).toMatchObject({ nivel: 'error', msg: 'Falha no pagamento', reqId: 'abc12345', erro: 'Error', mensagem: 'timeout de b***@c.com' });
  });

  it('respeita o nível', () => {
    process.env.NODE_ENV = 'production';
    process.env.LOG_LEVEL = 'warn';
    const info = jest.spyOn(console, 'log').mockImplementation(() => {});
    logger.info('boot');
    expect(info).not.toHaveBeenCalled();
  });
});
