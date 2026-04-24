# 🏗️ Arquitetura - Ferragem Uruguaiana E-commerce

## 1. Overview da Arquitetura

O projeto é um e-commerce moderno com separação clara entre frontend e backend, seguindo padrões MVC no backend e arquitetura componentizada no frontend.

```
ecommerce-schneider/
├── backend/              # Node.js Express API
├── frontend/             # React + Vite SPA
├── DESIGN_GUIDE.md       # Sistema de design
├── COMPONENTS.md         # Documentação de componentes
└── ARCHITECTURE.md       # Este arquivo
```

---

## 2. Arquitetura Frontend

### Stack Tecnológico
- **Framework**: React 18.2.0
- **Build Tool**: Vite 5.4.21
- **Roteamento**: React Router 6.20.1
- **HTTP Client**: Axios 1.6.5
- **Ícones**: react-icons
- **Styling**: CSS puro com variáveis CSS

### Estrutura de Diretórios
```
frontend/
├── src/
│   ├── components/
│   │   ├── Header.jsx          # Componente principal de navegação
│   │   ├── Header.css          # Estilos do Header
│   │   ├── Footer.jsx          # Componente de rodapé
│   │   └── Footer.css          # Estilos do Footer
│   │
│   ├── context/
│   │   ├── AuthContext.jsx     # Autenticação e usuário
│   │   └── CartContext.jsx     # Estado do carrinho
│   │
│   ├── pages/
│   │   ├── Home.jsx            # Página inicial
│   │   ├── Products.jsx        # Listagem de produtos
│   │   ├── ProductDetail.jsx   # Detalhes do produto
│   │   ├── Cart.jsx            # Carrinho de compras
│   │   ├── Checkout.jsx        # Finalização de compra
│   │   ├── Login.jsx           # Login de usuário
│   │   ├── Register.jsx        # Registro de novo usuário
│   │   ├── Profile.jsx         # Perfil do usuário
│   │   ├── MyOrders.jsx        # Meus pedidos
│   │   ├── OrderDetail.jsx     # Detalhes do pedido
│   │   ├── AdminDashboard.jsx  # Painel admin (visão geral)
│   │   ├── AdminProducts.jsx   # Admin: gerenciar produtos
│   │   ├── AdminOrders.jsx     # Admin: gerenciar pedidos
│   │   ├── AdminReports.jsx    # Admin: relatórios
│   │   └── Admin.css           # Estilos gerais admin
│   │
│   ├── services/
│   │   └── api.js              # Serviço HTTP centralizado
│   │
│   ├── utils/
│   │   └── [utilidades]        # Funções auxiliares
│   │
│   ├── App.jsx                 # Componente raiz (Routing)
│   ├── main.jsx                # Entry point
│   └── index.css               # Estilos globais
│
├── public/                     # Ativos estáticos
├── index.html                  # HTML template
├── vite.config.js              # Configuração Vite
└── package.json
```

### Fluxo de Dados

```
┌─────────────────────────────────────────────────────────┐
│                     APP.jsx (Root)                      │
│  - Configuração de rotas                                │
│  - Providers (Auth, Cart)                               │
└─────────────────┬───────────────────────────────────────┘
                  │
        ┌─────────┴─────────┐
        │                   │
    ┌───▼────┐        ┌────▼────┐
    │ Header │        │ Footer  │
    └────────┘        └─────────┘
        │
    ┌───▼─────────────────────────────────┐
    │          Pages (by Route)           │
    │  - Home, Products, Cart, Admin etc  │
    └───────────┬───────────────────────┬─┘
                │                       │
        ┌───────▼─────┐         ┌──────▼──────┐
        │ AuthContext │         │ CartContext │
        │  - user     │         │  - items    │
        │  - login    │         │  - addCart  │
        └─────────────┘         └─────────────┘
                │                       │
        ┌──────▼────────────────────────▼──────────┐
        │         HTTP Client (api.js)              │
        │  - Configuração base                      │
        │  - Interceptors                           │
        │  - Error handling                         │
        └──────┬────────────────────────────────────┘
               │
        ┌──────▼──────────────────┐
        │   Backend API (Port 5000)│
        │  localhost:5000/api      │
        └──────────────────────────┘
```

### Estado Global (Context API)

#### AuthContext
```javascript
{
  user: {
    id: string,
    name: string,
    email: string,
    cpf: string,
    role: 'customer' | 'admin'
  },
  isLoading: boolean,
  error: string,
  login(email, password): Promise,
  logout(): void,
  register(data): Promise,
  isAdmin(): boolean
}
```

#### CartContext
```javascript
{
  items: [
    {
      productId: string,
      name: string,
      price: number,
      quantity: number
    }
  ],
  addToCart(productId, quantity): void,
  removeFromCart(productId): void,
  updateQuantity(productId, quantity): void,
  clearCart(): void,
  getItemCount(): number,
  getTotal(): number
}
```

### Fluxo de Roteamento

```
/                    → Home.jsx
/products            → Products.jsx (lista com filtros)
/products?search=... → Products.jsx (busca)
/products/:id        → ProductDetail.jsx
/cart                → Cart.jsx
/checkout            → Checkout.jsx
/login               → Login.jsx
/register            → Register.jsx
/profile             → Profile.jsx
/my-orders           → MyOrders.jsx
/order/:id           → OrderDetail.jsx
/admin               → AdminDashboard.jsx (requer admin)
/admin/products      → AdminProducts.jsx (requer admin)
/admin/orders        → AdminOrders.jsx (requer admin)
/admin/reports       → AdminReports.jsx (requer admin)
```

---

## 3. Arquitetura Backend

### Stack Tecnológico
- **Runtime**: Node.js
- **Framework**: Express.js
- **Banco de Dados**: MySQL
- **ORM**: Sequelize
- **Autenticação**: JWT

### Estrutura de Diretórios
```
backend/
├── src/
│   ├── server.js              # Entry point
│   │
│   ├── config/
│   │   └── database.js        # Configuração MySQL/Sequelize
│   │
│   ├── models/
│   │   ├── User.js            # Modelo: Usuário
│   │   ├── Product.js         # Modelo: Produto
│   │   ├── Category.js        # Modelo: Categoria
│   │   ├── Order.js           # Modelo: Pedido
│   │   ├── OrderItem.js       # Modelo: Item do Pedido
│   │   └── index.js           # Exports de modelos
│   │
│   ├── controllers/
│   │   ├── UserController.js       # Lógica: Usuários
│   │   ├── ProductController.js    # Lógica: Produtos
│   │   ├── CategoryController.js   # Lógica: Categorias
│   │   ├── OrderController.js      # Lógica: Pedidos
│   │   ├── PaymentController.js    # Lógica: Pagamentos
│   │   └── ReportController.js     # Lógica: Relatórios
│   │
│   ├── routes/
│   │   ├── userRoutes.js           # Rotas: /api/users
│   │   ├── productRoutes.js        # Rotas: /api/products
│   │   ├── categoryRoutes.js       # Rotas: /api/categories
│   │   ├── orderRoutes.js          # Rotas: /api/orders
│   │   ├── paymentRoutes.js        # Rotas: /api/payments
│   │   └── reportRoutes.js         # Rotas: /api/reports
│   │
│   ├── middleware/
│   │   └── auth.js            # Middleware: JWT autenticação
│   │
│   ├── services/              # Serviços de negócio
│   └── utils/                 # Funções auxiliares
│
├── create-db.js               # Script: criar banco
├── package.json
└── .env                       # Variáveis de ambiente
```

### Fluxo de Requisição

```
┌──────────────────────────────────┐
│   Frontend (Axios Request)       │
│   GET /api/products              │
└──────────────────┬───────────────┘
                   │
        ┌──────────▼──────────┐
        │ Express Server      │
        │ localhost:5000      │
        └──────┬──────────────┘
               │
        ┌──────▼─────────────────┐
        │  Router (Express)      │
        │  /api → userRoutes...  │
        └──────┬─────────────────┘
               │
        ┌──────▼──────────────────┐
        │  Middleware            │
        │  - JWT auth (se needed) │
        │  - Validation           │
        └──────┬──────────────────┘
               │
        ┌──────▼──────────────────┐
        │  Controller            │
        │  ProductController.js  │
        └──────┬──────────────────┘
               │
        ┌──────▼──────────────────┐
        │  Sequelize Models      │
        │  Product.findAll()...  │
        └──────┬──────────────────┘
               │
        ┌──────▼──────────────────┐
        │  MySQL Database        │
        │  SELECT * FROM products│
        └──────┬──────────────────┘
               │ (Data)
        ┌──────▼──────────────────┐
        │ Response (JSON)         │
        │ { data: [...], ... }    │
        └──────┬──────────────────┘
               │
        ┌──────▼──────────────────┐
        │ Frontend receives Data  │
        │ Updates state/renders   │
        └─────────────────────────┘
```

### API Endpoints

#### Usuários
```
GET    /api/users                    # Listar usuários (admin)
GET    /api/users/:id                # Obter usuário por ID
POST   /api/users/login              # Login
POST   /api/users/register           # Registro
PUT    /api/users/:id                # Atualizar usuário
DELETE /api/users/:id                # Deletar usuário (admin)
```

#### Produtos
```
GET    /api/products                 # Listar produtos (com filtros)
GET    /api/products/:id             # Obter produto por ID
POST   /api/products                 # Criar produto (admin)
PUT    /api/products/:id             # Atualizar produto (admin)
DELETE /api/products/:id             # Deletar produto (admin)
```

#### Categorias
```
GET    /api/categories               # Listar categorias
GET    /api/categories/:id           # Obter categoria
POST   /api/categories               # Criar categoria (admin)
PUT    /api/categories/:id           # Atualizar categoria (admin)
DELETE /api/categories/:id           # Deletar categoria (admin)
```

#### Pedidos
```
GET    /api/orders                   # Listar pedidos (próprios ou admin)
GET    /api/orders/:id               # Obter detalhes do pedido
POST   /api/orders                   # Criar novo pedido
PUT    /api/orders/:id               # Atualizar pedido (status)
DELETE /api/orders/:id               # Cancelar pedido
```

#### Pagamentos
```
POST   /api/payments/process         # Processar pagamento
POST   /api/payments/webhook         # Webhook de pagamento
```

#### Relatórios
```
GET    /api/reports/sales            # Relatório de vendas (admin)
GET    /api/reports/products         # Relatório de produtos (admin)
GET    /api/reports/customers        # Relatório de clientes (admin)
```

### Padrão MVC

```
Route → Middleware → Controller → Model → Database
  ↑                      ↓
  └──────────────────── Response
```

**Exemplo: Listar Produtos**
```javascript
// Route (productRoutes.js)
router.get('/', listProducts);

// Controller (ProductController.js)
async function listProducts(req, res) {
  try {
    const products = await Product.findAll({...});
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// Model (Product.js)
const Product = sequelize.define('Product', {
  name: DataTypes.STRING,
  price: DataTypes.DECIMAL,
  ...
});
```

---

## 4. Fluxo de Autenticação

```
┌──────────────────────────────────────┐
│  Usuário clica "Entrar"              │
└──────────────────┬───────────────────┘
                   │
        ┌──────────▼──────────┐
        │ Login.jsx submit    │
        │ api.post('/login')  │
        └──────────┬──────────┘
                   │
        ┌──────────▼─────────────────────┐
        │ Backend: UserController.login  │
        │ - Validar email/senha          │
        │ - Gerar JWT token              │
        │ - Retornar token + user data   │
        └──────────┬─────────────────────┘
                   │
        ┌──────────▼─────────────────────┐
        │ Frontend: AuthContext.login     │
        │ - Salvar token em localStorage │
        │ - Salvar user em estado        │
        │ - Redirecionar para /          │
        └──────────┬─────────────────────┘
                   │
        ┌──────────▼─────────────────────┐
        │ Requisições futuras            │
        │ Header: Authorization: Bearer..│
        │ Middleware valida JWT          │
        └──────────────────────────────────┘
```

### Token JWT
- **Header**: `Authorization: Bearer <token>`
- **Claims**: user_id, role, exp
- **Storage**: localStorage (frontend)
- **Validação**: Middleware auth.js (backend)

---

## 5. Fluxo de Compra

```
┌─────────────────────────────────────┐
│  Usuário navega e adiciona produtos │
└────────────────┬────────────────────┘
                 │
     ┌───────────▼──────────┐
     │ CartContext.addCart  │
     │ Salva em localStorage│
     └───────────┬──────────┘
                 │
     ┌───────────▼──────────┐
     │ Visualiza carrinho   │
     │ Cart.jsx             │
     └───────────┬──────────┘
                 │
     ┌───────────▼──────────┐
     │ Clica "Finalizar"    │
     │ → Checkout.jsx       │
     └───────────┬──────────┘
                 │
     ┌───────────▼──────────────────────┐
     │ Preenche endereço de entrega     │
     │ Seleciona método de pagamento    │
     │ Clica "Confirmar Pedido"         │
     └───────────┬──────────────────────┘
                 │
     ┌───────────▼────────────────────────┐
     │ POST /api/orders (backend)         │
     │ - Cria Order no banco              │
     │ - Cria OrderItems para cada produto│
     │ - Retorna order_id                 │
     └───────────┬────────────────────────┘
                 │
     ┌───────────▼────────────────────────┐
     │ POST /api/payments/process         │
     │ - Aprocessa pagamento              │
     │ - Retorna status                   │
     └───────────┬────────────────────────┘
                 │
     ┌───────────▼────────────────────────┐
     │ Payment Gateway Response           │
     │ (Stripe, PayPal, etc)              │
     └───────────┬────────────────────────┘
                 │
     ┌───────────▼────────────────────────┐
     │ Pagamento confirmado?              │
     │ SIM → Atualiza order status        │
     │ NÃO → Mostra erro                  │
     └───────────┬────────────────────────┘
                 │
     ┌───────────▼────────────────────────┐
     │ Limpa carrinho (CartContext)       │
     │ Redireciona para /order/:id        │
     │ Mostra confirmação de pedido       │
     └───────────────────────────────────────┘
```

---

## 6. Segurança

### Medidas Implementadas
- ✅ JWT para autenticação
- ✅ Middleware de autenticação no backend
- ✅ Senhas hasheadas (bcrypt)
- ✅ CORS configurado
- ✅ Validação de entrada
- ✅ SQL injection prevention (Sequelize)
- ✅ Role-based access control (RBAC)

### Fluxo de Autorização
```
Requisição com JWT
     ↓
[auth.js] Verifica token
     ↓
Token válido?
  ├─ SIM: Continua
  └─ NÃO: Retorna 401 Unauthorized
     ↓
[Controller] Verifica role do usuário
     ↓
Tem permissão?
  ├─ SIM: Executa ação
  └─ NÃO: Retorna 403 Forbidden
```

---

## 7. Deploy

### Variáveis de Ambiente

#### Frontend (.env)
```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=Ferragem Schneider
```

#### Backend (.env)
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASS=password
DB_NAME=ecommerce_ferragem
JWT_SECRET=your_secret_key_here
NODE_ENV=development
```

### Build & Deploy

Frontend (Vite):
```bash
npm run build          # Gera /dist
# Deploy /dist para hosting (Netlify, Vercel, etc)
```

Backend (Express):
```bash
npm install
npm start              # Rodar server na porta 5000
# Deploy em hosting (Heroku, AWS, DigitalOcean, etc)
```

---

## 8. Performance & Otimizações

### Frontend
- ✅ Code splitting por rota
- ✅ CSS variables para temas
- ✅ Lazy loading de imagens
- ✅ useCallback para funções estáveis
- ✅ React.memo quando necessário

### Backend
- ✅ Indexação de banco de dados
- ✅ Paginação de resultados
- ✅ Caching de dados
- ✅ Compressão de respostas
- ✅ Connection pooling

### Monitoring
- [ ] Frontend: Sentry para erro tracking
- [ ] Backend: Winston para logs
- [ ] Performance: Google Analytics
- [ ] Uptime: Monitoring service

---

## 9. Escalabilidade Futura

### Melhorias Propostas
- [ ] Microserviços (Payment, Email, etc)
- [ ] Redis para caching
- [ ] Elasticsearch para busca avançada
- [ ] GraphQL para API mais flexível
- [ ] Container com Docker
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Testes automatizados (Jest, Cypress)

### Arquitetura Escalável
```
Load Balancer
    ↓
[API Server 1] [API Server 2] [API Server N]
    ↓        ↓         ↓
    └────────┴─────────┘
         ↓
    [Cache Layer - Redis]
         ↓
    [MySQL Database]
         ↓
    [Replication Slave]
```

---

## 10. Decisões Arquiteturais

### Por que Context API e não Redux?
- Projeto de médio porte (Redux seria over-engineering)
- Context é suficiente para estado global
- Menos boilerplate
- Melhor para aprendizado

### Por que CSS puro e não Tailwind/Bootstrap?
- Máximo controle sobre design
- Design system customizado
- Melhor performance (sem framework CSS)
- Segue DESIGN_GUIDE.md précisa

### Por que Sequelize e não TypeORM?
- Sequelize é mais mature e estável
- Curva de aprendizado menor
- Comunidade grande
- Suporta MySQL bem

### Por que Express e não Next.js/Fastify?
- Simples e direto para API
- Não precisa de SSR
- Controle total de rotas
- Fácil integração com banco

---

**Última Atualização**: Janeiro 2024  
**Versão**: 1.0  
**Mantido por**: Development Team
