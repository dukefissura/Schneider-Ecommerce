const { validar, r, _cpfValido } = require('../validar');

const rodar = (esquema, body) => {
  const req = { body };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const next = jest.fn();
  validar(esquema)(req, res, next);
  return { req, res, next };
};

describe('validar', () => {
  it('normaliza: apara texto, converte número (com vírgula) e vazio opcional vira null', () => {
    const { req, next } = rodar(
      { name: r.texto({ obrigatorio: true }), price: r.decimal({ min: 0 }), compareAtPrice: r.decimal({ min: 0 }), stock: r.inteiro({ min: 0 }) },
      { name: '  Torneira  ', price: '389,90', compareAtPrice: '', stock: '4', extra: 'passa' },
    );
    expect(next).toHaveBeenCalled();
    expect(req.body).toEqual({ name: 'Torneira', price: 389.9, compareAtPrice: null, stock: 4, extra: 'passa' });
  });

  it('campo ausente continua ausente (update parcial não zera nada)', () => {
    const { req } = rodar({ price: r.decimal() }, { name: 'x' });
    expect(req.body).toEqual({ name: 'x' });
  });

  it('erro: 400 com mensagem e um texto por campo', () => {
    const { res, next } = rodar(
      { email: r.email({ obrigatorio: true, rotulo: 'E-mail' }), maxInstallments: r.inteiro({ min: 1, max: 12, rotulo: 'Parcelas' }) },
      { email: 'sem-arroba', maxInstallments: '24' },
    );
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Confira os campos marcados.',
      error: { code: 'VALIDACAO', message: 'Confira os campos marcados.', fields: { email: 'E-mail inválido.', maxInstallments: 'O máximo é 12.' } },
    });
  });

  it('um erro só vira a mensagem principal', () => {
    const { res } = rodar({ title: r.texto({ obrigatorio: true, rotulo: 'Título' }) }, {});
    expect(res.json.mock.calls[0][0].message).toBe('Título: preencha este campo.');
  });

  it('lista de objetos (itens do pedido)', () => {
    const item = r.objeto({ productId: r.id({ obrigatorio: true }), quantity: r.inteiro({ obrigatorio: true, min: 1, max: 999 }) });
    const ok = rodar({ items: r.lista(item, { obrigatorio: true, min: 1 }) }, { items: [{ productId: '3', quantity: '2' }] });
    expect(ok.req.body.items).toEqual([{ productId: 3, quantity: 2 }]);
    const ruim = rodar({ items: r.lista(item, { obrigatorio: true, min: 1 }) }, { items: [{ productId: 3, quantity: 0 }] });
    expect(ruim.res.json.mock.calls[0][0].error.fields.items).toBe('Item 1: quantity: o mínimo é 1.');
  });

  it('CPF confere os dígitos verificadores', () => {
    expect(_cpfValido('52998224725')).toBe(true);
    expect(_cpfValido('52998224724')).toBe(false);
    expect(_cpfValido('11111111111')).toBe(false);
  });
});
