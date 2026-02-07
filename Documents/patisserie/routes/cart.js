const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const auth = require('../middleware/auth');

// Ajouter au panier (authentifié)
router.post('/', auth.verify, cartController.addToCart);

// Récupérer le panier
router.get('/', auth.verify, cartController.getCart);

// Modifier quantité dans le panier
router.put('/:cart_id', auth.verify, cartController.updateCartItem);

// Supprimer un article du panier
router.delete('/:cart_id', auth.verify, cartController.removeFromCart);

// Vider le panier
router.delete('/clear/all', auth.verify, cartController.clearCart);

// Valider un code promo
router.post('/validate-promo', cartController.validatePromoCode);

module.exports = router;
