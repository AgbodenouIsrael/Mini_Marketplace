/**
 * Application Constants
 * Centralize configuration and constants
 */

module.exports = {
  // API Configuration
  API: {
    TIMEOUT: 30000,
    RETRY_ATTEMPTS: 3,
    RATE_LIMIT: {
      WINDOW_MS: 60 * 1000, // 1 minute
      MAX_REQUESTS: 100
    }
  },

  // Database
  DB: {
    POOL_SIZE: 10,
    QUERY_TIMEOUT: 10000,
    CACHE_DURATION: 5 * 60 * 1000 // 5 minutes
  },

  // Authentication
  AUTH: {
    TOKEN_EXPIRY: '24h',
    HASH_ROUNDS: 10,
    MIN_PASSWORD_LENGTH: 6
  },

  // Products
  PRODUCTS: {
    DEFAULT_PAGE_SIZE: 20,
    MAX_PAGE_SIZE: 100,
    CACHE_DURATION: 5 * 60 * 1000
  },

  // Orders
  ORDERS: {
    STATUSES: {
      COMMANDEE: 'commandee',
      PREPARATION: 'preparation',
      PRETE: 'prete',
      LIVRAISON: 'livraison',
      LIVREE: 'livree',
      ANNULEE: 'annulee'
    },
    STATUS_FLOW: {
      'commandee': 'preparation',
      'preparation': 'prete',
      'prete': 'livraison',
      'livraison': 'livree'
    }
  },

  // File Upload
  UPLOAD: {
    MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
    ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
    UPLOAD_DIR: 'uploads'
  },

  // Promo Codes
  PROMO: {
    TYPES: {
      POURCENTAGE: 'pourcentage',
      MONTANT: 'montant'
    }
  },

  // Roles
  ROLES: {
    ADMIN: 'admin',
    CLIENT: 'client',
    DELIVERY: 'delivery'
  },

  // Delivery Types
  DELIVERY_TYPES: {
    LIVRAISON: 'livraison',
    RETRAIT: 'retrait'
  },

  // Error Messages
  ERRORS: {
    INVALID_CREDENTIALS: 'Email ou mot de passe incorrect',
    USER_EXISTS: 'Cet email est déjà enregistré',
    INVALID_TOKEN: 'Token invalide ou expiré',
    UNAUTHORIZED: 'Vous n\'avez pas permission',
    NOT_FOUND: 'Ressource non trouvée',
    VALIDATION_ERROR: 'Données invalides',
    STOCK_ERROR: 'Stock insuffisant',
    PROMO_ERROR: 'Code promo invalide',
    SERVER_ERROR: 'Erreur serveur'
  },

  // Success Messages
  SUCCESS: {
    CREATED: 'Créé avec succès',
    UPDATED: 'Mis à jour avec succès',
    DELETED: 'Supprimé avec succès',
    LOGIN: 'Connexion réussie'
  }
};
