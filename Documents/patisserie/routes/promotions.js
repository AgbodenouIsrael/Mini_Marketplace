const express = require('express');
const router = express.Router();
const promotionController = require('../controllers/promotionController');
const auth = require('../middleware/auth');

// Récupérer les promotions actives (public)
router.get('/', promotionController.getActivePromotions);

// Créer une promotion (admin)
router.post('/', auth.verify, auth.authorize('admin'), promotionController.createPromotion);

// Mettre à jour une promotion (admin)
router.put('/:id', auth.verify, auth.authorize('admin'), promotionController.updatePromotion);

// Supprimer une promotion (admin)
router.delete('/:id', auth.verify, auth.authorize('admin'), promotionController.deletePromotion);

module.exports = router;
