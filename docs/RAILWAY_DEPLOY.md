# 🚂 Deploy no Railway — Guia Passo a Passo

## 1. Pré-requisitos
- Conta em https://railway.app (gratuito para começar)
- Git instalado e repositório no GitHub

---

## 2. Subir código no GitHub

Caso ainda não tenha, crie o repositório:

```bash
git init
git add .
git commit -m "initial commit"
git remote add origin https://github.com/SEU_USUARIO/SEU_REPO.git
git push -u origin main
```

---

## 3. Criar projeto no Railway

1. Acesse https://railway.app e clique em **New Project**
2. Escolha **Deploy from GitHub Repo**
3. Selecione seu repositório
4. Clique em **Add Service** → **Database** → **MySQL**
   - O Railway cria o banco automaticamente
   - As variáveis `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQLDATABASE` ficam disponíveis automaticamente

---

## 4. Configurar o serviço do Backend

1. Clique no serviço do backend (Node.js)
2. Vá em **Settings** → **Root Directory** → coloque: `backend`
3. Vá em **Variables** e adicione uma por uma (copie do arquivo `.env.railway`):

| Variável | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `JWT_SECRET` | chave forte aleatória (ex: use https://randomkeygen.com) |
| `FRONTEND_URL` | URL gerada pelo Railway (ex: https://seuapp.up.railway.app) |
| `BACKEND_URL` | mesma URL acima |
| `MERCADOPAGO_ACCESS_TOKEN` | seu token de produção do Mercado Pago |
| `MERCADOPAGO_PUBLIC_KEY` | sua chave pública de produção |
| `SMTP_HOST` | seu host SMTP de email |
| `SMTP_PORT` | porta SMTP |
| `SMTP_SECURE` | `true` ou `false` |
| `SMTP_USER` | usuário SMTP |
| `SMTP_PASSWORD` | senha SMTP |
| `EMAIL_FROM` | email remetente |

> As variáveis do banco (`DB_HOST`, `DB_PORT`, etc.) são preenchidas automaticamente pelo Railway ao vincular o MySQL. Use a sintaxe `${{MySQL.MYSQLHOST}}` no painel ou deixe o Railway vincular automaticamente.

---

## 5. Vincular o MySQL ao Backend

1. No painel do Railway, clique no serviço do backend
2. Vá em **Variables** → **Add Reference**
3. Selecione o serviço MySQL
4. Isso preenche automaticamente as variáveis de banco

---

## 6. Inicializar o banco de dados

Após o primeiro deploy, execute via Railway Shell ou localmente:

```bash
# No terminal do Railway (Settings → Shell) ou localmente com as variáveis do Railway:
node backend/create-db.js
```

Ou conecte-se ao banco com os dados do Railway e rode o SQL inicial.

---

## 7. Domínio personalizado (opcional)

1. Vá em **Settings** → **Networking** → **Custom Domain**
2. Adicione seu domínio (ex: `loja.meudominio.com.br`)
3. Aponte o DNS (CNAME) para o endereço do Railway

---

## 8. Deploy automático

Após configurado, qualquer `git push` para o branch `main` gera um deploy automático no Railway.

---

## Estrutura dos arquivos criados

```
backend/
  railway.json      ← configuração do serviço Railway
  nixpacks.toml     ← instruções de build (instala frontend + builda)
  .env.railway      ← modelo das variáveis (NÃO É commitado)

frontend/
  railway.json      ← (opcional, caso queira deploy separado do frontend)
```

---

## Arquitetura em produção

```
Railway (um serviço único)
  └── Node.js (backend)
       ├── Serve a API em /api/*
       ├── Serve arquivos de imagem em /images/*
       └── Serve o frontend React (build) em /* 
  └── MySQL (banco de dados)
```

O frontend **não precisa de serviço separado** — o backend já serve o `dist/` do React.
