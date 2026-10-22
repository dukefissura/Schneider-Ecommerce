/**
 * Mensagem para o usuario a partir de um erro do cliente HTTP (services/http.js).
 *
 * As telas faziam `'Erro: ' + (err.response?.data?.message || err.message)`,
 * o que mostrava ao cliente coisas como "Erro: Network Error" ou
 * "Server error". Aqui: a mensagem do servidor quando ele escreveu uma para
 * gente, um texto claro quando a rede caiu, e o padrao da tela no resto.
 */
export function mensagemDeErro(err, padrao = 'Algo deu errado. Tente de novo.') {
  const doServidor = err?.response?.data?.message || err?.response?.data?.error?.message;
  if (typeof doServidor === 'string' && doServidor.trim() && !/^(server error|internal server error)$/i.test(doServidor.trim())) {
    return doServidor;
  }
  if (err && !err.response && err.request) {
    return 'Sem conexão com o servidor. Confira sua internet e tente de novo.';
  }
  return padrao;
}
