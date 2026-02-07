const express = require('express');
const cors = require('cors');
const path = require('path');
const compression = require('compression');
const helmet = require('helmet');
require('dotenv').config();

// Import des routes
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const reviewRoutes = require('./routes/reviews');
const promotionRoutes = require('./routes/promotions');
const cartRoutes = require('./routes/cart');
const promoCodesRoutes = require('./routes/promo-codes');

// Initialiser l'app
const app = express();
const PORT = process.env.PORT || 3000;

// Security & Performance Middleware
app.use(helmet()); // Sécurité des headers
app.use(compression()); // Compression gzip
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));

// Body parsing avec limite de taille
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Caching headers pour assets statiques
app.use(express.static('public', {
  maxAge: '1d',
  etag: false
}));
app.use('/uploads', express.static('uploads', {
  maxAge: '7d',
  etag: false
}));

// Rate limiting (simple middleware)
const rateLimit = (req, res, next) => {
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute
  const maxRequests = 100;
  
  if (!req.app.locals.requests) {
    req.app.locals.requests = {};
  }
  
  const ip = req.ip;
  if (!req.app.locals.requests[ip]) {
    req.app.locals.requests[ip] = [];
  }
  
  req.app.locals.requests[ip] = req.app.locals.requests[ip].filter(
    timestamp => now - timestamp < windowMs
  );
  
  if (req.app.locals.requests[ip].length >= maxRequests) {
    return res.status(429).json({ error: 'Trop de requêtes. Veuillez réessayer plus tard.' });
  }
  
  req.app.locals.requests[ip].push(now);
  next();
};

app.use('/api/', rateLimit);

// Request logging (simple)
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} - ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Routes API
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/promotions', promotionRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/promo-codes', promoCodesRoutes);

// Route pour les fichiers statiques
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Erreur:', err);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Erreur serveur' : err.message,
    status: err.status || 500
  });
});

// Route 404
app.use((req, res) => {
  res.status(404).json({ error: 'Route non trouvée', path: req.path });
});

// Démarrer le serveur
app.listen(PORT, () => {
  console.log(`🚀 Serveur lancé sur http://localhost:${PORT}`);
  console.log(`📊 API disponible sur http://localhost:${PORT}/api`);
  console.log(`🔒 Mode: ${process.env.NODE_ENV || 'development'}`);
});

