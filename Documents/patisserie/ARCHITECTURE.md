# 🚀 PHASE 1 - Architecture Backend Complète

## ✅ Ce qui vient d'être créé

### 📁 Structure du projet

```
patisserie/
├── config/
│   ├── database.js          # Configuration MySQL
│   └── auth.js              # Gestion tokens JWT + crypto
├── controllers/
│   ├── authController.js    # Register, login, profile
│   ├── productController.js # Gestion produits
│   └── orderController.js   # Gestion commandes
├── middleware/
│   └── auth.js              # Auth et autorisation par rôle
├── routes/
│   ├── auth.js              # Routes authentification
│   ├── products.js          # Routes produits
│   └── orders.js            # Routes commandes
├── public/                  # Frontend (HTML/CSS/JS)
├── uploads/                 # Dossier uploads images
├── index.js                 # Serveur principal
├── database.sql             # Schéma MySQL
├── .env                     # Variables d'environnement
├── DB_SETUP.md              # Guide installation BD
└── package.json             # Dépendances npm
```

---

## 🔐 Architecture d'authentification

### Flux d'authentification

```
1. Client → POST /api/auth/register
2. Serveur → Hash mot de passe + Insert en BD
3. Serveur → Générer JWT token
4. Client → Stocke token en localStorage
5. Requêtes futures → Header: "Authorization: Bearer <TOKEN>"
6. Middleware → Vérifie token + rôle
```

### Rôles disponibles

- **admin** : Peut créer produits, voir toutes les commandes
- **client** : Peut passer commandes, voir ses commandes
- **delivery** : Peut voir ses livraisons assignées

---

## 📊 Base de données

### 8 tables créées

1. **users** - Authentification + profils
2. **categories** - Catégories produits
3. **products** - Produits pâtisserie
4. **product_images** - Images produits
5. **orders** - Commandes clients
6. **order_items** - Articles d'une commande
7. **deliveries** - Livraisons assignées
8. **promotions** - Promotions et réductions

---

## 📡 API REST créée

### Routes authentification
```
POST   /api/auth/register         # Inscription
POST   /api/auth/login            # Connexion
GET    /api/auth/profile          # Récupérer profil (authentifié)
```

### Routes produits
```
GET    /api/products              # Tous les produits
GET    /api/products/:id          # Un produit
POST   /api/products              # Créer produit (admin)
GET    /api/products/categories   # Catégories
```

### Routes commandes
```
POST   /api/orders                # Créer commande
GET    /api/orders                # Mes commandes
GET    /api/orders/:id            # Détails commande
```

---

## 🛠️ Technologies utilisées

| Composant | Technologie |
|-----------|-------------|
| Backend | Node.js + Express |
| Base de données | MySQL |
| Authentification | JWT + bcryptjs |
| Uploads | Multer |
| Variables d'env | dotenv |
| CORS | express-cors |

---

## 🚀 Comment démarrer

### 1. Configuration BD
```bash
cd patisserie
# Ouvre terminal MySQL et importe database.sql
mysql -u root < database.sql
```

### 2. Variables d'environnement
```
Vérifie .env avec tes paramètres MySQL
```

### 3. Démarrer le serveur
```bash
npm start          # Production
npm run dev        # Développement (avec nodemon)
```

### 4. Tester l'API
```bash
# Inscription
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"123"}'

# Récupérer produits
curl http://localhost:3000/api/products
```

---

## 📋 Prochaines étapes (PHASE 1 suite)

- [ ] Gestion complète des images (upload, compression)
- [ ] Créer page client pour consommer l'API
- [ ] Créer tableau de bord admin
- [ ] Tests unitaires
- [ ] Validation des données robuste

---

## 📞 Support

Besoin d'aide ?
- Consulte `DB_SETUP.md` pour la BD
- Check les logs serveur pour les erreurs
- Vérifie le fichier `.env`

---

**Status:** ✅ PHASE 1 - Architecture backend complète et fonctionnelle
