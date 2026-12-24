-- Table des commandes (coordonnées saisies sur le site avant le paiement PayPal)
CREATE TABLE IF NOT EXISTS commandes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cree_le TEXT NOT NULL,
  produit TEXT NOT NULL,
  options TEXT,
  montant REAL NOT NULL,
  nom TEXT NOT NULL,
  email TEXT NOT NULL,
  tel TEXT,
  adresse TEXT NOT NULL,
  cp TEXT NOT NULL,
  ville TEXT NOT NULL,
  pays TEXT NOT NULL,
  langue TEXT,
  page TEXT,
  payee INTEGER NOT NULL DEFAULT 0,  -- 1 quand le propriétaire a vérifié le paiement dans PayPal (page /admin/commandes)
  payee_le TEXT
);
CREATE INDEX IF NOT EXISTS commandes_cree_le ON commandes (cree_le);
-- Conservation (politique de confidentialité) : non payées effacées après 30 jours, payées après 3 ans (tâche planifiée du worker)
