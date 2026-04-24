# 🔐 Admin Access Guide - Ferragem Schneider

## ✅ Criar Usuário Admin

### 1️⃣ Primeira Vez - Execute o script de criação:

```bash
cd backend
node create-admin.js
```

**Saída esperada:**
```
✅ Database synced
✅ Admin user created successfully!

📋 Admin Credentials:
  Email: admin@ferragem-schneider.com
  Password: admin123456

⚠️  SECURITY: Change this password in production!
```

### 2️⃣ Login no Sistema

1. Vá para http://localhost:3000/login
2. Email: `admin@ferragem-schneider.com`
3. Senha: `admin123456`
4. Clique em "Entrar"

### 3️⃣ Acessar Painel Admin

Após fazer login, você verá no menu superior: **"Painel Admin"**

Clique para acessar:
- [x] Dashboard
- [x] Produtos (CRUD)
- [x] Pedidos
- [x] Relatórios

---

## 🔍 Verificação de Acesso

### ✅ Verificar se Admin está logado

Abra o **DevTools (F12)** → **Application** → **Local Storage:**
- `token`: JWT válido com role "admin"
- Deve aparecer a role no token ou no usuário

### ✅ Verificar Bearer Token

No console do navegador:
```javascript
// Cole isso no console do navegador:
const token = localStorage.getItem('token');
const decoded = JSON.parse(atob(token.split('.')[1]));
console.log('User:', decoded);
// Deve mostrar: { id: X, email: '...', role: 'admin' }
```

### ✅ Testar API Admin com curl

```bash
# 1. Fazer login e pegar token
curl -X POST http://localhost:5000/users/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@ferragem-schneider.com","password":"admin123456"}'

# Copiar o token retornado

# 2. Usar token para acessar rota admin
curl -X GET http://localhost:5000/users \
  -H "Authorization: Bearer SEU_TOKEN_AQUI"

# Se retornar array de usuários = ✅ Admin OK!
# Se retornar 403 = ❌ Admin acesso negado
```

---

## 🚨 Troubleshooting

### ❌ Erro: "Admin access required" (403)

**Causa 1:** Token sem role "admin" 
```javascript
// No backend - token deve incluir role
jwt.sign({ id, email, role }, JWT_SECRET)
```

**Solução:**
1. Fazer logout
2. Limpar localStorage: `localStorage.clear()`
3. Fazer login novamente
4. Verificar se Painel Admin aparece no menu

---

### ❌ Erro: "Profile not found"

**Causa:** `getProfile` está retornando dados incompletos

**Solução:**
- Verificar se `USER_ID` está no JWT
- Verificar se existe user com esse ID na DB

---

### ❌ Painel Admin não aparece no menu

**Causas possíveis:**
1. User não tem role='admin'
2. Token não inclui role
3. isAdmin() retorna false

**Debug:**
```javascript
// No console do navegador:
console.log('Token:', localStorage.getItem('token'));
const decoded = JSON.parse(atob(localStorage.getItem('token').split('.')[1]));
console.log('Decoded token:', decoded);
console.log('Role:', decoded.role); // deve ser 'admin'
```

---

## 🔧 Corrigir Permissões de Admin Existente

Se já existe usuário admin no banco de dados mas não consegue acessar:

### Via SQL Direct:
```sql
-- Verificar admin
SELECT id, email, role FROM users WHERE email = 'admin@ferragem-schneider.com';

-- Atualizar role se necessário
UPDATE users SET role = 'admin' WHERE email = 'admin@ferragem-schneider.com';
```

### Via Node Script:
```javascript
// Crie um arquivo: backend/fix-admin.js
require('dotenv').config();
const { User } = require('./src/models');

User.update(
  { role: 'admin' },
  { where: { email: 'admin@ferragem-schneider.com' } }
).then(() => {
  console.log('✅ Admin role atualizado');
  process.exit(0);
});
```

Rode: `node fix-admin.js`

---

## 📋 Admin Features Disponíveis

| Feature | Status | Path |
|---------|--------|------|
| Dashboard | ✅ | `/admin` |
| Gerenciar Produtos | ✅ | `/admin/products` |
| Ver Pedidos | ✅ | `/admin/orders` |
| Relatórios | ✅ | `/admin/reports` |
| Usuários | ✅ | `/admin/users` (API) |
| Coupons | ✅ | `/api/coupons` |
| Categorias | ✅ | `/api/categories` |

---

## 🔄 Fluxo de Autenticação Admin

```
1. Login (email + password)
   ↓
2. Backend: UserController.login()
   - Valida credenciais
   - Retorna JWT com { id, email, role: 'admin' }
   ↓
3. Frontend: AuthContext.login()
   - Salva token em localStorage
   - Chama fetchUser()
   ↓
4. fetchUser():
   - GET /users/profile com Bearer token
   - Retorna dados do usuário com role
   ↓
5. AuthContext.isAdmin()
   - Verifica se user?.role === 'admin'
   ↓
6. PrivateRoute validação:
   - requiredRole="admin" valida user.role
   - Permite acesso ao /admin pages
```

---

## 🛡️ Segurança

### ✅ Melhorias Aplicadas:
- [x] Validação de role em middleware (backend)
- [x] Role incluído no JWT token
- [x] PrivateRoute valida role (frontend)
- [x] Senha bcrypt com salt=10
- [x] Token com expiração 7 dias
- [x] Admin criado com senha forte

### ⚠️ TODO - Produção:
- [ ] Alterar senha padrão admin
- [ ] Usar JWT_SECRET seguro (.env)
- [ ] Habilitar HTTPS
- [ ] Implementar 2FA
- [ ] Log de acessos admin
- [ ] Rate limiting em login

---

**Última Atualização:** 2026-04-07  
**Versão:** 1.1  
**Status:** ✅ Admin Access Functional
