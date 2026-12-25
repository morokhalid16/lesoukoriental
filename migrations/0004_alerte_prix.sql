-- Contrôle des prix par le serveur : alerte quand le prix ou le total affiché au client ne correspond pas au catalogue,
-- ou quand la quantité dépasse le stock. Ajout d'une colonne seulement (rien n'est supprimé).
ALTER TABLE commandes ADD COLUMN alerte TEXT;
