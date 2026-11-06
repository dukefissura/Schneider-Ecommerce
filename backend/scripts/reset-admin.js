const { User } = require('../src/models');
const { hashPassword } = require('../src/utils/passwordHash');

(async () => {
  const oldAdminEmail = 'admin@ferragem.schneider.com';
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@ferragem.com';
  const adminPassword = process.env.ADMIN_PASSWORD;
  // Sem fallback: rodar o script sem a variavel trocaria a senha do admin de
  // producao por um valor conhecido e publicado no repositorio.
  if (!adminPassword) {
    console.error('Defina ADMIN_PASSWORD antes de rodar este script.');
    process.exit(1);
  }
  // Hash uma unica vez para updates. Usa o helper compartilhado para nao
  // ficar preso ao custo 10 enquanto o resto do sistema ja grava com 12.
  const hash = await hashPassword(adminPassword);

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
  process.exit(0);
})().catch(e => { console.error('Erro:', e.message); process.exit(1); });
