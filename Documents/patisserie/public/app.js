const { createApp } = Vue;

// Configuration
const CONFIG = {
  API_URL: 'http://localhost:3000/api',
  CACHE_DURATION: 5 * 60 * 1000, // 5 minutes
  DEBOUNCE_DELAY: 300 // 300ms
};

/**
 * Debounce utility
 */
function debounce(fn, delay) {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn.apply(this, args), delay);
  };
}

/**
 * Simple cache manager
 */
class CacheManager {
  constructor() {
    this.cache = {};
  }

  set(key, value, duration = CONFIG.CACHE_DURATION) {
    this.cache[key] = {
      value,
      expiry: Date.now() + duration
    };
  }

  get(key) {
    const item = this.cache[key];
    if (!item) return null;
    if (Date.now() > item.expiry) {
      delete this.cache[key];
      return null;
    }
    return item.value;
  }

  clear() {
    this.cache = {};
  }
}

const cacheManager = new CacheManager();

const app = createApp({
  data() {
    return {
      // User state
      token: localStorage.getItem('token'),
      currentUser: localStorage.getItem('currentUser') ? 
        JSON.parse(localStorage.getItem('currentUser')) : null,

      // UI state
      showAuthModal: false,
      authTab: 'login',
      showProductModal: false,
      showCheckout: false,
      showOrderConfirm: false,
      loadingState: {},

      // Data
      allProducts: [],
      filteredProducts: [],
      categories: [],
      promotions: [],
      cart: [],
      myOrders: [],

      // Filters
      selectedCategory: '',
      searchQuery: '',
      selectedProduct: null,
      productQuantity: 1,

      // Promo code
      promoCode: '',
      promoApplied: null,

      // Form data
      auth: {
        email: '',
        password: '',
        nom: '',
        loading: false,
        error: null
      },
      checkout: {
        adresse: '',
        type_livraison: 'livraison',
        date_livraison: '',
        heure_livraison: '',
        notes: '',
        loading: false,
        error: null
      },

      // Order confirmation
      lastOrderId: null
    };
  },

  computed: {
    cartCount() {
      return this.cart.reduce((sum, item) => sum + (item.quantite || 0), 0);
    },

    cartTotal() {
      return this.cart.reduce((sum, item) => sum + ((item.prix_unitaire || 0) * (item.quantite || 0)), 0);
    },

    cartFinalTotal() {
      let total = this.cartTotal;
      if (this.promoApplied) {
        if (this.promoApplied.reduction_type === 'pourcentage') {
          total *= (1 - (this.promoApplied.reduction || 0) / 100);
        } else {
          total -= (this.promoApplied.reduction || 0);
        }
      }
      return Math.max(0, total);
    },

    isAuthenticated() {
      return !!this.currentUser;
    }
  },

  methods: {
    /**
     * API call wrapper with error handling
     */
    async apiCall(method, endpoint, body = null) {
      const options = {
        method,
        headers: {
          'Content-Type': 'application/json'
        }
      };

      if (this.token) {
        options.headers['Authorization'] = `Bearer ${this.token}`;
      }

      if (body) {
        options.body = JSON.stringify(body);
      }

      try {
        this.setLoading(endpoint, true);
        const response = await fetch(`${CONFIG.API_URL}${endpoint}`, options);
        
        if (!response.ok) {
          const error = await response.json().catch(() => ({ error: response.statusText }));
          throw new Error(error.error || `HTTP ${response.status}`);
        }

        return await response.json();
      } catch (error) {
        console.error(`API Error [${method} ${endpoint}]:`, error.message);
        throw error;
      } finally {
        this.setLoading(endpoint, false);
      }
    },

    /**
     * Manage loading states
     */
    setLoading(key, value) {
      this.$set(this.loadingState, key, value);
    },

    isLoading(key) {
      return this.loadingState[key] || false;
    },

    /**
     * Authentication methods
     */
    async login() {
      if (!this.auth.email || !this.auth.password) {
        this.auth.error = 'Email et mot de passe requis';
        return;
      }

      this.auth.loading = true;
      this.auth.error = null;

      try {
        const result = await this.apiCall('POST', '/auth/login', {
          email: this.auth.email,
          password: this.auth.password
        });

        this.token = result.token;
        this.currentUser = result.user;

        localStorage.setItem('token', this.token);
        localStorage.setItem('currentUser', JSON.stringify(this.currentUser));

        this.showAuthModal = false;
        this.auth.email = '';
        this.auth.password = '';

        await Promise.all([
          this.loadCart(),
          this.loadMyOrders()
        ]);
      } catch (error) {
        this.auth.error = error.message;
      } finally {
        this.auth.loading = false;
      }
    },

    async register() {
      if (!this.auth.email || !this.auth.password || !this.auth.nom) {
        this.auth.error = 'Tous les champs sont requis';
        return;
      }

      if (this.auth.password.length < 6) {
        this.auth.error = 'Le mot de passe doit avoir au moins 6 caractères';
        return;
      }

      this.auth.loading = true;
      this.auth.error = null;

      try {
        const result = await this.apiCall('POST', '/auth/register', {
          email: this.auth.email,
          password: this.auth.password,
          nom: this.auth.nom
        });

        this.token = result.token;
        this.currentUser = result.user;

        localStorage.setItem('token', this.token);
        localStorage.setItem('currentUser', JSON.stringify(this.currentUser));

        this.showAuthModal = false;
        this.auth.email = '';
        this.auth.password = '';
        this.auth.nom = '';

        await this.loadCart();
      } catch (error) {
        this.auth.error = error.message;
      } finally {
        this.auth.loading = false;
      }
    },

    logout() {
      this.token = null;
      this.currentUser = null;
      this.cart = [];
      this.myOrders = [];
      cacheManager.clear();
      localStorage.clear();
    },

    /**
     * Product loading and filtering (with caching)
     */
    async loadProducts() {
      const cached = cacheManager.get('products');
      if (cached) {
        this.allProducts = cached;
        this.filterProducts();
        return;
      }

      try {
        const result = await this.apiCall('GET', '/products');
        this.allProducts = result.data || result || [];
        cacheManager.set('products', this.allProducts);
        this.filterProducts();
      } catch (error) {
        console.error('Erreur chargement produits:', error);
        this.allProducts = [];
      }
    },

    async loadCategories() {
      const cached = cacheManager.get('categories');
      if (cached) {
        this.categories = cached;
        return;
      }

      try {
        const result = await this.apiCall('GET', '/products/categories');
        this.categories = result.data || result || [];
        cacheManager.set('categories', this.categories);
      } catch (error) {
        console.error('Erreur chargement catégories:', error);
        this.categories = [];
      }
    },

    async loadPromotions() {
      const cached = cacheManager.get('promotions');
      if (cached) {
        this.promotions = cached;
        return;
      }

      try {
        const result = await this.apiCall('GET', '/promotions');
        this.promotions = result.data || result || [];
        cacheManager.set('promotions', this.promotions);
      } catch (error) {
        console.error('Erreur chargement promos:', error);
        this.promotions = [];
      }
    },

    /**
     * Debounced filtering
     */
    filterProducts: debounce(function() {
      this.filteredProducts = this.allProducts.filter(product => {
        const matchCategory = !this.selectedCategory || product.categorie_id == this.selectedCategory;
        const matchSearch = !this.searchQuery || 
          product.nom.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
          (product.description || '').toLowerCase().includes(this.searchQuery.toLowerCase());
        return matchCategory && matchSearch;
      });
    }, CONFIG.DEBOUNCE_DELAY),

    getCategoryName(id) {
      const cat = this.categories.find(c => c.id == id);
      return cat ? cat.nom : 'N/A';
    },

    getReduction(product) {
      if (!product.prix_promo) return 0;
      return Math.round((1 - product.prix_promo / product.prix) * 100);
    },

    /**
     * Cart management
     */
    async loadCart() {
      if (!this.currentUser) {
        this.cart = [];
        return;
      }

      try {
        const result = await this.apiCall('GET', '/cart');
        this.cart = (result.data || result || []).map(item => ({
          ...item,
          prix_unitaire: item.prix_unitaire || item.prix || 0,
          quantite: Math.max(1, item.quantite || 1)
        }));
      } catch (error) {
        console.error('Erreur chargement panier:', error);
        this.cart = [];
      }
    },

    async addToCart(product) {
      if (!this.currentUser) {
        this.showAuthModal = true;
        return;
      }

      try {
        await this.apiCall('POST', '/cart', {
          product_id: product.id,
          quantite: this.productQuantity,
          prix_unitaire: product.prix_promo || product.prix
        });

        await this.loadCart();
        alert('Produit ajouté au panier!');
        this.showProductModal = false;
        this.productQuantity = 1;
      } catch (error) {
        alert('Erreur: ' + error.message);
      }
    },

    async updateQuantity(item, newQuantity) {
      if (newQuantity < 1) {
        await this.removeFromCart(item);
        return;
      }

      try {
        await this.apiCall('PUT', `/cart/${item.id}`, {
          quantite: newQuantity
        });
        item.quantite = newQuantity;
      } catch (error) {
        alert('Erreur: ' + error.message);
      }
    },

    async removeFromCart(item) {
      try {
        await this.apiCall('DELETE', `/cart/${item.id}`);
        this.cart = this.cart.filter(i => i.id !== item.id);
      } catch (error) {
        alert('Erreur: ' + error.message);
      }
    },

    /**
     * Promo code validation
     */
    async validatePromo() {
      if (!this.promoCode) {
        this.promoApplied = null;
        return;
      }

      try {
        const result = await this.apiCall('POST', '/cart/validate-promo', {
          code: this.promoCode,
          total: this.cartTotal
        });

        this.promoApplied = result;
        alert('Code promo appliqué!');
      } catch (error) {
        this.promoApplied = null;
        alert('Code invalide: ' + error.message);
      }
    },

    /**
     * Order management
     */
    async loadMyOrders() {
      if (!this.currentUser) {
        this.myOrders = [];
        return;
      }

      try {
        const result = await this.apiCall('GET', '/orders/my-orders');
        this.myOrders = (result.data || result || []).sort((a, b) => 
          new Date(b.created_at) - new Date(a.created_at)
        );
      } catch (error) {
        console.error('Erreur chargement commandes:', error);
        this.myOrders = [];
      }
    },

    async createOrder() {
      if (!this.checkout.adresse || !this.checkout.date_livraison) {
        this.checkout.error = 'Adresse et date requises';
        return;
      }

      this.checkout.loading = true;
      this.checkout.error = null;

      try {
        const result = await this.apiCall('POST', '/orders', {
          adresse_livraison: this.checkout.adresse,
          type_livraison: this.checkout.type_livraison,
          date_livraison: this.checkout.date_livraison,
          heure_livraison: this.checkout.heure_livraison,
          notes: this.checkout.notes,
          promo_code: this.promoCode || null
        });

        this.lastOrderId = result.orderId;
        this.showCheckout = false;
        this.showOrderConfirm = true;
        this.cart = [];
        this.promoCode = '';
        this.promoApplied = null;

        await this.loadMyOrders();

        setTimeout(() => {
          this.showOrderConfirm = false;
        }, 3000);
      } catch (error) {
        this.checkout.error = error.message;
      } finally {
        this.checkout.loading = false;
      }
    },

    async cancelOrder(orderId) {
      if (!confirm('Confirmer l\'annulation?')) return;

      try {
        await this.apiCall('POST', `/orders/${orderId}/cancel`);
        alert('Commande annulée');
        await this.loadMyOrders();
      } catch (error) {
        alert('Erreur: ' + error.message);
      }
    },

    /**
     * Utility methods
     */
    formatDate(dateString) {
      if (!dateString) return '';
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    },

    formatTime(timeString) {
      return timeString ? timeString.substring(0, 5) : '';
    },

    getStatusLabel(status) {
      const labels = {
        'commandee': '📋 Commandée',
        'preparation': '👨‍🍳 Préparation',
        'prete': '✅ Prête',
        'livraison': '🚚 Livraison',
        'livree': '🎉 Livrée',
        'annulee': '❌ Annulée'
      };
      return labels[status] || status;
    },

    scrollToElement(selector) {
      this.$nextTick(() => {
        const element = document.querySelector(selector);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }
  },

  async mounted() {
    try {
      // Load initial data in parallel
      await Promise.all([
        this.loadCategories(),
        this.loadPromotions(),
        this.loadProducts()
      ]);

      // Load user-specific data if authenticated
      if (this.currentUser) {
        await Promise.all([
          this.loadCart(),
          this.loadMyOrders()
        ]);
      }
    } catch (error) {
      console.error('Initialization error:', error);
    }

    // Setup debounced search
    this.filterProducts = debounce(this.filterProducts, CONFIG.DEBOUNCE_DELAY);
  }
});

app.mount('#app');
