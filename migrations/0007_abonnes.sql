-- Newsletter : inscriptions (pied de page et case du panier). Création d'une table seulement (rien n'est supprimé).
-- Noms convenus avec Adam (remise de bienvenue) : table « abonnes », « email » en minuscules et unique,
-- « etat » = 'en_attente' | 'confirme' | 'desinscrit' (les deux premiers donnent droit aux 5 € de bienvenue).
CREATE TABLE IF NOT EXISTS abonnes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,            -- en minuscules
  etat TEXT NOT NULL DEFAULT 'en_attente' CHECK (etat IN ('en_attente', 'confirme', 'desinscrit')),
  cree_le TEXT NOT NULL,                 -- date de la première inscription (ISO)
  maj_le TEXT NOT NULL,                  -- date du dernier changement d'état
  langue TEXT,                           -- fr, en, es, ar
  source TEXT,                           -- 'pied_de_page' ou 'panier'
  consentement_le TEXT,                  -- preuve du consentement : date...
  consentement_texte TEXT,               -- ... et texte exact affiché à côté du bouton ou de la case
  confirme_le TEXT,                      -- date de confirmation (double opt-in, quand l'envoi d'e-mails existera)
  desinscrit_le TEXT,
  jeton TEXT NOT NULL UNIQUE             -- jeton aléatoire du lien de désinscription (et de confirmation)
);
