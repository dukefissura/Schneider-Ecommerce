const bcrypt = require('bcryptjs');

/**
 * Custo do bcrypt. Estava 10 em tres lugares diferentes; 12 e a recomendacao
 * atual do OWASP para bcrypt.
 *
 * A troca nao exige migracao: o custo fica gravado dentro do proprio hash,
 * entao as senhas ja existentes (custo 10) continuam sendo verificadas
 * normalmente e passam a 12 na proxima vez que forem definidas.
 *
 * Cada incremento dobra o tempo de calculo — de 10 para 12 sao ~4x. E custo
 * de login e cadastro, nao de requisicao comum, e e justamente o que torna o
 * ataque offline caro caso a base vaze.
 */
const BCRYPT_ROUNDS = 12;

/**
 * Gera o hash de uma senha em texto puro.
 * @param {string} plainPassword
 * @returns {Promise<string>}
 */
const hashPassword = async (plainPassword) => {
  const salt = await bcrypt.genSalt(BCRYPT_ROUNDS);
  return bcrypt.hash(plainPassword, salt);
};

module.exports = { BCRYPT_ROUNDS, hashPassword };
