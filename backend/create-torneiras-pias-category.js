require('dotenv').config();
const { sequelize } = require('./src/models');

async function createCategory() {
  try {
    console.log('🔄 Criando departamento "Torneiras, pias em geral"...');
    
    // Verificar se a categoria já existe
    const existing = await sequelize.query(
      `SELECT id, name FROM categories WHERE name = 'Torneiras, pias em geral' LIMIT 1`
    );

    if (existing[0].length > 0) {
      console.log('⚠️  Departamento "Torneiras, pias em geral" já existe (ID: ' + existing[0][0].id + ')');
      process.exit(0);
    }

    // Inserir nova categoria
    const [result] = await sequelize.query(
      `INSERT INTO categories (name, createdAt, updatedAt) VALUES ('Torneiras, pias em geral', NOW(), NOW())`
    );

    console.log('✅ Departamento criado com sucesso!');

    // Verificar resultado
    const verify = await sequelize.query(
      `SELECT id, name FROM categories WHERE name = 'Torneiras, pias em geral' LIMIT 1`
    );
    
    if (verify[0].length > 0) {
      console.log(`✅ Verificado: "${verify[0][0].name}" (ID: ${verify[0][0].id})`);
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao criar departamento:', error.message);
    process.exit(1);
  }
}

createCategory();
