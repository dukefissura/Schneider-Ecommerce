const crypto = require('crypto');

// Simple CSRF token storage (in production use Redis/session store)
const csrfTokens = new Map();

// Public endpoints que não requerem CSRF (ainda não autenticados)
const PUBLIC_ENDPOINTS = [
  '/api/users/login',
  '/api/users/register',
  '/api/users/forgot-password',
  '/api/health',
  '/api/products', // GET é seguro
  '/api/categories',
  '/api/reviews' // GET é seguro
];

// Generate a CSRF token for GET requests
const generateCSRFToken = (req, res, next) => {
  const token = crypto.randomBytes(32).toString('hex');
  const sessionId = req.headers['x-session-id'] || crypto.randomBytes(16).toString('hex');
  
  csrfTokens.set(sessionId, token);
  
  req.csrfToken = token;
  req.sessionId = sessionId;
  
  // Token will be sent to client via header or cookie
  res.setHeader('X-CSRF-Token', token);
  res.setHeader('X-Session-Id', sessionId);
  next();
};

// Validate CSRF token for state-changing requests
const validateCSRFToken = (req, res, next) => {
  // Skip CSRF in development mode
  if (process.env.NODE_ENV === 'development') {
    return next();
  }

  // Skip GET, HEAD, OPTIONS requests
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  // Skip public endpoints (login, register, etc)
  const isPublicEndpoint = PUBLIC_ENDPOINTS.some(endpoint => 
    req.path === endpoint || req.path.startsWith(endpoint + '/')
  );
  
  if (isPublicEndpoint) {
    return next();
  }

  // Get headers case-insensitively
  const sessionId = req.headers['x-session-id'] || req.headers['X-Session-Id'];
  const token = req.headers['x-csrf-token'] || req.headers['X-CSRF-Token'];

  if (!sessionId || !token) {
    console.warn(`⚠️  [CSRF] Missing tokens - SessionId: ${!!sessionId}, Token: ${!!token}`);
    return res.status(403).json({ 
      message: 'CSRF token missing. Ensure headers contain X-Session-Id and X-CSRF-Token' 
    });
  }

  const storedToken = csrfTokens.get(sessionId);
  
  if (!storedToken || storedToken !== token) {
    console.warn(`⚠️  [CSRF] Validation failed - SessionId: ${sessionId}, Token match: ${storedToken === token}`);
    return res.status(403).json({ 
      message: 'CSRF validation failed. Invalid or expired token' 
    });
  }

  // Token consumed - generate new one for next request
  const newToken = crypto.randomBytes(32).toString('hex');
  csrfTokens.set(sessionId, newToken);
  res.setHeader('X-CSRF-Token', newToken);

  next();
};

module.exports = {
  generateCSRFToken,
  validateCSRFToken
};
