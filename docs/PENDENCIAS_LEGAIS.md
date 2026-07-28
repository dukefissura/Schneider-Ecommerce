# Documentos legais — o que falta decidir

As três páginas (`/politica-de-privacidade`, `/termos-de-uso`,
`/politica-de-cookies`) estão publicadas e descrevem **o que o sistema
realmente faz** — o conteúdo foi levantado do código, não copiado de modelo
pronto.

Restam pontos que dependem de decisão do negócio ou de conferência jurídica.
Nada aqui impede o uso das páginas, mas convém resolver.

---

## 1. Revisão por advogado — recomendado

Escrevi os documentos com base na LGPD, no CDC e no Marco Civil, e todas as
afirmações técnicas conferem com o sistema. **Não sou advogado e isto não é
parecer jurídico.** Antes de tratar as páginas como definitivas, peça a
revisão de quem responda por isso.

## 2. Encarregado de dados (DPO) — falta definir

O art. 41 da LGPD exige indicar um **encarregado** e divulgar seu contato.

Hoje as páginas exibem o e-mail geral da loja (`store_email`), o que atende na
prática, mas o ideal é nomear a pessoa responsável.

**O que fazer:** definir quem exerce o papel e, se for um contato diferente,
adicionar um campo `store_dpo_email` nas configurações da loja e exibi-lo em
`LegalPage.jsx`.

## 3. Razão social — conferir

As páginas mostram **Ferragem Schneider** (`store_name`), que é o nome
fantasia, com o CNPJ **14.654.331/0001-50** (`store_cnpj`), ambos vindos das
configurações da loja.

Documentos legais costumam citar a **razão social completa**. Se ela for
diferente do nome fantasia, cadastre-a e ajuste a exibição.

## 4. Prazos que citei — conferir se batem com a operação

| Onde | O que está escrito | Origem |
|---|---|---|
| Privacidade | Resposta a pedidos de titular em **15 dias** | Prazo da LGPD (art. 19, II) |
| Privacidade | Registros de acesso por **6 meses** | Marco Civil, art. 15 |
| Termos | Arrependimento em **7 dias corridos** | CDC, art. 49 |
| Termos | Vício: **30 dias** (não duráveis) / **90 dias** (duráveis) | CDC, art. 26 |
| Termos | Estorno em cartão em até **duas faturas** | Prática de mercado — **confirmar** |

Os quatro primeiros são lei. O último é praxe: confirme com o Mercado Pago.

## 5. Política comercial de troca — falta definir

Os Termos cobrem o que a lei garante (arrependimento e vício). **Não inventei
política comercial** — se a loja oferece algo além do mínimo legal (troca por
arrependimento após 7 dias, quem paga o frete da devolução, prazo estendido),
isso precisa ser decidido e acrescentado à seção "Arrependimento e troca".

## 6. Prazos de entrega — hoje só no checkout

Os Termos dizem que prazo e frete aparecem no checkout, o que é verdade
(vêm dos `ShippingMethod` cadastrados). Se quiser uma tabela fixa de prazos
por região nos Termos, ela precisa ser fornecida.

## 7. Banner de cookies — deliberadamente NÃO existe

Auditei antes de escrever, e o resultado foi:

- `document.cookie` — **0 ocorrências** no frontend
- nenhum cabeçalho `Set-Cookie` vindo do servidor em produção
- nenhum script de analytics ou pixel (GA, GTM, Facebook, Hotjar, Clarity)
- `localStorage` — apenas `token`, `user` e `cart_<id>`

Os três itens são **estritamente necessários** (sessão e carrinho) e não
dependem de consentimento prévio. Um banner aqui seria encenação — e, se
dissesse que a loja usa cookies para personalizar anúncios, seria declaração
falsa.

> ⚠️ **Isto muda se entrar rastreamento.** No dia em que o projeto adicionar
> Google Analytics, pixel do Facebook, Meta Ads, TikTok Pixel ou qualquer
> ferramenta de remarketing, passa a ser necessário:
> 1. banner de consentimento com opção real de recusar;
> 2. só carregar o script **após** o aceite;
> 3. atualizar a Política de Cookies e a de Privacidade.
>
> A CSP em `server.js` já permite `static.cloudflareinsights.com` em
> `script-src`, embora nada seja carregado hoje. Se o Cloudflare Web Analytics
> for ativado no painel, vale revisar — ele é *cookieless*, mas a Política de
> Cookies deve mencioná-lo.

## 8. Aceite no cadastro — sugestão

Hoje o cadastro não pede aceite explícito dos Termos. O padrão de mercado é
uma frase abaixo do botão:

> Ao criar sua conta, você concorda com os **Termos de Uso** e a **Política de
> Privacidade**.

Isso facilita comprovar a ciência do usuário. Posso implementar quando quiser.

---

## Onde mexer

| Arquivo | O quê |
|---|---|
| `frontend/src/pages/PoliticaPrivacidade.jsx` | Texto da política de privacidade |
| `frontend/src/pages/TermosDeUso.jsx` | Texto dos termos |
| `frontend/src/pages/PoliticaCookies.jsx` | Texto da política de cookies |
| `frontend/src/components/LegalPage.jsx` | Cabeçalho, sumário e bloco de contato |
| `frontend/src/pages/Legal.css` | Estilos das três páginas |
| Admin → Configurações | CNPJ, endereço, e-mail e telefone exibidos |

Os dados da empresa **não estão fixos no código**: vêm de `store_name`,
`store_cnpj`, `store_address`, `store_email` e `store_phone`. Alterou no
admin, mudou nas três páginas.

Ao editar os textos, atualize também a data de "Última atualização" no
`updatedAt` de cada página.
