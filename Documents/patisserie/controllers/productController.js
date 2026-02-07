const db = require('../config/database');

/**
 * Cache simple en mémoire pour les requêtes fréquentes
 */
const cache = {
  products: { data: null, timestamp: 0 },
  categories: { data: null, timestamp: 0 }
};

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Récupérer tous les produits avec images en une seule requête optimisée
 */
exports.getAllProducts = (req, res) => {
  // Vérifier cache
  if (cache.products.data && Date.now() - cache.products.timestamp < CACHE_DURATION) {
    return res.json({
      data: cache.products.data,
      cached: true
    });
  }

  const query = `
    SELECT p.id, p.nom, p.description, p.prix, p.prix_promo, p.stock, 
           p.rating, p.nombre_avis, p.categorie_id, c.nom as categorie_nom,
           GROUP_CONCAT(pi.chemin_image ORDER BY pi.ordre SEPARATOR '|') as images
    FROM products p
    JOIN categories c ON p.categorie_id = c.id
    LEFT JOIN product_images pi ON p.id = pi.product_id
    WHERE p.active = TRUE
    GROUP BY p.id
    ORDER BY p.created_at DESC
  `;

  db.query(query, (err, products) => {
    if (err) {
      console.error('Error fetching products:', err);
      return res.status(500).json({ error: 'Erreur lors du chargement des produits' });
    }

    // Parser les images
    const formattedProducts = products.map(p => ({
      ...p,
      images: p.images ? p.images.split('|').map((img, idx) => ({ 
        id: idx + 1, 
        chemin_image: img 
      })) : []
    }));

    // Mettre en cache
    cache.products = { 
      data: formattedProducts, 
      timestamp: Date.now() 
    };

    res.json({ data: formattedProducts });
  });
};

/**
 * Récupérer un produit par ID avec détails complets
 */
exports.getProductById = (req, res) => {
  const { id } = req.params;

  if (!id || isNaN(id)) {
    return res.status(400).json({ error: 'ID invalide' });
  }

  const query = `
    SELECT p.*, c.nom as categorie_nom,
           GROUP_CONCAT(pi.chemin_image ORDER BY pi.ordre SEPARATOR '|') as images
    FROM products p
    JOIN categories c ON p.categorie_id = c.id
    LEFT JOIN product_images pi ON p.id = pi.product_id
    WHERE p.id = ? AND p.active = TRUE
    GROUP BY p.id
  `;

  db.query(query, [id], (err, products) => {
    if (err) {
      console.error('Error fetching product:', err);
      return res.status(500).json({ error: 'Erreur serveur' });
    }
    if (!products.length) {
      return res.status(404).json({ error: 'Produit non trouvé' });
    }

    const product = products[0];
    product.images = product.images ? 
      product.images.split('|').map((img, idx) => ({ id: idx + 1, chemin_image: img })) : [];

    // Récupérer les 5 avis les plus récents
    db.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.nom as user_nom
       FROM reviews r
       LEFT JOIN users u ON r.user_id = u.id
       WHERE r.product_id = ?
       ORDER BY r.created_at DESC LIMIT 5`,
      [id],
      (err, reviews) => {
        product.recent_reviews = err ? [] : reviews;
        res.json(product);
      }
    );
  });
};

/**
 * Créer un produit (admin)
 */
exports.createProduct = (req, res) => {
  const { nom, description, prix, prix_promo, stock, categorie_id } = req.body;
  const userId = req.user?.id;

  // Validation
  if (!nom || !prix || !categorie_id || isNaN(prix)) {
    return res.status(400).json({ error: 'Données invalides' });
  }

  const finalPrix = parseFloat(prix);
  const finalPromoPrice = prix_promo ? parseFloat(prix_promo) : null;
  const finalStock = parseInt(stock) || 100;

  const query = `
    INSERT INTO products (nom, description, prix, prix_promo, stock, categorie_id, created_by, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `;

  db.query(
    query, 
    [nom, description || '', finalPrix, finalPromoPrice, finalStock, categorie_id, userId],
    (err, result) => {
      if (err) {
        console.error('Error creating product:', err);
        return res.status(500).json({ error: 'Erreur lors de la création' });
      }

      // Invalider le cache
      cache.products.data = null;

      res.status(201).json({ 
        message: 'Produit créé avec succès',
        id: result.insertId 
      });
    }
  );
};

/**
 * Mettre à jour un produit
 */
exports.updateProduct = (req, res) => {
  const { id } = req.params;
  const { nom, description, prix, prix_promo, stock } = req.body;

  if (!id || isNaN(id)) {
    return res.status(400).json({ error: 'ID invalide' });
  }

  const query = `
    UPDATE products
    SET nom = COALESCE(?, nom),
        description = COALESCE(?, description),
        prix = COALESCE(?, prix),
        prix_promo = ?,
        stock = COALESCE(?, stock)
    WHERE id = ?
  `;

  db.query(
    query,
    [nom, description, prix ? parseFloat(prix) : null, prix_promo ? parseFloat(prix_promo) : null, stock ? parseInt(stock) : null, id],
    (err, result) => {
      if (err) {
        console.error('Error updating product:', err);
        return res.status(500).json({ error: 'Erreur lors de la mise à jour' });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Produit non trouvé' });
      }

      // Invalider le cache
      cache.products.data = null;

      res.json({ message: 'Produit mis à jour avec succès' });
    }
  );
};

/**
 * Supprimer un produit (soft delete)
 */
exports.deleteProduct = (req, res) => {
  const { id } = req.params;

  const query = 'UPDATE products SET active = 0 WHERE id = ?';

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error('Error deleting product:', err);
      return res.status(500).json({ error: 'Erreur lors de la suppression' });
    }

    cache.products.data = null;
    res.json({ message: 'Produit supprimé' });
  });
};

/**
 * Récupérer toutes les catégories (en cache)
 */
exports.getCategories = (req, res) => {
  // Vérifier cache
  if (cache.categories.data && Date.now() - cache.categories.timestamp < CACHE_DURATION) {
    return res.json({ data: cache.categories.data });
  }

  db.query('SELECT id, nom, description FROM categories ORDER BY nom', (err, categories) => {
    if (err) {
      console.error('Error fetching categories:', err);
      return res.status(500).json({ error: 'Erreur lors du chargement' });
    }

    // Mettre en cache
    cache.categories = { 
      data: categories,
      timestamp: Date.now() 
    };

    res.json({ data: categories });
  });
};

/**
 * Récupérer produits par catégorie
 */
exports.getProductsByCategory = (req, res) => {
  const { categorie_id } = req.params;

  if (!categorie_id || isNaN(categorie_id)) {
    return res.status(400).json({ error: 'Catégorie invalide' });
  }

  const query = `
    SELECT p.id, p.nom, p.description, p.prix, p.prix_promo, p.stock,
           p.rating, p.nombre_avis, c.nom as categorie_nom,
           GROUP_CONCAT(pi.chemin_image ORDER BY pi.ordre LIMIT 1) as image_principale
    FROM products p
    JOIN categories c ON p.categorie_id = c.id
    LEFT JOIN product_images pi ON p.id = pi.product_id
    WHERE p.categorie_id = ? AND p.active = TRUE
    GROUP BY p.id
    ORDER BY p.nom
    LIMIT 100
  `;

  db.query(query, [categorie_id], (err, products) => {
    if (err) {
      console.error('Error fetching products by category:', err);
      return res.status(500).json({ error: 'Erreur serveur' });
    }

    res.json({ data: products });
  });
};

/**
 * Rechercher produits (avec limit et validation)
 */
exports.searchProducts = (req, res) => {
  const { q, limit = 20 } = req.query;

  if (!q || q.length < 2) {
    return res.status(400).json({ error: 'Requête trop courte (min 2 caractères)' });
  }

  const searchTerm = `%${q.substring(0, 100)}%`; // Limiter la longueur
  const safeLimit = Math.min(parseInt(limit) || 20, 100); // Max 100 résultats

  const query = `
    SELECT p.id, p.nom, p.description, p.prix, p.prix_promo, p.stock,
           p.rating, c.nom as categorie_nom
    FROM products p
    JOIN categories c ON p.categorie_id = c.id
    WHERE p.active = TRUE 
      AND (p.nom LIKE ? OR p.description LIKE ?)
    ORDER BY MATCH(p.nom) AGAINST(? IN BOOLEAN MODE) DESC, p.created_at DESC
    LIMIT ?
  `;

  db.query(query, [searchTerm, searchTerm, q, safeLimit], (err, products) => {
    if (err) {
      console.error('Error searching products:', err);
      return res.status(500).json({ error: 'Erreur lors de la recherche' });
    }

    res.json({ data: products });
  });
};
