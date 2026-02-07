const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const auth = require('../middleware/auth');

// Ajouter un avis (authentifié)
router.post('/', auth.verify, reviewController.addReview);

// Récupérer les avis d'un produit (public)
router.get('/product/:product_id', reviewController.getProductReviews);

// Supprimer un avis (propriétaire ou admin)
router.delete('/:review_id', auth.verify, reviewController.deleteReview);

module.exports = router;
