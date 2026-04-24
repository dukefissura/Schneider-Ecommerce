const bcrypt = require('bcryptjs');
const { sequelize } = require('./src/models');

(async () => {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@ferragem.schneider.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@2026';
  // Hash uma unica vez — o UPDATE nao passa pelo beforeCreate hook
  const hash = await bcrypt.hash(adminPassword, 10);
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

  // Upsert: cria o admin se nao existir, atualiza a senha se ja existir
  await sequelize.query(`
    INSERT INTO users (name, email, password, role, emailVerified, createdAt, updatedAt)
    VALUES ('Admin', :email, :hash, 'admin', 1, :now, :now)
    ON DUPLICATE KEY UPDATE password = :hash, role = 'admin', updatedAt = :now
  `, { replacements: { email: adminEmail, hash, now } });

  console.log('✅ Admin criado/atualizado com sucesso!');
  console.log('   Email:', adminEmail);
  console.log('   Senha:', adminPassword);
  process.exit(0);
})().catch(e => { console.error('Erro:', e.message); process.exit(1); });
