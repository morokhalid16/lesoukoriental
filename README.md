# Le Souk Oriental

Boutique statique (HTML/CSS/JS), hébergée sur Cloudflare, paiement via liens Stripe.

- `data/products.json` : produits importés d'Etsy.
- `data/stripe-links.json` : liens de paiement Stripe (slug -> URL, ou slug -> {variante: URL}).
- `gen-shop.mjs` : génère toutes les pages (`node gen-shop.mjs`).
- `_originals/` : photos d'origine (non publiées).
