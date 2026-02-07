const db = require('../config/database');

// Ajouter au panier ou modifier quantité
exports.addToCart = (req, res) => {
  const { product_id, quantite } = req.body;
  const user_id = req.user.id;

  if (!product_id || !quantite || quantite < 1) {
    return res.status(400).json({ error: 'Données invalides' });
  }

  // Vérifier le stock
  db.query('SELECT stock, prix FROM products WHERE id = ?', [product_id], (err, products) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!products.length) return res.status(404).json({ error: 'Produit non trouvé' });

    const product = products[0];
    if (quantite > product.stock) {
      return res.status(400).json({ error: `Stock insuffisant. Disponible: ${product.stock}` });
    }

    // Ajouter ou mettre à jour le panier
    const query = `
      INSERT INTO cart (user_id, product_id, quantite, prix_unitaire)
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE quantite = quantite + ?
    `;

    db.query(query, [user_id, product_id, quantite, product.prix, quantite], (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ message: 'Produit ajouté au panier' });
    });
  });
};

// Récupérer le panier
exports.getCart = (req, res) => {
  const user_id = req.user.id;

  const query = `
    SELECT c.id, c.quantite, p.id as product_id, p.nom, p.description,
           CASE 
             WHEN p.prix_promo IS NOT NULL THEN p.prix_promo
             ELSE p.prix
           END as prix,
           c.prix_unitaire,
           (c.quantite * CASE 
             WHEN p.prix_promo IS NOT NULL THEN p.prix_promo
             ELSE p.prix
           END) as sous_total
    FROM cart c
    JOIN products p ON c.product_id = p.id
    WHERE c.user_id = ?
    ORDER BY c.added_at DESC
  `;

  db.query(query, [user_id], (err, items) => {
    if (err) return res.status(500).json({ error: err.message });

    let total = 0;
    items.forEach(item => {
      total += item.sous_total;
    });

    res.json({
      items: items,
      total: parseFloat(total.toFixed(2)),
      nombre_articles: items.length
    });
  });
};

// Modifier quantité dans le panier
exports.updateCartItem = (req, res) => {
  const { cart_id } = req.params;
  const { quantite } = req.body;
  const user_id = req.user.id;

  if (!quantite || quantite < 1) {
    return res.status(400).json({ error: 'Quantité invalide' });
  }

  // Vérifier que l'article appartient à l'utilisateur
  db.query('SELECT product_id FROM cart WHERE id = ? AND user_id = ?', [cart_id, user_id], (err, items) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!items.length) return res.status(404).json({ error: 'Article non trouvé' });

    // Vérifier le stock
    db.query('SELECT stock FROM products WHERE id = ?', [items[0].product_id], (err, products) => {
      if (err) return res.status(500).json({ error: err.message });

      const product = products[0];
      if (quantite > product.stock) {
        return res.status(400).json({ error: `Stock insuffisant. Disponible: ${product.stock}` });
      }

      // Mettre à jour
      const query = 'UPDATE cart SET quantite = ? WHERE id = ? AND user_id = ?';
      db.query(query, [quantite, cart_id, user_id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Panier mis à jour' });
      });
    });
  });
};

// Supprimer un article du panier
exports.removeFromCart = (req, res) => {
  const { cart_id } = req.params;
  const user_id = req.user.id;

  db.query('DELETE FROM cart WHERE id = ? AND user_id = ?', [cart_id, user_id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Article supprimé du panier' });
  });
};

// Vider le panier
exports.clearCart = (req, res) => {
  const user_id = req.user.id;

  db.query('DELETE FROM cart WHERE user_id = ?', [user_id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Panier vidé' });
  });
};

// Valider un code promo
exports.validatePromoCode = (req, res) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({ error: 'Code requis' });
  }

  const query = `
    SELECT id, reduction, reduction_type, max_utilisation, utilisation_count
    FROM promo_codes
    WHERE code = ?
      AND active = TRUE
      AND (date_debut IS NULL OR date_debut <= CURDATE())
      AND (date_fin IS NULL OR date_fin >= CURDATE())
      AND (max_utilisation IS NULL OR utilisation_count < max_utilisation)
  `;

  db.query(query, [code], (err, codes) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!codes.length) return res.status(404).json({ error: 'Code invalide ou expiré' });

    const promo = codes[0];
    res.json({
      valid: true,
      reduction: promo.reduction,
      reduction_type: promo.reduction_type,
      promo_id: promo.id
    });
  });
};
