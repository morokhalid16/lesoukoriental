-- Remises du panier : détail des remises appliquées par le serveur (coffret, lot, précommande, bienvenue).
-- Ajout d'une colonne seulement (rien n'est supprimé). La table « abonnes » de la newsletter est créée par Nora (son ticket).
ALTER TABLE commandes ADD COLUMN remises TEXT;
