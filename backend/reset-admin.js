const bcrypt = require('bcryptjs');
const { sequelize } = require('./src/models');

(async () => {
  const oldAdminEmail = 'admin@ferragem.schneider.com';
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@ferragem.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin12345';
  // Hash uma unica vez — SQL direto nao passa por hooks
  const hash = await bcrypt.hash(adminPassword, 10);
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

  // Remove admin legado e garante apenas o novo admin
  await sequelize.query(`DELETE FROM users WHERE email = :oldEmail`, {
    replacements: { oldEmail: oldAdminEmail },
  });

  // Upsert: cria/atualiza o admin novo com senha definida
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
