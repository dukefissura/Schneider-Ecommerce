const bcrypt = require('bcryptjs');
const { User } = require('./src/models');

(async () => {
  const oldAdminEmail = 'admin@ferragem.schneider.com';
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@ferragem.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin12345';
  // Hash uma unica vez para updates
  const hash = await bcrypt.hash(adminPassword, 10);

  const oldAdmin = await User.findOne({ where: { email: oldAdminEmail } });
  const existing = await User.findOne({ where: { email: adminEmail } });

  if (oldAdmin && adminEmail !== oldAdminEmail && (!existing || existing.id === oldAdmin.id)) {
    await oldAdmin.update({
      email: adminEmail,
      password: hash,
      role: 'admin',
      emailVerified: true,
    });
  } else if (existing) {
    await existing.update({ password: hash, role: 'admin', emailVerified: true });
  } else {
    // Senha em texto puro para o hook beforeCreate hashear uma unica vez
    await User.create({
      name: 'Admin',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      emailVerified: true,
    });
  }

  console.log('✅ Admin criado/atualizado com sucesso!');
  console.log('   Email:', adminEmail);
  console.log('   Senha:', adminPassword);
  process.exit(0);
})().catch(e => { console.error('Erro:', e.message); process.exit(1); });
