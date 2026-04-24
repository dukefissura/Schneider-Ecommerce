require('dotenv').config();
const { sequelize } = require('./src/models');
const Category = require('./src/models/Category');

async function updateCategory() {
  try {
    console.log('🔄 Atualizando categoria "Hidráulica" para "Duchas"...');
    
    const [updated] = await sequelize.query(
      `UPDATE categories SET name = 'Duchas' WHERE name = 'Hidráulica'`
    );

    if (updated > 0) {
      console.log(`✅ Categoria atualizada com sucesso! (${updated} registros alterados)`);
    } else {
      console.log('⚠️  Nenhuma categoria "Hidráulica" encontrada');
    }

    // Verificar resultado
    const result = await sequelize.query(
      `SELECT id, name FROM categories WHERE name = 'Duchas' LIMIT 1`
    );
    
    if (result[0].length > 0) {
      console.log(`✅ Verificado: ${result[0][0].name} (ID: ${result[0][0].id})`);
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao atualizar categoria:', error.message);
    process.exit(1);
  }
}

updateCategory();
