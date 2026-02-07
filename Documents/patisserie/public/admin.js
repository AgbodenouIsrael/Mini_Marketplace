const { createApp } = Vue;

const API_BASE_URL = 'http://localhost:3000/api';

const app = createApp({
    data() {
        return {
            currentUser: null,
            currentTab: 'dashboard',
            
            // Products
            allProducts: [],
            categories: [],
            showProductForm: false,
            editingProduct: null,
            productForm: {
                nom: '',
                description: '',
                prix: 0,
                prix_promo: null,
                stock: 0,
                categorie_id: 1,
                images: []
            },
            
            // Orders
            allOrders: [],
            selectedOrder: null,
            
            // Promotions
            allPromotions: [],
            showPromoForm: false,
            editingPromo: null,
            promoForm: {
                titre: '',
                description: '',
                reduction: 0,
                reduction_type: 'pourcentage',
                date_debut: '',
                date_fin: ''
            },
            
            // Deliveries
            deliveryUsers: [],
            
            // Statistics
            stats: {
                totalProducts: 0,
                ordersToday: 0,
                monthlyRevenue: 0,
                pendingOrders: 0
            }
        };
    },
    
    computed: {
        /**
         * Retrieve dashboard statistics
         */
        dashboardStats() {
            this.calculateStats();
            return this.stats;
        }
    },
    
    methods: {
        /**
         * Check authentication and load admin data
         */
        async checkAuth() {
            const token = localStorage.getItem('token');
            const user = localStorage.getItem('currentUser');
            
            if (!token || !user) {
                return;
            }
            
            try {
                this.currentUser = JSON.parse(user);
                
                if (this.currentUser.role !== 'admin') {
                    this.currentUser = null;
                    return;
                }
                
                // Load initial data
                await Promise.all([
                    this.loadProducts(),
                    this.loadCategories(),
                    this.loadOrders(),
                    this.loadPromotions(),
                    this.loadDeliveryUsers(),
                    this.calculateStats()
                ]);
            } catch (err) {
                console.error('Auth check failed:', err);
            }
        },
        
        /**
         * API wrapper with authentication
         */
        async apiCall(endpoint, method = 'GET', body = null) {
            const token = localStorage.getItem('token');
            const options = {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            };
            
            if (body) {
                options.body = JSON.stringify(body);
            }
            
            const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
            
            if (!response.ok) {
                throw new Error(`API Error: ${response.status}`);
            }
            
            return await response.json();
        },
        
        /**
         * Load all products
         */
        async loadProducts() {
            try {
                const data = await this.apiCall('/products');
                this.allProducts = data.data || [];
                this.stats.totalProducts = this.allProducts.length;
            } catch (err) {
                console.error('Failed to load products:', err);
            }
        },
        
        /**
         * Load all categories
         */
        async loadCategories() {
            try {
                const data = await this.apiCall('/categories');
                this.categories = data.data || [];
            } catch (err) {
                console.error('Failed to load categories:', err);
            }
        },
        
        /**
         * Get category name by ID
         */
        getCategoryName(categoryId) {
            const cat = this.categories.find(c => c.id === categoryId);
            return cat ? cat.nom : 'N/A';
        },
        
        /**
         * Load all orders
         */
        async loadOrders() {
            try {
                const data = await this.apiCall('/orders/all');
                this.allOrders = data.data || [];
                
                // Calculate today's orders
                const today = new Date().toISOString().split('T')[0];
                this.stats.ordersToday = this.allOrders.filter(o => 
                    o.created_at.split('T')[0] === today
                ).length;
                
                // Calculate pending orders
                this.stats.pendingOrders = this.allOrders.filter(o => 
                    o.statut === 'commandee' || o.statut === 'preparation'
                ).length;
                
                // Add user names to orders for display
                for (let order of this.allOrders) {
                    order.user_nom = order.user_nom || `User #${order.user_id}`;
                    if (!order.created_at) {
                        order.created_at = new Date().toISOString();
                    }
                }
            } catch (err) {
                console.error('Failed to load orders:', err);
            }
        },
        
        /**
         * Load all promotions
         */
        async loadPromotions() {
            try {
                const data = await this.apiCall('/promotions');
                this.allPromotions = data.data || [];
            } catch (err) {
                console.error('Failed to load promotions:', err);
            }
        },
        
        /**
         * Load delivery users (livreurs)
         */
        async loadDeliveryUsers() {
            try {
                const data = await this.apiCall('/users/delivery');
                this.deliveryUsers = data.data || [];
            } catch (err) {
                console.error('Failed to load delivery users:', err);
                // Fallback empty list
                this.deliveryUsers = [];
            }
        },
        
        /**
         * Get delivery count for a user
         */
        getDeliveryCount(deliveryId) {
            const today = new Date().toISOString().split('T')[0];
            return this.allOrders.filter(o => 
                o.statut === 'livraison' && 
                o.rider_id === deliveryId &&
                o.created_at.split('T')[0] === today
            ).length;
        },
        
        /**
         * Calculate dashboard statistics
         */
        async calculateStats() {
            try {
                const today = new Date().toISOString().split('T')[0];
                
                // Monthly revenue
                const now = new Date();
                const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                const monthStartStr = monthStart.toISOString().split('T')[0];
                
                this.stats.monthlyRevenue = this.allOrders
                    .filter(o => o.created_at.split('T')[0] >= monthStartStr && o.statut !== 'annulee')
                    .reduce((sum, o) => sum + parseFloat(o.total_prix || 0), 0);
                
            } catch (err) {
                console.error('Failed to calculate stats:', err);
            }
        },
        
        /**
         * Handle image upload for product
         */
        handleImageUpload(event) {
            const files = event.target.files;
            this.productForm.images = Array.from(files);
        },
        
        /**
         * Save product (create or update)
         */
        async saveProduct() {
            try {
                const method = this.editingProduct ? 'PUT' : 'POST';
                const endpoint = this.editingProduct ? 
                    `/products/${this.editingProduct.id}` : 
                    '/products';
                
                // Send form data with multipart if images
                const formData = new FormData();
                formData.append('nom', this.productForm.nom);
                formData.append('description', this.productForm.description);
                formData.append('prix', this.productForm.prix);
                formData.append('prix_promo', this.productForm.prix_promo || '');
                formData.append('stock', this.productForm.stock);
                formData.append('categorie_id', this.productForm.categorie_id);
                
                // Add images if any
                if (this.productForm.images.length > 0) {
                    for (let image of this.productForm.images) {
                        formData.append('images', image);
                    }
                }
                
                // Make API call with multipart
                const token = localStorage.getItem('token');
                const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                    method,
                    headers: {
                        'Authorization': `Bearer ${token}`
                    },
                    body: formData
                });
                
                if (response.ok) {
                    alert(this.editingProduct ? 'Produit modifié!' : 'Produit créé!');
                    this.showProductForm = false;
                    this.resetProductForm();
                    await this.loadProducts();
                } else {
                    alert('Erreur lors de la sauvegarde');
                }
            } catch (err) {
                console.error('Failed to save product:', err);
                alert('Erreur: ' + err.message);
            }
        },
        
        /**
         * Edit product
         */
        editProduct(product) {
            this.editingProduct = product;
            this.productForm = {
                nom: product.nom,
                description: product.description,
                prix: product.prix,
                prix_promo: product.prix_promo,
                stock: product.stock,
                categorie_id: product.categorie_id,
                images: []
            };
            this.showProductForm = true;
        },
        
        /**
         * Delete product
         */
        async deleteProduct(productId) {
            if (!confirm('Confirmer la suppression?')) return;
            
            try {
                await this.apiCall(`/products/${productId}`, 'DELETE');
                alert('Produit supprimé!');
                await this.loadProducts();
            } catch (err) {
                console.error('Failed to delete product:', err);
                alert('Erreur lors de la suppression');
            }
        },
        
        /**
         * Reset product form
         */
        resetProductForm() {
            this.editingProduct = null;
            this.productForm = {
                nom: '',
                description: '',
                prix: 0,
                prix_promo: null,
                stock: 0,
                categorie_id: 1,
                images: []
            };
        },
        
        /**
         * Save promotion
         */
        async savePromo() {
            try {
                const method = this.editingPromo ? 'PUT' : 'POST';
                const endpoint = this.editingPromo ? 
                    `/promotions/${this.editingPromo.id}` : 
                    '/promotions';
                
                await this.apiCall(endpoint, method, {
                    titre: this.promoForm.titre,
                    description: this.promoForm.description,
                    reduction: this.promoForm.reduction,
                    reduction_type: this.promoForm.reduction_type,
                    date_debut: this.promoForm.date_debut,
                    date_fin: this.promoForm.date_fin,
                    active: true
                });
                
                alert(this.editingPromo ? 'Promo modifiée!' : 'Promo créée!');
                this.showPromoForm = false;
                this.resetPromoForm();
                await this.loadPromotions();
            } catch (err) {
                console.error('Failed to save promo:', err);
                alert('Erreur: ' + err.message);
            }
        },
        
        /**
         * Edit promotion
         */
        editPromo(promo) {
            this.editingPromo = promo;
            this.promoForm = {
                titre: promo.titre,
                description: promo.description,
                reduction: promo.reduction,
                reduction_type: promo.reduction_type,
                date_debut: promo.date_debut,
                date_fin: promo.date_fin
            };
            this.showPromoForm = true;
        },
        
        /**
         * Delete promotion
         */
        async deletePromo(promoId) {
            if (!confirm('Confirmer la suppression?')) return;
            
            try {
                await this.apiCall(`/promotions/${promoId}`, 'DELETE');
                alert('Promo supprimée!');
                await this.loadPromotions();
            } catch (err) {
                console.error('Failed to delete promo:', err);
                alert('Erreur lors de la suppression');
            }
        },
        
        /**
         * Reset promo form
         */
        resetPromoForm() {
            this.editingPromo = null;
            this.promoForm = {
                titre: '',
                description: '',
                reduction: 0,
                reduction_type: 'pourcentage',
                date_debut: '',
                date_fin: ''
            };
        },
        
        /**
         * View order details
         */
        viewOrder(order) {
            this.selectedOrder = order;
            alert(`Commande #${order.id}\n\nClient: ${order.user_nom}\nTotal: ${order.total_prix}€\nStatut: ${order.statut}`);
        },
        
        /**
         * Update order status (progression)
         */
        async updateOrderStatus(orderId) {
            try {
                const currentOrder = this.allOrders.find(o => o.id === orderId);
                if (!currentOrder) return;
                
                const statusFlow = {
                    'commandee': 'preparation',
                    'preparation': 'prete',
                    'prete': 'livraison',
                    'livraison': 'livree'
                };
                
                const nextStatus = statusFlow[currentOrder.statut];
                if (!nextStatus) {
                    alert('Commande terminée');
                    return;
                }
                
                // Update via API - we might need to add this endpoint
                const response = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    },
                    body: JSON.stringify({ statut: nextStatus })
                });
                
                if (response.ok) {
                    alert(`Statut mis à jour: ${nextStatus}`);
                    await this.loadOrders();
                } else {
                    console.log('Status update might not be implemented yet');
                    alert('Endpoint à créer dans le backend');
                }
            } catch (err) {
                console.error('Failed to update order status:', err);
            }
        },
        
        /**
         * Get status label in French
         */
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
        
        /**
         * Format date display
         */
        formatDate(dateString) {
            if (!dateString) return '';
            const date = new Date(dateString);
            return date.toLocaleDateString('fr-FR');
        },
        
        /**
         * Logout
         */
        logout() {
            localStorage.removeItem('token');
            localStorage.removeItem('currentUser');
            this.currentUser = null;
            window.location.href = 'index.html';
        }
    },
    
    mounted() {
        this.checkAuth();
    }
});

app.mount('#app');
