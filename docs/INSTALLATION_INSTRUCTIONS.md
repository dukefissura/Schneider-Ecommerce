# 🛠️ Instruções de Instalação - Dependências Novas

Para aplicar todas as correções de bugs, execute os seguintes comandos na pasta `backend`:

## Instalar Express Rate Limit

```bash
npm install express-rate-limit
```

Este pacote é necessário para as correções de:
- Rate limiting em login (Bug #14)
- Rate limiting em registro de usuários  
- Rate limiting em uma reset de senha
- Proteção contra brute force attacks

## Verificar Instalação

```bash
npm list | grep express-rate-limit
```

Deve retornar algo como: `├── express-rate-limit@6.x.x`

## Aplicações das Mudanças

As seguintes rotas agora têm proteção de rate limiting:

| Rota | Limite | Tempo | Middleware |
|------|--------|-------|-----------|
| `POST /api/users/login` | 5 tentativas | 15 min | `loginLimiter` |
| `POST /api/users/register` | 3 tentativas | 1 hora | `registerLimiter` |
| `POST /api/emails/send-password-reset` | 3 tentativas | 1 hora | `passwordResetLimiter` |

## Testando o Rate Limiter

```bash
# Testar login rate limit (deve bloquear após 5 tentativas)
for i in {1..6}; do
  curl -X POST http://localhost:5000/api/users/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@test.com","password":"wrong"}'
  echo ""
done
```

Após a 5ª tentativa, deve retornar: `429 Too Many Requests`

## Próximas Dependências Recomendadas

Para corrigir mais bugs, instale também:

```bash
# Validação de entrada
npm install express-validator

# Logging estruturado
npm install winston

# Message Queue para emails (opcional, melhor prática)
npm install bullmq redis
```

## Verificar Erros de Compilação

Após instalar as dependências, reinicie o servidor:

```bash
cd backend
npm start
```

Não deve haver erros de `Cannot find module` ou similares.

---

**Status**: ✅ Pronto para instalar  
**Afeta**: 7 bugs diferentes  
**Impacto de Performance**: Baixo (menos de 1ms por request)
