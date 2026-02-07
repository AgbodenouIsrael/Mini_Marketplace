const db = require('../config/database');

// Ajouter un avis
exports.addReview = (req, res) => {
  const { product_id, rating, comment } = req.body;
  const user_id = req.user.id;

  if (!product_id || !rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Données invalides' });
  }

  const query = `
    INSERT INTO reviews (product_id, user_id, rating, comment)
    VALUES (?, ?, ?, ?)
  `;

  db.query(query, [product_id, user_id, rating, comment], (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ error: 'Vous avez déjà donné un avis pour ce produit' });
      }
      return res.status(500).json({ error: err.message });
    }

    // Mettre à jour la note moyenne du produit
    updateProductRating(product_id);

    res.status(201).json({ message: 'Avis ajouté avec succès', id: result.insertId });
  });
};

// Récupérer les avis d'un produit
exports.getProductReviews = (req, res) => {
  const { product_id } = req.params;

  const query = `
    SELECT r.id, r.rating, r.comment, r.created_at, u.nom, u.prenom
    FROM reviews r
    JOIN users u ON r.user_id = u.id
    WHERE r.product_id = ?
    ORDER BY r.created_at DESC
  `;

  db.query(query, [product_id], (err, reviews) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(reviews);
  });
};

// Mettre à jour la note moyenne
const updateProductRating = (product_id) => {
  const query = `
    UPDATE products
    SET rating = (SELECT AVG(rating) FROM reviews WHERE product_id = ?),
        nombre_avis = (SELECT COUNT(*) FROM reviews WHERE product_id = ?)
    WHERE id = ?
  `;

  db.query(query, [product_id, product_id, product_id], (err) => {
    if (err) console.error('Erreur mise à jour rating:', err);
  });
};

// Supprimer un avis (propriétaire ou admin)
exports.deleteReview = (req, res) => {
  const { review_id } = req.params;
  const user_id = req.user.id;
  const user_role = req.user.role;

  const query = `
    SELECT product_id, user_id FROM reviews WHERE id = ?
  `;

  db.query(query, [review_id], (err, reviews) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!reviews.length) return res.status(404).json({ error: 'Avis non trouvé' });

    const review = reviews[0];
    if (review.user_id !== user_id && user_role !== 'admin') {
      return res.status(403).json({ error: 'Non autorisé' });
    }

    const deleteQuery = 'DELETE FROM reviews WHERE id = ?';
    db.query(deleteQuery, [review_id], (err) => {
      if (err) return res.status(500).json({ error: err.message });

      updateProductRating(review.product_id);
      res.json({ message: 'Avis supprimé' });
    });
  });
};
