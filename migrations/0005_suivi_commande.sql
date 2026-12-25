-- Lien privé « Suivre ma commande » : code aléatoire propre à chaque commande (option C du plan compte client).
-- Ajout d'une colonne et d'un index seulement (rien n'est supprimé).
ALTER TABLE commandes ADD COLUMN suivi TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS commandes_suivi ON commandes(suivi);
