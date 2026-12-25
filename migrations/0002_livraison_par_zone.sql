-- Livraison par zone : code du pays, zone, frais de livraison et total payé (produit + livraison)
ALTER TABLE commandes ADD COLUMN pays_code TEXT;
ALTER TABLE commandes ADD COLUMN zone TEXT;
ALTER TABLE commandes ADD COLUMN livraison REAL;
ALTER TABLE commandes ADD COLUMN total REAL;
