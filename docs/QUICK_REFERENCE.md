# 🚀 Guia Rápido - Referência Rápida

## ⚡ Cheat Sheet

### Iniciar os Servidores

```bash
# Backend (terminal 1)
cd backend
npm start

# Frontend (terminal 2)
cd frontend
npm run dev
```

### URLs Principais
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api

---

## 🎨 CSS Variables Mais Usados

```css
/* Cores */
var(--primary-color)      /* #3f51b5 - Azul */
var(--primary-dark)       /* #3f51b5 mais escuro */
var(--primary-light)      /* #3f51b5 mais claro */
var(--text-primary)       /* #111827 - Preto */
var(--text-secondary)     /* #6b7280 - Cinza */
var(--bg-primary)         /* #ffffff - Branco */
var(--bg-secondary)       /* #f9fafb - Cinza claro */
var(--border-color)       /* #e5e7eb */
var(--success-color)      /* #4caf50 - Verde */
var(--error-color)        /* #f44336 - Vermelho */

/* Sombras */
var(--shadow-sm)          /* Sombra pequena */
var(--shadow-md)          /* Sombra média */
var(--shadow-lg)          /* Sombra grande */

/* Transições */
var(--transition-base)    /* 0.3s ease */
```

---

## 🧩 Componentes Principais

### FilterPanel
```jsx
import FilterPanel from '../components/FilterPanel';

<FilterPanel 
  onFiltersChange={handleFiltersChange}
  categories={categories}
/>
```

### ReviewList
```jsx
import ReviewList from '../components/ReviewList';

<ReviewList 
  productId={productId}
  reviews={reviews}
  onRefresh={fetchReviews}
/>
```

### ReviewForm
```jsx
import ReviewForm from '../components/ReviewForm';

<ReviewForm 
  isOpen={showForm}
  onClose={() => setShowForm(false)}
  onSubmitSuccess={fetchReviews}
/>
```

---

## 🔌 Endpoints da API

### Produtos
```
GET /api/products
  ?search=termo
  &categoryId=1
  &minPrice=100
  &maxPrice=500
  &minRating=4
  &sortBy=price-asc|price-desc|newest|rating|popular
  &page=1
  &limit=20
```

### Reviews
```
GET /api/reviews/product/:productId
  ?minRating=4
  &sortBy=newest|helpful|rating-high|rating-low
  &page=1
  &limit=10

POST /api/reviews
  { productId, rating, title, comment }

POST /api/reviews/:id/helpful
  { helpful: true|false }
```

---

## 📁 Estrutura de Pastas Importante

```
frontend/src/
├── components/          ← Componentes reutilizáveis
├── pages/              ← Páginas (têm rotas)
├── context/            ← Context API (Auth, Cart)
├── services/           ← API, utilitários
└── index.css           ← Variables e animações globais
```

---

## 🎯 Classes CSS Úteis

```html
<!-- Card moderno -->
<div class="modern-card">Conteúdo</div>

<!-- Grid responsivo -->
<div class="grid-modern grid-cols-3">Items</div>

<!-- Botão primário -->
<button class="btn-primary">Clique</button>

<!-- Animação de entrada -->
<div class="motion-rise">Aparece subindo</div>
<div class="motion-fade">Aparece com fade</div>

<!-- Alert -->
<div class="alert alert-success">Sucesso!</div>
<div class="alert alert-error">Erro!</div>

<!-- Spinner -->
<div class="spinner"></div>
```

---

## 🔐 Autenticação

### Token JWT
```javascript
// Salvo em localStorage como 'token'
localStorage.getItem('token')

// Enviado automaticamente no header
// Authorization: Bearer <token>
```

### Usar useAuth Hook
```jsx
import { useAuth } from '../context/AuthContext';

const { user, token, login, logout } = useAuth();
```

---

## 🐛 Debug Rápido

### Console do Browser (F12)
```javascript
// Verificar token
console.log(localStorage.getItem('token'));

// Testar chamada de API
fetch('http://localhost:5000/api/products?limit=5')
  .then(r => r.json())
  .then(d => console.log(d));
```

### Network Tab (F12)
- Verificar status HTTP
- Confirmar headers (Authorization)
- Validar request/response body

### Backend Logs
```bash
cd backend && node src/server.js
# Procurar por erros na saída
```

---

## 🎬 Animações Úteis

```css
/* Entrada */
.animate-slide-up { animation: slide-up 0.5s ease-out; }
.animate-scale-up { animation: scale-up 0.4s ease-out; }
.animate-fade { animation: fade-in 0.3s ease-out; }

/* Contínuas */
.animate-pulse { animation: pulse 2s ease-in-out infinite; }
.animate-bounce { animation: bounce 1s ease-in-out infinite; }

/* Com delay */
<div class="animate-slide-up" style="--delay: 0.1s">Item 1</div>
<div class="animate-slide-up" style="--delay: 0.2s">Item 2</div>
```

---

## 📊 Padrão de Resposta da API

### Produtos com Filtros
```json
{
  "total": 45,
  "pages": 3,
  "currentPage": 1,
  "limit": 20,
  "sortBy": "price-asc",
  "data": [
    {
      "id": 1,
      "name": "Produto",
      "price": 29.90,
      "averageRating": 4.5,
      "reviewCount": 12
    }
  ]
}
```

### Reviews
```json
{
  "data": [
    {
      "id": 1,
      "rating": 5,
      "title": "Ótimo!",
      "comment": "Lorem ipsum",
      "helpful": 15,
      "unhelpful": 2,
      "user": { "id": 3, "name": "João" }
    }
  ],
  "total": 8,
  "averageRating": 4.6,
  "ratingStats": {
    "5": 6, "4": 1, "3": 0, "2": 0, "1": 0
  }
}
```

---

## 🔍 Troubleshooting Rápido

| Problema | Solução |
|----------|---------|
| 404 Not Found | Verificar URL e porta do servidor |
| 401 Unauthorized | Fazer login, verificar token JWT |
| 500 Internal Error | Checar logs do backend |
| CSS não carrega | Verificar import do arquivo .css |
| Componente não renderiza | Verificar console do navegador |
| Filtros não funcionam | Verificar Network tab (request/response) |

---

## 📝 Checklist de Desenvolvimento

- [ ] Rodando backend em http://localhost:5000
- [ ] Rodando frontend em http://localhost:3000
- [ ] Console sem erros (F12 → Console)
- [ ] API respondendo (F12 → Network)
- [ ] Responsivo no mobile (Ctrl+Shift+M)
- [ ] Estilização consiste (using var() correntemente)
- [ ] Acessibilidade (navegável com Tab)

---

## 🎓 Documentação Completa

Para informações detalhadas, consulte:
- **Components**: Veja `COMPONENTS.md`
- **Design System**: Veja `DESIGN_SYSTEM.md`
- **Level 1 Features**: Veja `LEVEL1_IMPLEMENTATION.md`
- **README Principal**: Veja `README.md`

---

## 💡 Dicas Importantes

✅ Sempre use CSS variables para cores
✅ Teste responsividade enquanto desenvolve
✅ Verifique console frequentemente
✅ Commit frequentemente no Git
✅ Documente mudanças significativas
✅ Reaproveite componentes existentes
✅ Siga estrutura de pastas

---

**Última atualização**: Abril 2026
