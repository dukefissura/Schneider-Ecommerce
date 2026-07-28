# Decisão: HeroUI / Tailwind avaliados e descartados

**Data:** 28/07/2026
**Status:** descartado — o projeto segue com CSS puro + design tokens

Registro para que a avaliação não precise ser refeita. Se alguém sugerir
adotar HeroUI, shadcn ou Tailwind, os números abaixo são o ponto de partida.

## O que foi avaliado

O pedido era integrar o `SearchField` do HeroUI, seguindo o padrão shadcn.
A integração foi executada por completo — e depois revertida.

## Por que foi descartado

### 1. O custo medido: +392 KB de CSS

Com o componente em uma tela, o CSS do bundle **triplica**:

| | Sem HeroUI | Com HeroUI |
|---|---|---|
| CSS | 195,7 KB | 588,1 KB |

A causa é o próprio snippet oficial: `import "@heroui/styles/css"` traz a
folha de estilo **inteira** da biblioteca, não apenas a do componente usado.

Nota metodológica: no teste o JS marcou +0 KB porque o demo foi importado por
efeito colateral e o Rollup descartou o código não referenciado. O custo real
de JS existe (`react-aria-components` por baixo) e viria por cima dos 392 KB.

### 2. Exigiria React 19

`@heroui/react@3.2.2` declara `peerDependencies: { react: ">=19.0.0" }`. O
projeto estava no 18.3.1 e a instalação falhava com ERESOLVE.

O upgrade foi feito e **mantido** — a auditoria mostrou risco baixo (ver
abaixo) e ele vale por si só. Mas ninguém deveria descobrir isso no meio de
uma tarefa de "adicionar um campo de busca".

### 3. Conflito com o design system

O projeto tem tokens maduros (`--primary`, `--bg-primary`, `--shadow-*`,
`--radius-*`). O HeroUI traz a própria linguagem visual; um campo isolado
destoaria do resto da loja.

### 4. O ganho era replicável em ~40 linhas

O que o `SearchField` entregava além do que já existia: ícone de lupa, botão
de limpar, rótulo associado, Escape para limpar e papéis ARIA. Tudo isso foi
implementado no stack atual, com os tokens do site e **zero dependência
nova** (ver `Header.jsx` / `MobileTopBar.jsx`).

## Quando reconsiderar

Se a decisão for adotar HeroUI **como design system do projeto**, migrando
componente a componente. Aí os 392 KB se diluem entre dezenas de componentes
e o ganho de acessibilidade pronta compensa. Como dependência para um
componente isolado, não compensa.

## O que ficou do episódio

**Mantido:** React 19.2.8.

A auditoria feita antes do upgrade encontrou o caminho limpo:

| Padrão removido/alterado na v19 | Ocorrências |
|---|---|
| `PropTypes` | 0 |
| `defaultProps` em componentes de função | 0 |
| String refs (`ref="nome"`) | 0 — os 7 achados eram `href="` |
| `ReactDOM.render` | 0 |
| Class components | 2, apenas error boundaries (continuam suportados) |

E todas as dependências aceitam a v19: `react-router-dom` (>=18),
`@phosphor-icons/react` (>=16.8), `react-icons` (*).

**Removido:** `@heroui/react`, `@heroui/styles`, `tailwindcss`,
`@tailwindcss/vite`, `typescript`, `@types/*`, `src/components/ui/`,
`tsconfig.json`, `src/vite-env.d.ts`, o alias `@` e o bloco Tailwind do
`index.css`.

## Detalhe técnico que vale guardar

Se algum dia o Tailwind entrar neste projeto, duas coisas são obrigatórias:

1. **Sem preflight.** O `@import "tailwindcss"` padrão traz um reset que zera
   margens, títulos, listas e bordas — ele destruiria as ~25 mil linhas de CSS
   existentes. Importar só `theme.css` e `utilities.css`.

2. **Dentro de `@layer`.** CSS sem camada tem prioridade sobre CSS em camada.
   Como todo o CSS do projeto é sem camada, ele continua vencendo os
   utilitários. Sem isso, utilitários como `.container` — nome que o projeto
   usa isolado em 6 lugares e define em `index.css` — sobrescreveriam os
   estilos atuais.
