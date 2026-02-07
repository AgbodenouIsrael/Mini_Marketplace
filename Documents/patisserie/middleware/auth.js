const { verifyToken } = require('../config/auth');

// Middleware pour vérifier l'authentification
const verify = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Token manquant' });
  }

  const user = verifyToken(token);
  if (!user) {
    return res.status(403).json({ error: 'Token invalide' });
  }

  req.user = user;
  next();
};

// Middleware pour vérifier le rôle
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Accès refusé' });
    }

    next();
  };
};

// Pour compatibilité avec ancien code
const authenticateToken = verify;
const authorizeRole = authorize;

module.exports = {
  verify,
  authorize,
  authenticateToken,
  authorizeRole
};
