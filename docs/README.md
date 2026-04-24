# 📚 Documentação do E-Commerce Schneider

Bem-vindo à documentação completa do projeto e-commerce Schneider! Este diretório contém guias detalhados sobre a arquitetura, componentes e implementações do sistema.

## 📖 Índice de Documentos

### 1. **[LEVEL1_IMPLEMENTATION.md](./LEVEL1_IMPLEMENTATION.md)**
Documentação completa do Level 1 da plataforma.

**Conteúdo:**
- ✅ Sistema de Filtros & Busca Avançada
- ✅ Sistema de Reviews Melhorado
- ✅ Componentes React criados (FilterPanel, ReviewList, ReviewForm, ProductDetail)
- 📊 Estrutura de APIs implementadas
- 🚀 Instruções de uso para clientes e desenvolvedores
- ✅ Checklist de testes
- 🔧 Detalhes técnicos e exemplos de API

**Use este documento quando:**
- Precisa entender o sistema de filtros e busca
- Quer saber como usar as reviews
- Precisa de exemplos de chamadas de API

---

### 2. **[DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)**
Guia completo do sistema de design visual.

**Conteúdo:**
- 🎨 Paleta de cores oficial
- ✨ 15+ animações implementadas
- 📱 Responsividade (mobile, tablet, desktop)
- 🧩 Componentes CSS reutilizáveis
- 💡 Como usar CSS variables
- 🎯 Padrões de design aplicados
- 📊 Estatísticas do redesign (60+ variables, 40+ componentes)

**Use este documento quando:**
- Vai criar novos componentes visuais
- Precisa de cores e animações
- Quer seguir o padrão de design estabelecido
- Necessita de breakpoints responsivos

---

### 3. **[COMPONENTS.md](./COMPONENTS.md)**
Documentação técnica dos componentes React.

**Conteúdo:**
- 🧩 Documentação de cada componente:
  - FilterPanel
  - ReviewList
  - ReviewForm
  - ProductDetail
- 📝 Props, estados, e funcionalidades
- 💻 Exemplos de código
- 🔌 Chamadas de API utilizadas
- 🎨 Classes CSS e estilização
- ♿ Padrões de acessibilidade
- ⚡ Otimizações de performance

**Use este documento quando:**
- Precisa integrar ou estender um componente
- Quer entender a lógica interna
- Vai modificar um componente existente
- Precisa saber quais props passar

---

## 🚀 Início Rápido

### Para Desenvolvedores Frontend

1. Leia [COMPONENTS.md](./COMPONENTS.md) para entender os componentes
2. Consulte [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) para estilização
3. Use [LEVEL1_IMPLEMENTATION.md](./LEVEL1_IMPLEMENTATION.md) como referência de funcionalidades

### Para Desenvolvedores Backend

1. Leia [LEVEL1_IMPLEMENTATION.md](./LEVEL1_IMPLEMENTATION.md) - seção "Backend API"
2. Entenda a estrutura de requisições e respostas
3. Implemente novas features seguindo o mesmo padrão

### Para Product Managers

1. Leia [LEVEL1_IMPLEMENTATION.md](./LEVEL1_IMPLEMENTATION.md) - seção "How to Use"
2. Consulte [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) para entender capacidades visuais
3. Use como base para roadmap de próximas features

---

## 📋 Estrutura do Projeto

```
ecommerce-scheneider/
├── docs/                          ← Você está aqui
│   ├── README.md                 ← Este arquivo
│   ├── LEVEL1_IMPLEMENTATION.md  ← Sistema de filtros & reviews
│   ├── DESIGN_SYSTEM.md          ← Paleta de cores, animações
│   └── COMPONENTS.md             ← Componentes React
│
├── backend/
│   ├── src/
│   │   ├── controllers/          ← Lógica de negócio
│   │   │   ├── ProductController.js
│   │   │   ├── ReviewController.js
│   │   │   └── ...
│   │   ├── models/               ← Modelos Sequelize
│   │   ├── routes/               ← Endpoints da API
│   │   └── server.js             ← Entrada principal
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/           ← Componentes React reutilizáveis
│   │   │   ├── FilterPanel.jsx
│   │   │   ├── ReviewList.jsx
│   │   │   ├── ReviewForm.jsx
│   │   │   └── ...
│   │   ├── pages/                ← Páginas (rotas)
│   │   │   ├── Home.jsx
│   │   │   ├── Products.jsx
│   │   │   ├── ProductDetail.jsx
│   │   │   └── ...
│   │   ├── index.css             ← Design tokens, animações
│   │   └── main.jsx              ← Entrada principal
│   └── package.json
│
└── README.md                       ← Documentação geral do projeto
```

---

## 🔑 Conceitos-Chave

### Sistema de Filtros
- **Entrada**: Filtros (preço, categoria, rating, busca)
- **Processamento**: Backend filtra no banco de dados
- **Saída**: Lista paginada de produtos com averageRating

### Sistema de Reviews
- **Criação**: Usuários autenticados deixam reviews
- **Visualização**: Reviews listadas com filtros e ordenação
- **Engajamento**: Votos em "útil" ou "não útil"
- **Agregação**: Cálculo de rating médio por produto

### Design System
- **CSS Variables**: Cores, sombras, transições centralizadas
- **Animações**: 15+ animações reutilizáveis
- **Responsividade**: Grid system mobile-first
- **Componentes**: Classes CSS para padrões comuns

---

## 🔌 APIs Principais

### Produtos com Filtros
```
GET /api/products?minPrice=100&maxPrice=500&sortBy=price-asc&page=1&limit=20
```

### Reviews de um Produto
```
GET /api/reviews/product/1?minRating=4&sortBy=helpful&page=1&limit=10
```

### Criar Review
```
POST /api/reviews
Body: { productId, rating, title, comment }
```

Veja mais em **LEVEL1_IMPLEMENTATION.md**

---

## 🎯 Próximas Features (Level 2+)

- [ ] **Galeria de Imagens**: Múltiplas imagens por produto
- [ ] **Sistema de Email**: Confirmações e notificações
- [ ] **Wishlist/Favoritos**: Salvar produtos favoritos
- [ ] **Recomendações**: Sistema de sugestões baseado em histórico
- [ ] **Admin Dashboard**: Gerenciamento de produtos e pedidos
- [ ] **Dark Mode**: Suporte a tema escuro

---

## 🔧 Tecnologias Utilizadas

### Backend
- **Node.js** + **Express** - Servidor web
- **Sequelize** - ORM para MySQL
- **JWT** - Autenticação
- **MySQL** - Banco de dados (ecommerce_ferragem)

### Frontend
- **React 18** - Framework UI
- **Vite** - Build tool
- **React Router v6** - Navegação
- **Axios** - HTTP client
- **CSS3** - Estilização (custom properties, animations)

### Database
- **MySQL** - Relational database
- Modelos: User, Product, Review, Order, Category, etc.

---

## 📞 Suporte & Troubleshooting

### Problemas Comuns

**Filtros não funcionam**
- Verificar se backend está rodando (`npm start` na pasta backend)
- Conferir console do navegador (F12 → Console)
- Validar query params em Network tab

**Reviews não aparecem**
- Verificar chamada GET `/api/reviews/product/:id`
- Confirmar token JWT se necessário
- Checar associações do modelo Review no banco

**Estilo quebrado**
- Verificar imports de CSS em componentes
- Confirmar CSS variables em `index.css`
- Recarregar página (Ctrl+Shift+R para hard refresh)

**Performance lenta**
- Verificar limite de produtos retornados (padrão: 20)
- Usar paginação adequada
- Otimizar imagens (considerar WebP)

---

## 📝 Padrões de Código

### Nomenclatura
- **Componentes**: PascalCase (`FilterPanel.jsx`)
- **Props**: camelCase (`onFiltersChange`)
- **CSS classes**: kebab-case (`.filter-panel`)
- **Variáveis**: camelCase (`productId`)

### Estrutura de Componentes
```jsx
// 1. Imports
import React, { useState, useEffect } from 'react';
import './Component.css';

// 2. Component
export default function Component({ prop1, prop2 }) {
  // 3. State
  const [state, setState] = useState(initial);

  // 4. Effects
  useEffect(() => {
    // lógica
  }, [dependencies]);

  // 5. Métodos
  const handleEvent = () => {};

  // 6. Render
  return <div>...</div>;
}
```

### Estilização
```css
/* 1. Variáveis do design system */
.component {
  background: var(--bg-primary);
  color: var(--text-primary);
  
  /* 2. Transições */
  transition: all var(--transition-base) ease;
}

/* 3. Estados */
.component:hover {
  background: var(--bg-secondary);
}

/* 4. Responsividade */
@media (max-width: 768px) {
  .component {
    padding: 16px;
  }
}
```

---

## 🎓 Recursos de Aprendizado

- **React**: https://react.dev
- **Sequelize**: https://sequelize.org
- **Express.js**: https://expressjs.com
- **CSS Custom Properties**: https://developer.mozilla.org/en-US/docs/Web/CSS/--*
- **CSS Animations**: https://developer.mozilla.org/en-US/docs/Web/CSS/animation

---

## 📄 Licença

Este projeto é propriedade da Schneider e está protegido por direitos autorais.

---

## 🤝 Contribuindo

Ao adicionar novas features:

1. ✅ Siga os padrões de código documentados
2. ✅ Use CSS variables do design system
3. ✅ Implemente responsividade mobile-first
4. ✅ Adicione documentação nas docs
5. ✅ Teste em mobile, tablet e desktop
6. ✅ Verifique acessibilidade (WCAG)

---

**Última atualização**: Abril 2026 | **Versão**: 1.0.0 - Level 1 Complete
