# Auditoria Completa — Revisão de Código, Otimização e Cibersegurança

> ## ✅ STATUS: CORRIGIDO — 27/07/2026
>
> Todos os 27 achados foram tratados no código. Verificação:
> **39/39 testes** · **lint 0 erros** · **build OK** · **13/13 smoke HTTP** · **backend 0 vulnerabilidades**
>
> Detalhes em [CORRECOES_APLICADAS.md](CORRECOES_APLICADAS.md).
>
> **Correção da própria auditoria:** o achado **C5 foi rebaixado de Crítico para
> Baixo**. Eu havia inferido, pelo nome da pasta (padrão de export do Google
> Drive), que o `.env` com credenciais reais fora distribuído. O autor
> esclareceu que subiu e baixou a pasta na própria conta ao reinstalar o PC —
> não houve compartilhamento, as credenciais não saíram do controle dele e não
> há rotação urgente a fazer. Ver C5 em CORRECOES_APLICADAS.md.
>
> O **C4 não é afetado**: o `JWT_SECRET` era o placeholder do `.env.example`,
> que está versionado — nunca foi secreto. Já substituído.

**Projeto:** ecommerce-scheneider (Ferragem Schneider)
**Data:** 27/07/2026
**Escopo:** codebase inteiro — backend Node/Express/Sequelize (~8.2k LOC) + frontend React/Vite (~25.5k LOC)
**Método:** leitura manual de todos os controllers, rotas, middlewares, models e utils; reprodução executável dos bugs; `npm audit` nos dois pacotes.

> Observação de método: a skill `/security-review` instalada exige um repositório git (ela roda sobre `git diff origin/HEAD...`). Este projeto não é versionado, então a auditoria foi feita manualmente sobre o código completo, com o mesmo rigor — e com escopo maior, já que cobre todo o codebase e não apenas um diff.

---

## Sumário executivo

| Severidade | Qtd | Situação |
|---|---|---|
| 🔴 Crítico | 5 | Bloqueiam produção |
| 🟠 Alto | 5 | Corrigir antes do próximo deploy |
| 🟡 Médio | 9 | Corrigir no próximo ciclo |
| 🔵 Baixo / Otimização | 8 | Dívida técnica |

**Dois achados exigem ação imediata:** o login social está 100% quebrado (bug de escopo confirmado por reprodução) e é possível reduzir o valor de um pedido — inclusive a zero — enviando um frete negativo no corpo da requisição.

O código tem base defensiva boa em vários pontos (preços de produto calculados no servidor, lock pessimista no estoque, tokens de reset com hash SHA-256, state OAuth assinado com HMAC, rate limiting duplo por IP e por conta, verificação de assinatura do webhook Mercado Pago). Os problemas se concentram em **autorização de rotas**, **validação de valores monetários vindos do cliente** e **gestão de segredos**.

---

## 🔴 CRÍTICO

### C1 — Login social Google e Facebook completamente quebrado (TDZ / `ReferenceError`)

**Arquivo:** [AuthController.js:120,133,161](../backend/src/controllers/AuthController.js#L120) e [AuthController.js:194,205,233](../backend/src/controllers/AuthController.js#L194)

A variável `code` é declarada duas vezes: uma no escopo da função (desestruturada de `req.query`) e outra dentro do bloco `try` com `const`. A declaração interna cria uma *temporal dead zone* em todo o bloco `try` — a leitura de `code` na linha 133, **antes** da declaração da linha 161, lança `ReferenceError` sempre.

```js
const { code, state } = req.query;   // linha 120
try {
  const tokenResponse = await axios.post(..., new URLSearchParams({ code, ... }));  // 133 → ReferenceError
  ...
  const code = await createExchangeCode(user.id);   // 161 — sombreia e cria a TDZ acima
```

**Reprodução (executada):**
```
ERRO CAPTURADO: ReferenceError - Cannot access 'code' before initialization
```

O `catch` engole o erro e devolve `500 "Google login failed"`, então o sintoma parece um problema de configuração do OAuth — não um bug de código. O mesmo padrão existe no Facebook (linhas 205 e 233).

**Correção:** renomear a variável interna.
```js
const exchangeCode = await createExchangeCode(user.id);
const redirectUrl = `${FRONTEND_URL}/login?code=${encodeURIComponent(exchangeCode)}&social=google`;
```

---

### C2 — Manipulação de preço: frete controlado pelo cliente permite zerar o pedido

**Arquivo:** [OrderController.js:91-92](../backend/src/controllers/OrderController.js#L91)

```js
const shipping = parseFloat(shippingCost) || 0;
const finalTotal = Math.max(0, totalPrice - couponDiscount) + shipping;
```

`shippingCost` vem cru do corpo da requisição ([Checkout.jsx:166](../frontend/src/pages/Checkout.jsx#L166)) e **não é validado**. O `Math.max(0, ...)` protege apenas o subtotal — o frete é somado depois, sem piso.

**Exploração:** `POST /api/orders` com `{"items":[...], "shippingCost": -99999}` → `totalPrice` do pedido fica negativo. Esse valor é exatamente o `transaction_amount` enviado ao Mercado Pago em [PaymentController.js:188](../backend/src/controllers/PaymentController.js#L188) e o `unit_price` da preferência (linha 128). Um valor ajustado (ex.: `-totalPrice + 0.01`) gera uma cobrança de centavos por um carrinho de qualquer tamanho.

Agrava: o método de entrega escolhido existe no banco (`ShippingMethod`), mas o servidor nunca consulta o preço real dele.

**Correção:** ignorar `shippingCost` do cliente e derivar do `shippingMethod`:
```js
let shipping = 0;
if (shippingMethod && shippingMethod !== 'pickup') {
  const method = await ShippingMethod.findOne(
    { where: { id: shippingMethod, isActive: true }, transaction });
  if (!method) { await transaction.rollback();
    return res.status(400).json({ message: 'Método de entrega inválido' }); }
  shipping = Math.max(0, parseFloat(method.price) || 0);
}
```

---

### C3 — Broken access control: qualquer cliente logado altera imagens de qualquer produto

**Arquivo:** [productImageRoutes.js:23-51](../backend/src/routes/productImageRoutes.js#L23)

As quatro rotas de mutação exigem apenas `authenticateToken`, sem `adminOnly` — divergindo de todas as outras rotas administrativas do projeto:

| Rota | Middleware atual | Deveria ter |
|---|---|---|
| `POST /api/products/:productId/images` | `authenticateToken` | `+ adminOnly` |
| `PUT /api/products/:productId/images/:imageId` | `authenticateToken` | `+ adminOnly` |
| `DELETE /api/products/:productId/images/:imageId` | `authenticateToken` | `+ adminOnly` |
| `POST /api/products/:productId/images/reorder` | `authenticateToken` | `+ adminOnly` |

O [ProductImageController](../backend/src/controllers/ProductImageController.js) também não faz verificação própria de papel. Qualquer conta de cliente recém-registrada pode substituir a imagem principal do catálogo inteiro (`product.image` é sobrescrito em [ProductImageController.js:79](../backend/src/controllers/ProductImageController.js#L79)), apagar imagens do Cloudinary de forma irreversível ([linha 215](../backend/src/controllers/ProductImageController.js#L215)) e consumir a cota da conta Cloudinary.

**Correção:** adicionar `adminOnly` às quatro rotas.

---

### C4 — `JWT_SECRET` é o valor placeholder do `.env.example`

**Arquivos:** `backend/.env`, `backend/.env.railway`, [.env.example](../backend/.env.example)

O `JWT_SECRET` em uso no `backend/.env` é literalmente o placeholder do exemplo (51 caracteres, apenas 19 caracteres distintos, começa com `your...`). O template de produção `.env.railway` traz `JWT_SECRET=TROQUE...`.

Qualquer ambiente que suba com esse valor permite **forjar um JWT com `role: "admin"`** — o segredo é público, está no `.env.example` versionado. A validação de boot em [server.js:29](../backend/src/server.js#L29) só checa se a variável *existe*, não se é segura.

**Correção:**
1. Gerar segredo real: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`.
2. Adicionar guard de boot que recusa subir em produção com placeholder:
```js
if (process.env.NODE_ENV === 'production') {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32 || /^(your|troque|change|secret)/i.test(s)) {
    console.error('❌ JWT_SECRET inseguro ou placeholder — abortando.');
    process.exit(1);
  }
}
```
3. Rotacionar o segredo invalida todas as sessões — comunicar ou fazer em janela de baixo tráfego.

---

### C5 — Segredos reais de terceiros presentes em arquivo distribuído

**Arquivos:** `backend/.env`, `db_dump.sql`, `db_dump_railway.sql`

O `backend/.env` está corretamente listado no `.gitignore`, mas **existe em disco dentro de um diretório que foi empacotado e distribuído** (o nome da pasta, `...-20260515T125436Z-3-001`, é padrão de export do Google Drive). Ele contém credenciais que aparentam ser reais e ativas:

| Credencial | Indício |
|---|---|
| `GOOGLE_CLIENT_SECRET` | prefixo `GOCSPX-` (formato real do Google) |
| `CLOUDINARY_API_SECRET` | valor real, não placeholder |
| `SMTP_PASSWORD` | senha de aplicativo do Gmail |
| `DB_PASSWORD` | senha real do MySQL |
| `MERCADOPAGO_ACCESS_TOKEN` | token `TEST-` (menor risco) |

Além disso, `db_dump.sql` e `db_dump_railway.sql` contêm **2 hashes bcrypt de senha e 3 e-mails reais**, incluindo a conta admin. Hash bcrypt não é senha em claro, mas viabiliza ataque offline sem rate limiting.

**Correção:** tratar como incidente de vazamento — **rotacionar todas as credenciais acima**, revogar a senha de app do Gmail, girar a API key do Cloudinary, resetar o secret do OAuth no Google Console e a senha do MySQL. Remover os dumps `.sql` do diretório de trabalho e adicioná-los ao `.gitignore`.

---

## 🟠 ALTO

### A1 — Envio de WhatsApp arbitrário por qualquer usuário autenticado

**Arquivos:** [whatsappRoutes.js:11](../backend/src/routes/whatsappRoutes.js#L11), [WhatsAppController.js:8-37](../backend/src/controllers/WhatsAppController.js#L8)

`POST /api/whatsapp/send-message` aceita `phoneNumber` e `message` totalmente livres de qualquer conta logada. Um atacante envia mensagens de phishing **pelo número verificado da loja** — a vítima vê a marca Ferragem Schneider como remetente. Consequências: custo por mensagem, dano reputacional e banimento da conta WhatsApp Business por spam.

**Correção:** aplicar `adminOnly` nas quatro rotas de envio; se `send-contact` precisa ser acionada por cliente, fixar o destinatário no `WHATSAPP_BUSINESS_PHONE` do servidor em vez de aceitá-lo do corpo, e aplicar rate limit dedicado.

### A2 — Upload trava em 2MB, não nos 10MB pretendidos

**Arquivos:** [server.js:137](../backend/src/server.js#L137) vs [uploadRoutes.js:7](../backend/src/routes/uploadRoutes.js#L7)

`app.use(express.json({ limit: '2mb' }))` é global e roda **antes** da rota; o `express.json({ limit: '10mb' })` declarado no `router.post` nunca chega a ver o corpo. O limite efetivo é 2MB.

**Reprodução (executada):** payload de ~4MB → `HTTP 413 entity.too.large`.

Efeitos: o comentário e a validação de 7MB em [UploadController.js:28](../backend/src/controllers/UploadController.js#L28) são código inalcançável, e o admin recebe um 413 sem mensagem útil ao subir imagem acima de ~1,4MB.

**Correção:** montar o parser maior antes do global, ou pular o JSON global na rota de upload:
```js
app.use('/api/upload', express.json({ limit: '10mb' }));  // antes do express.json global
app.use(express.json({ limit: '2mb' }));
```

### A3 — Troca e reset de senha não revogam as sessões existentes

**Arquivos:** [UserController.js:239-274](../backend/src/controllers/UserController.js#L239) (changePassword), [UserController.js:437-528](../backend/src/controllers/UserController.js#L437) (resetPassword)

Nenhum dos dois invalida os JWTs já emitidos. Se a conta foi comprometida, trocar a senha **não expulsa o atacante** — o token dele continua válido por até 2 horas.

A infraestrutura de revogação já existe (`jti` em [generateToken.js:18](../backend/src/utils/generateToken.js#L18), tabela `RevokedToken`), mas só o logout a usa.

**Correção:** adicionar coluna `passwordChangedAt` em `users`, gravá-la nas duas rotas e rejeitar em [auth.js](../backend/src/middleware/auth.js) todo token cujo `iat` seja anterior a ela. É mais robusto que revogar `jti` individuais, pois cobre todos os dispositivos.

### A4 — Sanitização de HTML por regex + CSP com `unsafe-inline`

**Arquivos:** [htmlSanitizer.js](../backend/src/utils/htmlSanitizer.js), [server.js:152](../backend/src/server.js#L152)

A descrição de produto aceita HTML e é renderizada com `dangerouslySetInnerHTML` ([ProductDetail.jsx:287](../frontend/src/pages/ProductDetail.jsx#L287)). A defesa é um sanitizador escrito à mão sobre regex.

A lógica de allowlist está razoavelmente construída (protocolos restritos, atributos por tag, `rel=noopener` automático), e não encontrei um bypass funcional nos vetores que testei. Mas sanitização de HTML por regex é uma categoria de solução reconhecidamente frágil: parsers de navegador têm comportamentos de recuperação de erro (mXSS, aninhamento em namespace SVG/MathML, tags não fechadas) que expressões regulares não modelam. Uma tag não fechada, por exemplo, atravessa o sanitizador intacta, pois o padrão exige um `>` final.

Agrava: a CSP permite `script-src 'unsafe-inline'` — ou seja, se um payload passar, a CSP não o contém.

**Correção:** trocar por `sanitize-html` no backend e `DOMPurify` no frontend (defesa em profundidade, ambos mantidos e testados contra mXSS). Remover `'unsafe-inline'` de `script-src` — o Vite gera bundles com hash, não precisa de script inline.

### A5 — 22 vulnerabilidades em dependências (8 de severidade alta)

**Backend** (`npm audit --omit=dev`): 14 vulnerabilidades — 10 moderadas, 4 altas.

| Pacote | Problema |
|---|---|
| `qs` (via `express`) | DoS remoto em `qs.stringify` |
| `uuid` (via `sequelize`, `mercadopago`) | falta de bounds check em buffer |
| `svix` (via `resend`) | cadeia vulnerável |
| `nodemailer` | correção disponível |

**Frontend:** 8 vulnerabilidades — 4 altas.

| Pacote | Problema |
|---|---|
| `form-data` | injeção de CRLF em multipart — **alta** |
| `postcss` | leitura arbitrária de arquivo via `sourceMappingURL` — **alta** |
| `react-router-dom` | open redirect via URL protocol-relative e backslash |
| `esbuild` (via `vite`) | correção exige `vite@8` (breaking) |

**Correção:** rodar `npm audit fix` nos dois pacotes (não-breaking). O upgrade de `mercadopago@3` e `vite@8` é breaking — agendar separadamente e testar o fluxo de checkout.

---

## 🟡 MÉDIO

| # | Achado | Local | Impacto |
|---|---|---|---|
| M1 | `markHelpful` não deduplica votos — o mesmo usuário incrementa o contador infinitamente num loop | [ReviewController.js:202](../backend/src/controllers/ReviewController.js#L202) | Ranking de avaliações manipulável |
| M2 | Senha do admin é reescrita a **cada boot** a partir de `ADMIN_PASSWORD` | [server.js:336-349](../backend/src/server.js#L336) | Senha trocada pela UI volta silenciosamente no próximo deploy. Deveria rodar só na criação |
| M3 | `shippingMethod` e `shippingCost` não são persistidos — o model `Order` não tem essas colunas | [Order.js](../backend/src/models/Order.js) | Impossível saber qual entrega o cliente escolheu ou quanto de frete foi cobrado. Problema fiscal e operacional |
| M4 | Cupom é consumido (`currentUses += 1`) na criação do pedido e **nunca devolvido** no cancelamento | [OrderController.js:85](../backend/src/controllers/OrderController.js#L85) vs [292](../backend/src/controllers/OrderController.js#L292) | Cupom de uso limitado se esgota com pedidos abandonados |
| M5 | `RevokedToken` e `OAuthExchangeCode` crescem sem expurgo de registros expirados | models | Crescimento indefinido; a checagem de revogação a cada request fica progressivamente mais lenta |
| M6 | `optionalAuth` não verifica revogação de token, diferente de `authenticateToken` | [auth.js:49](../backend/src/middleware/auth.js#L49) | Inconsistência de segurança (hoje inofensiva — a função não é usada em lugar nenhum) |
| M7 | Headers ausentes: `Referrer-Policy`, `Permissions-Policy`. `X-XSS-Protection: 1` é obsoleto e pode introduzir vulnerabilidade — o valor recomendado hoje é `0` | [server.js:141-161](../backend/src/server.js#L141) | Vazamento de URL via Referer; header legado |
| M8 | `createReview` não limita tamanho de `title`/`comment` (o `updateReview` limita, com `slice(0,200)`/`slice(0,2000)`) | [ReviewController.js:41](../backend/src/controllers/ReviewController.js#L41) | Inserção de texto arbitrariamente grande |
| M9 | `POST /shipping/calculate` é público e confia no `total` enviado pelo cliente para decidir frete grátis | [ShippingController.js:127](../backend/src/controllers/ShippingController.js#L127) | Mesma raiz de C2 — recalcular o total no servidor |

---

## 🔵 BAIXO / Otimização

| # | Item | Detalhe |
|---|---|---|
| O1 | **Código morto** | [csrf.js](../backend/src/middleware/csrf.js) — 86 linhas nunca importadas (e com um `Map` global que vazaria memória se fossem). `optionalAuth` nunca usado. Dependências `express-validator` e `nodemailer` declaradas e não utilizadas (o e-mail usa `resend`) |
| O2 | **Query cara em `getAllProducts`** | A subquery correlacionada `AVG(rating)` roda em `attributes` **e de novo** no `where` do filtro `minRating` — 2 execuções por linha, sem índice em `reviews.productId`. Substituir por `LEFT JOIN reviews ... GROUP BY` ou desnormalizar `averageRating`/`reviewCount` na tabela `products` ([ProductController.js:59-95](../backend/src/controllers/ProductController.js#L59)) |
| O3 | **Índices ausentes** | Nenhum índice explícito em `reviews.productId`, `order_items.orderId`, `order_items.productId`. Só `Favorite` declara `indexes` |
| O4 | **Árvore duplicada** | `backend/frontend/public/images/` é cópia byte a byte de `backend/public/images/` — 14 PNGs duplicados |
| O5 | **Logs verbosos em produção** | [ProductImageController](../backend/src/controllers/ProductImageController.js) loga cada upload com URLs completas e faz `console.log` do array de imagens em toda leitura. Usar o [logger.js](../backend/src/utils/logger.js) que já existe, com nível por ambiente |
| O6 | **Retry amplifica incidente** | [api.js:45](../frontend/src/services/api.js#L45) refaz todo GET que retorna 5xx até 3x. Durante uma queda, o backend recebe 4x o tráfego. Manter o retry só para erros de rede/timeout, ou adicionar jitter |
| O7 | **Validador duplicado** | `passwordValidator` existe em [backend/src/utils](../backend/src/utils/passwordValidator.js) (105 linhas) e [frontend/src/utils](../frontend/src/utils/passwordValidator.js) (95 linhas), com regras que podem divergir silenciosamente |
| O8 | **Arquivos de trabalho no diretório** | `db_dump.sql`, `db_dump_railway.sql`, `output.log`, `test-output.txt`, `audit-backend.json`, `audit-fix-dryrun.json`, `email-*.html`, `debug-test.mjs` e 6 scripts `create-*-category.js` soltos na raiz do backend |

Sobre o token em `localStorage` ([AuthContext.jsx:9](../frontend/src/context/AuthContext.jsx#L9)): é uma escolha comum e defensável para SPA sem SSR, mas significa que qualquer XSS vira roubo de sessão imediato. Não é um achado isolado — é o que eleva a prioridade de A4.

---

## Ordem de correção sugerida

**Agora (bloqueiam produção)**
1. C4 + C5 — rotacionar segredos e gerar `JWT_SECRET` real. É o único item que pode já estar sendo explorado.
2. C2 — derivar o frete do servidor (perda financeira direta).
3. C3 + A1 — adicionar `adminOnly` nas rotas de imagem e de WhatsApp (uma linha cada).
4. C1 — renomear a variável `code` (duas linhas; restaura o login social).

**Próximo deploy**
5. A2 (ordem do body parser), A3 (`passwordChangedAt`), A5 (`npm audit fix`).
6. M2, M3, M4 — dados de pedido e senha do admin.

**Próximo ciclo**
7. A4 — migrar para `sanitize-html` + `DOMPurify` e remover `unsafe-inline` da CSP.
8. Demais itens médios; O1 e O2 no caminho (limpeza de código morto e a query de produtos).

---

## O que já está bem feito

Vale registrar, porque são decisões que muitos projetos deste porte erram:

- **Preços de produto calculados no servidor** em `createOrder` — o cliente envia apenas `productId` e `quantity`. (O furo é só no frete.)
- **Lock pessimista + decremento condicional** no estoque (`LOCK.UPDATE` + `WHERE stock >= qty`) — corretamente imune a race condition de venda concorrente.
- **Tokens de reset e verificação com hash SHA-256** no banco, invalidados após uso.
- **State OAuth assinado com HMAC** e comparado com `timingSafeEqual`; código de troca de uso único e 60s em vez de JWT na URL.
- **Assinatura do webhook Mercado Pago verificada**, com rejeição explícita em produção quando o secret não está configurado.
- **Rate limiting em duas dimensões** (por IP e por conta) no login e no reset — cobre spray e brute force distribuído.
- **Ownership consistente** em `Address`, `Notification`, `Favorite` e `Review` — sempre `findOne({ where: { id, userId } })`, nunca `findByPk` seguido de comparação.
- **`forgotPassword` com resposta uniforme**, sem revelar existência da conta.
