# Correções Aplicadas — Auditoria de 27/07/2026

Registro do que foi alterado em resposta a [AUDITORIA_COMPLETA_2026-07-27.md](AUDITORIA_COMPLETA_2026-07-27.md).

## Verificação

| Checagem | Antes | Depois |
|---|---|---|
| Testes backend | 26/28 (2 suítes quebradas) | **39/39** (4 suítes) |
| Lint frontend | não executava (eslint ausente) | **0 erros**, 66 warnings |
| Build frontend | OK | **OK** |
| Smoke test HTTP das correções | — | **13/13** |
| Vulnerabilidades backend (prod) | 14 (4 altas) | **0** |
| Vulnerabilidades frontend | 8 (4 altas) | **2** (inalcançáveis, ver A5) |
| Vetores XSS neutralizados | 13/14 | **14/14** |

---

## 🔴 Críticos

### C1 — Login social restaurado
`backend/src/controllers/AuthController.js:164,237`

A variável interna passou a se chamar `exchangeCode`, eliminando a temporal dead
zone que fazia `ReferenceError` em toda tentativa de login Google/Facebook.
Comentário no código explica o porquê, para o nome não voltar.

### C2 — Frete não é mais aceito do cliente
`backend/src/controllers/OrderController.js`

Nova função `resolveShipping()` busca o preço no `ShippingMethod` ativo do banco.
`shippingCost` deixou de ser lido do corpo da requisição. Método inválido ou
inativo agora retorna 400 em vez de virar frete zero.

Três testes novos cobrem o caso: enviar `shippingCost: -99999` junto com um
método de R$ 35 produz um pedido de R$ 235 (2 × R$ 100 + 35), não R$ -99.799.

O frontend parou de enviar `shippingCost` e `totalAmount`
(`frontend/src/pages/Checkout.jsx`).

### C3 — Imagens de produto agora exigem admin
`backend/src/routes/productImageRoutes.js`

`adminOnly` nas quatro rotas de mutação. Verificado por HTTP: token de cliente
recebe 403 em POST/PUT/DELETE/reorder.

### C4 — JWT_SECRET real + guard de boot
`backend/.env`, `backend/src/server.js:37-58`

Segredo de 64 caracteres gerado com `crypto.randomBytes(48)` substituiu o
placeholder. O servidor agora **recusa subir em produção** se o segredo tiver
menos de 32 caracteres ou começar com `your|troque|change|secret|test|example|
placeholder` — em desenvolvimento apenas avisa. Backup do .env anterior em
`.env.backup-pre-auditoria` (já no .gitignore).

> ⚠️ A troca do segredo **invalida todas as sessões ativas** no próximo deploy.
> Os usuários precisarão entrar de novo. Faça em janela de baixo tráfego.

### C5 — 🔵 REAVALIADO: risco baixo, sem ação urgente

**A auditoria classificou isto como crítico por uma inferência que se mostrou
incorreta.** O sufixo `-20260515T125436Z-3-001` no nome da pasta é o padrão de
export do Google Drive, e concluí que o `.env` com credenciais reais havia sido
distribuído. Pelo código não era possível saber o destino.

O autor esclareceu: foi ele mesmo quem subiu a pasta para o próprio Drive e
baixou de volta ao reinstalar o PC. Transferência de si para si, sem
compartilhamento com terceiros — **as credenciais não saíram do controle do
dono. Não é incidente e não requer rotação de emergência.**

Rotacionar só se alguma destas for verdade:

- a pasta chegou a ser compartilhada por link, mesmo temporariamente;
- a conta Google usada não tem 2FA;
- o arquivo passou por outro canal (WhatsApp, e-mail, pendrive, PC de terceiro).

Higiene recomendada (não urgente): apagar a cópia do Drive agora que a
transferência terminou, e manter os dumps `.sql` fora da pasta do projeto.

Já feito: os dumps e os backups de `.env` entraram no `.gitignore`.

> Isto **não invalida o C4**, que é independente: o `JWT_SECRET` era o
> placeholder literal do `.env.example`, arquivo versionado no repositório.
> Aquele valor nunca foi secreto — e já foi substituído.

---

## 🟠 Altos

### A1 — WhatsApp restrito a admin
`backend/src/routes/whatsappRoutes.js`

As quatro rotas de envio exigem `adminOnly`. Bônus: o webhook (que precisa ser
público) passou a verificar `X-Hub-Signature-256` quando `WHATSAPP_APP_SECRET`
está configurada — mesmo padrão opt-in já usado no webhook do Mercado Pago.

### A2 — Upload aceita 10MB de fato
`backend/src/server.js:145`, `backend/src/routes/uploadRoutes.js`

O parser de 10MB foi movido para **antes** do global de 2MB. Verificado por
HTTP: payload de 4MB retorna 200 na rota de upload e 413 nas demais.

### A3 — Troca de senha derruba as sessões
`backend/src/models/User.js`, `backend/src/middleware/auth.js`, `UserController.js`

Nova coluna `passwordChangedAt`. O middleware rejeita qualquer JWT cujo `iat`
seja anterior à última troca — em todos os dispositivos. `changePassword`
devolve um token novo para não deslogar quem acabou de trocar; o frontend o
armazena (`Profile.jsx`).

Custo: uma consulta a mais por requisição autenticada (`User.findByPk` com
`attributes: ['passwordChangedAt']`). Se virar gargalo, o caminho é cache curto
em memória — não remover a checagem.

### A4 — Sanitização com biblioteca dedicada
`backend/src/utils/htmlSanitizer.js`, `frontend/src/pages/ProductDetail.jsx`

Backend migrou para `sanitize-html`; frontend para `DOMPurify`. Mesma allowlist
de tags/atributos de antes — mudou o motor, que agora usa um parser HTML real.

Os 14 vetores de teste passam, incluindo os dois que a versão regex deixava
escapar: **tag não fechada** (`<img src=x onerror=...` sem `>`) e **mXSS via
noscript**.

CSP endurecida: `'unsafe-inline'` removido de `script-src` (o Vite não gera
script inline), mais `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`.
`style-src` mantém `'unsafe-inline'` porque o React aplica estilos via prop
`style`. `img-src https:` mantido de propósito — o admin cadastra imagens de
hosts variados e restringir quebraria o catálogo sem ganho real.

### A5 — Dependências

**Backend: 14 → 0 vulnerabilidades.** `npm audit fix`, remoção de `nodemailer` e
`express-validator` (ambos declarados e nunca usados — o e-mail usa `resend`), e
override `uuid@^11.1.1`. Verificado que `mercadopago` e `sequelize` usam apenas
`uuid.v4()`, presente e funcional na v11.

**Frontend: 8 → 2.** `vite 5 → 7` (elimina o aviso do esbuild) e
`react-router-dom 6 → 7.18.1`. Build validado nos dois upgrades; o app usa só as
APIs declarativas estáveis (`BrowserRouter`, `Routes`, `Route`, `Link`,
`Navigate`, `useLocation`, `useNavigate`, `useParams`, `useSearchParams`), todas
inalteradas na v7.

As 2 restantes são do `react-router` e **não têm versão limpa disponível**: as
faixas dos dois avisos (`6.0.0–7.17.0` e `7.12.0–8.2.0`) cobrem juntas todas as
versões publicadas. Ficamos na 7.18.1 porque o aviso remanescente (CSRF em
**modo RSC**) é inalcançável num SPA sem servidor, enquanto os da linha 6
(open redirect em `<Link>`/`useNavigate`) ficam mais perto de serem alcançáveis.
Independente disso, o redirect pós-login foi blindado localmente
(`safeRedirectPath` em `Login.jsx`, rejeita `//`, `\` e URLs absolutas).

---

## 🟡 Médios

| # | O que mudou | Onde |
|---|---|---|
| M1 | Tabela `review_votes` com índice único `(reviewId, userId)`: um voto por pessoa, com troca de opinião permitida e tratamento de corrida via `SequelizeUniqueConstraintError` → 409 | `models/ReviewVote.js`, `ReviewController.js` |
| M2 | Senha do admin definida **apenas na criação**. O bloco que a reescrevia a cada boot foi removido — ele revertia silenciosamente trocas feitas pela interface | `server.js` |
| M3 | Pedido passou a persistir `subtotal`, `discount`, `shippingCost`, `shippingMethod`, `shippingMethodId` e `couponId` | `models/Order.js` + migração |
| M4 | Cancelamento devolve o uso do cupom (com lock), dentro da mesma transação que restaura o estoque | `OrderController.js` |
| M5 | Expurgo de `RevokedToken` e `OAuthExchangeCode` expirados no boot e a cada 6h (timer com `unref()`) | `server.js` |
| M6 | `optionalAuth` passou a aplicar as mesmas checagens de revogação e troca de senha do `authenticateToken`, via helper compartilhado | `middleware/auth.js` |
| M7 | `Referrer-Policy` e `Permissions-Policy` adicionados; `X-XSS-Protection` de `1; mode=block` para `0` (o filtro legado foi descontinuado e já foi vetor de vulnerabilidade) | `server.js` |
| M8 | `createReview` aplica os mesmos limites do update (título 100, comentário 2000) e valida o rating com `parseInt` | `ReviewController.js` |
| M9 | `/shipping/calculate` recalcula o total pelos preços do catálogo em vez de confiar no `total` do corpo | `ShippingController.js` |

---

## 🔵 Otimização e dívida técnica

| # | O que mudou |
|---|---|
| O1 | `csrf.js` removido (86 linhas nunca importadas, com `Map` que vazaria memória). `optionalAuth` mantido e corrigido em vez de removido. Deps mortas `nodemailer` e `express-validator` desinstaladas |
| O2 | Subqueries de avaliação extraídas para `AVG_RATING_SQL`/`REVIEW_COUNT_SQL` — o SELECT, o filtro e a ordenação não podem mais divergir |
| O3 | Índices criados na migração: `reviews(productId)`, `order_items(orderId)`, `order_items(productId)`, `orders(userId)`. É o ganho real de performance na listagem de produtos |
| O5 | `ProductImageController` migrado para o `logger` central — 16 `console.*` viraram `logger.debug/error`, silenciosos em produção e sem vazar URLs |
| O6 | Retry do axios agora cobre só erros de rede e 503/504 (não todo 5xx), com backoff exponencial e jitter. Antes, uma queda do backend recebia 4× o tráfego |
| O7 | **Divergência real corrigida**: backend aceitava senha de 9 caracteres (`PASSWORD_MIN_LENGTH: 9`) enquanto o frontend exigia 10. Alinhado em 10 nos dois, com `MIN_LENGTH` no frontend e comentários cruzados |
| O8 | `.gitignore` cobrindo dumps `.sql`, backups de `.env`, relatórios de auditoria e `*.bak` |
| — | **eslint instalado**: o script `npm run lint` existia mas o pacote não. Instalado eslint 8 + plugins react/react-hooks e corrigidos os 15 erros (11 entidades não escapadas em JSX, 2 blocos catch vazios, 2 `catch { throw }` inúteis) |
| — | `ProductController` tolera linhas sem `dataValues` (consultas `raw: true` e mocks) |

### Não alterado, de propósito

- **`backend/frontend/public/images/`** — 14 PNGs duplicados de `backend/public/images/`. Não removi porque não consigo confirmar qual das duas árvores é servida em produção sem rodar o app. Verifique e apague a que não for usada.
- **Dumps `.sql`** — podem ser seu único backup. Entraram no `.gitignore`; mova-os para um cofre.
- **Token em `localStorage`** — escolha defensável para SPA sem SSR. Migrar para cookie `httpOnly` exigiria mudar todo o fluxo de auth; com A4 aplicado, o risco caiu.
- **Reescrita da listagem de produtos para `LEFT JOIN`/`GROUP BY`** — não há MySQL disponível neste ambiente para validar o SQL e a paginação. Os índices resolvem o gargalo; a reescrita fica para quando puder ser testada contra o banco.

---

## Migração

As colunas e índices novos são criados **automaticamente no próximo boot** pelo
bloco aditivo do `server.js` (`addColumnIfMissing` / `addIndexIfMissing`, que
ignoram os erros 1060 e 1061 de "já existe"). A tabela `review_votes` é criada
pelo `sequelize.sync()`. Nenhuma alteração destrutiva — nada é dropado.

Atenção ao nome das tabelas: o banco de produção usa `reviews` em minúsculas
enquanto o model declara `'Reviews'`. As queries literais e o índice usam a
grafia minúscula, que é a que existe no banco.
