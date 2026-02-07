# 🧁 Gestion de Pâtisserie - Configuration Base de Données

## 📋 Étapes pour configurer la base de données

### 1️⃣ Installer MySQL (si pas encore installé)

**Windows:**
- Télécharge [MySQL Community Server](https://dev.mysql.com/downloads/mysql/)
- Installe avec les paramètres par défaut
- Le serveur démarre automatiquement

**macOS:**
```bash
brew install mysql
brew services start mysql
```

**Linux:**
```bash
sudo apt-get install mysql-server
sudo systemctl start mysql
```

### 2️⃣ Se connecter à MySQL

```bash
mysql -u root -p
# (Appuie sur Entrée si pas de mot de passe)
```

### 3️⃣ Importer la base de données

Copie tout le contenu du fichier `database.sql` et exécute-le dans MySQL :

```bash
mysql -u root < database.sql
```

**OU** via le client MySQL :

```sql
source /chemin/vers/patisserie/database.sql
```

### 4️⃣ Vérifier que tout fonctionne

```bash
mysql -u root
USE patisserie_db;
SHOW TABLES;
SELECT * FROM users;
```

Tu devrais voir 3 utilisateurs de test.

### 5️⃣ Configurer le fichier `.env`

Ouvre le fichier `.env` et vérifie :

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=  # (vide si pas de mot de passe)
DB_NAME=patisserie_db
```

### 6️⃣ Démarrer le serveur

```bash
npm start
```

ou en mode développement avec nodemon :

```bash
npm run dev
```

---

## 🧪 Tester l'API

### Test 1: Inscription

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "nom": "Dupont",
    "prenom": "Jean"
  }'
```

### Test 2: Connexion

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

### Test 3: Récupérer les produits

```bash
curl http://localhost:3000/api/products
```

---

## 📊 Structure de la base de données

### Tables principales

| Table | Fonction |
|-------|----------|
| `users` | Utilisateurs (admin, clients, livreurs) |
| `products` | Produits de pâtisserie |
| `product_images` | Images des produits |
| `categories` | Catégories de produits |
| `orders` | Commandes des clients |
| `order_items` | Articles d'une commande |
| `deliveries` | Livraisons assignées aux livreurs |
| `promotions` | Promotions et réductions |

---

## 🔐 Utilisateurs de test

| Email | Mot de passe | Rôle |
|-------|--------------|------|
| `admin@patisserie.com` | (voir hash) | admin |
| `client@example.com` | (voir hash) | client |
| `livreur@patisserie.com` | (voir hash) | delivery |

> Les mots de passe sont hashés. Modifie-les dans la base via un outil SQL.

---

## ⚠️ Problèmes courants

### "Connexion refusée"
→ Vérifie que MySQL est lancé (`mysql.server status` sur macOS)

### "Accès refusé pour l'utilisateur 'root'"
→ Ton mot de passe MySQL est différent. Mets-le dans `.env`

### "Base de données non trouvée"
→ Réexécute le fichier `database.sql`

---

## ✅ Prochaines étapes

1. ✅ Base de données configurée
2. ⏳ API REST complète
3. ⏳ Frontend intégré
4. ⏳ Authentification JWT
5. ⏳ Gestion des images
6. ⏳ Application mobile livreur
