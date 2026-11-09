# Ferragem Schneider — E-commerce

Loja de ferragens e material de construção (Uruguaiana/RS). Monorepo: backend
Express + frontend React, servidos pelo **mesmo processo Node** em produção — o
Express serve `frontend/dist` com catch-all para o roteamento da SPA.

## Stack

| | |
|---|---|
| Backend | Node 20, Express 4, **CommonJS** (`require`), Sequelize 6 + MySQL |
| Frontend | React 19, Vite 7, **ESM**, JS puro (sem TypeScript) |
| Estado | Context API apenas — `AuthContext`, `CartContext`, `StoreSettingsContext` |
| HTTP | cliente próprio sobre XHR (`services/http.js`, API no formato do axios) com interceptors, JWT no `localStorage` |
| Pagamento | Mercado Pago SDK v2 (PIX transparente + checkout pro) |
| Imagens | Multer + Cloudinary, com transformação `f_auto,q_auto,dpr_auto` |
| Deploy | Railway (Nixpacks), healthcheck em `/api/health` |

## Comandos

```bash
# backend
cd backend && npm run dev          # nodemon
cd backend && npx jest             # ~170 testes; nunca comite com suíte vermelha

# frontend
cd frontend && npm run dev         # porta 3000, proxy /api -> :5000
cd frontend && npm run build
cd frontend && npm run lint        # --max-warnings 0: aviso também reprova
cd frontend && npm test            # ~90 testes, Vitest + Testing Library (jsdom)
cd frontend && npm run size        # orçamento de bundle, depois do build
```

O CI (`.github/workflows/ci.yml`) roda tudo isso em Node 20 em todo PR. O
`size` mede o JS que o `index.html` carrega de cara (entrada + modulepreload),
o CSS global e cada chunk sob demanda; os tetos são o tamanho atual com folga
— servem para o bundle não piorar; baixe-os quando ele encolher.

## Convenções

- **Comentários e mensagens em português**, explicando o **porquê**, não o quê.
  O repositório inteiro segue isso — um comentário que só narra a linha
  abaixo não agrega.
- **Conventional Commits em português**: `fix(pedido):`, `security:`,
  `feat(mobile):`, `perf(loja):`.
- **Backend CommonJS, frontend ESM — nunca misturar.**
- **CSS sempre com os tokens do `:root`** (`frontend/src/index.css`), nunca hex
  literal. Há ~618 valores hardcoded herdados que duplicam tokens existentes
  (`#e8e2d9` = `--border`, `#1a1714` = `--text-primary`); não adicione mais.
  O laranja da marca é `--primary: #fe8917` — `#ff8c00` está errado.
- Um `.css` por componente/página. Sem Tailwind, sem CSS-in-JS. **Única
  exceção:** os componentes shadcn do admin em `frontend/src/components/shadcn`,
  com Tailwind sem preflight, prefixo `sh:` e tema (`tema.css`) que só aponta
  para os tokens do `:root`. A loja não importa nada dali (teste `admin-guarda`).
  `npx shadcn add` escreve paleta própria no `tema.css`, instala `lucide-react`
  e `cn` e importa de `"cn"`: limpe os quatro depois de cada `add`.
- **Tema escuro:** os tokens do `:root` são redefinidos em
  `prefers-color-scheme: dark` e em `[data-theme="dark"]` (`index.css`;
  `public/tema.js` aplica a escolha salva antes da pintura). Por isso cada
  token tem um papel só: texto usa `--text-*`, fundo usa `--bg-*` —
  nunca token de borda ou de fundo como cor de texto (era o que sumia no
  escuro). Sobre `--bg-dark` (rodapé, menu do admin, avisos), que é escuro
  nos dois temas, use `--text-on-dark*` e `--*-on-dark`. Fundo sólido de
  estado com texto branco: `--danger-strong`/`--success-strong`. Confira
  tela nova com o axe nos dois temas.
- **Breakpoints: 480 / 768 / 1024 / 1280** (`max-width`; o par `min-width`
  é o seguinte: 769, 1025). 768 é também o corte do `useIsMobile`. No
  celular, campo de formulário nunca abaixo de 16px (regra global no
  `index.css`) e fixos no rodapé/topo somam `env(safe-area-inset-*)` — o
  `index.html` usa `viewport-fit=cover`.
- **PWA leve:** `public/manifest.webmanifest` e `public/sw.js`. O service
  worker só guarda `/assets/*` (hash no nome) e a página `offline.html`;
  navegação vai sempre à rede e `/api` nunca passa por ele. Não faça ele
  cachear `index.html`: um HTML velho aponta para bundles apagados no deploy
  seguinte e a loja abre em branco.
- **Componentes base em `frontend/src/components/ui`** (Button, Input, Modal,
  `toast`, `confirmar`, Price…), vitrine em `/admin/ui`. Nada de `alert()` ou
  `window.confirm()` — a confirmação nomeia o que vai sair ("Excluir o produto
  “X”?") e diz se dá para desfazer. No admin, as telas importam de
  `components/admin` (`Botao`, `Campo`, `Janela`, `Escolha`, `Paginacao`), com os
  mesmos parâmetros, sobre o shadcn: a janela do Radix trava o que está fora
  dela, e um `Modal` da loja aberto por cima ficaria sem clique.

## Texto e visual da loja

A auditoria de outubro/2026 tirou do site o "jeito de template": promessas
que ninguém mede, entusiasmo genérico e enfeite. Ao escrever tela nova:

- **Só fatos que o sistema cumpre.** Nada de "100% seguro", "entrega
  garantida", "mais vendido" sem venda contada, "resposta em 2 horas",
  métricas inventadas ("Atendimento 100%"). Sem dado, sem selo.
- **Português de balcão, não de folheto.** Nada de "transformar seu projeto
  em realidade", "parceiro ideal", "experiência incrível". Diga o que a
  pessoa faz ali e o que acontece depois.
- **Caixa de frase** ("Meus pedidos", "Adicionar ao carrinho"), não Title
  Case nem CAIXA ALTA em texto corrido. Sem exclamação em mensagem de sistema
  ("Perfil atualizado.").
- **Emoji não é ícone.** Use `@phosphor-icons/react` com `aria-hidden` e dê
  nome acessível ao botão. Só os pesos `regular`, `bold` e `fill` vão para o
  build (`frontend/scripts/pesos-phosphor.js`); outro peso exige incluí-lo
  lá, senão o ícone sai vazio — um teste acusa.
- **O laranja é destaque, não brilho.** Sem sombra laranja em hover nem
  animação em laço chamando atenção (o pulso do botão de WhatsApp saiu).

## Armadilhas que já custaram caro

**Dinheiro só se calcula no servidor.** Preço, frete, desconto e total vêm
sempre do banco. `createOrder` ignora qualquer valor monetário do corpo da
requisição — mantenha assim.

**DECIMAL do MySQL chega como *string*.** `parseFloat` antes de qualquer
aritmética, e arredonde ao centavo a cada passo (`round2` em `OrderController`).
Já causou 500 em produção (`coupon.minOrderValue.toFixed(2)`) e divergência de
centavos entre `orders.subtotal` e a soma dos `order_items`.

**Nunca anuncie o que o código não cobra.** A loja já exibiu "5% OFF no PIX" e
"Frete grátis acima de R$ 100" sem nada disso chegar ao valor cobrado. Regra de
preço exibida ao cliente vive em `frontend/src/utils/pricing.js` e é espelhada
por `PaymentController.resolvePixAmount` — se as duas divergirem, quem manda é
o servidor.

**`sanitize-html` está pinado em `2.14.0` exato. Não suba sem subir o Node.**
A 2.17.7 depende de `htmlparser2@12`, que é ESM puro; `require()` de ESM só
funciona a partir do Node 22.12 e produção roda Node 20. Um `npm audit fix`
desavisado passa nos testes de quem estiver em Node 22+ e derruba o boot com
`ERR_REQUIRE_ESM`. Detalhes em `backend/src/utils/htmlSanitizer.js`. O
`.nvmrc` e o `engines` (`>=20.19 <21`) dos três `package.json` existem por
isso: um `EBADENGINE` no `npm install` é o aviso de que você está fora do Node
de produção — use `nvm use` antes de mexer em dependência.

**`ensureDefaults()` usa `findOrCreate`.** Mudar uma constante `DEFAULTS` **não**
altera a linha já gravada em produção. Se a correção precisa aparecer no site,
corrija também os dados — veja `corrigirPromessasNaoCumpridas` em `server.js`.

**Não há pasta de migrations.** O schema evolui por `addColumnIfMissing` /
`addIndexIfMissing` no boot do `server.js` (`sync({ alter: false })`). São
idempotentes mas não registram o que foi aplicado — migrar para umzug está
planejado. Coluna nova = uma linha lá **e** no model; um atributo que existe só
no model é descartado em silêncio pelo Sequelize no `save()`.

**Rota nova precisa de esquema e de lista.** Corpo de requisição passa por
`validar(E.x)` (`routes/esquemas.js`), e `routes/__tests__/autorizacao.test.js`
falha se aparecer rota sem `adminOnly` fora das listas de públicas e de
cliente — rota aberta entra lá de propósito.

**Desconto PIX é contado em centavos inteiros**, com a mesma fórmula em
`frontend/src/utils/pricing.js` e `backend/src/utils/precoPix.js`. O teste de
contrato (`frontend/src/test/contrato-preco.test.js`) sorteia milhares de
carrinhos e falha com um centavo de diferença.

**Endereço do produto é `/produto/<slug>-<id>`** (`utils/slug.js`, igual nos
dois lados). O servidor redireciona `/products/:id` e slug velho com 301.

**Nome de tabela diferencia maiúsculas em produção.** O banco tem pares como
`Reviews`/`reviews` e `StoreSettings`/`storesettings`, que são tabelas distintas.
SQL escrito à mão usa o `tableName` do model: com a outra grafia não há erro, só
dado vazio, e no Windows nem isso aparece. `models/__tests__/nomes-de-tabela.test.js`
acusa.

**Rotas com `/:id` vêm depois das rotas literais.** `DELETE /users/me` precisa
ser registrada antes de `DELETE /users/:id`, senão o Express casa `"me"` como id.

## Autorização

Toda rota administrativa checa `authenticateToken` + `adminOnly` **no
servidor**. O `PrivateRoute` do React não protege nada — é só UX. Ao criar rota
nova sob `/admin/*`, o par de middlewares no backend não é opcional.

Endpoints de recurso do usuário (endereços, favoritos, notificações,
avaliações, pedidos) filtram por `userId` do token no `where`. Nunca
`findByPk(req.params.id)` sem checar posse.

## Estrutura

```
backend/src/
  controllers/   23 controllers, um por recurso
  models/        23 models Sequelize; associações e hooks em index.js
  routes/        um arquivo por grupo, montados em server.js;
                 esquemas.js = formato do corpo de cada rota (validar)
  services/      Email, WhatsApp, Order, Privacy, Seo, Shipping, Stock,
                 Coupon, Cep, AvisoDeEstoque
  middleware/    auth (JWT + revogação), rateLimiter, errorHandler,
                 validar, cachePublico, requestId, auditoria
  utils/         logger (JSON, sem dado pessoal), precoPix, slug
frontend/src/
  components/    Header/Footer (desktop) e MobileTopBar/Drawer/BottomNav;
                 ui/ (base) e admin/ (DataTable, Graficos, Formulário...)
  pages/         loja + 15 telas de admin
  context/       os três providers
  services/      api.js sobre http.js (cliente próprio)
  utils/         pricing, slug, imageOptimization, csv, tema, vistos...
```

Mobile e desktop têm shells de navegação separados (`useIsMobile`, breakpoint
768px), mas **nenhuma regra de negócio duplicada** — ela vive nos Contexts.
Correção de comportamento acerta os dois; correção visual, não.

## Variáveis de ambiente

Obrigatórias: `DB_HOST/PORT/USER/PASSWORD/NAME`, `JWT_SECRET` (≥32 caracteres —
o servidor **aborta** em produção com placeholder).

Relevantes: `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET` (sem ele
o webhook é **rejeitado** em produção), `FRONTEND_URL`, `BACKEND_URL`,
`ADMIN_EMAIL`/`ADMIN_PASSWORD` (só no primeiro seed), `SMTP_*`, `WHATSAPP_*`,
`GOOGLE_*`, `FACEBOOK_*`, `PENDING_ORDER_TTL_HOURS` (24),
`ACTIVITY_LOG_RETENTION_MONTHS` (6), `ALLOW_RAILWAY_PREVIEW_ORIGINS`.

`MODO_SEM_BANCO=true` sobe o servidor sem MySQL: `/api/health` responde 200, o
resto da API responde 503 e as páginas mostram `public/manutencao.html`. O
servidor tenta o banco a cada minuto e a loja volta sozinha quando ele
responde. Desligue a variável depois: sem ela, banco fora faz o deploy falhar,
que é a proteção normal contra subir com o banco mal configurado.

`MODO_MANUTENCAO=true` tira o site do ar de propósito, com o banco funcionando:
mesma página e mesmo 503 com `Retry-After`, mas só o `/api/health`, o
`robots.txt` e o webhook do Mercado Pago passam (o pagamento continua sendo
registrado). Para voltar, desligue a variável no Railway.

No frontend, só `VITE_*` chega ao bundle — nunca prefixe um segredo assim.

## LGPD

As três páginas legais são promessas verificáveis: se o comportamento do código
mudar, o texto muda junto. Hoje o código sustenta o que elas dizem — sem
pixel nem analytics com cookie (por isso não há banner de consentimento); a
única estatística é o Cloudflare Web Analytics, que a Cloudflare injeta no
HTML (liberado na CSP do `server.js`), sem cookie nem localStorage e citado
nas duas políticas. Trocar por ferramenta que grave no navegador exige
banner e texto novos. Retenção de
registros de acesso em 6 meses (`PrivacyService.purgeOldActivityLogs`), e
exclusão pelo titular via `DELETE /api/users/me`, que **anonimiza** preservando
os pedidos exigidos pela legislação fiscal.
