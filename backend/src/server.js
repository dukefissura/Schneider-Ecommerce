require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const fsPromises = require('fs').promises;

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
  console.error('❌ Missing required environment variables:', missingEnvVars.join(', '));
  process.exit(1);
}

// Warn if optional variables are missing
if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
  console.warn('⚠️  MERCADOPAGO_ACCESS_TOKEN not set - Mercado Pago payments will not work');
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

// Middleware imports
// CSRF protection: Using SameSite cookies + JWT token headers
// This provides strong protection without requiring token rotation middleware
// Frontend sends JWT in Authorization header for all state-changing requests

const { apiLimiter } = require('./middleware/rateLimiter');

const app = express();

// Middleware
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'http://localhost:3000',
  'https://ferragemschneider.com.br',
  'https://www.ferragemschneider.com.br',
].filter(Boolean);

const corsOptions = {
  origin: function(origin, callback) {
    // Permite requests sem origin (mobile apps, Postman) ou origins permitidas
    if (
      !origin ||
      allowedOrigins.some(o => origin.startsWith(o)) ||
      /\.railway\.app$/.test(origin) ||
      /\.up\.railway\.app$/.test(origin)
    ) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
};

// CORS é necessário apenas para a API (assets estáticos não devem passar por CORS).
app.use('/api', cors(corsOptions));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Security headers to prevent CSRF and other attacks
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://static.cloudflareinsights.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https: wss:",
      "frame-ancestors 'none'",
    ].join('; ')
  );
  next();
});

// Serve uploaded product images
app.use('/images/products', express.static(path.join(__dirname, '../public/products'), { fallthrough: false }));
// Serve images uploaded via UploadController (saved in public/images/)
app.use('/images', express.static(path.join(__dirname, '../public/images'), { fallthrough: true }));
app.use('/images', express.static(path.join(__dirname, '../public'), { fallthrough: false }));

// Em produção: serve o build do frontend (dist/)
if (process.env.NODE_ENV === 'production') {
  const distPath = path.resolve(__dirname, '../../frontend/dist');
  if (require('fs').existsSync(distPath)) {
    // Assets com hash no nome: cache longo (imutáveis)
    app.use('/assets', express.static(path.join(distPath, 'assets'), {
      maxAge: '1y',
      immutable: true,
    }));
    // index.html e outros: nunca cachear
    app.use(express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
      },
    }));
    console.log(`📦 Serving frontend from: ${distPath}`);
  } else {
    console.warn(`⚠️  Frontend dist not found at: ${distPath}`);
  }
} else {
  app.use(express.static(path.join(__dirname, '../frontend/public')));
}

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api', apiLimiter);
app.use('/api/products', productRoutes);
app.use('/api/products', productImageRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/reports', reportRoutes);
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

// Health check
app.get('/api/health', (req, res) => {
  res.json({ message: 'Server is running' });
});

// TEMP: admin debug - remove after use
app.get('/api/debug-admin-xk9z', async (req, res) => {
  try {
    const bcrypt = require('bcryptjs');
    const { User } = require('./models');
    const { sequelize } = require('./config/database');
    const user = await User.findOne({ where: { email: 'admin@ferragem.com' } });
    if (!user) return res.json({ found: false });
    const passwords = ['Admin12345@', 'Admin@2025!', 'admin12345', 'Admin12345'];
    const results = {};
    for (const pw of passwords) {
      results[pw] = await bcrypt.compare(pw, user.password);
    }
    // Force update via raw SQL with new hash
    const newHash = await bcrypt.hash('Admin12345@', 10);
    await sequelize.query('UPDATE users SET password = ? WHERE email = ?', {
      replacements: [newHash, 'admin@ferragem.com'],
    });
    res.json({
      found: true, email: user.email, role: user.role,
      emailVerified: user.emailVerified,
      hashPrefix: user.password.substring(0, 10),
      passwordTests: results,
      updated: true,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Import and use standardized error handler
const { errorHandler } = require('./middleware/errorHandler');

// Error handling middleware (must be last)
app.use(errorHandler);

// Em produção: redireciona rotas não-API para o React app
if (process.env.NODE_ENV === 'production') {
  const distPath = path.resolve(__dirname, '../../frontend/dist');
  if (fs.existsSync(distPath)) {
    const indexPath = path.join(distPath, 'index.html');
    app.get('*', (req, res) => {
      // Não servir index.html para /api/* requests
      if (req.path.startsWith('/api')) {
        return res.status(404).json({ message: 'Route not found' });
      }
      // Servir index.html para todas as outras rotas (SPA routing)
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).json({ message: 'Frontend index not found' });
      }
    });
  }
} else {
  app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
  });
}

// Start server
const PORT = process.env.PORT || 5000;

// Create necessary directories
const createDirectories = async () => {
  try {
    const publicDir = path.join(__dirname, '../public');
    const productsDir = path.join(__dirname, '../public/products');
    
    await fsPromises.mkdir(publicDir, { recursive: true });
    await fsPromises.mkdir(productsDir, { recursive: true });
    console.log(`📁 Upload directories ready`);
  } catch (error) {
    console.warn('⚠️  Could not create upload directories:', error.message);
  }
};

const seedAdmin = async () => {
  try {
    const bcrypt = require('bcryptjs');
    const { User } = require('./models');
    const oldAdminEmail = 'admin@ferragem.schneider.com';
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@ferragem.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin12345';
    const hash = await bcrypt.hash(adminPassword, 10);

    const oldAdmin = await User.findOne({ where: { email: oldAdminEmail } });
    const existing = await User.findOne({ where: { email: adminEmail } });

    // Migra o admin antigo para o novo email sem quebrar FKs (mantem o mesmo user id)
    if (oldAdmin && adminEmail !== oldAdminEmail && (!existing || existing.id === oldAdmin.id)) {
      await oldAdmin.update({
        email: adminEmail,
        password: hash,
        role: 'admin',
        emailVerified: true,
      });
      console.log(`✅ Admin migrado para: ${adminEmail}`);
    } else if (existing) {
      await existing.update({ password: hash, role: 'admin', emailVerified: true });
      console.log(`✅ Admin atualizado: ${adminEmail}`);
    } else {
      // Senha em texto puro para o hook beforeCreate hashear uma unica vez
      await User.create({
        name: 'Admin',
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        emailVerified: true,
      });
      console.log(`✅ Admin criado: ${adminEmail}`);
    }
  } catch (err) {
    console.warn('⚠️  Não foi possível verificar admin:', err.message);
  }
};

sequelize.sync({ alter: false }).then(async () => {
  await createDirectories();
  await seedAdmin();
  
  app.listen(PORT, () => {
    console.log(`✅ Server running on http://localhost:${PORT}`);
    console.log(`📊 Database: ${process.env.DB_NAME}`);
    console.log(`📸 Images served at: http://localhost:${PORT}/images/products/`);
  });
}).catch(err => {
  console.error('❌ Database connection failed:', err);
  process.exit(1);
});
