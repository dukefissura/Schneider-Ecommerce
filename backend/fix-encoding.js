require('dotenv').config();
const { sequelize } = require('./src/models');

async function fixEncoding() {
  try {
    console.log('🔄 Corrigindo encoding das categorias...');

    // Força charset UTF-8 na sessão atual
    await sequelize.query("SET NAMES utf8mb4");
    await sequelize.query("SET CHARACTER SET utf8mb4");

    // Lista categorias atuais
    const [rows] = await sequelize.query("SELECT id, name FROM categories");
    console.log('Categorias atuais:', rows);

    // Corrige nomes corrompidos conhecidos
    const fixes = [
      { broken: 'Purificador de Ã¡gua', fixed: 'Purificador de água' },
      { broken: 'Purificador de ??gua', fixed: 'Purificador de água' },
      { broken: 'Duchas - Produtos hidrÃ¡ulicos e chuveiros', fixed: 'Duchas' },
    ];

    for (const fix of fixes) {
      const [result] = await sequelize.query(
        `UPDATE categories SET name = ? WHERE name = ?`,
        { replacements: [fix.fixed, fix.broken] }
      );
      if (result.affectedRows > 0) {
        console.log(`✅ Corrigido: "${fix.broken}" → "${fix.fixed}"`);
      }
    }

    // Lista final
    const [final] = await sequelize.query("SELECT id, name FROM categories ORDER BY id");
    console.log('\nCategorias após correção:', final);

    process.exit(0);
  } catch (error) {
    console.error('❌ Erro:', error.message);
    process.exit(1);
  }
}

fixEncoding();
