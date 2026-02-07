# 📦 PHASE 2 — Enrichissement BD & API ✅

## 🎯 Objectif atteint

Phase 2 transforme le backend avec des **fonctionnalités essentielles** :
- ✅ **Stock produits** (gestion inventaire)
- ✅ **Prix promotionnels** (promo automatique)
- ✅ **Système d'avis/ratings** (notation produits)
- ✅ **Gestion promotions** (codes, réductions)
- ✅ **Recherche produits** (par catégorie, recherche textuelle)

---

## 📊 Changements à la BD

### Nouvelles colonnes `products`
```sql
- prix_promo DECIMAL(10, 2)  -- Prix en promotion
- stock INT DEFAULT 100       -- Quantité disponible
- rating DECIMAL(3, 2)        -- Note moyenne (1-5)
- nombre_avis INT             -- Nombre d'avis reçus
```

### Nouvelle table `reviews`
```sql
CREATE TABLE reviews (
  id INT PRIMARY KEY,
  product_id INT,
  user_id INT,
  rating INT (1-5),
  comment TEXT,
  created_at TIMESTAMP
)
```

Table pour les **avis clients** avec unicité par utilisateur/produit.

---

## 🚀 Nouveaux Endpoints API

### 📦 Produits enrichis

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/products` | Tous produits + prix final (promo) |
| `GET` | `/api/products/:id` | Détails + images + 5 derniers avis |
| `GET` | `/api/products/category/:id` | Produits par catégorie |
| `GET` | `/api/products/search?q=...` | Recherche texte |
| `POST` | `/api/products` | Créer produit (admin) |
| `PUT` | `/api/products/:id` | Modifier produit (admin) |

### ⭐ Avis clients

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/reviews` | Ajouter un avis (auth) |
| `GET` | `/api/reviews/product/:id` | Avis d'un produit |
| `DELETE` | `/api/reviews/:id` | Supprimer son avis |

### 🎉 Promotions

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/promotions` | Promotions actives |
| `POST` | `/api/promotions` | Créer (admin) |
| `PUT` | `/api/promotions/:id` | Modifier (admin) |
| `DELETE` | `/api/promotions/:id` | Supprimer (admin) |

---

## 🧪 Tests API

### 1️⃣ Récupérer produits avec prix promo
```bash
curl http://localhost:3000/api/products
```

Réponse :
```json
[
  {
    "id": 1,
    "nom": "Croissant",
    "prix": 3.50,
    "prix_promo": 2.99,
    "prix_final": 2.99,
    "stock": 50,
    "rating": 4.5,
    "nombre_avis": 12
  }
]
```

### 2️⃣ Ajouter un avis
```bash
curl -X POST http://localhost:3000/api/reviews \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": 1,
    "rating": 5,
    "comment": "Excellent croissant!"
  }'
```

### 3️⃣ Créer une promotion
```bash
curl -X POST http://localhost:3000/api/promotions \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "titre": "Weekend Spécial",
    "reduction": 20,
    "date_debut": "2026-01-31",
    "date_fin": "2026-02-02",
    "product_id": 1
  }'
```

### 4️⃣ Rechercher produits
```bash
curl http://localhost:3000/api/products/search?q=croissant
```

---

## 📁 Fichiers modifiés/créés

```
✅ database.sql
   - Table products enrichie
   - Nouvelle table reviews

✅ controllers/productController.js
   - Nouvelle logique complète
   - Support stock + promo + prix final
   - Recherche et filtrage

✅ controllers/reviewController.js (NEW)
   - Gestion des avis
   - Calcul rating moyen auto

✅ controllers/promotionController.js (NEW)
   - Gestion promotions
   - Filtrage par dates

✅ routes/products.js
   - Routes enrichies

✅ routes/reviews.js (NEW)
   - Routes avis

✅ routes/promotions.js (NEW)
   - Routes promotions

✅ middleware/auth.js
   - Amélioration cohérence

✅ index.js
   - Import nouvelles routes
```

---

## 🔥 Prochaines étapes (Phase 3)

**Système de panier & commandes avancées:**
- ✅ Panier persistant (localStorage + BD)
- ✅ Validation quantités/stock
- ✅ Calcul total avec promos
- ✅ Dates/horaires livraison
- ✅ Choix livraison vs retrait

**Action:** Implémenter table `cart` + endpoint POST `/api/orders`

---

## 🚀 Commandes pour tester

```bash
# Installation dépendances
npm install

# Lancer le serveur
npm start

# En dev avec auto-reload
npm run dev
```

---

## ✅ Validations effectuées

- ✅ Aucune erreur de syntaxe
- ✅ Dépendances OK
- ✅ Routes correctement intégrées
- ✅ Middleware cohérent

**Tout est prêt pour le frontend Phase 3 ! 🎉**
