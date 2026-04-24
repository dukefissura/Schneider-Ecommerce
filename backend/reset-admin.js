const bcrypt = require('bcryptjs');
const { sequelize } = require('./src/models');

(async () => {
  const hash = await bcrypt.hash('Admin@2026', 12);
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

  // Upsert: cria o admin se não existir, atualiza a senha se já existir
  await sequelize.query(`
    INSERT INTO users (name, email, password, role, emailVerified, createdAt, updatedAt)
    VALUES ('Admin', 'admin@ferragem.schneider.com', :hash, 'admin', 1, :now, :now)
    ON DUPLICATE KEY UPDATE password = :hash, role = 'admin', updatedAt = :now
  `, { replacements: { hash, now } });

  console.log('✅ Admin criado/atualizado com sucesso!');
  console.log('   Email: admin@ferragem.schneider.com');
  console.log('   Senha: Admin@2026');
  process.exit(0);
})().catch(e => { console.error('Erro:', e.message); process.exit(1); });
