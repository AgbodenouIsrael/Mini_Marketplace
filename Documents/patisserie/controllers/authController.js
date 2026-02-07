const pool = require('../config/database');
const { hashPassword, comparePassword, generateToken } = require('../config/auth');

// Inscription
async function register(req, res) {
  try {
    const { email, password, nom, prenom, telephone } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email et mot de passe requis' });
    }

    const conn = await pool.getConnection();
    
    // Vérifier si l'email existe
    const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      conn.release();
      return res.status(400).json({ error: 'Email déjà utilisé' });
    }

    // Hasher le mot de passe
    const hashedPassword = await hashPassword(password);

    // Créer l'utilisateur
    const [result] = await conn.query(
      'INSERT INTO users (email, password, nom, prenom, telephone, role) VALUES (?, ?, ?, ?, ?, ?)',
      [email, hashedPassword, nom || '', prenom || '', telephone || '', 'client']
    );

    const userId = result.insertId;
    const user = { id: userId, email, role: 'client' };
    const token = generateToken(user);

    conn.release();

    res.status(201).json({
      message: 'Inscription réussie',
      token,
      user
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

// Connexion
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email et mot de passe requis' });
    }

    const conn = await pool.getConnection();
    const [users] = await conn.query('SELECT * FROM users WHERE email = ?', [email]);

    if (users.length === 0) {
      conn.release();
      return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    }

    const user = users[0];
    const passwordMatch = await comparePassword(password, user.password);

    if (!passwordMatch) {
      conn.release();
      return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    }

    const token = generateToken(user);
    conn.release();

    res.json({
      message: 'Connexion réussie',
      token,
      user: { id: user.id, email: user.email, role: user.role, nom: user.nom }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

// Récupérer le profil
async function getProfile(req, res) {
  try {
    const conn = await pool.getConnection();
    const [users] = await conn.query('SELECT id, email, role, nom, prenom, telephone, adresse FROM users WHERE id = ?', [req.user.id]);
    conn.release();

    if (users.length === 0) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    res.json(users[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

module.exports = {
  register,
  login,
  getProfile
};
