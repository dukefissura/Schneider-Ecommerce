require('dotenv').config();
const mysql = require('mysql2');

// Validate required environment variables
if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_PASSWORD) {
  console.error('❌ Missing required environment variables: DB_HOST, DB_USER, DB_PASSWORD');
  process.exit(1);
}

const connection = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

connection.connect((err) => {
  if (err) {
    console.error('❌ Erro conectando ao MySQL:', err.message);
    process.exit(1);
  }
  
  connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME || 'ecommerce_ferragem'}`, (err) => {
    if (err) {
      console.error('❌ Erro criando banco:', err.message);
    } else {
      console.log('✅ Banco de dados criado com sucesso!');
    }
    connection.end();
    process.exit(0);
  });
});
