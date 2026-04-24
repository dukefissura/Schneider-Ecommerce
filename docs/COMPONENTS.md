# 🧩 Componentes React - Documentação

## FilterPanel Component

### Localização
`frontend/src/components/FilterPanel.jsx`

### Descrição
Painel de filtros lateral para a página de produtos. Permite buscar, filtrar por preço, categoria, rating e ordenar produtos.

### Props
```javascript
FilterPanel.propTypes = {
  onFiltersChange: PropTypes.func.isRequired,  // Callback quando filtros mudam
  categories: PropTypes.array                   // Lista de categorias disponíveis
}
```

### Uso
```jsx
import FilterPanel from '../components/FilterPanel';

function ProductsPage() {
  const [filters, setFilters] = useState({});
  
  return (
    <FilterPanel 
      onFiltersChange={setFilters}
      categories={categories}
    />
  );
}
```

### Estados Iniciados
```javascript
{
  search: '',           // String de busca
  categoryId: '',       // ID da categoria
  minPrice: '',         // Preço mínimo
  maxPrice: '',         // Preço máximo
  minRating: '',        // Rating mínimo
  sortBy: 'newest'      // Ordenação
}
```

### Funcionalidades
- Search input com placeholder
- Dropdown de categorias
- Inputs de preço (min/max)
- Dropdown de rating (1-5 estrelas)
- Dropdown de ordenação com 5 opções
- Botão Apply para aplicar filtros
- Botão Reset para limpar filtros

### Estilização
- CSS: `FilterPanel.css`
- Classes: `.filter-panel`, `.filter-group`, `.btn-apply`, etc
- Sticky na tela desktop
- Responsivo para mobile

---

## ReviewList Component

### Localização
`frontend/src/components/ReviewList.jsx`

### Descrição
Exibe lista de avaliações de um produto com filtros de rating e ordenação.

### Props
```javascript
ReviewList.propTypes = {
  productId: PropTypes.number.isRequired,      // ID do produto
  reviews: PropTypes.array,                    // Array de reviews
  onRefresh: PropTypes.func,                   // Callback para atualizar reviews
  sortBy: PropTypes.string                     // Ordenação padrão
}
```

### Uso
```jsx
import ReviewList from '../components/ReviewList';

function ProductDetail({ productId }) {
  const [reviews, setReviews] = useState([]);
  
  return (
    <ReviewList 
      productId={productId}
      reviews={reviews}
      onRefresh={() => fetchReviews()}
    />
  );
}
```

### Funcionalidades
- Exibe reviews com estrelas
- Filtro por rating (1-5 stars)
- Ordenação: Mais Recente, Mais Útil, Maior Avaliação, Menor Avaliação
- Botões Útil/Não Útil com contadores
- Badge de "Compra Verificada"
- Percentual de utilidade
- Informações do autor e data

### Estrutura da Review
```javascript
{
  id: number,
  productId: number,
  userId: number,
  rating: number (1-5),
  title: string,
  comment: string,
  helpful: number,
  unhelpful: number,
  verified: boolean,
  user: {
    id: number,
    name: string
  },
  createdAt: string (ISO date)
}
```

### Estilização
- CSS: `ReviewList.css`
- Animações: slideUp, fadeIn
- Cards com hover effect
- Responsivo para todos os tamanhos

---

## ReviewForm Component

### Localização
`frontend/src/components/ReviewForm.jsx`

### Descrição
Modal popup para criar novas avaliações de produtos. Requer autenticação.

### Props
```javascript
ReviewForm.propTypes = {
  onSubmitSuccess: PropTypes.func,   // Callback após sucesso
  isOpen: PropTypes.bool,             // Se modal está aberto
  onClose: PropTypes.func             // Callback para fechar
}
```

### Uso
```jsx
import ReviewForm from '../components/ReviewForm';

function ProductDetail({ productId }) {
  const [showForm, setShowForm] = useState(false);
  
  return (
    <>
      <button onClick={() => setShowForm(true)}>
        Deixe uma Avaliação
      </button>
      
      <ReviewForm 
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        onSubmitSuccess={() => fetchReviews()}
      />
    </>
  );
}
```

### Funcionalidades
- Seletor de estrela interativo (hover feedback)
- Campo de título da avaliação
- Textarea para comentário
- Validação de campos obrigatórios
- Estado de carregamento (Loading)
- Mensagem de sucesso com animação
- Tratamento de erros
- Modal overlay com fechar

### Dados Enviados
```javascript
{
  productId: number,
  rating: number (1-5),
  title: string,
  comment: string
}
```

### Estilização
- CSS: `ReviewForm.css`
- Modal com overlay escuro
- Animações: fadeIn, slideUp, bounce
- Responsivo (full width em mobile)
- Styled buttons com estados (hover, disabled)

---

## ProductDetail Component

### Localização
`frontend/src/pages/ProductDetail.jsx`

### Descrição
Página completa de detalhes do produto com imagem, preço, reviews e opção de adicionar ao carrinho.

### Props
```javascript
// Obtém ID do produto via React Router
const { id } = useParams();
```

### Uso
```jsx
import ProductDetail from './pages/ProductDetail';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

function App() {
  return (
    <Routes>
      <Route path="/products/:id" element={<ProductDetail />} />
    </Routes>
  );
}
```

### Estados Gerenciados
```javascript
const [product, setProduct] = useState(null);        // Dados do produto
const [reviews, setReviews] = useState([]);          // Reviews do produto
const [reviewStats, setReviewStats] = useState(null); // Estatísticas de ratings
const [loading, setLoading] = useState(true);        // Loading do produto
const [reviewsLoading, setReviewsLoading] = useState(true); // Loading dos reviews
const [quantity, setQuantity] = useState(1);         // Quantidade selecionada
const [showReviewForm, setShowReviewForm] = useState(false); // Modal de review
const [cartFeedback, setCartFeedback] = useState(''); // Mensagem de feedback
```

### Funcionalidades
- Exibição de imagem do produto
- Rating com número de avaliações
- Preço com desconto
- Seletor de quantidade com +/- buttons
- Botão "Adicionar ao Carrinho"
- Indicadores de confiança
- Seção de reviews integrada
- Modal para deixar avaliação
- Breadcrumb de voltar
- Responsive design

### Estrutura do Produto
```javascript
{
  id: number,
  name: string,
  price: number,
  description: string,
  image: string (URL),
  sku: string,
  stock: number,
  Category: {
    id: number,
    name: string
  }
}
```

### API Calls
```javascript
GET /products/:id
GET /reviews/product/:id
GET /reviews/product/:id/stats
```

### Estilização
- CSS: `ProductDetail.css`
- Layout grid responsivo
- Imagem sticky no desktop
- Animações de entrada
- Cores e tipografia do design system

---

## Estrutura de Pastas

```
frontend/src/components/
├── FilterPanel.jsx
├── FilterPanel.css
├── ReviewList.jsx
├── ReviewList.css
├── ReviewForm.jsx
├── ReviewForm.css
├── Header.jsx
├── Header.css
├── Footer.jsx
└── Footer.css

frontend/src/pages/
├── Home.jsx
├── Home.css
├── Products.jsx
├── Products.css
├── ProductDetail.jsx
├── ProductDetail.css
├── Cart.jsx
├── Cart.css
├── Checkout.jsx
├── Checkout.css
└── ... (outras páginas)
```

---

## Padrões de Código Utilizados

### 1. Custom Hooks (quando necessário)
```javascript
const { user } = useAuth();
const { addToCart } = useCart();
```

### 2. State Management
```javascript
const [state, setState] = useState(initialValue);
```

### 3. Effects (Data Fetching)
```javascript
useEffect(() => {
  fetchData();
}, [dependencies]);
```

### 4. Async/Await para API Calls
```javascript
const fetchData = async () => {
  try {
    const response = await api.get('/endpoint');
    setState(response.data);
  } catch (error) {
    console.error(error);
  }
};
```

---

## Integração com API

Todos os componentes usam a instância `api` configurada em:
`frontend/src/services/api.js`

### Endpoints Utilizados

#### FilterPanel + Products
- `GET /api/products` - com query params

#### ReviewList
- `GET /api/reviews/product/:id` - com filtros
- `POST /api/reviews/:id/helpful` - marcar como útil

#### ReviewForm
- `POST /api/reviews` - criar nova review

#### ProductDetail
- `GET /api/products/:id` - detalhes do produto
- `GET /api/reviews/product/:id` - reviews
- `GET /api/reviews/product/:id/stats` - estatísticas

---

## Acessibilidade

Todos os componentes implementam:
- ✅ Atributos `aria-label` em botões
- ✅ `id` e `htmlFor` em labels/inputs
- ✅ Focus states visíveis
- ✅ Semântica HTML correta
- ✅ Suporte a navegação por teclado
- ✅ Contraste de cores adequado

---

## Performance

- Lazy loading de imagens
- Memoization onde apropriado
- Debouncing de inputs
- Paginação de reviews
- CSS otimizado (variáveis reutilizadas)

