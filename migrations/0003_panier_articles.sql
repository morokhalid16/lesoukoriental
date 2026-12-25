-- Panier : une ligne par article d'une commande (la commande garde le sous-total, la livraison et le total)
CREATE TABLE IF NOT EXISTS commande_articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  commande_id INTEGER NOT NULL,
  produit TEXT NOT NULL,
  options TEXT,
  prix REAL NOT NULL,
  quantite INTEGER NOT NULL,
  categorie TEXT
);
CREATE INDEX IF NOT EXISTS commande_articles_commande ON commande_articles (commande_id);
