const express = require('express');
const productController = require('../controllers/productController');
const auth = require('../middleware/auth');

const router = express.Router();

// Routes publiques
router.get('/', productController.getAllProducts);
router.get('/search', productController.searchProducts);
router.get('/categories', productController.getCategories);
router.get('/category/:categorie_id', productController.getProductsByCategory);
router.get('/:id', productController.getProductById);

// Routes administrateur
router.post('/', auth.verify, auth.authorize('admin'), productController.createProduct);
router.put('/:id', auth.verify, auth.authorize('admin'), productController.updateProduct);

module.exports = router;
