# WhatsApp Business API Integration Guide

## 📋 Configuração Inicial

### 1. Obtenha Credenciais da API

1. **Acesse Meta Business Suite**
   - Vá para https://www.facebook.com/ia/whatsapp-business/
   - Faça login com sua conta do Meta

2. **Crie ou Selecione um Aplicativo**
   - Dashboard → Aplicativos → Criar Aplicativo
   - Tipo: "Business"

3. **Configure WhatsApp**
   - Adicione o produto "WhatsApp"
   - Selecione "WhatsApp Business Platform"

4. **Obtenha as Credenciais**
   - **Access Token**: Settings → API Tokens → Copiar token
   - **Phone Number ID**: WhatsApp Manager → Phone Numbers ID
   - **Business Account ID**: Settings → Business Accounts

### 2. Configure as Variáveis de Ambiente

Abra o arquivo `.env` no backend e adicione:

```env
# WhatsApp Business API
WHATSAPP_ACCESS_TOKEN=EAAx...seu_token_aqui
WHATSAPP_PHONE_NUMBER_ID=123456789012345
WHATSAPP_BUSINESS_ACCOUNT_ID=123456789012345
WHATSAPP_BUSINESS_PHONE=5599966817‌8
WHATSAPP_VERIFY_TOKEN=seu_verify_token_aqui
```

### 3. Valide o Webhook (se usar respostas automáticas)

Se deseja receber mensagens do cliente:

1. Em Meta Business Suite → WhatsApp Manager → Configuration
2. Configure Webhook URL: `https://seu-site.com/api/whatsapp/webhook`
3. Verify Token: Coloque o valor de `WHATSAPP_VERIFY_TOKEN`

---

## 🔌 Endpoints Disponíveis

### 1. Enviar Mensagem de Texto Simples

**POST** `/api/whatsapp/send-message`

```json
{
  "phoneNumber": "5599966817‌8",
  "message": "Olá! Como posso ajudá-lo?"
}
```

**Resposta:**
```json
{
  "success": true,
  "message": "Mensagem enviada com sucesso",
  "messageId": "wamid.xxxxx"
}
```

---

### 2. Enviar Mensagem de Contato

**POST** `/api/whatsapp/send-contact`

Envia uma consulta formatada com dados do cliente.

```json
{
  "phoneNumber": "5599966817‌8",
  "customerName": "João Silva",
  "customerEmail": "joao@email.com",
  "subject": "Consulta sobre produtos de ferragem"
}
```

---

### 3. Enviar Informações de Pedido

**POST** `/api/whatsapp/send-order`

Envia confirmação de pedido com itens e total.

```json
{
  "phoneNumber": "5599966817‌8",
  "orderId": "ORD-001234",
  "total": 350.50,
  "items": [
    { "name": "Parafuso 5mm", "price": 25.90 },
    { "name": "Prego 10cm", "price": 15.00 }
  ]
}
```

---

### 4. Enviar Template Pré-Aprovado

**POST** `/api/whatsapp/send-template`

Para eficiência, use templates pré-aprovados (não contam no limite de mensagens).

```json
{
  "phoneNumber": "5599966817‌8",
  "templateName": "welcome_message",
  "languageCode": "pt_BR"
}
```

---

### 5. Webhook (Receber Mensagens)

**GET/POST** `/api/whatsapp/webhook`

Recebe eventos do WhatsApp (mensagens entrantes, status de entrega, etc).

---

## 💻 Exemplo de Uso no Frontend

### Enviando Mensagem via API do Backend

```javascript
// services/api.js
export const sendWhatsAppMessage = async (phoneNumber, message) => {
  try {
    const response = await axios.post('/api/whatsapp/send-message', {
      phoneNumber,
      message,
    }, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    });
    return response.data;
  } catch (error) {
    console.error('Erro ao enviar mensagem:', error);
    throw error;
  }
};
```

### Usar no Componente

```javascript
// Componente WhatsAppWidget.jsx
import { sendWhatsAppMessage } from '../services/api';

const handleWhatsAppClick = async () => {
  try {
    await sendWhatsAppMessage(
      '5599966817‌8',
      'Olá! Gostaria de mais informações.'
    );
    // Mostrar sucesso
  } catch (error) {
    // Mostrar erro
  }
};
```

---

## 📊 Tipos de Mensagens Suportados

| Tipo | Descrição | Método |
|------|-----------|--------|
| **Text** | Mensagem de texto simples | `sendTextMessage()` |
| **Image** | Imagem com legenda | `sendImageMessage()` |
| **Template** | Mensagem pré-aprovada | `sendTemplateMessage()` |
| **Button** | Mensagem com botões | `sendButtonMessage()` |
| **List** | Mensagem com lista de opções | `sendListMessage()` |

---

## ⚠️ Limites e Considerações

### Qualidade de Mensagem
- **Green**: Status ótimo (resposta rápida do cliente)
- **Yellow**: Status médio (resposta lenta)
- **Red**: Status ruim (muitos bloqueios)

Se muitas mensagens forem bloqueadas, a conta será temporariamente suspensa.

### Limite de Mensagens
- **24-hour Window**: Respostas dentro de 24h não contam
- **Templates**: Oportunidade de enviar mensagens fora da janela de 24h

### Sugestões
1. Use templates para promoções
2. Responda rapidamente às mensagens dos clientes
3. Peça confirmação explícita para receber mensagens
4. Evie mensagens de spam

---

## 🔧 Debugging

### Ver Logs
```bash
# Terminal
tail -f logs/whatsapp.log
```

### Testar Envio
```bash
curl -X POST http://localhost:5000/api/whatsapp/send-message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SEU_TOKEN_JWT" \
  -d '{
    "phoneNumber": "5599966817‌8",
    "message": "Teste"
  }'
```

### Status do Webhook
Verifique em Meta Business Suite → Logs de Webhook para ver erros.

---

## 📚 Documentação Oficial

- [WhatsApp Business API Docs](https://developers.facebook.com/docs/whatsapp/cloud-api/)
- [Tipos de Mensagens](https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages)
- [Webhooks](https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks/components)

---

## ✅ Checklist de Setup

- [ ] Conta Meta Business criada
- [ ] Aplicativo de negócios criado
- [ ] Número de telefone verificado
- [ ] Access Token obtido
- [ ] Phone Number ID obtido
- [ ] Business Account ID obtido
- [ ] Variáveis `.env` configuradas
- [ ] Backend reiniciado
- [ ] Webhook configurado (opcional)
- [ ] Teste da mensagem realizado
