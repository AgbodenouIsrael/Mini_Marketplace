# 🛒 PHASE 3 — Système de Panier & Commandes Avancées ✅

## 🎯 Objectif atteint

Phase 3 crée le **système complet de panier et commandes** avec :
- ✅ **Panier persistant** (BD + localStorage)
- ✅ **Validation stock** (vérification automatique)
- ✅ **Codes promo** (montant ou pourcentage)
- ✅ **Types livraison** (livraison vs retrait)
- ✅ **Dates/horaires** (sélection flexe)
- ✅ **Annulation commandes** (restauration stock)

---

## 📊 Changements à la BD

### Table `orders` enrichie
```sql
- type_livraison ENUM('livraison', 'retrait')
- date_livraison DATETIME NOT NULL
- heure_livraison VARCHAR(10)
- reduction_appliquee DECIMAL(10, 2)
- code_promo VARCHAR(50)
```

### Nouvelle table `cart`
```sql
CREATE TABLE cart (
  id INT PRIMARY KEY,
  user_id INT,
  product_id INT,
  quantite INT,
  prix_unitaire DECIMAL,
  added_at TIMESTAMP
)
```
Panier persistant pour chaque utilisateur.

### Nouvelle table `promo_codes`
```sql
CREATE TABLE promo_codes (
  id INT PRIMARY KEY,
  code VARCHAR(50) UNIQUE,
  reduction DECIMAL(5, 2),
  reduction_type ENUM('montant', 'pourcentage'),
  max_utilisation INT,
  utilisation_count INT,
  date_debut DATE,
  date_fin DATE,
  active BOOLEAN
)
```

---

## 🚀 Nouveaux Endpoints API

### 🛒 Panier

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/cart` | Ajouter au panier (auth) |
| `GET` | `/api/cart` | Récupérer mon panier |
| `PUT` | `/api/cart/:cart_id` | Modifier quantité |
| `DELETE` | `/api/cart/:cart_id` | Supprimer article |
| `DELETE` | `/api/cart/clear/all` | Vider panier |
| `POST` | `/api/cart/validate-promo` | Valider code promo |

### 📦 Commandes enrichies

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/orders` | Créer commande du panier |
| `GET` | `/api/orders` | Mes commandes |
| `GET` | `/api/orders/:id` | Détails commande |
| `PUT` | `/api/orders/:id/cancel` | Annuler commande |

### 🎟️ Codes promo (Admin)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/promo-codes` | Créer code promo |
| `GET` | `/api/promo-codes` | Tous codes promo |
| `PUT` | `/api/promo-codes/:id` | Modifier code |
| `DELETE` | `/api/promo-codes/:id` | Supprimer code |

---

## 🧪 Tests API

### 1️⃣ Ajouter au panier
```bash
curl -X POST http://localhost:3000/api/cart \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": 1,
    "quantite": 2
  }'
```

Réponse :
```json
{ "message": "Produit ajouté au panier" }
```

### 2️⃣ Récupérer le panier
```bash
curl http://localhost:3000/api/cart \
  -H "Authorization: Bearer <TOKEN>"
```

Réponse :
```json
{
  "items": [
    {
      "id": 1,
      "product_id": 1,
      "nom": "Croissant",
      "quantite": 2,
      "prix": 2.99,
      "sous_total": 5.98
    }
  ],
  "total": 5.98,
  "nombre_articles": 1
}
```

### 3️⃣ Créer un code promo (admin)
```bash
curl -X POST http://localhost:3000/api/promo-codes \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "code": "WEEKEND20",
    "reduction": 20,
    "reduction_type": "pourcentage",
    "date_debut": "2026-01-31",
    "date_fin": "2026-02-02"
  }'
```

### 4️⃣ Valider un code promo
```bash
curl -X POST http://localhost:3000/api/cart/validate-promo \
  -H "Content-Type: application/json" \
  -d '{"code": "WEEKEND20"}'
```

Réponse :
```json
{
  "valid": true,
  "reduction": 20,
  "reduction_type": "pourcentage",
  "promo_id": 1
}
```

### 5️⃣ Créer une commande
```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "adresse_livraison": "123 Rue de la Paix, Paris 75001",
    "date_livraison": "2026-02-01",
    "heure_livraison": "14:00",
    "type_livraison": "livraison",
    "code_promo": "WEEKEND20",
    "notes": "Sonner avant de livrer"
  }'
```

Réponse :
```json
{
  "message": "Commande créée avec succès",
  "order_id": 1,
  "total": 4.78,
  "reduction": 1.20
}
```

### 6️⃣ Récupérer mes commandes
```bash
curl http://localhost:3000/api/orders \
  -H "Authorization: Bearer <TOKEN>"
```

### 7️⃣ Annuler une commande
```bash
curl -X PUT http://localhost:3000/api/orders/1/cancel \
  -H "Authorization: Bearer <TOKEN>"
```

---

## 📁 Fichiers créés/modifiés

```
✅ database.sql
   - Table orders enrichie
   - Nouvelle table cart
   - Nouvelle table promo_codes

✅ controllers/cartController.js (NEW)
   - Gestion panier
   - Validation stock
   - Validation codes promo

✅ controllers/promoCodeController.js (NEW)
   - Gestion codes promo
   - Vérification validité

✅ controllers/orderController.js
   - Rewrite complet
   - Validation stock et promo
   - Restauration stock si annulation

✅ routes/cart.js (NEW)
   - Routes panier

✅ routes/promo-codes.js (NEW)
   - Routes codes promo

✅ routes/orders.js
   - Nouvelle route cancel

✅ index.js
   - Import nouvelles routes
```

---

## ✨ Fonctionnalités détaillées

### Validation Stock
- ✅ Vérifie stock avant ajout au panier
- ✅ Vérifie stock avant création commande
- ✅ Restaure stock si annulation

### Codes Promo
- ✅ Type montant ou pourcentage
- ✅ Validation dates (début/fin)
- ✅ Limite utilisation (max_utilisation)
- ✅ Compte utilisation automatique

### Panier Persistant
- ✅ Stocké en BD (pas juste localStorage)
- ✅ Calcul automatique total
- ✅ Compte articles
- ✅ Unique produit/utilisateur

### Types Livraison
- ✅ Livraison (avec adresse)
- ✅ Retrait (point de vente)
- ✅ Dates et horaires flexibles

---

## 🔥 Prochaines étapes (Phase 4)

**Frontend client complet:**
- ✅ Catalogue responsive
- ✅ Panier Vue.js
- ✅ Validation commande
- ✅ Suivi en temps réel

**Action:** Créer interface HTML/CSS/JS pour client

---

## ✅ Validations effectuées

- ✅ Aucune erreur de syntaxe
- ✅ Dépendances OK
- ✅ Routes intégrées
- ✅ Logique stock validée
- ✅ Gestion promo OK

**Tout est prêt pour le frontend Phase 4 ! 🎉**
