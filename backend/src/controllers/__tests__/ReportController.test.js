jest.mock('../../models', () => ({
  Order: { count: jest.fn(), sum: jest.fn(), findAll: jest.fn() },
  OrderItem: { findAll: jest.fn() },
  User: { count: jest.fn(), findAll: jest.fn() },
  Product: { count: jest.fn(), findAll: jest.fn() },
  sequelize: { query: jest.fn() },
}));

const ReportController = require('../ReportController');
const { Product, sequelize } = require('../../models');

describe('inicioDoDiaLocal', () => {
  it('usa a meia-noite de Brasília: 22h do dia 10 em Brasília ainda é dia 10', () => {
    // 01:00 UTC do dia 11 = 22:00 do dia 10 em Brasília
    const inicio = ReportController._inicioDoDiaLocal(new Date('2026-10-11T01:00:00Z'));
    expect(inicio.toISOString()).toBe('2026-10-10T03:00:00.000Z');
  });
});

describe('preencherDias', () => {
  it('devolve todos os dias do período, com zero onde não houve venda', () => {
    const inicio = new Date('2026-10-08T03:00:00Z');
    const serie = ReportController._preencherDias([{ dia: '2026-10-09', valor: '120.505', pedidos: 2 }], inicio, 3);
    expect(serie).toEqual([
      { dia: '2026-10-08', valor: 0, pedidos: 0 },
      { dia: '2026-10-09', valor: 120.51, pedidos: 2 },
      { dia: '2026-10-10', valor: 0, pedidos: 0 },
    ]);
  });
});

describe('getPainel', () => {
  beforeEach(() => {
    sequelize.query.mockImplementation((sql) => {
      if (sql.includes('COUNT(*) AS pedidos, COALESCE')) return Promise.resolve([[{ pedidos: 4, valor: '400.00' }]]);
      if (sql.includes('AS aSeparar')) return Promise.resolve([[{ aSeparar: '2', prontosParaRetirada: '1', aguardandoPagamento: '3' }]]);
      return Promise.resolve([[]]);
    });
    Product.findAll.mockResolvedValue([{ id: 1, name: 'Torneira', stock: 2 }]);
    Product.count.mockResolvedValue(1);
  });

  it('só conta pedido pago e não cancelado, e o período escolhido vira a série diária', async () => {
    const res = { json: jest.fn(), status: jest.fn().mockReturnThis() };
    await ReportController.getPainel({ query: { dias: '7' } }, res);

    const corpo = res.json.mock.calls[0][0];
    expect(corpo.dias).toBe(7);
    expect(corpo.vendasPorDia).toHaveLength(7);
    expect(corpo.periodo).toMatchObject({ pedidos: 4, valor: 400, ticketMedio: 100 });
    expect(corpo.acao).toEqual({ aSeparar: 2, prontosParaRetirada: 1, aguardandoPagamento: 3 });
    expect(corpo.estoqueBaixo.total).toBe(1);
    const consultasDeVenda = sequelize.query.mock.calls.map(([sql]) => sql).filter((sql) => sql.includes('FROM orders o') && !sql.includes('aSeparar'));
    consultasDeVenda.forEach((sql) => expect(sql).toContain("o.paymentStatus = 'completed' AND o.status <> 'cancelled'"));
  });

  it('período fora de 7/30/90 cai em 30', async () => {
    const res = { json: jest.fn(), status: jest.fn().mockReturnThis() };
    await ReportController.getPainel({ query: { dias: '999' } }, res);
    expect(res.json.mock.calls[0][0].vendasPorDia).toHaveLength(30);
  });
});

describe('preencherPeriodos', () => {
  const agora = new Date('2026-10-22T15:00:00Z');

  it('mês: os 12 últimos, do mais antigo ao atual, com zero onde não vendeu', () => {
    const serie = ReportController._preencherPeriodos([{ periodo: '2026-09', pedidos: 3, valor: '99.999' }], 'mes', '2026-09', agora);
    expect(serie).toHaveLength(12);
    expect(serie[0].periodo).toBe('2025-11');
    expect(serie[10]).toEqual({ periodo: '2026-09', pedidos: 3, valor: 100 });
    expect(serie[11]).toEqual({ periodo: '2026-10', pedidos: 0, valor: 0 });
  });

  it('ano: da primeira venda até o ano atual', () => {
    const serie = ReportController._preencherPeriodos([{ periodo: '2024', pedidos: 1, valor: 10 }], 'ano', '2024', agora);
    expect(serie.map((s) => s.periodo)).toEqual(['2024', '2025', '2026']);
  });
});

describe('getRelatorio', () => {
  it('soma o valor cobrado (com desconto do PIX), em horário de Brasília, só de venda paga', async () => {
    sequelize.query.mockImplementation((sql) => {
      if (sql.includes('COUNT(*) AS pedidos, COALESCE')) return Promise.resolve([[{ pedidos: 2, valor: '150.00' }]]);
      return Promise.resolve([[]]);
    });
    const res = { json: jest.fn(), status: jest.fn().mockReturnThis() };
    await ReportController.getRelatorio({ query: { agrupar: 'qualquer' } }, res);

    const corpo = res.json.mock.calls[0][0];
    expect(corpo.agrupar).toBe('mes');
    expect(corpo.serie).toHaveLength(12);
    expect(corpo.totais).toEqual({ pedidos: 2, valor: 150, ticketMedio: 75 });
    const serieSql = sequelize.query.mock.calls.map(([sql]) => sql).find((sql) => sql.includes('AS periodo'));
    expect(serieSql).toContain('COALESCE(o.amountCharged, o.totalPrice)');
    expect(serieSql).toContain('INTERVAL 3 HOUR');
    expect(serieSql).toContain("o.paymentStatus = 'completed'");
  });
});
