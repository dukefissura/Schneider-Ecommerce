# ⚡ Guia de Otimizações - Recommendations

## 1. Database Optimizations

### Índices Recomendados
```sql
-- Products
CREATE INDEX idx_products_categoryId ON products(categoryId);
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_products_price ON products(price);

-- Reviews
CREATE INDEX idx_reviews_productId ON reviews(productId);
CREATE INDEX idx_reviews_userId ON reviews(userId);
CREATE INDEX idx_reviews_rating ON reviews(rating);

-- Orders
CREATE INDEX idx_orders_userId ON orders(userId);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_createdAt ON orders(createdAt);

-- OrderItems
CREATE INDEX idx_orderItems_orderId ON order_items(orderId);
CREATE INDEX idx_orderItems_productId ON order_items(productId);

-- Favorites
CREATE INDEX idx_favorites_productId ON favorites(productId);
CREATE INDEX idx_favorites_userId ON favorites(userId);

-- ProductImages
CREATE INDEX idx_productImages_productId ON product_images(productId);
CREATE INDEX idx_productImages_displayOrder ON product_images(displayOrder);
```

**Impacto:** Reduz tempo de query em ~50%

---

## 2. API Response Optimization

### Adicionar Caching com Redis (Opcional)
```javascript
// Exemplo: Cache GET /products por 5 minutos
const redisClient = require('redis').createClient();

app.get('/products', async (req, res) => {
  const cacheKey = `products:${JSON.stringify(req.query)}`;
  
  // Tentar buscar do cache
  const cached = await redisClient.get(cacheKey);
  if (cached) {
    return res.json(JSON.parse(cached));
  }
  
  // Se não tiver cache, buscar do BD
  const products = await Product.findAll(...);
  
  // Guardar em cache por 5 minutos
  await redisClient.setex(cacheKey, 300, JSON.stringify(products));
  
  res.json(products);
});
```

**Impacto:** 10x mais rápido para buscas repetidas

---

## 3. Frontend Bundle Optimization

### Verificar Tamanho do Bundle
```bash
cd frontend
npm run build
# Vai gerar relatório de tamanho em dist/
```

### Code Splitting Recomendado
```javascript
// React Router com lazy loading
const Products = lazy(() => import('./pages/Products'));
const Cart = lazy(() => import('./pages/Cart'));
const Admin = lazy(() => import('./pages/Admin'));

// Suspense fallback
<Suspense fallback={<Loading />}>
  <Routes>
    <Route path="/products" element={<Products />} />
  </Routes>
</Suspense>
```

**Impacto:** Reduz bundle inicial em ~40%

---

## 4. Image Optimization

### Setup para WebP + Fallback
```javascript
// ProductGallery.jsx
const getImageUrl = (url) => {
  const webpUrl = url.replace(/\.(jpg|jpeg|png)$/, '.webp');
  return (
    <picture>
      <source srcSet={webpUrl} type="image/webp" />
      <img src={url} alt="Product" />
    </picture>
  );
};
```

**Impacto:** 25% redução em tamanho de imagem

---

## 5. Email Service Optimization

### Fila de Emails (com Bull)
```bash
npm install bull redis
```

```javascript
// Implementar queue para emails
const Queue = require('bull');
const emailQueue = new Queue('emails', {
  redis: { host: 'localhost', port: 6379 }
});

// Enfileirar email
emailQueue.add({ email, type: 'welcome' });

// Processar fila
emailQueue.process(async (job) => {
  await EmailService.sendWelcomeEmail(job.data);
});
```

**Impacto:** Emails não bloqueiam API response

---

## 6. Query Optimization

### Eager Loading
```javascript
// ANTES (N+1 problem)
const orders = await Order.findAll();
const orderItems = await Promise.all(
  orders.map(o => OrderItem.findAll({ where: { orderId: o.id } }))
);

// DEPOIS (Eager loading)
const orders = await Order.findAll({
  include: [{ 
    model: OrderItem, 
    include: [{ model: Product }] 
  }]
});
```

**Impacto:** 5x mais rápido com múltiplos orders

---

## 7. Authentication Optimization

### JWT Token Refresh
```javascript
// Adicionar refresh tokens
const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { id: user.id },
    JWT_SECRET,
    { expiresIn: '15m' }  // Curta duração
  );
  
  const refreshToken = jwt.sign(
    { id: user.id },
    REFRESH_SECRET,
    { expiresIn: '7d' }  // Longa duração
  );
  
  return { accessToken, refreshToken };
};
```

**Impacto:** Segurança melhorada, tokens mais seguros

---

## 8. Error Handling Improvements

### Centralized Error Handler
```javascript
// middleware/errorHandler.js
app.use((err, req, res, next) => {
  logger.error(err);
  
  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production'
    ? 'Internal Server Error'
    : err.message;
  
  res.status(statusCode).json({ message });
});
```

**Impacto:** Melhor logging e debugging

---

## 9. Rate Limiting

### Prevenir Brute Force
```bash
npm install express-rate-limit
```

```javascript
const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // 5 tentativas
  message: 'Muitas tentativas de login'
});

app.post('/login', loginLimiter, UserController.login);
```

**Impacto:** Proteção contra brute force attacks

---

## 10. Logging & Monitoring

### Setup Winston Logger
```bash
npm install winston
```

```javascript
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

// Usar no código
logger.info('Order created', { orderId: 123 });
logger.error('Payment failed', { error: err.message });
```

**Impacto:** Melhor debugging em produção

---

## Implementação Priorities

### 🔴 Crítico (Implementar ASAP)
1. Índices no banco de dados
2. Rate limiting
3. Melhor error handling

### 🟡 Importante (Próximas 2 semanas)
1. Email queue (Bull)
2. JWT refresh tokens
3. Logging (Winston)

### 🟢 Opcional (Depois)
1. Redis caching
2. Code splitting
3. Image optimization

---

## Expected Performance Gains

| Otimização | Before | After | Gain |
|-----------|--------|-------|------|
| Database Queries | 500ms | 250ms | 50% ⬇️ |
| List Products | 50ms | 5ms | 90% ⬇️ |
| Auth with Tokens | 300ms | 100ms | 66% ⬇️ |
| Email Sending | 5s (blocks) | 100ms | 98% ⬇️ |
| Frontend Bundle | 250KB | 150KB | 40% ⬇️ |
| Image Loading | 100KB/img | 75KB (WebP) | 25% ⬇️ |

---

## Testing Recommendations

```bash
# Load testing
npm install -g loadtest
loadtest -c 100 -n 1000 http://localhost:5000/api/products

# Bundle analysis
npm install -D webpack-bundle-analyzer

# Monitor performance
npm install -D lighthouse
```

---

**Total Estimated Improvement:** 70% faster + more secure + better UX 🚀
