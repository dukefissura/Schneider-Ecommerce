const mysql = require('mysql2');
require('dotenv').config();

const conn = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

conn.connect((err) => {
  if (err) {
    console.error('❌ Erro de conexão:', err.message);
    process.exit(1);
  }

  const queries = [
    'ALTER TABLE users ADD COLUMN resetToken VARCHAR(255) NULL',
    'ALTER TABLE users ADD COLUMN resetTokenExpires DATETIME NULL'
  ];

  let completed = 0;

  queries.forEach(query => {
    conn.query(query, (err) => {
      if (err && err.code !== 'ER_DUP_FIELDNAME') {
        console.error('⚠️ Aviso:', err.message);
      } else if (!err) {
        console.log('✅ Adicionado:', query);
      } else {
        console.log('✅ Coluna já existe');
      }
      completed++;
      if (completed === queries.length) {
        conn.end();
        console.log('\n✅ Schema atualizado com sucesso!');
      }
    });
  });
});
