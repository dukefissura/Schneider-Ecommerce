# 🚀 GUIA RÁPIDO DE SETUP - E-commerce Ferragem

## Passo 1: Setup do Banco de Dados

```bash
# Abrir MySQL e executar:
CREATE DATABASE ecommerce_ferragem;
USE ecommerce_ferragem;
```

## Passo 2: Backend Setup

```bash
cd backend

# 1. Instalar dependências
npm install

# 2. Criar arquivo .env
cp .env.example .env

# 3. Editar .env com suas credenciais
# Exemplo:
# DB_HOST=localhost
# DB_USER=root
# DB_PASSWORD=seu_password
# DB_NAME=ecommerce_ferragem
# JWT_SECRET=sua_chave_secreta_123
# PORT=5000

# 4. Iniciar backend em modo desenvolvimento
npm run dev

# ✅ Backend rodando em: http://localhost:5000
```

## Passo 3: Frontend Setup

```bash
# Em outro terminal:
cd frontend

# 1. Instalar dependências
npm install

# 2. Iniciar frontend
npm run dev

# ✅ Frontend disponível em: http://localhost:3000
```

## Passo 4: Testar a Aplicação

1. Abra [http://localhost:3000](http://localhost:3000)
2. Clique em "Registro" para criar conta
3. Teste as funcionalidades:
   - ✓ Ver produtos
   - ✓ Adicionar ao carrinho
   - ✓ Fazer checkout
   - ✓ Ver meus pedidos
   - ✓ Painel admin (se admin=true)

## 📊 Criar Usuário Admin

```bash
# No terminal do backend, rode um script Node.js:
node -e "
const { User } = require('./src/models');
const sequelize = require('./src/config/database');

sequelize.sync().then(async () => {
  await User.create({
    name: 'Admin',
    email: 'admin@example.com',
    password: '123456',
    role: 'admin'
  });
  console.log('✅ Admin criado!');
  process.exit();
}).catch(err => {
  console.error('❌ Erro:', err);
  process.exit(1);
});
"
```

## 🔐 Credenciais Padrão

```
Email: admin@example.com
Senha: 123456
Acesso: Painel Admin → http://localhost:3000/admin
```

## 📝 Estrutura de Pastas

```
ecommerce-scheneider/
├── backend/              (Node.js + Express)
│   ├── src/
│   │   ├── models/       (Banco de dados)
│   │   ├── controllers/  (Lógica)
│   │   ├── routes/       (URLs da API)
│   │   └── server.js     (App principal)
│   └── package.json
│
├── frontend/             (React + Vite)
│   ├── src/
│   │   ├── pages/        (Páginas)
│   │   ├── components/   (Componentes)
│   │   ├── context/      (Estado global)
│   │   └── App.jsx       (App principal)
│   └── package.json
│
└── README.md             (Documentação completa)
```

## 🆘 Troubleshooting

**Erro: "Cannot connect to MySQL"**
- Verificar se MySQL está rodando
- Verificar user/password em .env
- Criar database no MySQL

**Erro: "Port 5000 already in use"**
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Mac/Linux
lsof -i :5000
kill -9 <PID>
```

**Erro: "npm: command not found"**
- Instalar Node.js em https://nodejs.org

**Página não está funcionando?**
- Verificar se backend está rodando (npm run dev)
- Verificar console do navegador (F12)
- Verificar logs no terminal backend

## 📚 Próximos Passos

1. **Adicionar Produtos**
   - Acesse /admin/products
   - Clique "+ Novo Produto"
   - Preencha nome, preço, estoque
