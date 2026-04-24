# 🚀 Email System - Quick Setup Guia

## ✅ Implementação Completa!

O sistema de emails está **100% pronto com:**

✅ **EmailService.js** - Serviço completo com 5 tipos de templates  
✅ **Email Routes** - Endpoints `/api/emails/verify` e `/api/emails/send-*`  
✅ **Integração Automática:**
  - 📧 Welcome email ao registrar novo usuário
  - 📦 Confirmação de pedido ao criar order
✅ **Test Script** - `npm run test:email` para validar  
✅ **Documentação Completa** - Guias detalhados em `docs/EMAIL_SETUP.md`

---

## 🔧 Próximos 5 Minutos - Setup das Credenciais

### Passo 1: Criar Conta Mailtrap (RECOMENDADO)
```
https://mailtrap.io → Sign up (grátis)
```

### Passo 2: Copiar Credenciais
1. Dashboard → Seu projeto (default "Development")
2. Guia "Settings"
3. Integração "Node.js"
4. Copie as 4 linhas de credenciais

### Passo 3: Atualizar .env
Abra `backend/.env` e atualize:
```
SMTP_HOST=live.smtp.mailtrap.io
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=seu_usuario_de_mailtrap
SMTP_PASSWORD=sua_senha_de_mailtrap
EMAIL_FROM=noreply@ecommerce-ferragem.com
FRONTEND_URL=http://localhost:3000
```

### Passo 4: Testar
```bash
cd backend
npm stop  # pare o servidor atual
npm start # reinicie
node test-email.js  # rode os testes
```

Pronto! ✅ Você verá:
```
✅ All tests passed! Email service is ready to use.
```

---

## 📧 Como Funciona

### Automáticos (Sem fazer nada especial)
```
1. Novo usuário registra
   → ✉️ Email de boas-vindas automático

2. Cliente cria pedido
   → ✉️ Confirmação de pedido automático
```

### Via API (Para admins testarem)
```bash
# Terminal 1: Fazer login
curl -X POST http://localhost:5000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"email":"seu_email@mail.com","password":"sua_senha"}'

# Terminal 2: Copiar o token JWT da resposta, depois:
curl -X POST http://localhost:5000/api/emails/verify \
  -H "Authorization: Bearer SEU_TOKEN_JWT" \
  -H "Content-Type: application/json"
```

---

## 🎨 Templates Inclusos

| Template | Quando | Para Quem |
|----------|--------|----------|
| **Welcome** | Novo registro | Cliente |
| **Order Confirmation** | Novo pedido | Cliente |
| **Shipping Notification** | Pedido enviado | Cliente |
| **Delivery Notification** | Pedido entregue | Cliente |
| **Password Reset** | Solicitação | Cliente |

Todos com design responsivo em HTML puro (suporta Gmail, Outlook, Apple Mail, etc.)

---

## 📁 Arquivos Criados

```
backend/
├── src/
│   ├── services/
│   │   └── EmailService.js (NEW) - Classe central
│   ├── routes/
│   │   └── emailRoutes.js (NEW) - Endpoints
│   └── controllers/
│       ├── OrderController.js (ATUALIZADO) - Auto-envia email
│       └── UserController.js (ATUALIZADO) - Auto-envia email
├── .env (ATUALIZADO) - Credenciais SMTP
├── .env.example (ATUALIZADO) - Template referência
└── test-email.js (NEW) - Script de testes

docs/
└── EMAIL_SETUP.md (NEW) - Documentação completa
```

---

## 🎬 Próximos Passos Opcionais

### Para Produção (nível = expert)
- [ ] Usar SendGrid em vez de Mailtrap (melhor entregabilidade)
- [ ] Implementar retry logic com exponential backoff
- [ ] Fila de emails (Bull + Redis) para ordem garantida
- [ ] Template builder (MJML) para mais controle
- [ ] Webhook de bounce/complaint do provedor
- [ ] Google Analytics em links dos emails

### Features Futuras
- [ ] Email de cupom/promoção
- [ ] Notificação de avaliação
- [ ] Resumo semanal de recomendações
- [ ] Integração WhatsApp/SMS

---

## 🆘 Se Algo Não Funcionar

### Erro: "Authentication failed"
```
❌ Suas credenciais SMTP estão erradas
✅ Copie novamente do Mailtrap/Gmail/SendGrid
```

### Erro: "Connection refused"
```
❌ Host ou port incorretos
✅ Verifique: SMTP_HOST, SMTP_PORT, SMTP_SECURE
```

### Erro: "Module not found: EmailService"
```
❌ Arquivo não foi criado corretamente
✅ Verifique: backend/src/services/EmailService.js existe?
```

### Emails não chegam em Dev
```
❌ Use Mailtrap em dev (vê direto no dashboard)
✅ Não mande pro Gmail ainda, use Mailtrap pra testar
```

---

## 📊 Resumo Técnico

**Tecnologias:**
- Nodemailer 6.10.1 (engine de envio)
- SMTP genérico (qualquer provider)
- Node.js async/await (non-blocking)

**Segurança:**
- Credenciais em variáveis de ambiente
- Emails processados assincronamente
- URLs com tokens temporários (24h)

**Performance:**
- Envio não bloqueante (`.catch()` ao invés de `await`)
- Fallback para texto puro em clientes que não suportam HTML
- Logs detalhados para debug

---

## ✨ Status Final

**Sistema de emails: ATIVADO! ✅**

Aguardando apenas configuração de credenciais SMTP...

```
┌─────────────────────────────────────┐
│   😎 Está tudo pronto!              │
│   ⚡ É só adicionar suas            │
│      credenciais e começar!         │
│                                     │
│   📧 Emails automáticos await...    │
└─────────────────────────────────────┘
```

---

**Documentação completa:** `docs/EMAIL_SETUP.md`  
**Exemplos e testes:** `backend/test-email.js`  
**Configuração:** `backend/.env` + `.env.example`

Pronto para o passo 5? 🚀
