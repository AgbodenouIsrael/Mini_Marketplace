const express = require('express');
const router = express.Router();
const promoCodeController = require('../controllers/promoCodeController');
const auth = require('../middleware/auth');

// Créer un code promo (admin)
router.post('/', auth.verify, auth.authorize('admin'), promoCodeController.createPromoCode);

// Récupérer tous les codes promo (admin)
router.get('/', auth.verify, auth.authorize('admin'), promoCodeController.getPromoCodes);

// Mettre à jour un code promo (admin)
router.put('/:id', auth.verify, auth.authorize('admin'), promoCodeController.updatePromoCode);

// Supprimer un code promo (admin)
router.delete('/:id', auth.verify, auth.authorize('admin'), promoCodeController.deletePromoCode);

module.exports = router;
