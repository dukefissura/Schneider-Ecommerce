const { buscarEndereco, _cache } = require('../CepService');

const resposta = (corpo, ok = true) => Promise.resolve({ ok, status: ok ? 200 : 500, json: () => Promise.resolve(corpo) });

beforeEach(() => {
  _cache.clear();
  global.fetch = jest.fn();
});

describe('CepService.buscarEndereco', () => {
  it('traduz o ViaCEP para os campos do endereco e guarda em cache', async () => {
    fetch.mockReturnValue(resposta({ logradouro: 'Rua Cabo Luís Quevedo', bairro: 'Centro', localidade: 'Uruguaiana', uf: 'RS' }));

    const r = await buscarEndereco('97501-000');
    await buscarEndereco('97501000');

    expect(r).toEqual({ cep: '97501000', street: 'Rua Cabo Luís Quevedo', neighborhood: 'Centro', city: 'Uruguaiana', state: 'RS' });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).toBe('https://viacep.com.br/ws/97501000/json/');
  });

  it('CEP inexistente devolve null; CEP malformado nem consulta', async () => {
    fetch.mockReturnValue(resposta({ erro: true }));
    expect(await buscarEndereco('00000000')).toBeNull();
    expect(await buscarEndereco('123')).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('falha do servico lanca (a rota responde 503, nao "nao existe")', async () => {
    fetch.mockReturnValue(resposta({}, false));
    await expect(buscarEndereco('97501000')).rejects.toThrow();
  });
});
