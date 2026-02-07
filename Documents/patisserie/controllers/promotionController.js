const db = require('../config/database');

// Créer une promotion (admin)
exports.createPromotion = (req, res) => {
  const { titre, description, reduction, date_debut, date_fin, product_id } = req.body;
  const user_id = req.user.id;

  if (!titre || !reduction) {
    return res.status(400).json({ error: 'Données invalides' });
  }

  const query = `
    INSERT INTO promotions (titre, description, reduction, date_debut, date_fin, product_id, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(query, [titre, description, reduction, date_debut, date_fin, product_id, user_id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ message: 'Promotion créée', id: result.insertId });
  });
};

// Récupérer toutes les promotions actives
exports.getActivePromotions = (req, res) => {
  const query = `
    SELECT p.*, pr.nom as product_name, pr.prix
    FROM promotions p
    LEFT JOIN products pr ON p.product_id = pr.id
    WHERE p.active = TRUE 
      AND (p.date_debut IS NULL OR p.date_debut <= CURDATE())
      AND (p.date_fin IS NULL OR p.date_fin >= CURDATE())
    ORDER BY p.created_at DESC
  `;

  db.query(query, (err, promotions) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(promotions);
  });
};

// Mettre à jour une promotion
exports.updatePromotion = (req, res) => {
  const { id } = req.params;
  const { titre, description, reduction, date_debut, date_fin, active } = req.body;

  const query = `
    UPDATE promotions
    SET titre = COALESCE(?, titre),
        description = COALESCE(?, description),
        reduction = COALESCE(?, reduction),
        date_debut = COALESCE(?, date_debut),
        date_fin = COALESCE(?, date_fin),
        active = COALESCE(?, active)
    WHERE id = ?
  `;

  db.query(query, [titre, description, reduction, date_debut, date_fin, active, id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Promotion mise à jour' });
  });
};

// Supprimer une promotion
exports.deletePromotion = (req, res) => {
  const { id } = req.params;

  db.query('DELETE FROM promotions WHERE id = ?', [id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Promotion supprimée' });
  });
};
