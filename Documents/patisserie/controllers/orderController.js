const db = require('../config/database');

// Créer une commande depuis le panier
exports.createOrder = (req, res) => {
  const { adresse_livraison, date_livraison, heure_livraison, type_livraison, code_promo, notes } = req.body;
  const user_id = req.user.id;

  if (!adresse_livraison || !date_livraison) {
    return res.status(400).json({ error: 'Adresse et date requises' });
  }

  // Récupérer le panier
  db.query('SELECT product_id, quantite FROM cart WHERE user_id = ?', [user_id], (err, cartItems) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!cartItems.length) return res.status(400).json({ error: 'Panier vide' });

    // Vérifier le stock pour chaque produit
    let processed = 0;
    let totalPrix = 0;
    let stockValid = true;

    cartItems.forEach((item, index) => {
      db.query(
        'SELECT stock, prix, prix_promo FROM products WHERE id = ?',
        [item.product_id],
        (err, products) => {
          if (err || !products.length) {
            stockValid = false;
          } else {
            const product = products[0];
            if (item.quantite > product.stock) {
              stockValid = false;
            }
            const prix = product.prix_promo || product.prix;
            totalPrix += prix * item.quantite;
          }

          processed++;
          if (processed === cartItems.length) {
            if (!stockValid) {
              return res.status(400).json({ error: 'Stock insuffisant pour un ou plusieurs produits' });
            }

            // Valider code promo si fourni
            if (code_promo) {
              validateAndApplyPromo(code_promo, totalPrix, (promo) => {
                createOrderWithItems(promo);
              });
            } else {
              createOrderWithItems(null);
            }
          }
        }
      );
    });

    // Créer la commande
    const createOrderWithItems = (promo) => {
      let reduction = 0;
      if (promo) {
        reduction = promo.reduction_type === 'pourcentage'
          ? totalPrix * (promo.reduction / 100)
          : promo.reduction;
      }

      const finalTotal = Math.max(0, totalPrix - reduction);

      const orderQuery = `
        INSERT INTO orders (
          user_id, type_livraison, adresse_livraison, date_livraison, heure_livraison,
          total_prix, reduction_appliquee, code_promo, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      db.query(
        orderQuery,
        [user_id, type_livraison || 'livraison', adresse_livraison, date_livraison, heure_livraison || null,
         totalPrix, reduction, code_promo || null, notes || null],
        (err, result) => {
          if (err) return res.status(500).json({ error: err.message });

          const orderId = result.insertId;

          // Ajouter les articles à la commande
          let addedItems = 0;
          cartItems.forEach((item) => {
            const itemQuery = `
              INSERT INTO order_items (order_id, product_id, quantite, prix_unitaire)
              SELECT ?, ?, ?, CASE 
                WHEN prix_promo IS NOT NULL THEN prix_promo
                ELSE prix
              END
              FROM products WHERE id = ?
            `;

            db.query(itemQuery, [orderId, item.product_id, item.quantite, item.product_id], (err) => {
              if (!err) {
                // Réduire le stock
                db.query(
                  'UPDATE products SET stock = stock - ? WHERE id = ?',
                  [item.quantite, item.product_id]
                );
              }

              addedItems++;
              if (addedItems === cartItems.length) {
                // Incrémenter usage du code promo
                if (code_promo) {
                  db.query(
                    'UPDATE promo_codes SET utilisation_count = utilisation_count + 1 WHERE code = ?',
                    [code_promo]
                  );
                }

                // Vider le panier
                db.query('DELETE FROM cart WHERE user_id = ?', [user_id]);

                res.status(201).json({
                  message: 'Commande créée avec succès',
                  order_id: orderId,
                  total: finalTotal,
                  reduction: reduction
                });
              }
            });
          });
        }
      );
    };
  });
};

// Valider et appliquer code promo
const validateAndApplyPromo = (code, total, callback) => {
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
    if (err || !codes.length) {
      callback(null);
    } else {
      callback(codes[0]);
    }
  });
};

// Récupérer mes commandes
exports.getMyOrders = (req, res) => {
  const user_id = req.user.id;

  const query = `
    SELECT o.*, COUNT(oi.id) as nombre_articles
    FROM orders o
    LEFT JOIN order_items oi ON o.id = oi.order_id
    WHERE o.user_id = ?
    GROUP BY o.id
    ORDER BY o.created_at DESC
  `;

  db.query(query, [user_id], (err, orders) => {
    if (err) return res.status(500).json({ error: err.message });

    // Récupérer les détails de chaque commande
    let processed = 0;
    orders.forEach((order, index) => {
      db.query(
        `SELECT oi.id, oi.quantite, oi.prix_unitaire, p.nom, p.id as product_id
         FROM order_items oi
         JOIN products p ON oi.product_id = p.id
         WHERE oi.order_id = ?`,
        [order.id],
        (err, items) => {
          if (!err) orders[index].items = items;
          processed++;
          if (processed === orders.length) res.json(orders);
        }
      );
    });

    if (orders.length === 0) res.json(orders);
  });
};

// Récupérer détails d'une commande
exports.getOrderById = (req, res) => {
  const { id } = req.params;
  const user_id = req.user.id;

  db.query(
    'SELECT * FROM orders WHERE id = ? AND user_id = ?',
    [id, user_id],
    (err, orders) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!orders.length) return res.status(404).json({ error: 'Commande non trouvée' });

      const order = orders[0];

      db.query(
        `SELECT oi.id, oi.quantite, oi.prix_unitaire, p.nom, p.id as product_id
         FROM order_items oi
         JOIN products p ON oi.product_id = p.id
         WHERE oi.order_id = ?`,
        [id],
        (err, items) => {
          if (!err) order.items = items;
          res.json(order);
        }
      );
    }
  );
};

// Annuler une commande (avant préparation)
exports.cancelOrder = (req, res) => {
  const { id } = req.params;
  const user_id = req.user.id;

  db.query(
    'SELECT statut FROM orders WHERE id = ? AND user_id = ?',
    [id, user_id],
    (err, orders) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!orders.length) return res.status(404).json({ error: 'Commande non trouvée' });

      if (orders[0].statut !== 'commandee') {
        return res.status(400).json({ error: 'Impossible d\'annuler cette commande' });
      }

      db.query(
        'UPDATE orders SET statut = ? WHERE id = ?',
        ['annulee', id],
        (err) => {
          if (err) return res.status(500).json({ error: err.message });

          // Restaurer le stock
          db.query(
            `SELECT product_id, quantite FROM order_items WHERE order_id = ?`,
            [id],
            (err, items) => {
              if (!err) {
                items.forEach((item) => {
                  db.query(
                    'UPDATE products SET stock = stock + ? WHERE id = ?',
                    [item.quantite, item.product_id]
                  );
                });
              }
            }
          );

          res.json({ message: 'Commande annulée' });
        }
      );
    }
  );
};
