# 📧 Configuração do Sistema de Emails

## Visão Geral

O sistema de emails usa **Nodemailer 6.10.1** integrado com:
- ✅ Confirmação de pedidos automática
- ✅ Email de boas-vindas para novos usuários
- ✅ Notificação de envio com rastreamento
- ✅ Notificação de entrega
- ✅ Reset de senha com link seguro
- ✅ Templates HTML responsivos

---

## 🔧 Configuração Rápida (Desenvolvimento)

### Opção 1: Mailtrap (Recomendado para Desenvolvimento)

É **GRÁTIS** e super fácil! Perfeito para testes.

1. **Criar conta Mailtrap**
   - Acesse [mailtrap.io](https://mailtrap.io)
   - Sign up com sua conta (Google, GitHub, ou email)
   - Crie um projeto "Development" (automático ao sign up)

2. **Obter credenciais**
   - Clique no projeto criado
   - Abra a guia "Settings"
   - Selecione "Node.js" como integração
   - Copie as credenciais

3. **Atualizar .env**
   ```bash
   SMTP_HOST=live.smtp.mailtrap.io
   SMTP_PORT=465
   SMTP_SECURE=true
   SMTP_USER=seu_usuario_mailtrap@gmail.com
   SMTP_PASSWORD=sua_senha_mailtrap
   EMAIL_FROM=noreply@ecommerce-ferragem.com
   FRONTEND_URL=http://localhost:3000
   ```

4. **Testar conexão**
   ```bash
   # Terminal no backend/
   curl -X POST http://localhost:5000/api/emails/verify \
     -H "Authorization: Bearer seu_token_jwt" \
     -H "Content-Type: application/json"
   ```

   Resposta esperada (sucesso):
   ```json
   {
     "success": true,
     "message": "Conexão SMTP verificada com sucesso",
     "connected": true
   }
   ```

---

### Opção 2: Gmail (Produção/Pessoal)

Use seu email Gmail para enviar emails.

1. **Habilitar "App Passwords"**
   - Acesse [myaccount.google.com/app-passwords](https://myaccount.google.com/app-passwords)
   - Autentique-se com 2FA
   - Selecione "Mail" e "Windows Computer" (ou seu SO)
   - Google gera uma senha de 16 caracteres

2. **Atualizar .env**
   ```bash
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=seu_email@gmail.com
   SMTP_PASSWORD=senha_app_de_16_caracteres
   EMAIL_FROM=noreply@ecommerce-ferragem.com
   FRONTEND_URL=http://localhost:3000
   ```

3. **Testar conexão**
   ```bash
   curl -X POST http://localhost:5000/api/emails/verify \
     -H "Authorization: Bearer seu_token_jwt" \
     -H "Content-Type: application/json"
   ```

---

### Opção 3: SendGrid (Recomendado para Produção)

Serviço profissional com melhor entregabilidade.

1. **Criar conta SendGrid**
   - Acesse [sendgrid.com](https://sendgrid.com)
   - Crie uma conta (100 emails/dia grátis)

2. **Obter API Key**
   - Dashboard → Settings → API Keys
   - Crie uma nova chave com permissões de "Mail Send"

3. **Atualizar .env**
   ```bash
   SMTP_HOST=smtp.sendgrid.net
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=apikey
   SMTP_PASSWORD=sua_api_key_sendgrid
   EMAIL_FROM=seu_email_verificado@dominio.com
   FRONTEND_URL=https://seu-dominio.com
   ```

---

## 📨 Endpoints da API de Email

### 1. Verificar Conexão SMTP
```
POST /api/emails/verify
Headers: Authorization: Bearer {token}
```

**Resposta (200):**
```json
{
  "success": true,
  "message": "Conexão SMTP verificada com sucesso",
  "connected": true
}
```

---

### 2. Enviar Email de Boas-vindas (Teste)
```
POST /api/emails/send-welcome
Headers: Authorization: Bearer {token}
Content-Type: application/json

Body:
{
  "email": "usuario@exemplo.com",
  "name": "João Silva"
}
```

**Resposta (200):**
```json
{
  "success": true,
  "message": "Email de boas-vindas enviado com sucesso",
  "result": { "messageId": "..." }
}
```

---

### 3. Enviar Email de Reset de Senha
```
POST /api/emails/send-password-reset
Headers: Content-Type: application/json

Body:
{
  "email": "usuario@exemplo.com",
  "name": "João Silva",
  "resetUrl": "http://localhost:3000/reset-password?token=abc123",
  "resetToken": "abc123"
}
```

---

## 🔄 Integração Automática

### Pedidos (Order Confirmation)
✅ **Automático** quando um novo pedido é criado
- Arquivo: `backend/src/controllers/OrderController.js`
- Evento: `createOrder()` completa com sucesso
- Template: Confirmação com detalhes do pedido

**Exemplo:**
```javascript
// Automático no createOrder()
EmailService.sendOrderConfirmation(order, user.email, user.name);
```

---

### Registro de Usuário (Welcome Email)
✅ **Automático** quando novo usuário se registra
- Arquivo: `backend/src/controllers/UserController.js`
- Evento: `register()` completa com sucesso
- Template: Boas-vindas com dicas de uso

**Exemplo:**
```javascript
// Automático no register()
EmailService.sendWelcomeEmail(user);
```

---

### Envio de Pedido (Shipping Notification)
⏳ **Implementar manualmente** quando marcar pedido como "shipped"

```javascript
// No OrderController.updateOrderStatus()
if (newStatus === 'shipped') {
  const trackingInfo = {
    trackingNumber: req.body.trackingNumber,
    carrier: req.body.carrier,
    estimatedDelivery: req.body.estimatedDelivery
  };
  
  EmailService.sendShippingNotification(
    order,
    user.email,
    user.name,
    trackingInfo
  );
}
```

---

### Entrega (Delivery Notification)
⏳ **Implementar manualmente** quando marcar pedido como "delivered"

```javascript
// No OrderController.updateOrderStatus()
if (newStatus === 'delivered') {
  EmailService.sendDeliveryNotification(order, user.email, user.name);
}
```

---

## 🎨 Templates Disponíveis

### 1. Order Confirmation
- **Quando:** Novo pedido criado
- **Destinatário:** Cliente
- **Conteúdo:**
  - ✓ Número do pedido
  - ✓ Data do pedido
  - ✓ Lista de itens com preços
  - ✓ Total do pedido
  - ✓ Link para rastrear

**Preview:**
```
Email Subject: Pedido #12345 Confirmado

Corpo:
- Header laranja com ✓ Pedido Confirmado
- Detalhes do pedido (Nº, Data, Status)
- Tabela com itens (Produto, Quantidade, Preço)
- Total em destaque
- Botão "Ver Meus Pedidos"
```

---

### 2. Welcome Email
- **Quando:** Novo registro de usuário
- **Destinatário:** Novo cliente
- **Conteúdo:**
  - ✓ Mensagem de boas-vindas
  - ✓ Features disponíveis (Comprar, Favoritos, Avaliações, Rastrear)
  - ✓ Link para começar a comprar

---

### 3. Password Reset
- **Quando:** Solicitação de redefinição de senha
- **Destinatário:** Usuário
- **Conteúdo:**
  - ✓ Link clicável para reset (válido 24h)
  - ✓ Cópia do link para colar no navegador
  - ✓ Token como fallback
  - ✓ Aviso de segurança

---

### 4. Shipping Notification
- **Quando:** Pedido marcado como "shipped"
- **Destinatário:** Cliente
- **Conteúdo:**
  - ✓ Confirmação de envio
  - ✓ Número de rastreamento
  - ✓ Transportadora
  - ✓ Previsão de entrega
  - ✓ Link para rastrear

---

### 5. Delivery Notification
- **Quando:** Pedido marcado como "delivered"
- **Destinatário:** Cliente
- **Conteúdo:**
  - ✓ Confirmação de entrega
  - ✓ Linha verde de sucesso
  - ✓ Convite para deixar avaliação

---

## 🛠️ Estrutura do Código

### EmailService (backend/src/services/EmailService.js)
```
Classe EmailService
├── Constructor (setup Nodemailer transporter)
├── Métodos de Envio:
│   ├── sendOrderConfirmation()
│   ├── sendWelcomeEmail()
│   ├── sendPasswordResetEmail()
│   ├── sendShippingNotification()
│   ├── sendDeliveryNotification()
│   ├── sendContactEmail()
│   └── verify()
├── Método Privado:
│   └── send() - envio genérico
└── Templates HTML:
    ├── getOrderConfirmationTemplate()
    ├── getWelcomeTemplate()
    ├── getPasswordResetTemplate()
    ├── getShippingTemplate()
    └── getDeliveryTemplate()
```

### Email Routes (backend/src/routes/emailRoutes.js)
```
POST /api/emails/verify
POST /api/emails/send-welcome
POST /api/emails/send-password-reset
```

### Integração Automática
```
OrderController.createOrder()
  → EmailService.sendOrderConfirmation()  ✅

UserController.register()
  → EmailService.sendWelcomeEmail()  ✅
```

---

## 🧪 Testar Emails em Desenvolvimento

### 1. Via Code (direto no Node.js)
```javascript
// backend/test-email.js
const EmailService = require('./src/services/EmailService');

async function test() {
  try {
    // Testar conexão
    const connected = await EmailService.verify();
    console.log('Conectado:', connected);
    
    // Testar sending
    const result = await EmailService.sendWelcomeEmail({
      email: 'seu_email@test.com',
      name: 'Teste'
    });
    console.log('Email enviado:', result);
  } catch (error) {
    console.error('Erro:', error.message);
  }
}

test();
```

Run:
```bash
cd backend
node test-email.js
```

---

### 2. Via API (usando curl ou Insomnia)
```bash
# 1. Fazer login para obter token JWT
curl -X POST http://localhost:5000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@mail.com","password":"123456"}'

# 2. Copiar o token da resposta

# 3. Testar verify
curl -X POST http://localhost:5000/api/emails/verify \
  -H "Authorization: Bearer SEU_TOKEN_JWT" \
  -H "Content-Type: application/json"

# 4. Testar send welcome
curl -X POST http://localhost:5000/api/emails/send-welcome \
  -H "Authorization: Bearer SEU_TOKEN_JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "email":"seu_email@test.com",
    "name":"Teste User"
  }'
```

---

### 3. Visualizar Emails no Mailtrap
1. Acesse [mailtrap.io](https://mailtrap.io)
2. Vá até "Inboxes" → seu projeto "Development"
3. Todos os emails de teste aparecem ali
4. Clique em um email para ver HTML formatado

---

## ⚙️ Variáveis de Ambiente

### Necessárias
```
SMTP_HOST          - Servidor SMTP (mailtrap.io, smtp.gmail.com, etc)
SMTP_PORT          - Porta do servidor (465, 587, 25)
SMTP_SECURE        - true ou false (true = 465, false = 587)
SMTP_USER          - Email/usuário do provedor
SMTP_PASSWORD      - Senha ou API key
EMAIL_FROM         - Email que aparece como "De"
FRONTEND_URL       - URL do frontend (para links nos emails)
```

### Padrão em .env
```bash
SMTP_HOST=live.smtp.mailtrap.io
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=seu_usuario_mailtrap
SMTP_PASSWORD=sua_senha_mailtrap
EMAIL_FROM=noreply@ecommerce-ferragem.com
FRONTEND_URL=http://localhost:3000
```

---

## 🔒 Segurança

✅ **Boas práticas implementadas:**
- ✓ Variáveis de ambiente para credenciais (não hardcoded)
- ✓ Senhas de app para Gmail (mais seguro que senha de conta)
- ✓ Mailtrap para desenvolvimento (não expõe credenciais reais)
- ✓ Emails não bloqueantes (Promise catch, não await na resposta)
- ✓ URLs com tokens de 24h de validade
- ✓ Logs detalhados de erros

---

## 🚀 Próximas Implementações

- [ ] Email de contato (formulário)
- [ ] Notificação de avaliação de produto
- [ ] Email de cupom/promoção para clientes
- [ ] Resumo de semana (recomendações de produtos)
- [ ] Notificação de produto voltou ao estoque
- [ ] Confirmação de mudança de email
- [ ] Integração com WhatsApp/SMS via Twilio

---

## 📞 Suporte & Troubleshooting

### Erro: "SMTP connection refused"
**Solução:** Verifique host, porta e credenciais no .env

### Erro: "Invalid login"
**Solução:** 
- Mailtrap: Use credenciais corretas de "Settings"
- Gmail: Use "App Password" gerado, não senha de conta

### Emails não chegam no Mailtrap
**Solução:** Verifique pasta "Spam" ou espere alguns segundos

### Erro: "FRONTEND_URL is not defined"
**Solução:** Adicione FRONTEND_URL ao .env

---

**Versão:** 1.0  
**Atualizado:** 2026  
**Autor:** Sistema E-Commerce Ferragem
