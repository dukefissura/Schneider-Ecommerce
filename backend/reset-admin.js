const bcrypt = require('bcryptjs');
const { sequelize } = require('./src/models');

(async () => {
  const hash = await bcrypt.hash('Admin@2026', 12);
  const [, meta] = await sequelize.query(
    `UPDATE Users SET password = '${hash}' WHERE email = 'admin@ferragem.schneider.com'`
  );
  console.log('Senha redefinida com sucesso. Afetados:', meta?.affectedRows ?? meta);
  process.exit(0);
})().catch(e => { console.error('Erro:', e.message); process.exit(1); });
