require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const fsPromises = require('fs').promises;
const logger = require('./utils/logger');

// Set default environment
process.env.NODE_ENV = process.env.NODE_ENV || 'development';

// Railway exposes MySQL vars as MYSQL*; map them to DB_* when DB_* is missing.
const railwayDbVarMap = {
  DB_HOST: 'MYSQLHOST',
  DB_PORT: 'MYSQLPORT',
  DB_USER: 'MYSQLUSER',
  DB_PASSWORD: 'MYSQLPASSWORD',
  DB_NAME: 'MYSQLDATABASE',
};

Object.entries(railwayDbVarMap).forEach(([dbVar, railwayVar]) => {
  if (!process.env[dbVar] && process.env[railwayVar]) {
    process.env[dbVar] = process.env[railwayVar];
  }
});

const { sequelize } = require('./models');

// Validate required environment variables
const requiredEnvVars = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'JWT_SECRET'];
const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  logger.error('❌ Missing required environment variables:', missingEnvVars.join(', '));
  process.exit(1);
}

// Recusa subir com um JWT_SECRET fraco ou com o placeholder do .env.example.
// O placeholder e publico (esta versionado no repositorio) — usa-lo permite
// que qualquer pessoa forje um token com role admin.
const PLACEHOLDER_SECRET = /^(your|troque|change|changeme|secret|test|example|placeholder)/i;
const jwtSecret = process.env.JWT_SECRET;

if (jwtSecret.length < 32 || PLACEHOLDER_SECRET.test(jwtSecret)) {
  const reason = jwtSecret.length < 32
    ? `tem apenas ${jwtSecret.length} caracteres (mínimo 32)`
    : 'é um valor placeholder';
  const hint = 'Gere um com: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'base64url\'))"';

  if (process.env.NODE_ENV === 'production') {
    logger.error(`❌ JWT_SECRET inseguro: ${reason}. Abortando.`);
    logger.error(`   ${hint}`);
    process.exit(1);
  }
  logger.warn(`⚠️  JWT_SECRET inseguro: ${reason}. O servidor NÃO subirá em produção assim.`);
  logger.warn(`   ${hint}`);
}

// Warn if optional variables are missing
if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
  logger.warn('⚠️  MERCADOPAGO_ACCESS_TOKEN not set - Mercado Pago payments will not work');
}

// Import routes
const userRoutes = require('./routes/userRoutes');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const productImageRoutes = require('./routes/productImageRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const reportRoutes = require('./routes/reportRoutes');
const adminRoutes = require('./routes/adminRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const addressRoutes = require('./routes/addressRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const favoriteRoutes = require('./routes/favoriteRoutes');
const couponRoutes = require('./routes/couponRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const emailRoutes = require('./routes/emailRoutes');
const whatsappRoutes = require('./routes/whatsappRoutes');
const shippingRoutes = require('./routes/shippingRoutes');
const storeSettingRoutes = require('./routes/storeSettingRoutes');
const bannerRoutes = require('./routes/bannerRoutes');
const activityLogRoutes = require('./routes/activityLogRoutes');
const stockRoutes = require('./routes/stockRoutes');
const cartRoutes = require('./routes/cartRoutes');

// Middleware imports
// CSRF protection: Using SameSite cookies + JWT token headers
// This provides strong protection without requiring token rotation middleware
// Frontend sends JWT in Authorization header for all state-changing requests

const { apiLimiter } = require('./middleware/rateLimiter');

const { criarPortaoSemBanco, esperarBanco } = require('./middleware/semBanco');

// Modo sem banco, ligado de propósito: sobe sem MySQL e mostra a página de
// manutenção até ele voltar. Só por variável: sem ela, banco fora derruba a
// subida e o deploy falha no healthcheck, o que protege contra colocar no ar
// uma versão com o banco mal configurado.
const modoSemBanco = process.env.MODO_SEM_BANCO === 'true';
let bancoPronto = !modoSemBanco;

// Modo manutenção: o site inteiro mostra a página de manutenção enquanto a
// variável estiver ligada, mesmo com o banco no ar. Para sair, desligue a
// variável no Railway (o redeploy é automático).
const modoManutencao = process.env.MODO_MANUTENCAO === 'true';
// Na manutenção o banco funciona, então o aviso de pagamento do Mercado Pago
// segue entrando: com 503 ele seria repetido, mas só por algumas horas, e uma
// manutenção longa deixaria pedido pago como pendente.
const WEBHOOK_PAGAMENTO = /^\/api\/payments\/webhook\/?$/i;

const app = express();
// Corrige erro de X-Forwarded-For/express-rate-limit em ambiente com proxy (Railway, Vercel, etc)
app.set('trust proxy', 1);
// Primeiro da cadeia: todo log da requisição sai com o mesmo id.
app.use(require('./middleware/requestId'));
const packageJson = require('../package.json');
const appVersion = packageJson.version || 'unknown';
const appCommit = process.env.RAILWAY_GIT_COMMIT_SHA || process.env.RAILWAY_GIT_COMMIT_ID || process.env.GITHUB_SHA || 'local';

// Middleware
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'http://localhost:3000',
  'https://ferragemschneider.com.br',
  'https://www.ferragemschneider.com.br',
].filter(Boolean);

const normalizeOrigin = (originValue) => {
  try {
    const parsed = new URL(originValue);
    return `${parsed.protocol}//${parsed.host}`;
  } catch (_) {
    return null;
  }
};

const allowedOriginSet = new Set(allowedOrigins.map(normalizeOrigin).filter(Boolean));

const corsOptions = {
  origin: function(origin, callback) {
    // Permite requests sem origin (mobile apps, Postman) ou origins explicitamente permitidas.
    if (!origin) {
      callback(null, true);
      return;
    }

    const normalizedOrigin = normalizeOrigin(origin);
    if (!normalizedOrigin) {
      callback(new Error('Not allowed by CORS'));
      return;
    }

    const parsedOrigin = new URL(normalizedOrigin);
    // Requer opt-in explicito (nao infere de NODE_ENV, que tem fallback
    // ambiguo para 'development' quando a variavel nao e definida no
    // Railway — depender disso permitiria qualquer subdominio publico
    // *.railway.app/*.up.railway.app como origem CORS com credentials:true
    // em producao, caso a env var seja esquecida).
    const isRailwayPreview =
      process.env.ALLOW_RAILWAY_PREVIEW_ORIGINS === 'true' && (
        /\.railway\.app$/i.test(parsedOrigin.hostname) ||
        /\.up\.railway\.app$/i.test(parsedOrigin.hostname)
      );

    const isAllowed = allowedOriginSet.has(normalizedOrigin) || isRailwayPreview;
    if (isAllowed) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
};

// Gzip/brotli para JSON, HTML e os assets do build. Antes da API e dos
// arquivos estáticos: tudo saía cru (a listagem de produtos tem dezenas de kB
// de JSON repetitivo, que comprime ~10x).
app.use(require('compression')());

// CORS é necessário apenas para a API (assets estáticos não devem passar por CORS).
app.use('/api', cors(corsOptions));

// O upload de imagem recebe data URIs base64 (uma imagem de 5MB vira ~6.7MB
// de texto). O parser maior precisa ser montado ANTES do global: o primeiro
// express.json() da cadeia consome o corpo, e um limite declarado depois
// (na rota) nunca chega a ser aplicado.
app.use('/api/upload', express.json({ limit: '10mb' }));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Security headers to prevent CSRF and other attacks
app.use((req, res, next) => {
  res.setHeader('X-App-Version', appVersion);
  res.setHeader('X-App-Commit', appCommit);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  // 0, nao 1: o filtro XSS legado do IE/Edge foi descontinuado e o modo
  // de bloqueio ja foi vetor de vulnerabilidade. A protecao real vem da CSP.
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  // Nao vazar caminho completo (que pode conter IDs de pedido) para terceiros.
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  // Desliga APIs de dispositivo que a loja nao usa.
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=(), payment=(), usb=()');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      // Sem 'unsafe-inline': o Vite gera bundles com hash e o index.html nao
      // tem script inline. Manter a diretiva anularia a CSP como defesa
      // contra XSS, que e justamente o cenario que ela deveria conter.
      // static.cloudflareinsights.com: beacon do Cloudflare Web Analytics, que
      // a Cloudflare injeta no HTML (configuração automática). Os dados vão
      // para /cdn-cgi/rum no próprio domínio. Está nas Políticas de
      // Privacidade e de Cookies — tirar daqui ou trocar a ferramenta muda
      // o texto delas.
      "script-src 'self' https://static.cloudflareinsights.com",
      // style-src mantem 'unsafe-inline': React aplica estilos inline via
      // prop `style` em varios componentes.
      // Fontes servidas pelo próprio site (ver frontend/src/index.css).
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self' data:",
      // https: generico e proposital: o admin pode cadastrar produto/banner
      // com URL de imagem de qualquer host. Restringir a res.cloudinary.com
      // quebraria essas imagens, e img-src nao executa codigo — o ganho de
      // seguranca nao compensa o risco.
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https: wss:",
      // Service worker e manifest do PWA (frontend/public/sw.js), so da origem.
      "worker-src 'self'",
      "manifest-src 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ')
  );
  next();
});

// Serve uploaded product images
const imageStaticOptions = {
  fallthrough: false,
  maxAge: '30d',
  etag: true,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
  },
};

app.use('/images/products', express.static(path.join(__dirname, '../public/products'), imageStaticOptions));
// Serve images uploaded via UploadController (saved in public/images/)
app.use('/images', express.static(path.join(__dirname, '../public/images'), { ...imageStaticOptions, fallthrough: true }));
app.use('/images', express.static(path.join(__dirname, '../public'), imageStaticOptions));

// Serve o build do frontend (dist/) se existir; caso contrário usa public local
const distPath = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(distPath)) {
  // Assets com hash no nome: cache longo (imutáveis)
  app.use('/assets', express.static(path.join(distPath, 'assets'), {
    maxAge: '1y',
    immutable: true,
  }));
  // index.html e outros: nunca cachear
  app.use(express.static(distPath, {
    // Sem index: "/" segue para o catch-all, como as demais páginas. Servido
    // aqui, sairia sem as tags de SEO da home e sem passar pelo modo sem banco.
    index: false,
    setHeaders: (res, filePath) => {
      // sw.js tambem: o navegador so troca o service worker quando baixa
      // um arquivo diferente, e um sw.js em cache prenderia a versao velha.
      if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    },
  }));
  logger.info(`📦 Serving frontend from: ${distPath}`);
} else {
  app.use(express.static(path.join(__dirname, '../frontend/public')));
  logger.warn(`⚠️  Frontend dist not found at: ${distPath} — using fallback public folder`);
}

app.use(criarPortaoSemBanco({
  bancoPronto: () => bancoPronto && !modoManutencao,
  liberar: (req) => modoManutencao && bancoPronto && WEBHOOK_PAGAMENTO.test(req.path),
  paginaManutencao: path.join(distPath, 'manutencao.html'),
}));

// Auditoria das alteracoes de admin (middleware/auditoria.js): precisa vir
// antes das rotas para ouvir o fim de cada resposta.
app.use(require('./middleware/auditoria'));

// Routes
// O webhook do Mercado Pago fica FORA do limitador global: ele chega dos IPs
// do gateway, e um 429 num pico de notificacoes faria a MP desistir da
// entrega — o pedido ficaria pago no gateway e 'pending' aqui. A rota ja se
// protege pela verificacao de assinatura HMAC.
app.use('/api', (req, res, next) => {
  if (req.path === '/payments/webhook') return next();
  return apiLimiter(req, res, next);
}); // Aplicado antes de todas as rotas para cobrir /auth e /users
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/products', productImageRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/emails', emailRoutes);
app.use('/api/whatsapp', whatsappRoutes);
app.use('/api/shipping', shippingRoutes);
app.use('/api/store-settings', storeSettingRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/activity-logs', activityLogRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/avisos', require('./routes/avisoRoutes'));

// Health check
//
// Verifica o banco, nao so o processo. O healthcheck do Railway aponta para
// esta rota: respondendo 200 sem tocar no MySQL, um container com o banco
// fora era considerado saudavel e continuava recebendo trafego — cada
// requisicao de verdade falhava com 500.
app.get('/api/health', async (req, res) => {
  const payload = {
    version: appVersion,
    commit: appCommit,
    service: process.env.RAILWAY_SERVICE_NAME || 'unknown',
    ...(modoManutencao && { modo: 'manutencao' }),
  };

  // Desligado de propósito: 200 para o deploy concluir, dizendo que está sem banco.
  if (!bancoPronto) {
    return res.json({ ...payload, message: 'Modo sem banco', database: 'down', modo: 'sem-banco' });
  }

  // Com o banco travado (e não recusando), authenticate() esperava o timeout
  // do driver, mais longo que o do healthcheck: o Railway via "sem resposta"
  // em vez de "banco fora". 3 s e responde 503.
  let limite;
  try {
    await Promise.race([
      sequelize.authenticate(),
      new Promise((_, falha) => { limite = setTimeout(() => falha(new Error('timeout de 3s')), 3000); }),
    ]);
    res.json({ ...payload, message: 'Server is running', database: 'up' });
  } catch (err) {
    logger.error('[health] Banco indisponível:', err.message);
    res.status(503).json({ ...payload, message: 'Database unavailable', database: 'down' });
  } finally {
    clearTimeout(limite);
  }
});

// Import and use standardized error handler
const { errorHandler } = require('./middleware/errorHandler');

// URL pública usada nas tags canônicas, no Open Graph e no sitemap.
const publicBaseUrl = () =>
  (process.env.FRONTEND_URL || process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`)
    .replace(/\/+$/, '');

// sitemap.xml gerado a partir do banco. Sem ele o Google depende de descobrir
// os produtos navegando — e a navegação da loja é toda client-side.
app.get('/sitemap.xml', async (req, res) => {
  try {
    const { gerarSitemap } = require('./services/SeoService');
    const xml = await gerarSitemap(publicBaseUrl());
    res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(xml);
  } catch (err) {
    logger.error('[sitemap] Falha ao gerar:', err.message);
    res.status(500).type('text/plain').send('erro ao gerar sitemap');
  }
});

app.get('/robots.txt', (req, res) => {
  // /admin e /checkout não têm o que indexar e consomem orçamento de rastreio.
  res.type('text/plain').set('Cache-Control', 'public, max-age=86400').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /checkout',
      'Disallow: /profile',
      'Disallow: /my-orders',
      'Disallow: /order-confirmation',
      'Disallow: /api/',
      '',
      `Sitemap: ${publicBaseUrl()}/sitemap.xml`,
      '',
    ].join('\n')
  );
});

// SPA catch-all: redireciona rotas não-API para o React app (client-side routing)
if (fs.existsSync(distPath)) {
  const indexPath = path.join(distPath, 'index.html');

  /* HTML base lido uma vez e mantido em memória: o arquivo só muda com um novo
     deploy, e cada requisição de página passaria a fazer I/O de disco. */
  let indexHtmlCache = null;
  const lerIndexHtml = () => {
    if (indexHtmlCache === null && fs.existsSync(indexPath)) {
      indexHtmlCache = fs.readFileSync(indexPath, 'utf8');
    }
    return indexHtmlCache;
  };

  app.get('*', async (req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ message: 'Route not found' });
    }

    const html = lerIndexHtml();
    if (!html) {
      return res.status(404).json({ message: 'Frontend index not found' });
    }

    /* Injeta título, description, canonical, Open Graph e JSON-LD NO SERVIDOR.
       A metadata nativa do React 19 cobriria o Google, que executa JS, mas não
       os crawlers de rede social: WhatsApp e Facebook não rodam JavaScript,
       então tag renderizada pelo React nunca chega ao preview de link — e o
       WhatsApp é o principal canal de compartilhamento da loja.

       Falha aqui nunca derruba a página: sem as tags o site continua servindo
       normalmente, só sem SEO naquela requisição. */
    try {
      const { resolverRota, injetarNoHead } = require('./services/SeoService');
      const { status, tags, redirecionar } = await resolverRota(req.path, publicBaseUrl(), req.query);
      if (redirecionar) {
        const busca = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
        return res.redirect(301, redirecionar + busca);
      }
      // Rota desconhecida sai com 404 e o mesmo index.html: a SPA desenha a
      // pagina NotFound, e o Google nao indexa a URL como soft-404.
      return res
        .status(status)
        .type('html')
        .set('Cache-Control', 'no-cache, no-store, must-revalidate')
        .send(injetarNoHead(html, tags));
    } catch (err) {
      logger.error('[seo] Falha ao montar metadados:', err.message);
    }

    res.sendFile(indexPath);
  });
} else {
  app.use((req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ message: 'Route not found' });
    }
    res.status(503).send('Frontend not available');
  });
}

// Error handling middleware — precisa vir DEPOIS de todas as rotas.
// Estava registrado antes do catch-all da SPA, entao um erro levantado ali
// escapava para o handler padrao do Express em vez do formato padronizado.
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;

// Create necessary directories
const createDirectories = async () => {
  try {
    const publicDir = path.join(__dirname, '../public');
    const productsDir = path.join(__dirname, '../public/products');
    
    await fsPromises.mkdir(publicDir, { recursive: true });
    await fsPromises.mkdir(productsDir, { recursive: true });
    logger.info(`📁 Upload directories ready`);
  } catch (error) {
    logger.warn('⚠️  Could not create upload directories:', error.message);
  }
};

/**
 * Cria o usuario admin no primeiro boot, se ele ainda nao existir.
 *
 * A senha e definida APENAS na criacao. Um bloco anterior reescrevia a senha
 * do admin a cada boot a partir de ADMIN_PASSWORD — o que revertia
 * silenciosamente qualquer troca feita pela interface no proximo deploy, e
 * mantinha a senha de producao viva numa variavel de ambiente indefinidamente.
 * Para redefinir a senha manualmente, use `node scripts/reset-admin.js`.
 */
const seedAdmin = async () => {
  try {
    const { User } = require('./models');
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@ferragem.com';

    const existing = await User.findOne({ where: { email: adminEmail } });
    if (!existing) {
      // Cria admin apenas se não existir e se ADMIN_PASSWORD estiver configurada.
      const adminPassword = process.env.ADMIN_PASSWORD;
      if (!adminPassword) {
        logger.warn('⚠️  ADMIN_PASSWORD não configurada; criação automática de admin foi ignorada por segurança.');
        return;
      }
      await User.create({
        name: 'Admin',
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        emailVerified: true,
      });
      logger.info(`✅ Admin criado: ${adminEmail}`);
    } else {
      // Garante role e emailVerified sem alterar a senha
      if (existing.role !== 'admin' || !existing.emailVerified) {
        await existing.update({ role: 'admin', emailVerified: true });
      }
      logger.info(`✅ Admin já existe: ${adminEmail} (senha preservada)`);
    }
  } catch (err) {
    logger.warn('⚠️  Não foi possível verificar admin:', err.message);
  }
};

/**
 * Corrige, uma unica vez, dados ja gravados que prometem o que a loja nao
 * cumpre.
 *
 * Precisa acontecer no boot porque `ensureDefaults()` usa findOrCreate: mudar
 * a constante DEFAULTS no codigo NAO altera a linha que ja existe no banco de
 * producao — a correcao ficaria invisivel no site.
 *
 * A substituicao e cirurgica: troca apenas os textos exatos conhecidos, para
 * nao sobrescrever nada que o admin tenha customizado. Depois da primeira
 * execucao as strings nao existem mais e a funcao vira no-op.
 */
const corrigirPromessasNaoCumpridas = async () => {
  try {
    const { StoreSetting, ShippingSetting } = require('./models');

    // 1) Textos que anunciam desconto ou frete que o servidor nao aplica.
    const substituicoes = {
      trust_indicators: [
        ['Frete grátis acima de R$ 100', 'Entrega ou retirada na loja'],
        ['Entrega para todo o Brasil', 'Entrega ou retirada na loja'],
        ['Compra 100% segura', 'Pagamento pelo Mercado Pago'],
        ['Garantia do fornecedor', 'Garantia legal de 90 dias'],
        ['Troca fácil em 7 dias', 'Desistência em até 7 dias na compra online'],
      ],
      trust_strip_items: [
        ['Até 10x sem juros no cartão', 'Parcele no cartão em até 12x'],
        ['5% OFF no PIX', 'Desconto no PIX'],
        ['Entrega garantida para todo o Brasil', 'Retire grátis na loja em Uruguaiana'],
        ['Entrega rápida e segura', 'Retire grátis na loja em Uruguaiana'],
        ['Compra 100% segura', 'Pagamento pelo Mercado Pago'],
      ],
    };

    // Valores inteiros: so troca se a linha for EXATAMENTE o padrao antigo.
    // Uma substituicao por trecho estragaria um titulo customizado ("PROMOÇÕES
    // DE MAIO" viraria "Chegaram agora DE MAIO").
    // home_promo_title passou a nomear so os produtos fixados pelo admin;
    // "Chegaram agora" em cima deles diria que sao novidades sem serem.
    const exatas = [
      ['home_promo_title', 'PROMOÇÕES', 'Destaques da loja'],
      ['home_promo_title', 'Chegaram agora', 'Destaques da loja'],
      ['home_departments_title', 'DEPARTAMENTOS', 'Departamentos'],
    ];
    for (const [key, de, para] of exatas) {
      const row = await StoreSetting.findOne({ where: { key } });
      if (row && row.value === de) {
        await row.update({ value: para });
        logger.info(`🧾 Texto corrigido em store_settings.${key}`);
      }
    }

    // Banners da home que vieram com o codigo e prometem o que o sistema nao
    // mede ("retire em ate 1 hora", "entrega rapida", "atendimento 100%
    // humanizado", "ofertas especiais" sem oferta). Sai so o item com uma
    // dessas imagens; banner enviado pelo lojista nao e tocado.
    const BANNERS_SEM_LASTRO = [
      '/banners/prancheta-1.png', '/banners/prancheta-3.png', '/banners/prancheta-4.png',
      '/banners/banner-medio-1.png', '/banners/banner-medio-3.png', '/banners/banner-medio-4.png',
      '/banners/banner-ofertas-especiais.png', '/banners/banner-novidades.png',
    ];
    for (const key of ['home_mini_banners', 'home_medium_banners']) {
      const row = await StoreSetting.findOne({ where: { key } });
      if (!row || !row.value) continue;
      let lista;
      try { lista = JSON.parse(row.value); } catch { continue; }
      if (!Array.isArray(lista)) continue;
      const limpa = lista.filter((b) => !BANNERS_SEM_LASTRO.includes(b?.image || b?.slides?.[0]?.image));
      if (limpa.length !== lista.length) {
        await row.update({ value: JSON.stringify(limpa) });
        logger.info(`🧾 Banners sem lastro removidos de store_settings.${key}`);
      }
    }

    // Etiqueta "MAIS VENDIDO" era escolhida a mao no cadastro, sem venda
    // contada por tras. A home agora mostra os mais vendidos de verdade
    // (unitsSold); a etiqueta manual sai do produto e da lista do admin.
    const { Product } = require('./models');
    const [semEtiqueta] = await Product.update({ promoLabel: null }, { where: { promoLabel: 'MAIS VENDIDO' } });
    if (semEtiqueta > 0) logger.info(`🧾 Etiqueta "MAIS VENDIDO" manual removida de ${semEtiqueta} produto(s)`);

    for (const [key, pares] of Object.entries(substituicoes)) {
      const row = await StoreSetting.findOne({ where: { key } });
      if (!row || !row.value) continue;

      let texto = row.value;
      let mudou = false;
      for (const [de, para] of pares) {
        if (texto.includes(de)) {
          texto = texto.split(de).join(para);
          mudou = true;
        }
      }

      if (mudou) {
        await row.update({ value: texto });
        logger.info(`🧾 Texto corrigido em store_settings.${key}`);
      }
    }

    /* 2) Limite de frete gratis.
       O valor 299 nunca foi decisao comercial — era o default semeado pelo
       proprio codigo, e ate agora nao tinha efeito nenhum (o pedido ignorava
       o limite, e a rota de preview que o usava nao e chamada por nenhuma
       tela). Agora que `resolveShipping` honra o limite, deixar a linha como
       esta ligaria frete gratis acima de R$ 299 sem ninguem ter escolhido.
       Remove APENAS se ainda estiver no valor semeado; um valor definido de
       propria vontade fica intacto. */
    const threshold = await ShippingSetting.findOne({
      where: { key: 'free_shipping_threshold' },
    });
    if (threshold && ['299', '299.0', '299.00'].includes(String(threshold.value).trim())) {
      await threshold.destroy();
      logger.info('🚚 Limite de frete grátis semeado (R$ 299) removido — defina o valor real no admin para ativar');
    }
  } catch (err) {
    logger.warn('⚠️  Falha ao corrigir promessas não cumpridas:', err.message);
  }
};

/**
 * Cancela pedidos abandonados no checkout, devolvendo estoque e uso de cupom.
 * A regra vive em services/OrderService — aqui so o agendamento e o log.
 */
const runExpirePendingOrders = async () => {
  try {
    const { expirePendingOrders } = require('./services/OrderService');
    const cancelados = await expirePendingOrders();
    if (cancelados > 0) {
      logger.info(`📦 ${cancelados} pedido(s) pendente(s) expirado(s); estoque devolvido`);
    }
  } catch (err) {
    logger.warn('⚠️  Falha ao expirar pedidos pendentes:', err.message);
  }
};

/**
 * Remove tokens revogados e codigos de troca OAuth que ja passaram da data
 * de expiracao — eles nao tem mais efeito algum, so ocupam espaco e tornam
 * a checagem de revogacao progressivamente mais lenta.
 */
const purgeExpiredTokens = async () => {
  try {
    const { RevokedToken, OAuthExchangeCode } = require('./models');
    const { Op } = require('sequelize');
    const now = new Date();

    const [revoked, codes] = await Promise.all([
      RevokedToken.destroy({ where: { expiresAt: { [Op.lt]: now } } }),
      OAuthExchangeCode.destroy({ where: { expiresAt: { [Op.lt]: now } } }),
    ]);

    if (revoked > 0 || codes > 0) {
      logger.info(`🧹 Expurgo: ${revoked} token(s) revogado(s) e ${codes} código(s) OAuth expirados removidos`);
    }
  } catch (err) {
    logger.warn('⚠️  Falha no expurgo de tokens expirados:', err.message);
  }
};

/**
 * Aplica a retencao de registros de acesso prometida na Politica de
 * Privacidade. O ActivityLog guarda IP — dado pessoal — e nao tinha expurgo
 * nenhum: a retencao real era infinita, contradizendo o documento publicado
 * no proprio site.
 */
// Alerta diario de reposicao aos administradores (StockService explica a
// regra de um envio por dia).
const runAlertaDeEstoque = async () => {
  try {
    const { enviarAlertaDiario } = require('./services/StockService');
    const r = await enviarAlertaDiario();
    if (r.enviado) logger.info(`📦 Alerta de estoque enviado: ${r.produtos} produto(s) para ${r.destinos} admin(s)`);
  } catch (err) {
    logger.warn('⚠️  Falha no alerta de estoque:', err.message);
  }
};

const runPurgeActivityLogs = async () => {
  try {
    const { purgeOldActivityLogs } = require('./services/PrivacyService');
    const removidos = await purgeOldActivityLogs();
    if (removidos > 0) {
      logger.info(`🧹 Retenção: ${removidos} registro(s) de acesso além do prazo removidos`);
    }
    // Pedidos de "avise-me" que o produto não atendeu em 6 meses.
    const avisos = await require('./services/AvisoDeEstoqueService').purgarAntigos();
    if (avisos > 0) logger.info(`🧹 Retenção: ${avisos} pedido(s) de aviso de estoque antigos removidos`);
  } catch (err) {
    logger.warn('⚠️  Falha no expurgo de registros de acesso:', err.message);
  }
};

const timers = [];

/** Schema, seeds, correções de dados e jobs: tudo que depende do banco. */
const iniciarBanco = async () => {
  await sequelize.sync({ alter: false });
  await createDirectories();

  // ── Migração aditiva: adiciona colunas ao products sem dropar nada ──────
  const addColumnIfMissing = async (table, column, definition) => {
    try {
      await sequelize.getQueryInterface().addColumn(table, column, definition);
      logger.info(`✅ Coluna '${column}' adicionada à tabela '${table}'`);
    } catch (e) {
      // ER_DUP_FIELDNAME (1060) = coluna já existe, ignorar
      if (e.original && e.original.errno === 1060) return;
      logger.warn(`⚠️  Não foi possível adicionar '${column}': ${e.message}`);
    }
  };

  const addIndexIfMissing = async (table, fields, name) => {
    try {
      await sequelize.getQueryInterface().addIndex(table, fields, { name });
      logger.info(`✅ Índice '${name}' criado em '${table}'`);
    } catch (e) {
      // ER_DUP_KEYNAME (1061) = índice já existe, ignorar
      if (e.original && e.original.errno === 1061) return;
      logger.warn(`⚠️  Não foi possível criar índice '${name}': ${e.message}`);
    }
  };
  // ENUM de status do pedido: addColumn nao serve (a coluna existe), e um
  // MODIFY a cada boot reescreveria a tabela. So altera se faltar o valor.
  const garantirStatusDoPedido = async () => {
    try {
      const [colunas] = await sequelize.query("SHOW COLUMNS FROM orders LIKE 'status'");
      const tipo = String(colunas[0]?.Type || '');
      if (tipo && !tipo.includes("'ready_for_pickup'")) {
        await sequelize.query("ALTER TABLE orders MODIFY COLUMN status ENUM('pending','processing','ready_for_pickup','shipped','delivered','cancelled') DEFAULT 'pending'");
        logger.info("✅ Status 'ready_for_pickup' adicionado a orders.status");
      }
    } catch (e) {
      logger.warn(`⚠️  Não foi possível atualizar orders.status: ${e.message}`);
    }
  };
  await garantirStatusDoPedido();

  const { DataTypes } = require('sequelize');
  await addColumnIfMissing('products', 'minStock',              { type: DataTypes.INTEGER,        allowNull: true, defaultValue: null });
  await addColumnIfMissing('products', 'compareAtPrice',        { type: DataTypes.DECIMAL(10, 2), allowNull: true, defaultValue: null });
  await addColumnIfMissing('products', 'pixDiscountPercent',    { type: DataTypes.DECIMAL(5,  2), allowNull: true, defaultValue: null });
  await addColumnIfMissing('products', 'maxInstallments',       { type: DataTypes.INTEGER,        allowNull: true, defaultValue: null });
  await addColumnIfMissing('products', 'installmentFeePercent', { type: DataTypes.DECIMAL(5,  2), allowNull: true, defaultValue: 0   });
  await addColumnIfMissing('products', 'promoLabel',            { type: DataTypes.STRING(50),     allowNull: true, defaultValue: null });

  // Detalhamento financeiro do pedido: antes, frete e desconto eram
  // dissolvidos dentro de totalPrice e o metodo de entrega era descartado.
  await addColumnIfMissing('orders',   'subtotal',              { type: DataTypes.DECIMAL(10, 2), allowNull: true, defaultValue: null });
  await addColumnIfMissing('orders',   'discount',              { type: DataTypes.DECIMAL(10, 2), allowNull: true, defaultValue: 0    });
  await addColumnIfMissing('orders',   'shippingCost',          { type: DataTypes.DECIMAL(10, 2), allowNull: true, defaultValue: 0    });
  await addColumnIfMissing('orders',   'shippingMethod',        { type: DataTypes.STRING,         allowNull: true, defaultValue: null });
  await addColumnIfMissing('orders',   'shippingMethodId',      { type: DataTypes.INTEGER,        allowNull: true, defaultValue: null });
  await addColumnIfMissing('orders',   'couponId',              { type: DataTypes.INTEGER,        allowNull: true, defaultValue: null });
  // Rastreabilidade do pagamento e desconto PIX realmente concedido.
  await addColumnIfMissing('orders',   'mercadoPagoId',         { type: DataTypes.STRING,         allowNull: true, defaultValue: null });
  await addColumnIfMissing('orders',   'pixDiscount',           { type: DataTypes.DECIMAL(10, 2), allowNull: true, defaultValue: 0    });
  await addColumnIfMissing('orders',   'amountCharged',         { type: DataTypes.DECIMAL(10, 2), allowNull: true, defaultValue: null });

  // Invalidacao de sessoes por troca de senha (ver middleware/auth.js).
  await addColumnIfMissing('users',    'passwordChangedAt',     { type: DataTypes.DATE,           allowNull: true, defaultValue: null });

  // Indices para as subqueries de avaliacao e para os joins de pedido —
  // sem eles cada calculo de nota media faz varredura completa da tabela.
  await addIndexIfMissing('Reviews',     ['productId'], 'reviews_product_id_idx');
  await addIndexIfMissing('order_items', ['orderId'],   'order_items_order_id_idx');
  await addIndexIfMissing('order_items', ['productId'], 'order_items_product_id_idx');
  await addIndexIfMissing('orders',      ['userId'],    'orders_user_id_idx');
  // Conciliacao por ID do Mercado Pago e a checagem de idempotencia do webhook.
  await addIndexIfMissing('orders',      ['mercadoPagoId'], 'orders_mercadopago_id_idx');
  // Listagem de produtos: TODA consulta publica filtra por active=true, e a
  // vitrine ordena por preco. Sem estes indices cada pagina varre a tabela.
  await addIndexIfMissing('products',    ['active', 'categoryId'], 'products_active_category_idx');
  await addIndexIfMissing('products',    ['price'],     'products_price_idx');
  // Painel administrativo: filtro por status e o relatorio de vendas por data.
  await addIndexIfMissing('orders',      ['status'],    'orders_status_idx');
  await addIndexIfMissing('orders',      ['createdAt'], 'orders_created_at_idx');
  // Expurgo de pedidos abandonados varre por (status, paymentStatus, createdAt).
  await addIndexIfMissing('orders',      ['status', 'paymentStatus', 'createdAt'], 'orders_pending_expiry_idx');
  // ────────────────────────────────────────────────────────────────────────

  await seedAdmin();

  /* Semeadura das configuracoes da loja e do frete.
     Rodava dentro das rotas: `GET /api/store-settings` disparava ~40
     findOrCreate por chamada, e o StoreSettingsContext do frontend chama essa
     rota em todo carregamento de pagina. As duas rotas publicas de frete
     faziam o mesmo. Aqui roda uma vez por boot. */
  try {
    await require('./controllers/StoreSettingController').ensureDefaults();
    await require('./controllers/ShippingController').seedShippingDefaults();
    logger.info('⚙️  Configurações padrão verificadas');
  } catch (err) {
    logger.warn('⚠️  Falha ao semear configurações padrão:', err.message);
  }

  await corrigirPromessasNaoCumpridas();
  await purgeExpiredTokens();
  await runExpirePendingOrders();

  /* Os jobs abaixo rodam dentro do processo web e assumem UMA réplica. Com
     duas, cada um rodaria em dobro: o alerta de estoque sairia duplicado e
     dois expurgos de pedidos abandonados poderiam devolver o mesmo estoque.
     Antes de escalar, cada job precisa de um lock no MySQL
     (SELECT GET_LOCK('nome-do-job', 0)) e só roda quem conseguir. */

  // Expurgo periodico (a cada 6h) de tokens revogados e codigos OAuth ja
  // expirados. Sem isto as tabelas crescem indefinidamente e a checagem de
  // revogacao — feita a cada requisicao autenticada — fica cada vez mais lenta.
  const PURGE_INTERVAL_MS = 6 * 60 * 60 * 1000;
  const purgeTimer = setInterval(purgeExpiredTokens, PURGE_INTERVAL_MS);
  purgeTimer.unref(); // nao segura o processo vivo no shutdown

  // Retencao dos registros de acesso (LGPD / Marco Civil art. 15). Mesma
  // cadencia: o volume e baixo e o prazo e de meses, nao de horas.
  await runPurgeActivityLogs();
  const activityTimer = setInterval(runPurgeActivityLogs, PURGE_INTERVAL_MS);
  activityTimer.unref();

  // Confere a cada hora; o envio em si acontece uma vez por dia, depois das 8h.
  await runAlertaDeEstoque();
  const estoqueTimer = setInterval(runAlertaDeEstoque, 60 * 60 * 1000);
  estoqueTimer.unref();

  // Devolve ao catalogo o estoque de pedidos abandonados no checkout. Roda com
  // mais frequencia que o expurgo de tokens porque cada hora parada e produto
  // fora do ar: o estoque e reservado na criacao do pedido e, ate agora, so o
  // cancelamento explicito devolvia.
  const EXPIRY_INTERVAL_MS = 60 * 60 * 1000;
  const expiryTimer = setInterval(runExpirePendingOrders, EXPIRY_INTERVAL_MS);
  expiryTimer.unref();

  timers.push(purgeTimer, activityTimer, estoqueTimer, expiryTimer);
};

const subirServidor = () => {
  const servidor = app.listen(PORT, () => {
    logger.info(`✅ Server running on http://localhost:${PORT}`);
    logger.info(`📊 Database: ${process.env.DB_NAME}`);
    logger.info(`📸 Images served at: http://localhost:${PORT}/images/products/`);
  });

  /* Desligamento gracioso. O Railway manda SIGTERM a cada deploy: sem isto o
     processo morria no meio de requisições (um pedido sendo criado, um
     webhook do Mercado Pago sendo gravado). Agora para de aceitar conexões,
     deixa as abertas terminarem, fecha o pool do MySQL e sai. Se algo
     travar, sai à força em 10 s — antes que o Railway mate com SIGKILL. */
  let desligando = false;
  const desligar = (sinal) => {
    if (desligando) return;
    desligando = true;
    logger.info(`${sinal} recebido: encerrando`);
    timers.forEach(clearInterval);
    setTimeout(() => { logger.error('Encerramento passou de 10 s; saindo à força'); process.exit(1); }, 10000).unref();
    servidor.close(async () => {
      try { await sequelize.close(); } catch (err) { logger.error('Erro ao fechar o banco', err); }
      process.exit(0);
    });
    // Conexões keep-alive ociosas segurariam o close() até o tempo-limite.
    servidor.closeIdleConnections();
  };
  process.on('SIGTERM', () => desligar('SIGTERM'));
  process.on('SIGINT', () => desligar('SIGINT'));
};

if (modoManutencao) {
  logger.warn('MODO_MANUTENCAO ligado: o site mostra a página de manutenção até a variável ser desligada.');
}

if (modoSemBanco) {
  logger.warn('MODO_SEM_BANCO ligado: a loja mostra a página de manutenção até o MySQL responder.');
  subirServidor();
  esperarBanco(iniciarBanco, {
    aoFalhar: (err) => logger.warn('Banco ainda indisponível; nova tentativa em 1 minuto.', { mensagem: err.message }),
  }).then(() => {
    bancoPronto = true;
    logger.info('Banco disponível: loja de volta ao ar.');
  });
} else {
  iniciarBanco().then(subirServidor).catch(err => {
    logger.error('❌ Database connection failed:', err);
    process.exit(1);
  });
}
