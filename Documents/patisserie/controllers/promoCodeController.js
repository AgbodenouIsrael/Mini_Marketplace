const db = require('../config/database');

// Créer un code promo (admin)
exports.createPromoCode = (req, res) => {
  const { code, reduction, reduction_type, max_utilisation, date_debut, date_fin } = req.body;
  const user_id = req.user.id;

  if (!code || !reduction) {
    return res.status(400).json({ error: 'Données invalides' });
  }

  const query = `
    INSERT INTO promo_codes (code, reduction, reduction_type, max_utilisation, date_debut, date_fin, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(query, [code.toUpperCase(), reduction, reduction_type || 'pourcentage', max_utilisation || null, date_debut, date_fin, user_id], (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ error: 'Code déjà existant' });
      }
      return res.status(500).json({ error: err.message });
    }
    res.status(201).json({ message: 'Code promo créé', id: result.insertId });
  });
};

// Récupérer tous les codes promo (admin)
exports.getPromoCodes = (req, res) => {
  const query = `
    SELECT id, code, reduction, reduction_type, max_utilisation, utilisation_count,
           date_debut, date_fin, active, created_at
    FROM promo_codes
    ORDER BY created_at DESC
  `;

  db.query(query, (err, codes) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(codes);
  });
};

// Mettre à jour un code promo (admin)
exports.updatePromoCode = (req, res) => {
  const { id } = req.params;
  const { reduction, max_utilisation, active, date_fin } = req.body;

  const query = `
    UPDATE promo_codes
    SET reduction = COALESCE(?, reduction),
        max_utilisation = COALESCE(?, max_utilisation),
        active = COALESCE(?, active),
        date_fin = COALESCE(?, date_fin)
    WHERE id = ?
  `;

  db.query(query, [reduction, max_utilisation, active, date_fin, id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Code promo mis à jour' });
  });
};

// Supprimer un code promo (admin)
exports.deletePromoCode = (req, res) => {
  const { id } = req.params;

  db.query('DELETE FROM promo_codes WHERE id = ?', [id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Code promo supprimé' });
  });
};
