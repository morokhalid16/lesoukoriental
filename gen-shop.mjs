// Générateur du site « Le Souk Oriental » (boutique statique, paiement via liens Stripe)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { LANGS, LANG_LABEL, LOCALE, DICT } from './i18n.mjs';
const OUT = decodeURIComponent(new URL('./', import.meta.url).pathname); // dossier du générateur (marche aussi dans un espace de travail git)
const SITE = 'https://lesoukoriental.com';
const NAME = 'Le Souk Oriental';
const EMAIL = 'contact@lesoukoriental.com';
const SELLER = 'LeSoukOriental';
const CSSV = 45; // après un changement de css/js : publier d'abord le fichier, puis augmenter ce numéro (sinon Cloudflare peut garder l'ancien)

// Adresse d'une photo produit : JPEG (grande + « -s » petite) ou, si elle existe, une seule image WebP (photos fournisseur)
// IMGV : à augmenter quand des photos sont remplacées sous le même nom (les navigateurs rechargent alors la nouvelle version)
const IMGV = 7;
const IMG = (n, small) => existsSync(OUT + 'img/' + n + '.webp') ? `/img/${n}.webp?v=${IMGV}` : `/img/${n}${small ? '-s' : ''}.jpg?v=${IMGV}`;
// Un produit avec "masque": true reste dans les données mais n'apparaît pas sur le site
const ALL_PRODUCTS = JSON.parse(readFileSync(OUT + 'data/products.json', 'utf8'));
const products = ALL_PRODUCTS.filter((p) => !p.masque);
// Vitrine (data/vitrine.json, facultatif) : produits mis en avant sur l'accueil et la page Idées cadeaux.
// { "accueil": { "grand": {"page","photo"}, "petits": [{"page","photo"}…], "categories": ["the",…] }, "cadeaux": { "hero": [{"page","photo"}…], "selection": ["page"…] } }
// Un produit absent ou masqué est simplement ignoré ; sans vitrine, les premiers produits en vente sont utilisés.
const VITRINE = existsSync(OUT + 'data/vitrine.json') ? JSON.parse(readFileSync(OUT + 'data/vitrine.json', 'utf8')) : {};
// Avis clients : data/reviews.json. Un avis = { name (prénom), ville (facultatif), date (AAAA-MM-JJ), stars (1 à 5), text (facultatif),
// produit (facultatif : slug de la fiche ou du produit d'origine), source (facultatif : « Etsy », « e-mail »…), masque (facultatif) }.
// UNIQUEMENT de vrais avis reçus, jamais d'avis inventé. Un avis mal rempli est ignoré.
const reviews = (existsSync(OUT + 'data/reviews.json') ? JSON.parse(readFileSync(OUT + 'data/reviews.json', 'utf8')) : [])
  .filter((r) => r && !r.masque && r.name && /^\d{4}-\d{2}-\d{2}$/.test(r.date || '') && Number.isInteger(r.stars) && r.stars >= 1 && r.stars <= 5);
// Une fiche produit affiche ses avis et sa note moyenne dès qu'elle a au moins ce nombre de vrais avis (sinon : rien n'apparaît)
const AVIS_MIN_FICHE = 1;
// Favoris (gardés dans le navigateur du visiteur, sans compte)
const HEART = '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>';
// Réseaux sociaux du pied de page : seuls les comptes remplis dans data/reseaux.json (adresses https données par le propriétaire) s'affichent
const SOCIAL = existsSync(OUT + 'data/reseaux.json') ? JSON.parse(readFileSync(OUT + 'data/reseaux.json', 'utf8')) : {};
const SOCIAL_ICONS = {
  instagram: ['Instagram', '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/>'],
  facebook: ['Facebook', '<path d="M14 8h2.5V4.5H14A3.5 3.5 0 0 0 10.5 8v2.5H8V14h2.5v6.5H14V14h2.5l.5-3.5h-3V8.5c0-.3.2-.5.5-.5z"/>'],
  tiktok: ['TikTok', '<path d="M14 3.5v11a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3.5c.4 2.6 2.2 4.4 5 4.6"/>'],
  pinterest: ['Pinterest', '<circle cx="12" cy="12" r="8.5"/><path d="M10.8 8.5c2.6-.9 5 .5 4.6 3-.3 1.9-2.2 3-3.6 2.2M11.5 10l-2 9"/>'],
  youtube: ['YouTube', '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10.5 9.5v5l4.5-2.5z"/>'],
};
const SOCIAL_HTML = (() => {
  const items = Object.entries(SOCIAL).filter(([k, u]) => SOCIAL_ICONS[k] && /^https:\/\/[^\s"'<>]+$/.test(u || ''));
  return items.length ? `<p class="socials">${items.map(([k, u]) => `<a href="${u}" rel="noopener" target="_blank" aria-label="${SOCIAL_ICONS[k][0]}"><svg viewBox="0 0 24 24" aria-hidden="true">${SOCIAL_ICONS[k][1]}</svg></a>`).join('')}</p>` : '';
})();
const stripe = existsSync(OUT + 'data/stripe-links.json') ? JSON.parse(readFileSync(OUT + 'data/stripe-links.json', 'utf8')) : {};
// Livraison par zone : table unique dans data/livraison.json (seuil de livraison offerte et tarif par zone, pays, restrictions)
const LIV = JSON.parse(readFileSync(OUT + 'data/livraison.json', 'utf8'));
const LIVJS = { defaut: LIV.defaut, zones: LIV.zones.map((z) => ({ id: z.id, seuil: z.seuil, tarif: z.tarif, pays: z.pays })), restrictions: LIV.restrictions };
// Remises du panier : table unique dans data/remises.json (coffrets, lots, précommande, bienvenue), lue aussi par le worker
const REM = JSON.parse(readFileSync(OUT + 'data/remises.json', 'utf8'));
const lotDe = (slug) => { const l = REM.lots.produits[slug]; return l && l.actif ? l : null; };
// Précommande active seulement si « actif » ET le délai est écrit dans les 4 langues (même règle dans le worker)
const preDe = (slug) => { const x = REM.precommande.produits[slug]; return x && x.actif && x.delai && ['fr', 'en', 'es', 'ar'].every((l) => x.delai[l]) ? x : null; };
// Bouton « Ajouter le coffret au panier » sur la page Idées cadeaux : prêt, mais affiché seulement quand Nora l'active (ticket remises)
const COFFRETS_EN_VENTE = true;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',')) + ' €';
const todo = (t) => `<span class="todo">[À COMPLÉTER : ${esc(t)}]</span>`;
const ADDRESS_MA = 'Souk Jdid n° 20, place Jemaa el-Fna, 40030 Marrakech, Maroc';
const ADDRESS = `Maroc : ${ADDRESS_MA} · France : Rue Marcelin Berthelot, 92160 Antony, France`;
const ADDRESS_HTML = `<strong>Maroc</strong> : ${ADDRESS_MA}<br><strong>France</strong> : Rue Marcelin Berthelot, 92160 Antony, France`;

// ---- Nettoyage léger des libellés Etsy (fautes de frappe, anglais)
const VNAME = { Tille: 'Taille', Size: 'Taille', 'modèle': 'Modèle', 'Couleur principale': 'Couleur', Nombre: 'Nombre de verres' };
const VVAL = { Turquois: 'Turquoise', Medium: 'Moyen', Big: 'Grand' };
const CATS = [
  { id: 'the', label: 'Thé & théières', re: /theiere|plateau|verre|tasse/ },
  { id: 'vaisselle', label: 'Vaisselle', re: /assiette|vaisselle|^bol-/ },
  { id: 'tajines', label: 'Tajines', re: /tajine|tagine/ },
  { id: 'babouches', label: 'Babouches', re: /babouche/ },
  { id: 'mode', label: 'Foulards & sacs', re: /foulard|sac/ },
  { id: 'tapis', label: 'Tapis', re: /tapis/ },
];
const norm = (p) => ({ ...p, variants: p.variants.map((v) => ({ name: VNAME[v.name] || v.name, values: v.values.map((x) => VVAL[x] || x), ...(v.prices ? { prices: v.prices } : {}), ...(v.photos ? { photos: v.photos } : {}) })) });
// Prix le plus bas d'un modèle (une variante peut avoir un prix par valeur : « prices »)
const minPrice = (m) => Math.min(m.price, ...m.variants.flatMap((v) => v.prices || []));
const hasVarPrices = (m) => m.variants.some((v) => v.prices && v.prices.some((x) => x !== m.price));
const mkModel = (p, name, extra = {}) => ({ name, from: p.slug, carte: extra.carte || '', price: p.price, qty: p.qty, desc: p.desc, materials: p.materials || [], variants: p.variants, imgs: p.images.map((_, i) => `${p.slug}-${i + 1}`) });
const bySlug = Object.fromEntries(products.map((p) => [p.slug, norm(p)]));
const merges = existsSync(OUT + 'data/merges.json') ? JSON.parse(readFileSync(OUT + 'data/merges.json', 'utf8')) : [];
const used = new Set(merges.flatMap((g) => g.models.map((m) => m.from)));
const merged = [];
for (const g of merges) {
  const src = g.models.map((m) => ({ m, p: bySlug[m.from] })).filter((x) => x.p);
  if (!src.length) continue;
  merged.push({ slug: g.slug, title: g.title, desc: src[0].p.desc, materials: [...new Set(src.flatMap((x) => x.p.materials))], models: src.map((x) => mkModel(x.p, x.m.name, x.m)) });
}
for (const p of products) if (!used.has(p.slug)) merged.push({ slug: p.slug, title: p.title, desc: p.desc, materials: p.materials, models: [mkModel(bySlug[p.slug], '')] });
products.length = 0; products.push(...merged);
for (const p of products) {
  p.display = p.title.split(' - ')[0].trim();
  p.cat = CATS.find((c) => c.re.test(p.slug)) || CATS[0];
  p.price = Math.min(...p.models.map(minPrice));
  p.qty = p.models.reduce((a, m) => a + m.qty, 0);
  p.variants = p.models.length === 1 ? p.models[0].variants : [];
  p.multi = p.models.length > 1 || p.variants.length > 0;
  p.priceVaries = p.models.some((m) => m.price !== p.price || hasVarPrices(m));
}
products.sort((a, b) => CATS.indexOf(a.cat) - CATS.indexOf(b.cat));
// Produits archivés (« masque »: true) : leur ancienne adresse reste valide et affiche « produit plus disponible »
// (pas d'erreur 404, pas dans le plan du site, noindex). Rien n'est supprimé des données.
const MASQUES = new Set(ALL_PRODUCTS.filter((p) => p.masque).map((p) => p.slug));
const EN_VENTE = new Set(products.map((p) => p.slug));
const ARCHIVES = [
  ...merges.filter((g) => g.models.length && g.models.every((m) => MASQUES.has(m.from))).map((g) => ({ slug: g.slug, display: g.title.split(' - ')[0].trim() })),
  ...ALL_PRODUCTS.filter((p) => p.masque && !used.has(p.slug)).map((p) => ({ slug: p.slug, display: p.title.split(' - ')[0].trim() })),
].filter((a) => !EN_VENTE.has(a.slug) && existsSync(OUT + 'fr/' + a.slug + '.html'));   // seulement les pages qui ont existé
// Pages produit en vente (après regroupement) : le panier du navigateur retire les articles qui n'y sont plus
const EN_VENTE_PAGES = EN_VENTE;
// Boutique monoproduit : active quand la page des théières émaillées est le SEUL produit en vente (accueil, menu et fiche dédiés).
// Pour revenir à une boutique classique : remettre "masque": false sur d'autres produits.
const MONO = products.length === 1 && products[0].slug === 'theiere-marocaine-emaillee' ? products[0] : null;

const missing = new Set();
// Catalogue de référence du serveur (data/catalogue.json, généré, non public) : le worker y relit les vrais prix,
// la catégorie et le stock de chaque article du panier au lieu de croire ceux envoyés par le navigateur.
const CATALOGUE = {};
// Flux catalogue public pour Meta Commerce Manager (boutique Facebook/Instagram) : /catalogue-meta.csv, en anglais,
// une ligne par variante (couleur, pointure, taille, modèle), régénéré à chaque génération du site.
const META_ROWS = [];
const META_COLS = ['id', 'title', 'description', 'availability', 'condition', 'price', 'link', 'image_link', 'additional_image_link', 'brand', 'item_group_id', 'product_type', 'color', 'size', 'additional_variant_attribute'];
const slugify = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const PAGES = ['index.html', ...products.map((p) => p.slug + '.html'), ...(MONO ? [] : ['idees-cadeaux.html']), 'professionnels.html', 'livraison-retours.html', 'contact.html', 'cgv.html', 'mentions-legales.html', 'confidentialite.html'];
// Langue par défaut, servie à la racine du site (décision du propriétaire, 25/12) ; les autres langues sont dans /fr/, /es/, /ar/.
// Les textes sources restent en français (t() = traduction depuis le français) ; les anciennes adresses /en/… sont redirigées par le worker.
const DEF = 'en';
const pfx = (l) => (l === DEF ? '' : '/' + l);
// Noms des pages en anglais (racine du site, ticket de Karim, 25/12) ; /fr/, /es/ et /ar/ gardent les noms français.
// Les anciens noms sont redirigés (301) par le worker, à partir de data/adresses-en.json écrit plus bas.
const EN_NAMES = {
  'service-a-the-marocain-dore.html': 'moroccan-tea-set-gold.html',
  'theiere-marocaine-argentee-charaf.html': 'moroccan-teapot-charaf.html',
  'theiere-marocaine-argentee-majester.html': 'moroccan-teapot-majester.html',
  'tajine-de-cuisson-traditionnel.html': 'moroccan-cooking-tagine.html',
  'tajine-emaille-classique.html': 'glazed-ceramic-tagine-pink.html',
  'babouches-femme-cuir-suede-pompon.html': 'womens-babouche-slippers-suede-tassel.html',
  'babouches-homme-cuir-bleu.html': 'mens-babouche-slippers-blue-leather.html',
  'tapis-beni-ourain.html': 'beni-ourain-wool-rug.html',
  // Produits Nina Bazar (26/12)
  'theiere-argentee-pompon-rouge.html': 'moroccan-teapot-silver-red-tassel.html',
  'theiere-doree-pompon-rouge.html': 'moroccan-teapot-gold-red-tassel.html',
  'plateau-rond-argente.html': 'round-silver-tea-tray.html',
  'vaisselle-ceramique-bleue-motifs.html': 'blue-pattern-bowls-plates-set-of-6.html',
  'bol-anses-motif-arbre.html': 'two-handled-bowls-tree-pattern-set-of-6.html',
  'theiere-marocaine-emaillee.html': 'moroccan-enamel-teapot.html',
  'idees-cadeaux.html': 'gift-ideas.html',
  'panier.html': 'cart.html',
  'livraison-retours.html': 'shipping-returns.html',
  'cgv.html': 'terms.html',
  'mentions-legales.html': 'legal-notice.html',
  'confidentialite.html': 'privacy.html',
  'professionnels.html': 'professionals.html',
  'favoris.html': 'favourites.html',
};
const fileFor = (l, file) => (l === DEF && EN_NAMES[file]) || file;
// Liens relatifs des pages anglaises (href="panier.html#…", "page":"…") : remplacés par les noms anglais
const EN_RE = new RegExp(`(href="|"page":")(${Object.keys(EN_NAMES).map((k) => k.replace(/\./g, '\\.')).join('|')})(?=[#?"])`, 'g');
const enLinks = (h) => h.replace(EN_RE, (_, a, f) => a + EN_NAMES[f]);
const urlOf = (l, file) => `${SITE}${pfx(l)}/${file === 'index.html' ? '' : fileFor(l, file)}`;
// Titres et descriptions pour les moteurs de recherche, version anglaise uniquement (ticket de Karim, 25/12) : mots que tapent
// les acheteurs, tirés des fiches vérifiées (donnees/produits/fiches/caracteristiques-2026-12-25.json). Jamais « authentic »,
// « handmade », « hand-knotted », « 100% wool », « lead-free », « oven safe » (non vérifiés). Les autres langues gardent le titre de la fiche.
const SEO_EN = {
  'index.html': ['Small Moroccan-Style Enamel Teapots in Six Colours | Le Souk Oriental',
    'Small Moroccan-style enamel teapots, plain or with roses, in six colours. 10% off when you take two. Worldwide delivery.'],
  'theiere-marocaine-emaillee': ['Small Moroccan-Style Enamel Teapot – Six Colours | Le Souk Oriental',
    'Small Moroccan-style enamel teapot for brewing and serving mint tea: cream with roses, white, red, midnight blue or dark green. 10% off two.'],
  'theiere-argentee-pompon-rouge': ['Silver-Finish Moroccan-Style Teapot with Red Tassel | Le Souk Oriental',
    'Moroccan-style teapot with a shiny silver finish, a long spout and a red tassel tied to the handle. For brewing and serving mint tea. Delivered in its box.'],
  'theiere-doree-pompon-rouge': ['Gold-Finish Moroccan-Style Teapot with Red Tassel | Le Souk Oriental',
    'Teapot with a shiny gold finish, a tall pointed lid and a red tassel, for brewing and serving mint tea. A warm touch on a festive table.'],
  'plateau-rond-argente': ['Round Silver-Finish Tea Tray with Rim | Le Souk Oriental',
    'Round tray with a silver finish and a raised rim, for serving tea with the teapot and glasses, or as a decorative piece on a coffee table.'],
  'vaisselle-ceramique-bleue-motifs': ['Blue-Pattern Bowls or Plates – Set of 6 | Le Souk Oriental',
    'Set of 6 identical white bowls or plates decorated with dark blue floral and geometric patterns. For a festive table or everyday meals.'],
  'bol-anses-motif-arbre': ['Two-Handled White Bowls, Tree Pattern – Set of 6 | Le Souk Oriental',
    'Set of 6 wide white bowls with two handles, decorated with a fine silver-grey tree and a rim line. For soup, breakfast or dessert.'],
  'service-a-the-marocain-dore': ['Gold Moroccan Tea Set – Teapot, Tray & 6 Glasses | Le Souk Oriental',
    'A complete gold Moroccan tea set: 1 teapot, 1 tray and 6 matching glasses to make and serve mint tea. A lovely gift for a wedding, Eid or a housewarming.'],
  'theiere-marocaine-argentee-charaf': ['Silver-Finish Moroccan Teapot – Charaf, Ornate on Four Feet | Le Souk Oriental',
    'Charaf Moroccan teapot with an ornate silver finish, standing on four small feet. Made for brewing and serving mint tea, and a warm touch on a festive table.'],
  'theiere-marocaine-argentee-majester': ['Silver-Finish Moroccan Teapot – Majester, Classic Design | Le Souk Oriental',
    'Majester Moroccan teapot with a silver finish and a classic design, for brewing and serving mint tea the Moroccan way. A fine decorative piece on a tray.'],
  'tajine-de-cuisson-traditionnel': ['Traditional Moroccan Cooking Tagine – Slow-Cook on the Stovetop | Le Souk Oriental',
    'Traditional tagine for slow-cooking meat, vegetables and spices on the stove, with a heat diffuser and a low flame. Its conical lid keeps food tender.'],
  'tajine-emaille-classique': ['Pink Glazed Ceramic Moroccan Tagine – Serving Dish | Le Souk Oriental',
    'Pink glazed ceramic tagine with a classic design and a conical lid, for serving couscous and slow-cooked dishes at the table. Also a lovely decorative piece.'],
  'babouches-femme-cuir-suede-pompon': ["Women's Moroccan Babouche Slippers – Suede Leather with Tassel (EU 36–41) | Le Souk Oriental",
    "Women's suede leather babouche slippers with a tassel and a traditional backless shape. In black, blue, burgundy, brown or dusty pink, EU sizes 36 to 41."],
  'babouches-homme-cuir-bleu': ["Men's Blue Leather Moroccan Babouche Slippers (EU 40–45) | Le Souk Oriental",
    "Men's Berber babouche slippers in blue leather, worn like loafers at home. A bold colour for a simple outfit and a nice gift for a man. EU sizes 40 to 45."],
  'tapis-beni-ourain': ['Beni Ourain Style Moroccan Wool Rug – Cream or Orange Check, 120x180 / 150x240 cm | Le Souk Oriental',
    'Beni Ourain style wool rug, inspired by the Berber rugs of the Middle Atlas: cream background or orange checks. Two sizes: 120 x 180 cm or 150 x 240 cm.'],
};
function build(L) {
const nk = (x) => x.replace(/[’‘]/g, "'").replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
const NDICT = L === 'fr' ? {} : Object.fromEntries(Object.entries(DICT[L]).map(([k, v]) => [nk(k), v]));
const t = (s) => (L === 'fr' || !s ? s : NDICT[nk(s)] ?? (missing.add(s), s));
const tn = (s, n) => t(s).replace('{n}', n);
// Avis : étoiles, nombres et cartes d'avis (accueil et fiches produits)
const LOC = LOCALE[L].replace('_', '-');
const nb = (x) => x.toLocaleString(LOC, { maximumFractionDigits: 1 });
const nAvis = (n) => (n === 1 ? t('1 avis') : tn('{n} avis', n));
// Remises : données envoyées au navigateur (règles actives seulement, noms des coffrets traduits)
const REMJS = {
  coffrets: REM.coffrets.filter((c) => c.actif).map((c) => ({ id: c.id, label: t(c.nom), prix: c.prix, articles: c.articles })),
  lots: { taux: REM.lots.taux, minimum: REM.lots.minimum, produits: Object.keys(REM.lots.produits).filter(lotDe), melange: Object.keys(REM.lots.produits).filter((s) => lotDe(s) && lotDe(s).melange) },
  pre: { taux: REM.precommande.taux, produits: Object.keys(REM.precommande.produits).filter(preDe) },
  bienvenue: REM.bienvenue.actif ? { montant: REM.bienvenue.montant, minimum: REM.bienvenue.minimum } : null,
};
const LOTTXT = {
  paires: ['−10 % dès 2 paires identiques', "Même modèle, même couleur et même pointure ; la remise s'applique à chaque paire, dans le panier."],
  theieres: ['−10 % dès 2 théières identiques', "Même modèle ; la remise s'applique à chaque théière, dans le panier."],
  pieces: ['−10 % dès 2 pièces identiques', "Même modèle et mêmes options ; la remise s'applique à chaque pièce, dans le panier."],
};
// Étoiles pleines : jamais plus de 0,25 au-dessus de la vraie moyenne (4,5 → 4 étoiles, 4,8 → 5)
const STARS = (n, label) => { const f = Math.floor(n + 0.25); return `<span class="stars" role="img" aria-label="${esc(label)}">${'★'.repeat(f)}${'☆'.repeat(5 - f)}</span>`; };
const REV = (r) => `<figure class="rev"><div>${STARS(r.stars, tn('{n} sur 5', r.stars))}</div>${r.text ? `<blockquote>${esc(r.text)}</blockquote>` : ''}<figcaption>${esc(r.name === 'Client Apple' ? t(r.name) : r.name)}${r.ville ? ' · ' + esc(r.ville) : ''} · ${new Date(r.date).toLocaleDateString(LOC, { month: 'long', year: 'numeric' })}${r.source ? ' · ' + esc(r.source) : ''}</figcaption></figure>`;
// Liste des pays du formulaire, noms dans la langue de la page, triés par ordre alphabétique
const regionName = new Intl.DisplayNames([L], { type: 'region' });
const PAYS_OPTIONS = LIV.pays_proposes.map((c) => [c, regionName.of(c)]).sort((a, b) => a[1].localeCompare(b[1], L))
  .map(([c, n]) => `<option value="${c}">${esc(n)}</option>`).join('');
const dir = L === DEF ? '' : L + '/';
if (dir) mkdirSync(OUT + dir, { recursive: true });
const NAMEL = NAME;
// ---- Description : paragraphes, listes « Libellé : valeur »
function descHtml(d) {
  const lines = d.replace(/\p{Extended_Pictographic}/gu, '').split(/\n+/).map((l) => t(l.trim())).filter(Boolean);
  let html = '', list = [];
  const flush = () => { if (list.length) { html += `<ul>${list.join('')}</ul>`; list = []; } };
  for (const l of lines) {
    const m = l.match(/^([^:.]{2,28}) : (.+)$/);
    if (m) { list.push(`<li><strong>${esc(m[1])} :</strong> ${esc(m[2])}</li>`); continue; }
    flush();
    html += /:$/.test(l) && l.length < 50 ? `<h3>${esc(l.replace(/\s*:$/, ''))}</h3>` : `<p>${esc(l)}</p>`;
  }
  flush();
  return html;
}
// ---- Fiche produit épurée : résumé (1re phrase), caractéristiques (« Clé : valeur » + matières), reste du texte
const MATKEY = () => t('Matière :').replace(/\s*[:：]\s*$/, '');
function descParts(d, materials = []) {
  const lines = d.replace(/\p{Extended_Pictographic}/gu, '').split(/\n+/).map((l) => t(l.trim())).filter(Boolean);
  const specs = [], rest = [];
  for (const l of lines) {
    // « Clé : valeur » en français, « Key: value » dans les traductions (clé courte, sans point)
    const m = l.match(/^([^:.：]{2,28})\s?[:：]\s(.+)$/);
    if (m) specs.push([m[1].trim(), m[2]]); else rest.push(l);
  }
  let lead = '';
  if (rest.length) {
    const s = rest[0].match(/^(.+?[.!?؟])\s+(\S.*)$/);
    if (s) { lead = s[1]; rest[0] = s[2]; } else { lead = rest.shift(); }
  }
  const mk = MATKEY().toLowerCase();
  if (materials.length && !specs.some(([k]) => k.toLowerCase() === mk || /^mati[eè]re/i.test(k))) specs.push([MATKEY(), materials.map(t).join(', ')]);
  return {
    lead: esc(lead),
    specs: specs.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join(''),
    rest: rest.map((l) => /:$/.test(l) && l.length < 50 ? `<h3>${esc(l.replace(/\s*:$/, ''))}</h3>` : `<p>${esc(l)}</p>`).join(''),
  };
}
const plain = (d) => d.replace(/\p{Extended_Pictographic}/gu, '').split(/\n/).map((l) => t(l.trim())).join(' ').replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim();
const short = (d, n = 155) => { const t = plain(d); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; };

// ---- Briques de page
const MARK = globalThis.MARKSVG = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 38V17C7 8.5 13 3 20 3s13 5.5 13 14v21z" fill="#b5532f"/><path d="M12 38V18c0-6 3.6-10 8-10s8 4 8 10v20z" fill="#fbf6ee"/><path d="M20 15l2 4.2 4.6.6-3.4 3.2.9 4.6L20 25.2l-4.1 2.4.9-4.6-3.4-3.2 4.6-.6z" fill="#1f4e79"/></svg>`;
const logo = (href = 'index.html') => MONO ? `<a class="lmot" href="${href}">${NAME}</a>` : `<a class="logo" href="${href}" aria-label="${NAME} – ${t('accueil')}"><span class="lbag"><img src="/img/logo-lesoukoriental.png" alt="" width="500" height="500"></span><span class="lname"><b>LeSoukOriental</b><small>online store</small></span></a>`;
const langMenu = (file) => `<details class="lang"><summary aria-label="${t('Langue')}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.8 3 4.2 6.2 4.2 9.5s-1.4 6.500-4.200 9.500c-2.800-3-4.200-6.200-4.200-9.500S9.200 5.500 12 2.500z"/></svg><span>${L.toUpperCase()}</span></summary><ul>${LANGS.map((l) => `<li><a href="${pfx(l)}/${file === 'index.html' ? '' : fileFor(l, file)}" data-lang="${l}" hreflang="${l}"${l === L ? ' aria-current="true"' : ''}>${LANG_LABEL[l]}</a></li>`).join('')}</ul></details>`;
// France : offerte dès 65 € d'articles, donc dès 2 théières (propriétaire, 28/12). 65 et non 70 : le duo reste offert même avec la remise de bienvenue de 5 €.
const FREE_FROM = 65;
// Règle par zone (Omar, 25/12, validée par le propriétaire) : seuil comparé au total des articles du panier (js/shop.js, cartTotals)
const ZONES = [
  ['France (avec Monaco et Andorre)', 65, 9.9],
  ['Union européenne (hors France)', 149, 19.9],
  ['Royaume-Uni et Suisse', 149, 19.9],
  ['Maroc', 179, 24.9],
  ['États-Unis, Canada, pays du Golfe, Australie et reste du monde', 249, 59.9],
];
const eur = (x) => (x % 1 ? x.toFixed(2).replace('.', ',') : String(x)) + ' €';
const ZONES_TABLE = () => `<table class="zones" id="tarifs"><thead><tr><th>${t('Zone')}</th><th>${t('Livraison offerte dès')}</th><th>${t('Sinon')}</th></tr></thead><tbody>${ZONES.map(([z, s, f]) => `<tr><td>${t(z)}</td><td>${eur(s)}</td><td>${eur(f)}</td></tr>`).join('')}</tbody></table>`;
const ANNONCE = () => `<div class="annonce">${t('Livraison dans le monde entier · {b}offerte dès 65 €{/b} en France').replace('{b}', '<b>').replace('{/b}', '</b>')}</div>`;
const MONONAV = (c) => [['couleurs', 'Les couleurs'], ['questions', 'Questions']].map(([h, x]) => `<a${c ? ` class="${c}"` : ''} href="index.html#${h}">${t(x)}</a>`).join('');
const header = (file) => (MONO ? '<div class="zfrise" aria-hidden="true"></div>' : ANNONCE()) + `<header class="site-header"><div class="wrap">${logo()}<nav class="nav" aria-label="Menu">${MONO ? MONONAV('nlink') : `<a class="nlink" href="index.html#boutique">${t('Boutique')}</a><a class="nlink" href="idees-cadeaux.html">${t('Idées cadeaux')}</a>`}<a class="nlink" href="contact.html">${t('Contact')}</a>${MONO ? '' : `<a class="favlink" href="favoris.html" aria-label="${t('Mes favoris')}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">${HEART}</svg><span class="ccount" id="fcount" hidden>0</span></a>`}<a class="cartlink" href="panier.html" aria-label="${t('Panier')}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h13l-1.5 8.5a2 2 0 0 1-2 1.5H9.5a2 2 0 0 1-2-1.6L5.5 3.5H3"/><circle cx="10" cy="20.5" r="1.2"/><circle cx="16.5" cy="20.5" r="1.2"/></svg><span class="ccount" id="ccount" hidden>0</span></a>${langMenu(file)}<details class="mnav"><summary aria-label="${t('Menu')}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></summary><div class="mlinks">${MONO ? MONONAV('') : `<a href="index.html#boutique">${t('Boutique')}</a><a href="idees-cadeaux.html">${t('Idées cadeaux')}</a><a href="favoris.html">${t('Mes favoris')}</a>`}<a href="contact.html">${t('Contact')}</a></div></details></nav></div></header>`;
const footer = `${MONO ? '<div class="zfrise" aria-hidden="true"></div>' : ''}<footer class="site-footer"><div class="wrap">
  <div class="foot-brand">${logo()}<p>${MONO ? t('Petites théières émaillées de style marocain.') : t("Décoration d'inspiration marocaine : théières, plateaux et vaisselle.")}</p>${SOCIAL_HTML}</div>
  <div class="foot-links"><strong>${t('Boutique')}</strong>${MONO ? MONONAV('') : `${CATS.filter((c) => products.some((p) => p.cat === c)).map((c) => `<a href="index.html?cat=${c.id}#boutique">${t(c.label)}</a>`).join('')}<a href="idees-cadeaux.html">${t('Idées cadeaux')}</a>`}</div>
  <div class="foot-links"><strong>${t('Informations')}</strong><a href="livraison-retours.html">${t('Livraison et retours')}</a><a href="professionnels.html">${t('Professionnels')}</a><a href="cgv.html">${t('Conditions de vente')}</a><a href="mentions-legales.html">${t('Mentions légales')}</a><a href="confidentialite.html">${t('Confidentialité')}</a><a href="contact.html">${t('Contact')}</a></div>
  <form class="nlform" id="nlform" novalidate data-ok="${t('Merci ! Votre inscription est enregistrée. Vos 5 € de bienvenue seront déduits automatiquement de votre première commande dès 50 €, passée avec cette adresse e-mail.')}" data-invalide="${t('Cette adresse e-mail ne semble pas valide.')}" data-erreur="${t("L'inscription n'a pas pu être enregistrée. Réessayez dans un instant.")}">
    <div class="nltx"><strong>${t('Recevez nos nouveautés')}</strong><p>${t('Inscrivez-vous et profitez de 5 € offerts sur votre première commande dès 50 €.')}</p></div>
    <div class="nlrow"><input type="email" name="email" placeholder="${t('Votre e-mail')}" aria-label="${t('Votre e-mail')}" autocomplete="email" maxlength="160" required><input name="site" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;inset-inline-start:-9999px;width:1px;height:1px;opacity:0"><button type="submit" class="btn">${t("Je m'inscris")}</button></div>
    <p class="nlfine">${t('Désinscription en un clic dans chaque e-mail.')} <a href="confidentialite.html">${t('Confidentialité')}</a></p>
    <p class="nlmsg" id="nlmsg" role="status" hidden></p>
  </form>
  <p class="copy">© ${new Date().getFullYear()} ${NAME} · ${t('Paiement sécurisé')} (PayPal)</p>
</div></footer>`;

const page = ({ file, title, desc, body, ld, og, script, noindex, base }) => {
  const url = urlOf(L, file);
  const image = og ? `${SITE}/img/${og}` : products.length ? `${SITE}${IMG(products[0].models[0].imgs[0])}` : `${SITE}/img/logo-lesoukoriental.png`;
  const alts = file === 'index.html' || PAGES.includes(file) ? LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${urlOf(l, file)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${urlOf(DEF, file)}">` : '';
  const altMap = JSON.stringify(Object.fromEntries(LANGS.map((l) => [l, `${pfx(l)}/${file === 'index.html' ? '' : fileFor(l, file)}`])));
  writeFileSync(OUT + dir + fileFor(L, file), (L === DEF ? enLinks : (h) => h)(`<!DOCTYPE html>
<html lang="${L}" dir="${L === 'ar' ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">${base ? `<base href="${pfx(L)}/">` : ''}
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
${alts}
${noindex ? '<meta name="robots" content="noindex">' : ''}<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:locale" content="${LOCALE[L]}"><meta property="og:site_name" content="${NAME}"><meta property="og:url" content="${url}"><meta property="og:image" content="${image}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/img/favicon.svg?v=${CSSV}" type="image/svg+xml"><link rel="apple-touch-icon" href="/img/logo-lesoukoriental.png">
<link rel="preload" href="/fonts/schibsted-grotesk-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/shop.css?v=${CSSV}">
<script>(function(){try{var a=${altMap},c=document.documentElement.lang,s=localStorage.getItem('lang');if(/bot|crawl|spider|slurp|facebookexternalhit/i.test(navigator.userAgent))return;var l=s;if(!l){var n=(navigator.language||'${DEF}').slice(0,2).toLowerCase();l=a[n]?n:'${DEF}';}if(l!==c&&a[l])location.replace(a[l]+location.search+location.hash);}catch(e){}})();</script>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}
</head>
<body>
${header(file)}
${body}
${footer}
<script>window.I18N=${JSON.stringify({ buy: t('Acheter'), pay: t('Payer avec PayPal'), sending: t('Envoi…'), err: t("Votre adresse n'a pas pu être envoyée. Écrivez-nous à"), photo: t('Photo'), saved: t('Merci ! Vos coordonnées sont bien enregistrées. Finalisez le paiement dans l’onglet PayPal.'), free: t('offerte'), nozone: t('Tapis non livré dans ce pays pour le moment.'), added: t('Ajouté au panier.'), maxed: t('Stock maximum atteint pour ce produit.'), remove: t('Retirer'), qty: t('Quantité'), choose: t('Choisissez votre pays'), track: t('Suivre ma commande'), gone: t('Un ou plusieurs articles de votre panier ne sont plus disponibles : ils ont été retirés.'), trackof: t('Commande du {d}'), lot: t('Remise lot −10 %'), coffret: t('Coffret « {n} »'), bienv: t('Bienvenue −5 €'), pre: t('Précommande −15 %'), binfo: t("Les 5 € de bienvenue s'appliquent à la première commande dès 50 €, passée avec l'adresse inscrite à la newsletter."), bapplied: t('Bienvenue −5 € appliquée : total à payer {t}.'), cadded: t('Coffret ajouté au panier.'), lang: L })};window.LIVRAISON=${JSON.stringify(LIVJS)};window.REMISES=${JSON.stringify(REMJS)};window.ENVENTE=${JSON.stringify([...EN_VENTE_PAGES])}</script>
<script src="/js/shop.js?v=${CSSV}" defer></script>
${script || ''}
</body>
</html>
`));
};

const card = (p) => `<a class="pcard" href="${p.slug}.html" data-cat="${p.cat.id}">
  <span class="pimg"><img src="${IMG(p.models[0].imgs[0], 1)}" alt="${esc(t(p.display))}" loading="lazy" width="420" height="560">${p.qty > 0 && p.qty <= 3 ? `<em class="tag">${tn('Plus que {n}', p.qty)}</em>` : ''}</span>
  <span class="pinfo"><span class="pcat">${t(p.cat.label)}</span><b>${esc(t(p.display))}</b><span class="pprice">${p.priceVaries ? t('À partir de') + ' ' : ''}${money(p.price)}</span></span></a>`;
// Boutique de l'accueil : « Tout » = une carte par page (+ « n modèles ») ; catégorie = une carte par modèle
const modelCard = (p, m) => `<a class="pcard hide" href="${p.slug}.html?modele=${m.from}" data-cat="${p.cat.id}" data-view="modele">
  <span class="pimg"><img src="${IMG(m.imgs[0], 1)}" alt="${esc(t(m.carte || m.name))}" loading="lazy" width="420" height="560">${m.qty > 0 && m.qty <= 3 ? `<em class="tag">${tn('Plus que {n}', m.qty)}</em>` : ''}</span>
  <span class="pinfo"><span class="pcat">${t(p.cat.label)}</span><b>${esc(t(m.carte || m.name))}</b><span class="pprice">${hasVarPrices(m) ? t('À partir de') + ' ' : ''}${money(minPrice(m))}</span></span></a>`;
const shopCards = (p) => p.models.length < 2 ? card(p)
  : card(p).replace('class="pcard"', 'class="pcard" data-view="groupe"').replace(/<\/span><\/span><\/a>$/, `</span><span class="pmods">${tn('{n} modèles', p.models.length)}</span></span></a>`) + p.models.map((m) => modelCard(p, m)).join('');

// ---- Accueil
// Hero : grande photo en arc (service à thé) + deux petites (tajine, tapis à carreaux) — maquette rapports/design/2026-12-24-nouveau-design
const heroFind = (page, img) => { const p = products.find((x) => x.slug === page); const m = p && p.models.find((y) => y.imgs.includes(img)); return m ? { href: `${p.slug}.html${p.models.length > 1 ? '?modele=' + m.from : ''}`, src: IMG(img), alt: t(m.carte || p.display) } : null; };
// Photos choisies dans data/vitrine.json ; à défaut (ou si le produit n'est plus en vente) : 1re photo des premiers produits en vente
const VA = VITRINE.accueil || {};
const vfind = (v) => v && heroFind(v.page, v.photo || `${v.page}-1`);
const heroAuto = products.map((p) => heroFind(p.slug, p.models[0].imgs[0])).filter(Boolean);
const heroBig = vfind(VA.grand) || heroAuto[0] || null;
const heroSmallV = (VA.petits || []).map(vfind).filter(Boolean);
const heroSmall = (heroSmallV.length ? heroSmallV : heroAuto.filter((h) => !heroBig || h.href !== heroBig.href)).slice(0, 2);
// Bandeau de réassurance : icône au trait (étoile, colis, cadenas, bulle), titre, ligne
const VALUES = [
  ['<path d="M12 2.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 15.9l-5.2 2.8 1-5.9L3.5 8.7l5.9-.8z"/>', 'Style marocain', 'Des pièces choisies une à une'],
  ['<path d="M3 7.5l9-4.5 9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5l9 4.5 9-4.5M12 12v9"/>', 'Livraison dans le monde entier', 'Offerte dès 65 € en France'],
  ['<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/>', 'Paiement sécurisé', 'PayPal ou carte bancaire'],
  ['<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 3.5v4h-4"/>', 'Colis abîmé ?', 'Échange ou remboursement'],
];
// « Vos questions » : réponses tirées des conditions déjà publiées (livraison-retours, CGV)
const FAQ = MONO ? [
  ['Combien coûte la livraison ?', "9,90 € en France, 19,90 € dans l'Union européenne, au Royaume-Uni et en Suisse, 24,90 € au Maroc, 59,90 € dans le reste du monde. En France, elle est offerte dès 2 théières. Ailleurs, le prix est le même pour une ou deux théières."],
  ['Quel est le délai de livraison ?', "Comptez 2 à 3 semaines à partir de la commande en France et dans l'Union européenne, et jusqu'à 6 semaines pour les pays plus lointains (délais par pays sur la page Livraison et retours). Vous recevez un numéro de suivi par e-mail dès l'expédition, quand le transporteur en propose un."],
  ['Comment payer ?', 'Par PayPal ou par carte bancaire, sur une page de paiement sécurisée. Nous ne voyons jamais vos données bancaires.'],
  ['Et si mon colis arrive abîmé ?', 'Envoyez-nous une photo dans les 48 h suivant la réception : nous vous proposons un échange ou un remboursement, et les frais de retour sont à notre charge.'],
  ['Comment la laver ?', 'À la main, puis séchez-la aussitôt.'],
] : [
  ['Quel est le délai de livraison ?', "Comptez 2 à 3 semaines à partir de la commande en France et dans l'Union européenne, et jusqu'à 6 semaines pour les pays plus lointains (délais par pays sur la page Livraison et retours). Vous recevez un numéro de suivi par e-mail dès l'expédition, quand le transporteur en propose un."],
  ['Où livrez-vous ?', 'Dans le monde entier. La livraison est offerte dès 65 € en France ; pour les autres pays, le seuil et les frais dépendent de la zone (détails sur la page Livraison et retours).'],
  ['Comment payer ?', 'Par PayPal ou par carte bancaire, sur une page de paiement sécurisée. Nous ne voyons jamais vos données bancaires.'],
  ['Et si mon colis arrive abîmé ?', 'Envoyez-nous une photo dans les 48 h suivant la réception : nous vous proposons un échange ou un remboursement, et les frais de retour sont à notre charge.'],
  ['Les photos correspondent-elles aux pièces reçues ?', "Oui : nos photos montrent les pièces que nous expédions. Selon l'écran, les couleurs peuvent paraître un peu différentes ; en cas de doute, écrivez-nous avant de commander."],
];
// Mini FAQ des pages produit (SOUK-81) : mêmes réponses que la FAQ de l'accueil et la page Livraison et retours
const PFAQ = (p) => [
  ['Livrez-vous dans mon pays ?', p.cat.id === 'tapis' ? "Les tapis sont livrés en France, dans l'Union européenne, au Royaume-Uni, en Suisse et au Maroc. La livraison est offerte dès 65 € en France ; pour les autres pays, le seuil et les frais dépendent de la zone." : FAQ[1][1], `<a href="livraison-retours.html#tarifs">${t('Voir les tarifs par pays')}</a>`],
  FAQ[0], FAQ[3], FAQ[2],
];
// Garantie casse (règle déjà publiée : « Produit abîmé ou non conforme », page Livraison et retours)
const SHIELD = '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>';
// Tuiles de catégories (photo du premier produit de la catégorie)
const tiles = ((VA.categories || []).length ? VA.categories : CATS.map((c) => c.id)).map((id) => { const c = CATS.find((x) => x.id === id); const p = c && products.find((x) => x.cat === c); return p ? { c, src: IMG(p.models[0].imgs[0], 1) } : null; }).filter(Boolean).slice(0, 3);
// ---- Boutique monoproduit : bloc d'achat plein écran (accueil et fiche), puis page d'accueil dédiée
const CUT = (m, k = 'cut') => `/img/${m.from}-${k}.webp?v=${IMGV}`;
const DEPART = 3, SECOND = 0;   // modèle affiché à l'arrivée (bleu nuit) et 2e théière proposée dans le duo (crème à roses)
const monoAchat = (titre) => {
  const p = MONO, u = p.price;
  const data = { slug: p.slug, cat: p.cat.id, titre: p.display, label: t(p.display), prix: u, panier: `${pfx(L)}/${fileFor(L, 'panier.html')}`, depart: DEPART, second: SECOND,
    modeles: p.models.map((m) => ({ nom: m.name, label: t(m.name), from: m.from, qty: m.qty, small: IMG(m.imgs[0], 1), cut: CUT(m) })) };
  const choix = (r) => `<div class="tcols" role="group" aria-label="${esc(t(r ? 'Deuxième théière :' : 'Couleur :'))}">${p.models.map((m, i) => `<button type="button" data-rang="${r}" data-i="${i}" aria-label="${esc(t(m.name))}" aria-pressed="${i === (r ? SECOND : DEPART)}"><img src="${CUT(m, 'mini')}" alt="" width="160" height="120"></button>`).join('')}</div>`;
  return `<section class="tshop" id="boutique"><div class="tshop-in">
    <div class="tscene" id="tscene"><img class="t2" id="t2" src="${CUT(p.models[SECOND], 'mini')}" alt=""><img class="t1" id="t1" src="${CUT(p.models[DEPART])}" alt="${esc(t(p.display) + ' – ' + t(p.models[DEPART].name))}" width="1405" height="1071" fetchpriority="high"></div>
    <div class="tbox" id="tbuy">
      <h1>${titre}</h1>
      <p class="lead">${t('Petite, émaillée, faite pour le thé à la menthe. Et assez jolie pour rester sur la table.')}</p>
      <div><p>${t('Couleur :')} <b id="tn0">${esc(t(p.models[DEPART].name))}</b></p>${choix(0)}</div>
      <div id="tsec" hidden><p>${t('Avec')} <b id="tn1">${esc(t(p.models[SECOND].name))}</b></p>${choix(1)}</div>
      <div class="tlots"><button type="button" data-lot="1" aria-pressed="true">${t('Une théière')}</button><button type="button" data-lot="2" aria-pressed="false">${t('Deux théières, −10 %')}</button></div>
      <button type="button" class="tadd" id="tadd"><span>${t('Ajouter au panier')}</span><span id="tprix">${money(u)}</span></button>
      <p class="tmsg tnote" id="tmsg" role="status"></p>
      <p class="tnote"><span id="tport1">${t('Livraison en France : 9,90 €, offerte dès 2 théières.')}</span><b id="tport2" hidden>${t('Livraison offerte en France.')}</b> <a href="index.html#questions">${t('Autres pays')}</a></p>
      <script type="application/json" id="tdata">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
    </div>
  </div></section><div class="zbande" aria-hidden="true"></div>`;
};
const monoFaq = () => `<section class="tfaq" id="questions"><h2>${t('Avant de commander')}</h2>
    <div>${FAQ.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${t(q)}</summary><p>${t(a)}</p></details>`).join('')}<p class="tmail">${t('Une autre question ?')} <a href="contact.html">${t('Nous écrire')}</a></p></div></section>`;
const monoSuite = () => `<section class="tcoll" id="couleurs"><h2><span>${t('Laquelle ressemble à celle de votre enfance ?')}</span></h2>
    <div class="tgrid">${MONO.models.map((m, i) => `<a href="${MONO.slug}.html?modele=${m.from}" data-choix="${i}"><img src="${CUT(m)}" alt="" loading="lazy" width="1405" height="1071"><span>${esc(t(m.name))}</span></a>`).join('')}</div></section>
  <section class="tfilm"><video autoplay muted loop playsinline preload="metadata" poster="/img/theieres-emaillees-film.jpg?v=${IMGV}" width="1280" height="720" aria-label="${esc(t('Les six théières posées sur une table devant un mur de zellige'))}"><source src="/video/theieres-emaillees.mp4?v=${IMGV}" type="video/mp4"></video>
    <div class="tfilm-tx"><h2>${t('Prenez-en deux, la livraison est offerte en France')}</h2><a class="btn big" href="#boutique" data-duo="1">${t('Composer mon duo')}</a></div></section>
  <section class="zmur"><div class="zarc"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100V34C0 19 32 15 50 0C68 15 100 19 100 34V100Z" fill="#fff"/></svg><div>
    <div class="zduo"><img src="${CUT(MONO.models[1])}" alt="" loading="lazy" width="1406" height="1038"><img src="${CUT(MONO.models[2])}" alt="" loading="lazy" width="1405" height="1023"></div></div></div></section>
  ${monoFaq()}`;
const monoAccueil = () => `<main class="tpage">${monoAchat(t('La théière de nos {n}grands-mères{/n}').replace('{n}', '<span class="nob">').replace('{/n}', '</span>'))}${monoSuite()}</main>`;
page({
  file: 'index.html',
  title: L === 'en' ? SEO_EN['index.html'][0] : MONO ? `${t('Petites théières émaillées de style marocain')} | ${NAME}` : `${NAME} – ${t('Théières, plateaux et vaisselle de style marocain')}`,
  desc: L === 'en' ? SEO_EN['index.html'][1] : MONO ? t('Petites théières émaillées de style marocain, unies ou à fleurs, en six modèles. −10 % dès deux théières. Livraison dans le monde entier.') : t("Boutique de décoration d'inspiration marocaine : théières argentées ou dorées et bols à deux anses. Paiement sécurisé."),
  ld: [{ '@context': 'https://schema.org', '@type': 'Organization', name: NAME, url: SITE, logo: `${SITE}/img/logo-lesoukoriental.png`, email: EMAIL, inLanguage: L },
    { '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: L, mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: t(q), acceptedAnswer: { '@type': 'Answer', text: t(a) } })) }],
  ...(MONO ? { og: 'theieres-emaillees-partage.jpg' } : {}),
  body: MONO ? monoAccueil() : `<main>
  <section class="hero"><div class="wrap hero-grid${heroBig ? '' : ' solo'}">
    <div class="hero-text">
      <p class="eyebrow">${t('Style marocain')}</p>
      <h1>${t('Le thé, la table, les invités.')}<br><em>${t('À la marocaine, chez vous.')}</em></h1>
      <p class="lead">${t('Théières à pompon argentées ou dorées et bols à anses : des pièces de style marocain pour servir le thé et recevoir.')}</p>
      <p class="hero-cta"><a class="btn" href="#boutique">${t('Découvrir la boutique')}</a>${tiles.some((x) => x.c.id === 'tapis') ? `<a class="btn2" href="index.html?cat=tapis#boutique">${t('Voir les tapis')}</a>` : ''}</p>
      <div class="filet" aria-hidden="true"><i></i><span></span><i></i></div>
    </div>
    ${heroBig ? `<div class="hero-pics"><a class="harc" href="${heroBig.href}"><img src="${heroBig.src}" alt="${esc(heroBig.alt)}" width="900" height="1200"></a>${heroSmall.length ? `<div class="hcol">${heroSmall.map((h) => `<a class="hsmall" href="${h.href}"><img src="${h.src}" alt="${esc(h.alt)}" loading="lazy" width="900" height="1200"></a>`).join('')}</div>` : ''}</div>` : ''}
  </div></section>
  <section class="values"><div class="wrap">
    ${VALUES.map(([ic, b, s]) => `<div class="val"><span class="vic" aria-hidden="true"><svg viewBox="0 0 24 24">${ic}</svg></span><span class="vtx"><b>${t(b)}</b><span>${t(s)}</span></span></div>`).join('')}
  </div></section>
  ${tiles.length ? `<section class="wrap cats"><h2>${t('Par où commencer ?')}</h2><div class="tiles">${tiles.map((x) => `<a class="tile" href="index.html?cat=${x.c.id}#boutique"><img src="${x.src}" alt="" loading="lazy" width="420" height="560"><span>${t(x.c.label)}</span></a>`).join('')}</div></section>` : ''}
  <section class="wrap giftband"><a class="giftlink" href="idees-cadeaux.html"><span class="gtx"><span class="eyebrow">${t('Ramadan · Aïd · Fête des mères')}</span><b>${t('Idées cadeaux')}</b></span><span class="btn2">${t('Voir les idées')}</span></a></section>
  <section class="wrap shop" id="boutique">
    <h2>${t('Toutes nos pièces')}</h2>
    ${products.length ? `<label class="psearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" id="psearch" placeholder="${t('Rechercher une pièce')}" aria-label="${t('Rechercher une pièce')}" autocomplete="off"></label>
    <div class="chips" role="group" aria-label="${t('Catégories')}"><button type="button" class="chip on" data-filter="all" aria-pressed="true">${t('Tout')}</button>${CATS.filter((c) => products.some((p) => p.cat === c)).map((c) => `<button type="button" class="chip" data-filter="${c.id}" aria-pressed="false">${t(c.label)}</button>`).join('')}</div>
    <div class="grid">${products.map(shopCards).join('')}</div>
    <p class="empty noresult" id="noresult" hidden>${t('Aucune pièce ne correspond à votre recherche.')}</p>` :`<p class="empty">${t("Aucun produit n'est disponible pour le moment.")} <a href="contact.html">${t('Une question ? Écrivez-nous.')}</a></p>`}
  </section>
  ${reviews.length >= 3 ? `<section class="wrap reviews"><h2>${t('Ce que disent nos clients')}</h2>${reviews.every((r) => r.source === 'Etsy') ? `<p class="rnote">${t('Avis reçu sur notre boutique Etsy.')}</p>` : ''}<div class="rgrid">${reviews.map(REV).join('')}</div></section>` : ''}
  <section class="wrap faq" id="questions">
    <div class="faq-list">
      <h2>${t('Vos questions')}</h2>
      ${FAQ.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${t(q)}</summary><p>${t(a)}</p></details>`).join('')}
    </div>
    <aside class="faq-card">
      <span class="vic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg></span>
      <h3>${t('Une autre question ?')}</h3>
      <p>${t('Sur une pièce, une taille ou une commande : écrivez-nous, nous vous répondons personnellement.')}</p>
      <a class="btn" href="contact.html">${t('Nous écrire')}</a>
      <small>${t('Réponse par e-mail')}</small>
    </aside>
  </section>
  <section class="wrap story">
    <h2>${t('Qui sommes-nous')}</h2>
    <p>${t("Le Souk Oriental est une boutique en ligne de décoration d'inspiration marocaine, installée entre Marrakech et Antony, près de Paris. Nous choisissons des pièces pour la table et la maison : théières, plateaux et vaisselle.")}</p>
    <p>${t('Une question sur un produit, un lot ou une livraison ? Écrivez-nous, nous vous répondons personnellement.')}</p>
  </section>
</main>`,
});

// ---- Idées cadeaux : 2 produits déjà en ligne par coffret (textes de Salma) ; prix et bouton du coffret (data/remises.json, option B validée le 25/12)
const bySlug = (s) => products.find((p) => p.slug === s);
const COFFRETS = [
  ['La table de fête', "Le service à thé doré (théière, plateau et six verres) et le tajine émaillé rose : de quoi servir le thé à la menthe et un plat mijoté, comme au Maroc. Une idée pour le Ramadan, l'Aïd ou une crémaillère.", [['service-a-the-marocain-dore'], ['tajine-emaille-classique']]],
  ['Le duo de babouches', 'Des babouches en cuir suédé à pompon pour elle, des babouches berbères en cuir bleu pour lui. Chacun choisit sa pointure : du 36 au 41 pour elle, du 40 au 45 pour lui. Une idée pour un mariage ou la Saint-Valentin.', [['babouches-femme-cuir-suede-pompon'], ['babouches-homme-cuir-bleu']]],
  ['Douceur pour maman', 'Des babouches en cuir suédé à pompon, dans la couleur de son choix, et la théière argentée Majester pour le thé à la menthe. Une idée pour la fête des mères.', [['babouches-femme-cuir-suede-pompon', 5], ['theiere-marocaine-argentee-majester']]],
].map(([nom, texte, items]) => ({ nom, texte, items: items.map(([s, n]) => ({ p: bySlug(s), n })).filter((x) => x.p) })).filter((c) => c.items.length === 2);
// Carte produit habituelle, avec au besoin une autre photo (n = numéro de photo, ex. babouches vieux rose)
const giftCard = ({ p, n }) => n ? card(p).replace(IMG(p.models[0].imgs[0], 1), IMG(`${p.slug}-${n}`, 1)) : card(p);
// La page Idées cadeaux est TOUJOURS générée (le menu y renvoie) : coffrets s'il y en a, sinon une sélection de produits
// (data/vitrine.json → cadeaux.selection, à défaut tous les produits en vente), sinon le message « aucun produit ».
const GIFT_ON = true;
const VC = VITRINE.cadeaux || {};
const giftHero = (VC.hero || []).map((v) => ({ p: bySlug(v.page), photo: v.photo || `${v.page}-1` })).filter((x) => x.p);
const giftHeroAuto = giftHero.length ? giftHero : products.slice(0, 3).map((p) => ({ p, photo: p.models[0].imgs[0] }));
const giftSel = (VC.selection || []).map(bySlug).filter(Boolean);
const giftSelection = giftSel.length ? giftSel : products;
const GIFT_LEAD = COFFRETS.length ? "Des pièces de style marocain, réunies par deux pour offrir et recevoir : pour l'Aïd, la fête des mères, une crémaillère ou un mariage."
  : "Des pièces de style marocain à offrir : pour l'Aïd, la fête des mères, une crémaillère ou un mariage.";
// Achat d'un coffret (data/remises.json) : choix des variantes de chaque article + bouton ; le panier garde les 2 articles, au prix du coffret
const coffretBuy = (nom) => {
  const c = REM.coffrets.find((x) => x.actif && x.nom === nom);
  if (!c) return '';
  const parts = c.articles.map((a) => { const p = bySlug(a.slug); const m = p && p.models[a.modele]; return p && m ? { p, m, a } : null; });
  if (parts.some((x) => !x)) return '';
  const somme = parts.reduce((s, x) => s + x.m.price, 0);
  const dispo = parts.every((x) => x.m.qty > 0);
  const data = { id: c.id, label: t(c.nom), prix: c.prix, parts: parts.map(({ p, m, a }) => ({ slug: a.slug, m: a.modele, label: t(p.display), titre: p.display, prix: m.price, max: m.qty, cat: p.cat.id, img: IMG(m.imgs[0], 1), page: `${p.slug}.html`, vnames: m.variants.map((v) => t(v.name)) })) };
  return `<div class="cbuy" data-coffret="${c.id}">
      <p class="cprix">${esc(t('{p} au lieu de {s} pour les deux articles achetés séparément')).replace('{p}', `<strong>${esc(money(c.prix))}</strong>`).replace('{s}', `<s>${esc(money(somme))}</s>`)}</p>
      ${parts.map(({ p, m }) => m.variants.length ? `<fieldset class="cpart"><legend>${esc(t(p.display))}</legend>${m.variants.map((v) => `<label class="vlabel">${esc(t(v.name))}<select class="vsel">${v.values.map((x) => `<option>${esc(t(x))}</option>`).join('')}</select></label>`).join('')}</fieldset>` : '').join('')}
      ${dispo ? `<button type="button" class="btn big cadd">${t('Ajouter le coffret au panier')}</button> <a class="btn2" href="panier.html">${t('Voir le panier')}</a>` : `<p class="stock out">${t('Actuellement indisponible.')}</p>`}
      <p class="fine cmsg" role="status"></p>
      <script type="application/json" class="cdata">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
    </div>`;
};
if (GIFT_ON) {
  const gp = ({ p, photo }, cls) => `<a class="${cls}" href="${p.slug}.html"><img src="${IMG(photo)}" alt="${esc(t(p.display))}"${cls === 'harc' ? '' : ' loading="lazy"'} width="900" height="1200"></a>`;
  page({
    file: 'idees-cadeaux.html', noindex: !!MONO,
    title: `${t('Idées cadeaux')} – ${NAME}`,
    desc: t(GIFT_LEAD),
    og: giftHeroAuto.length ? IMG(giftHeroAuto[0].photo).replace('/img/', '') : undefined,
    body: `<main>
  <section class="hero gifthero"><div class="wrap hero-grid${giftHeroAuto.length ? '' : ' solo'}">
    <div class="hero-text">
      <p class="eyebrow">${t('Ramadan · Aïd · Fête des mères')}</p>
      <h1>${t('Idées cadeaux')}</h1>
      <p class="lead">${t(GIFT_LEAD)}</p>
      <div class="filet" aria-hidden="true"><i></i><span></span><i></i></div>
    </div>
    ${giftHeroAuto.length ? `<div class="hero-pics">${gp(giftHeroAuto[0], 'harc')}${giftHeroAuto.length > 1 ? `<div class="hcol">${giftHeroAuto.slice(1, 3).map((x) => gp(x, 'hsmall')).join('')}</div>` : ''}</div>` : ''}
  </div></section>
  ${COFFRETS.length ? `<section class="wrap coffrets">
    ${COFFRETS.map((c) => `<article class="coffret"><div class="ctext"><h2>${t(c.nom)}</h2><p>${t(c.texte)}</p>${COFFRETS_EN_VENTE ? coffretBuy(c.nom) : ''}</div><div class="cduo">${giftCard(c.items[0])}<span class="cplus" aria-hidden="true">+</span>${giftCard(c.items[1])}</div></article>`).join('')}
  </section>` : `<section class="wrap shop">
    ${giftSelection.length ? `<div class="grid">${giftSelection.map(card).join('')}</div>` : `<p class="empty">${t("Aucun produit n'est disponible pour le moment.")} <a href="contact.html">${t('Une question ? Écrivez-nous.')}</a></p>`}
  </section>`}
</main>`,
  });
}

// ---- Mes favoris : toutes les cartes produits, cachées ; js/shop.js affiche celles gardées dans le navigateur
page({
  file: 'favoris.html',
  title: `${t('Mes favoris')} – ${NAME}`,
  desc: t('Les pièces que vous avez gardées, sur cet appareil.'),
  noindex: true,
  body: `<main class="wrap favpage">
  <h1>${t('Mes favoris')}</h1>
  <p class="fnote">${t('Les pièces que vous avez gardées, sur cet appareil.')}</p>
  <div class="grid" id="favgrid">${products.map((p) => card(p).replace('class="pcard"', `class="pcard hide" data-slug="${p.slug}"`)).join('')}</div>
  <div class="empty" id="favempty"><p>${t("Vous n'avez pas encore de favori. Touchez le cœur sur une fiche produit pour la garder ici.")}</p><p><a class="btn" href="index.html#boutique">${t('Découvrir la boutique')}</a></p></div>
</main>`,
});

// ---- Professionnels (hôtels, riads, restaurants, cadeaux d'entreprise) : présentation simple, renvoi vers Contact, aucune condition chiffrée
page({
  file: 'professionnels.html',
  title: `${t('Professionnels')} – ${NAME}`,
  desc: t("Hôtels, riads, restaurants, cadeaux d'entreprise : écrivez-nous pour vos besoins en décoration d'inspiration marocaine."),
  body: `<main class="wrap article pro">
  <p class="eyebrow">${t('Hôtels · Riads · Restaurants · Entreprises')}</p>
  <h1>${t('Pour les professionnels')}</h1>
  <p class="lead">${t("Vous équipez un hôtel, un riad ou un restaurant, ou vous préparez des cadeaux pour vos clients ou vos équipes ? Écrivez-nous : nous regardons avec vous ce que nous pouvons proposer parmi nos pièces de style marocain.")}</p>
  <h2>${t('Ce que vous pouvez nous indiquer')}</h2>
  <ul class="prolist"><li>${t('les produits qui vous intéressent')}</li><li>${t('les quantités souhaitées')}</li><li>${t('le pays de livraison et la date souhaitée')}</li><li>${t('le nom de votre établissement ou de votre entreprise')}</li></ul>
  <p>${t('Sur une pièce, une taille ou une commande : écrivez-nous, nous vous répondons personnellement.')}</p>
  <p class="hero-cta"><a class="btn" href="contact.html">${t('Nous écrire')}</a><a class="btn2" href="index.html#boutique">${t('Découvrir la boutique')}</a></p>
</main>`,
});

// ---- Pages produit
for (const p of products) {
  const links = stripe[p.slug];
  const single = typeof links === 'string' ? links : '';
  const map = links && typeof links === 'object' ? links : {};
  const v0 = p.variants[0];
  const avail = p.qty > 0;
  const related = products.filter((x) => x.cat === p.cat && x !== p).concat(products.filter((x) => x.cat !== p.cat && x !== p)).slice(0, 4);
  const m0 = p.models[0];
  const imgs = m0.imgs;
  const allImgs = p.models.flatMap((m) => m.imgs);
  const mdata = p.models.map((m) => ({ name: m.name, from: m.from, label: t(m.name), price: m.price, qty: m.qty, imgs: m.imgs, big: m.imgs.map((n) => IMG(n)), small: m.imgs.map((n) => IMG(n, 1)), variants: m.variants.map((v) => ({ name: t(v.name), values: v.values.map(t), ...(v.prices ? { prices: v.prices } : {}), ...(v.photos ? { photos: v.photos } : {}) })), ...descParts(m.desc, m.materials) }));
  const ce = CATALOGUE[p.slug] ||= { titre: p.display, cat: p.cat.id, modeles: p.models.map((m) => ({ nom: m.name, prix: m.price, stock: m.qty,
    variantes: m.variants.map((v) => ({ nom: v.name, valeurs: v.values, ...(v.prices ? { prix: v.prices } : {}), langues: {} })) })) };
  ce.modeles.forEach((cm, i) => cm.variantes.forEach((cv, j) => { cv.langues[L] = p.models[i].variants[j].values.map(t); }));
  // Flux Meta (anglais) : toutes les combinaisons de variantes de chaque modèle, avec leur prix et leur photo
  if (L === 'en') p.models.forEach((m) => {
    const combos = m.variants.reduce((acc, v) => acc.flatMap((c) => v.values.map((_, k) => [...c, k])), [[]]);
    const multi = p.models.length > 1 && m.name;
    const imgs = m.imgs.map((n) => SITE + IMG(n));
    for (const c of combos) {
      let prix = m.price, ph = 0;
      const row = {}, autres = multi ? [`${t('Modèle')}:${t(m.name)}`] : [];
      m.variants.forEach((v, j) => {
        const k = c[j], val = t(v.values[k]);
        if (v.prices && v.prices[k] != null) prix = v.prices[k];
        if (v.photos && v.photos[k] && imgs[v.photos[k] - 1]) ph = v.photos[k] - 1;
        if (v.name === 'Couleur') row.color = val; else if (v.name === 'Taille' || v.name === 'Pointure') row.size = val; else autres.push(`${t(v.name)}:${val}`);
      });
      META_ROWS.push({ ...row,
        id: [m.from, ...m.variants.map((v, j) => slugify(v.values[c[j]]))].join('-').slice(0, 100),
        title: (t(p.display) + (multi ? ' – ' + t(m.name) : '')).slice(0, 200),
        // Lignes de la description séparées par un point (sinon « … 6 glasses Care: … » se lit d'un bloc)
        description: m.desc.replace(/\p{Extended_Pictographic}/gu, '').split(/\n+/).map((l) => t(l.trim())).filter(Boolean)
          .map((l) => (/[.!?:;…]$/.test(l) ? l : l + '.')).join(' ').replace(/\s+/g, ' ').trim().slice(0, 5000),
        availability: m.qty > 0 ? 'in stock' : 'out of stock', condition: 'new',
        price: prix.toFixed(2) + ' EUR',
        link: urlOf('en', p.slug + '.html') + (p.models.length > 1 ? '?modele=' + encodeURIComponent(m.from) : ''),
        image_link: imgs[ph], additional_image_link: imgs.filter((_, i) => i !== ph).slice(0, 10).join(','),
        brand: NAME, item_group_id: p.multi ? p.slug : '', product_type: t(p.cat.label), additional_variant_attribute: autres.join(',') });
    }
  });
  const d0 = descParts(m0.desc, m0.materials);
  const disp = t(p.display);
  // Avis de cette fiche (avis rattachés à la page ou à l'un de ses modèles), du plus récent au plus ancien
  const pav = reviews.filter((r) => r.produit && (r.produit === p.slug || p.models.some((m) => m.from === r.produit))).sort((a, b) => b.date.localeCompare(a.date));
  const showAv = pav.length > 0 && pav.length >= AVIS_MIN_FICHE;
  const moy = showAv ? Math.round((pav.reduce((s, r) => s + r.stars, 0) / pav.length) * 10) / 10 : 0;
  page({
    file: `${p.slug}.html`,
    title: L === 'en' && SEO_EN[p.slug] ? SEO_EN[p.slug][0] : `${disp} | ${NAME}`,
    desc: L === 'en' && SEO_EN[p.slug] ? SEO_EN[p.slug][1] : short(p.desc),
    og: IMG(m0.imgs[0]).replace('/img/', ''),
    ld: [{
      '@context': 'https://schema.org', '@type': 'Product', name: disp, description: plain(p.desc),
      image: allImgs.map((n) => `${SITE}${IMG(n)}`), sku: p.slug,
      ...(p.materials.length ? { material: p.materials.join(', ') } : {}),
      brand: { '@type': 'Brand', name: NAME },
      offers: { '@type': 'Offer', url: urlOf(L, p.slug + '.html'), priceCurrency: 'EUR', price: p.price.toFixed(2), availability: avail ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', itemCondition: 'https://schema.org/NewCondition' },
      // Note et avis pour Google : seulement quand la fiche affiche de vrais avis
      ...(showAv ? {
        aggregateRating: { '@type': 'AggregateRating', ratingValue: moy, reviewCount: pav.length, bestRating: 5, worstRating: 1 },
        review: pav.slice(0, 20).map((r) => ({ '@type': 'Review', author: { '@type': 'Person', name: r.name }, datePublished: r.date,
          reviewRating: { '@type': 'Rating', ratingValue: r.stars, bestRating: 5, worstRating: 1 }, ...(r.text ? { reviewBody: r.text } : {}) })),
      } : {}),
    }, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: t('Boutique'), item: urlOf(L, 'index.html') }, { '@type': 'ListItem', position: 2, name: t(p.cat.label), item: urlOf(L, 'index.html') }, { '@type': 'ListItem', position: 3, name: disp }] }],
    body: MONO ? `<main class="tpage">${monoAchat(esc(disp))}${monoSuite()}</main>` : `<main class="wrap product">
  <nav class="crumbs" aria-label="${t("Fil d'Ariane")}"><a href="index.html">${t('Boutique')}</a> › <a href="index.html?cat=${p.cat.id}#boutique">${t(p.cat.label)}</a> › <span>${esc(disp)}</span></nav>
  <div class="pgrid">
    <div class="gallery">
      <div class="gmain"><img id="gmain" src="${IMG(imgs[0])}" alt="${esc(disp)}" width="900" height="1200"></div>
      ${imgs.length > 1 ? `<div class="gthumbs">${imgs.map((n, i) => `<button type="button" class="${i === 0 ? 'on' : ''}" data-src="${IMG(n)}" aria-label="${t('Photo')} ${i + 1}"><img src="${IMG(n, 1)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
    </div>
    <div class="pdetail">
      <p class="pcat">${t(p.cat.label)}</p>
      <h1>${esc(disp)}</h1>
      <button type="button" class="favbtn" id="favbtn" data-slug="${p.slug}" aria-pressed="false" data-on="${t('Retirer des favoris')}" data-off="${t('Ajouter aux favoris')}"><svg viewBox="0 0 24 24" aria-hidden="true">${HEART}</svg><span>${t('Ajouter aux favoris')}</span></button>
      ${showAv ? `<a class="prating" href="#avis">${STARS(moy, tn('Note moyenne : {n} sur 5', nb(moy)))} <b>${nb(moy)}</b> · ${nAvis(pav.length)}</a>` : ''}
      <p class="price"><span id="pprice">${money(m0.price)}</span></p>
      ${preDe(p.slug) ? `<p class="prebadge"><b>${t('Précommande −15 %')}</b> ${esc(t("En précommande : expédition prévue {d}. Vous payez aujourd'hui avec 15 % de réduction.").replace('{d}', preDe(p.slug).delai[L]))}</p>` : ''}
      ${!preDe(p.slug) && lotDe(p.slug) ? `<p class="lotnote"><b>${t(LOTTXT[lotDe(p.slug).mention][0])}</b> <small>${t(LOTTXT[lotDe(p.slug).mention][1])}</small></p>` : ''}
      <p class="plead" id="plead"${d0.lead ? '' : ' hidden'}>${d0.lead}</p>
      <div class="pdesc" id="pdesc"${d0.rest ? '' : ' hidden'}>${d0.rest}</div>
      <p class="pnote">${t('Paiement sécurisé')}</p>
      ${p.models.length > 1 ? `<label class="vlabel">${t('Modèle')}<select class="vsel" id="msel" data-name="Modèle">${p.models.map((m, i) => `<option value="${i}">${esc(t(m.name))}</option>`).join('')}</select></label>` : ''}
      <div id="vbox">${m0.variants.map((v) => `<label class="vlabel">${esc(t(v.name))}<select class="vsel" data-name="${esc(t(v.name))}">${v.values.map((x) => `<option>${esc(t(x))}</option>`).join('')}</select></label>`).join('')}</div>
      ${avail ? `<div class="buy" id="buy" data-cat="${p.cat.id}" data-slug="${p.slug}" data-title="${esc(p.display)}" data-label="${esc(disp)}" data-price="${m0.price}" data-link="${esc(single)}" data-links='${esc(JSON.stringify(map))}'>
        ${single || Object.keys(map).length ? `<a class="btn big" id="buybtn" href="#">${t('Acheter')}</a>
        <p class="fine" id="buyfine">${t('Paiement sécurisé par Stripe. Adresse de livraison saisie au paiement.')}</p>` : `<label class="vlabel qtyl">${t('Quantité')}<input type="number" id="qty" min="1" max="${p.qty}" value="1" inputmode="numeric"></label>
        <button type="button" class="btn big" id="addbtn">${t('Ajouter au panier')}</button>
        <a class="btn2 big" href="panier.html">${t('Voir le panier')}</a>
        <p class="fine addmsg" id="addmsg" role="status"></p>
        <p class="fine">${t('Livraison calculée dans le panier, selon votre pays.')}</p>`}
      </div>${p.qty <= 3 ? `<p class="stock">${tn('Plus que {n} en stock.', p.qty)}</p>` : ''}` : `<p class="stock out">${t('Actuellement indisponible.')}</p>`}
      <div class="garantie"><span class="vic" aria-hidden="true"><svg viewBox="0 0 24 24">${SHIELD}</svg></span><p><b>${t('Garantie casse')}</b> ${t('Produit abîmé à la livraison ? Échangé ou remboursé (photo sous 48 h).')} <a href="livraison-retours.html">${t('Voir les conditions')}</a></p></div>
      <ul class="trust"><li>${t('Style marocain')}</li><li>${p.cat.id === 'tapis' ? t("Livré en France, dans l'Union européenne, au Royaume-Uni, en Suisse et au Maroc") : t('Livraison dans le monde entier')}</li><li>${t("Délai : 2 à 3 semaines en France et dans l'UE, jusqu'à 6 semaines ailleurs")}</li><li><a href="livraison-retours.html">${t('Retours et conditions')}</a></li></ul>
      <section class="pspecs" id="pspecs"${d0.specs ? '' : ' hidden'}><h2>${t('Caractéristiques')}</h2><dl id="pspecsl">${d0.specs}</dl></section>
      <section class="pfaq faq"><h2>${t('Questions fréquentes')}</h2>${PFAQ(p).map(([q, a, more]) => `<details><summary>${t(q)}</summary><p>${t(a)}${more ? ' ' + more : ''}</p></details>`).join('')}</section>
      <script type="application/json" id="mdata">${JSON.stringify(mdata).replace(/</g, '\\u003c')}</script>
    </div>
  </div>
  ${showAv ? `<section class="reviews previews" id="avis"><h2>${t('Avis clients')}</h2><p class="rnote">${STARS(moy, tn('Note moyenne : {n} sur 5', nb(moy)))} <b>${nb(moy)}</b> · ${nAvis(pav.length)}</p><div class="rgrid">${pav.map(REV).join('')}</div></section>` : ''}
  <section class="more"><h2>${t('Vous aimerez aussi')}</h2><div class="grid g4">${related.map(card).join('')}</div></section>
</main>`,
  });
}

// ---- Produits archivés : la page garde son adresse (liens partagés, moteurs de recherche, anciens paniers) mais
// annonce « produit plus disponible » et renvoie vers la boutique ; noindex, hors du plan du site, sans prix ni bouton d'achat.
for (const a of ARCHIVES) {
  page({
    file: a.slug + '.html',
    title: `${t('Produit plus disponible')} – ${NAME}`,
    desc: t('Notre catalogue a changé : découvrez nos nouvelles pièces dans la boutique.'),
    noindex: true,
    body: `<main class="wrap article archive">
  <h1>${t("Ce produit n'est plus disponible")}</h1>
  <p class="lead">${esc(t(a.display))}</p>
  <p>${t('Notre catalogue a changé : découvrez nos nouvelles pièces dans la boutique.')}</p>
  <p class="hero-cta"><a class="btn" href="index.html#boutique">${t('Découvrir la boutique')}</a><a class="btn2" href="contact.html">${t('Nous écrire')}</a></p>
  ${products.length ? `<div class="grid">${products.slice(0, 4).map(card).join('')}</div>` : ''}
</main>`,
  });
}

// ---- Adresse inconnue (Cloudflare : assets.not_found_handling = 404-page ; prend le 404.html le plus proche)
page({ file: '404.html', noindex: true, base: true, title: `${t('Page introuvable')} – ${NAME}`, desc: t('Page introuvable'),
  body: `<main class="wrap article"><h1>${t("Cette page n'existe pas")}</h1><p class="lead">${t('Le lien est peut-être ancien. Les théières, elles, sont toujours là.')}</p><p><a class="btn" href="index.html">${t('Voir les théières')}</a></p></main>` });

// ---- Page Panier : contenu rempli par js/shop.js à partir du panier gardé dans le navigateur (localStorage)
page({
  file: 'panier.html', noindex: true,
  title: `${t('Votre panier')} – ${NAME}`,
  desc: t('Votre panier'),
  body: `<main class="wrap cart" id="cart" data-email="${EMAIL}">
  <h1>${t('Votre panier')}</h1>
  <p class="cempty" id="cempty" hidden>${t('Votre panier est vide.')} <a href="index.html#boutique">${t('Découvrir la boutique')}</a></p>
  <div class="cgrid" id="cbox" hidden>
    <ul class="citems" id="citems"></ul>
    <div class="cside">
      <form class="addr" id="addr" autocomplete="on"><input name="site" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;inset-inline-start:-9999px;width:1px;height:1px;opacity:0">
        <label class="vlabel">${t('Pays de livraison')}<select name="pays" id="pays" required autocomplete="country"><option value="">${t('Choisissez votre pays')}</option>${PAYS_OPTIONS}</select></label>
        <dl class="recap" id="recap"><dt>${t('Sous-total')}</dt><dd id="rsub"></dd><div class="rrem" id="rrem"></div><dt>${t('Livraison')}</dt><dd id="rliv">${t('Choisissez votre pays')}</dd><dt class="rtot">${t('Total')}</dt><dd class="rtot" id="rtot"></dd></dl>
        <p class="stock out" id="nozone" hidden></p>
        <p class="fine binfo" id="binfo" hidden></p>
        <h3>${t('Adresse de livraison')}</h3>
        <input name="nom" placeholder="${t('Nom et prénom')}" required autocomplete="name">
        <input name="email" type="email" placeholder="${t('E-mail')}" required autocomplete="email">
        <input name="tel" type="tel" placeholder="${t('Téléphone')}" required autocomplete="tel">
        <input name="adresse" placeholder="${t('Adresse (numéro et rue)')}" required autocomplete="street-address">
        <div class="two"><input name="cp" placeholder="${t('Code postal')}" required autocomplete="postal-code"><input name="ville" placeholder="${t('Ville')}" required autocomplete="address-level2"></div>
        <label class="nlcase"><input type="checkbox" name="newsletter" value="1"> <span>${t('Je souhaite recevoir les nouveautés et offres du Souk Oriental par e-mail (désinscription en un clic).')}</span></label>
      </form>
      <a class="btn big" id="paybtn" href="#">${t('Payer avec PayPal')}</a>
      <p class="fine">${t('Paiement par PayPal ou carte bancaire. Votre adresse nous est transmise avant le paiement.')}</p>
      <button type="button" class="linkbtn" id="cclear">${t('Vider le panier')}</button>
    </div>
  </div>
  <section class="suivis" id="suivis" hidden><h2>${t('Suivre mes commandes')}</h2><ul id="suivil"></ul><p class="fine">${t('Ces liens sont privés : ne les partagez pas.')} <button type="button" class="linkbtn" id="suivix">${t('Oublier ces liens sur cet appareil')}</button></p></section>
</main>`,
});

// ---- Pages légales (à compléter avant mise en ligne)
const FRONLY = new Set(['cgv.html', 'mentions-legales.html', 'confidentialite.html']);
const legal = (file, title, desc, inner) => {
  const fr = L !== 'fr' && FRONLY.has(file);
  const ttl = fr ? title : t(title);
  page({ file, title: `${ttl} – ${NAME}`, desc, noindex: file !== 'contact.html' && file !== 'livraison-retours.html', body: `<main class="wrap article"><h1>${ttl}</h1>${fr ? `<p class="notice-fr">${t('Cette page juridique est disponible en français. La version française est la seule version contractuelle.')}</p>` : ''}${inner}</main>` });
};

legal('contact.html', 'Contact', t('Contactez {name} pour une question sur un produit ou une commande.').replace('{name}', NAME), `
<p>${t('Une question sur un produit, une commande ou une livraison ? Écrivez-nous, nous répondons personnellement.')}</p>
<p><a class="btn" href="mailto:${EMAIL}">${EMAIL}</a></p>
<p>${t('Pour une commande, indiquez la couleur souhaitée et votre pays de livraison.')}</p>
<p>${SELLER}<br>${ADDRESS_HTML}</p>`);

const bold = (x) => x.replace(/\{b\}/g, '<strong>').replace(/\{\/b\}/g, '</strong>');
const mail = `<a href="mailto:${EMAIL}">${EMAIL}</a>`;
legal('livraison-retours.html', 'Livraison et retours', t('Livraison dans le monde entier, tarifs par zone, délais et conditions de retour de {name}.').replace('{name}', NAME), `
<h2>${t('Livraison')}</h2>
<p><strong>${t('Pays livrés :')}</strong> ${t("le monde entier.")}</p>
<p><strong>${t('Frais de livraison :')}</strong> ${t('selon la zone de livraison, une seule fois par commande. Ils sont offerts lorsque le montant total des articles de la commande (avant livraison) atteint le seuil indiqué ; sinon, les frais ci-dessous s’ajoutent au total et sont indiqués avant le paiement.')}</p>
${ZONES_TABLE()}
<p>${t("Hors Union européenne, les droits de douane et taxes du pays d'arrivée sont à la charge du client.")}</p>
<p><strong>${t('Délai indicatif, à compter de la commande :')}</strong></p>
<ul><li>${t('France et Union européenne : 2 à 3 semaines ;')}</li><li>${t('Royaume-Uni, Suisse, États-Unis et Canada : 2 à 4 semaines ;')}</li><li>${t('Maroc, pays du Golfe, Australie et reste du monde : 2 à 6 semaines.')}</li></ul>
<p>${t('Hors Union européenne, les formalités de douane peuvent allonger ce délai.')}</p>
<p>${t("Un numéro de suivi vous est envoyé par e-mail dès l'expédition, lorsque le transporteur en propose un.")}</p>
<h2>${t('Droit de rétractation')}</h2>
<p>${bold(t('Si vous résidez dans l\'Union européenne, vous disposez de {b}14 jours{/b} à compter de la réception de votre commande pour exercer votre droit de rétractation, sans avoir à vous justifier. Pour cela, écrivez-nous à {mail} en indiquant votre numéro de commande.')).replace('{mail}', mail)}</p>
<p>${t("Si vous résidez au Maroc, les droits prévus par la loi n° 31-08 édictant des mesures de protection du consommateur s'appliquent.")}</p>
<h2>${t('Retours')}</h2>
<p>${bold(t("Le produit doit nous être retourné dans les 14 jours suivant votre demande, dans son état d'origine et bien emballé. {b}Les frais de retour sont à la charge de l'acheteur{/b}. Le remboursement, frais de livraison standard compris, est effectué dans les 14 jours suivant votre demande, par le même moyen de paiement ; nous pouvons attendre d'avoir reçu le retour ou la preuve de son envoi."))}</p>
<h2>${t('Produit abîmé ou non conforme')}</h2>
<p>${t('Si votre colis arrive endommagé ou ne correspond pas à votre commande, contactez-nous avec une photo dans les 48 h suivant la réception. Dans ce cas, les frais de retour sont à notre charge, et nous vous proposons un échange ou un remboursement.')}</p>
<h2>${t('Aspect des pièces')}</h2>
<p>${t("Nos photos montrent les pièces que nous expédions. Selon l'écran, les couleurs peuvent paraître un peu différentes ; en cas de doute sur une pièce, écrivez-nous avant de commander.")}</p>`);

legal('cgv.html', 'Conditions générales de vente', `Conditions générales de vente de ${NAME} : commande, paiement, livraison, rétractation, garanties.`, `
<p>Dernière mise à jour : décembre 2026.</p>
<h2>1. Vendeur</h2>
<p>Le site ${SITE.replace('https://','')} est exploité par ${SELLER}.<br>${ADDRESS_HTML}<br>Contact : <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>
<h2>2. Champ d'application</h2>
<p>Les présentes conditions s'appliquent à toute commande passée sur le site par un acheteur, quel que soit son pays de livraison (voir l'article 6 pour les pays livrés). Passer commande implique l'acceptation sans réserve de ces conditions.</p>
<h2>3. Produits</h2>
<p>Nos produits sont des pièces de style marocain. De légères variations de forme, de couleur ou de motif par rapport aux photos sont normales et ne constituent pas un défaut. Les stocks étant limités, un produit peut devenir indisponible ; nous vous en informons alors rapidement et vous remboursons intégralement si vous avez déjà payé.</p>
<h2>4. Prix</h2>
<p>Les prix sont indiqués en euros, hors frais de livraison. Les frais de livraison dépendent de la zone de livraison ; ils sont comptés une seule fois par commande, sont offerts lorsque le montant total des articles de la commande (avant livraison) atteint le seuil de la zone, et sont indiqués avant le paiement : France (avec Monaco et Andorre) : offerts dès 65 €, sinon 9,90 € ; Union européenne (hors France), Royaume-Uni et Suisse : offerts dès 149 €, sinon 19,90 € ; Maroc : offerts dès 179 €, sinon 24,90 € ; reste du monde (dont États-Unis, Canada, pays du Golfe et Australie) : offerts dès 249 €, sinon 59,90 €. Hors Union européenne, les droits de douane et taxes du pays d'arrivée sont à la charge de l'acheteur. Nous pouvons modifier nos prix à tout moment ; le prix applicable est celui affiché au moment de la commande.</p>
<h2>4 bis. Offres et remises</h2>
<p>Les offres ci-dessous sont valables jusqu'à nouvel ordre. Leur modification ou leur arrêt n'a aucun effet sur les commandes déjà passées. Toutes les remises sont calculées et affichées dans le panier avant le paiement. Les frais de livraison sont calculés sur le montant des articles <strong>après</strong> remises (voir l'article 4).</p>
<p><strong>1. Offre de bienvenue.</strong> Toute personne inscrite à notre newsletter bénéficie de 5 € de réduction sur sa première commande, si le montant de ses articles atteint au moins 50 € après les autres remises éventuelles et avant les frais de livraison. La réduction est appliquée automatiquement lorsque la commande est passée avec l'adresse e-mail inscrite à la newsletter, à condition que cette inscription soit faite avant la commande. Elle ne vaut qu'une seule fois par personne et par adresse e-mail, pour la première commande payée. Elle n'est ni échangeable, ni remboursable, ni convertible en argent.</p>
<p><strong>2. Coffrets.</strong> Les coffrets réunissent deux articles du catalogue à un prix propre, inférieur à la somme de leurs prix séparés ; les coffrets proposés et leur composition sont présentés sur la page Idées cadeaux. Le prix du coffret est celui affiché sur le site au moment de la commande. Chaque article d'un coffret peut être retourné selon les conditions de l'article 7 ; le remboursement d'un seul article d'un coffret se calcule au prorata de son prix séparé dans le prix du coffret.</p>
<p><strong>3. Remise par lot.</strong> Dès 2 théières émaillées dans une même commande, de la même couleur ou de couleurs différentes, une remise de 10 % s'applique à chacune d'elles.</p>
<p><strong>4. Précommande.</strong> Certains articles signalés sur leur fiche peuvent être proposés en précommande, avec une remise de 15 % et un délai d'expédition indiqué sur la fiche, qui remplace le délai de l'article 6. La commande est payée au moment de la précommande.</p>
<p><strong>5. Pas de cumul sur un même article.</strong> Un même article ne bénéficie que d'une seule remise : un article vendu dans un coffret ne bénéficie ni de la remise par lot, ni de la remise de précommande. L'offre de bienvenue s'ajoute aux autres remises, dans les conditions du point 1.</p>
<h2>5. Commande et paiement</h2>
<p>Pour commander, ajoutez le ou les produits (et la variante éventuelle) à votre panier, puis réglez en ligne par carte bancaire via un prestataire de paiement sécurisé. La commande est confirmée à réception du paiement ; un e-mail de confirmation vous est envoyé. Nous n'avons jamais accès aux données de votre carte bancaire. Nous nous réservons le droit d'annuler toute commande en cas de paiement incomplet ou frauduleux.</p>
<h2>6. Livraison</h2>
<p>Nous livrons dans le monde entier. Nos produits sont expédiés depuis notre stock en France. Les frais de livraison sont ceux de l'article 4. Le délai indicatif, à compter de la commande, est de <strong>2 à 3 semaines</strong> pour la France et l'Union européenne, de <strong>2 à 4 semaines</strong> pour le Royaume-Uni, la Suisse, les États-Unis et le Canada, et de <strong>2 à 6 semaines</strong> pour le Maroc, les pays du Golfe, l'Australie et le reste du monde ; hors Union européenne, les formalités de douane peuvent l'allonger. Ce délai est donné à titre indicatif ; en cas de retard important, contactez-nous. Un numéro de suivi est transmis par e-mail lorsque le transporteur en propose un. Le risque de perte ou de détérioration est supporté par le vendeur jusqu'à la remise du colis à l'acheteur. Détails : <a href="livraison-retours.html">Livraison et retours</a>.</p>
<p>Vérifiez l'état du colis à la réception ; en cas de dommage, contactez-nous avec une photo dans les 48 h.</p>
<h2>7. Droit de rétractation (acheteurs résidant dans l'Union européenne)</h2>
<p>Vous disposez de <strong>14 jours</strong> à compter de la réception pour vous rétracter sans donner de motif. Pour cela, écrivez-nous à <a href="mailto:${EMAIL}">${EMAIL}</a> en indiquant votre numéro de commande. Vous devez ensuite nous renvoyer le produit dans les 14 jours, dans son état d'origine et bien emballé. <strong>Les frais de retour sont à votre charge.</strong> Nous vous remboursons le prix du produit et les frais de livraison standard dans les 14 jours suivant votre demande, par le même moyen de paiement ; nous pouvons attendre d'avoir reçu le retour ou la preuve de son envoi. Un produit renvoyé endommagé ou utilisé peut donner lieu à une réduction du remboursement.</p>
<p>Pour les acheteurs résidant au Maroc, les droits prévus par la loi n° 31-08 édictant des mesures de protection du consommateur s'appliquent.</p>
<h2>8. Produit abîmé ou non conforme</h2>
<p>Si le produit reçu est endommagé ou ne correspond pas à votre commande, contactez-nous avec des photos dans les 48 h suivant la réception. Les frais de retour sont alors à notre charge, et nous vous proposons un échange ou un remboursement.</p>
<h2>9. Garanties légales</h2>
<p>Pour les acheteurs résidant en France, les produits bénéficient de la garantie légale de conformité (articles L.217-3 et suivants du Code de la consommation) et de la garantie contre les vices cachés (articles 1641 et suivants du Code civil). Pour les acheteurs résidant au Maroc, la loi n° 31-08 s'applique.</p>
<h2>10. Responsabilité</h2>
<p>Notre responsabilité ne saurait être engagée en cas d'inexécution due à un cas de force majeure ou au fait d'un tiers (transporteur, douane). Les couleurs affichées dépendent de votre écran.</p>
<h2>11. Données personnelles</h2>
<p>Les données collectées servent uniquement à traiter votre commande et, si vous vous inscrivez à notre newsletter, à vous l'envoyer jusqu'à votre désinscription. Voir la <a href="confidentialite.html">politique de confidentialité</a>.</p>
<h2>12. Réclamations et médiation</h2>
<p>Pour toute réclamation, écrivez-nous d'abord à <a href="mailto:${EMAIL}">${EMAIL}</a>. Pour les acheteurs résidant en France, vous pouvez ensuite recourir gratuitement à un médiateur de la consommation : le CNPM – Médiation de la consommation (<a href="https://cnpm-mediation-consommation.eu" rel="noopener">cnpm-mediation-consommation.eu</a>).</p>
<h2>13. Droit applicable</h2>
<p>Sans préjudice des règles de protection du consommateur de votre pays de résidence, qui restent applicables, les présentes conditions sont soumises au droit marocain. En cas de litige, une solution amiable est recherchée avant toute action judiciaire.</p>`);

legal('mentions-legales.html', 'Mentions légales', 'Mentions légales.', `
<h2>Éditeur du site</h2>
<p>Raison sociale : ${SELLER}<br>${ADDRESS_HTML}<br>E-mail : <a href="mailto:${EMAIL}">${EMAIL}</a></p>
<p>Responsable de la publication : ${SELLER}</p>
<h2>Hébergement</h2>
<p>Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis.</p>
<h2>Propriété intellectuelle</h2>
<p>Les photos et textes de ce site sont la propriété de l'éditeur. Toute reproduction sans autorisation est interdite.</p>`);

legal('confidentialite.html', 'Politique de confidentialité', 'Politique de confidentialité.', `
<h2>Données collectées</h2>
<p>Lors d'une commande, nous recevons les informations nécessaires à son exécution : nom, adresse de livraison, e-mail et téléphone éventuel. Les données de paiement (carte bancaire ou compte PayPal) sont traitées uniquement par PayPal et ne nous sont jamais transmises.</p>
<p>Les informations saisies dans le formulaire de livraison (nom, adresse, e-mail, téléphone, produit choisi et montant) sont enregistrées au moment où vous cliquez sur « Payer avec PayPal », y compris si le paiement n'est pas finalisé ensuite. Elles sont stockées dans une base de données hébergée par Cloudflare, Inc. (voir les mentions légales), accessible uniquement par nous.</p>
<h2>Finalité et durée</h2>
<p>Ces données servent à traiter et livrer la commande et à respecter nos obligations comptables. Elles ne sont pas utilisées à des fins de prospection, sauf si vous cochez la case d'inscription à la newsletter (voir ci-dessous).</p>
<p>Les coordonnées d'une commande dont le paiement n'a pas été reçu sont effacées automatiquement au bout de 30 jours. Celles d'une commande payée sont conservées 3 ans après la commande (suivi, retours, garanties). Les pièces comptables sont conservées séparément pendant la durée légale.</p>
<h2>Suivi de commande</h2>
<p>Après l'enregistrement d'une commande, le site affiche un lien privé « Suivre ma commande ». Ce lien contient un code aléatoire propre à la commande. Il donne accès aux articles, aux montants, à la date et à l'état de la commande, avec votre prénom et votre pays, mais pas à votre adresse, votre e-mail ni votre téléphone. Toute personne qui dispose du lien peut voir ces informations : ne le partagez pas. Le lien cesse de fonctionner quand la commande est effacée, selon les durées ci-dessus.</p>
<p>Pour que vous puissiez le retrouver, ce lien est aussi gardé dans votre navigateur (stockage local de l'appareil, sans cookie), où il apparaît sur la page Panier. Il n'est pas transmis ailleurs. Vous pouvez l'en retirer à tout moment avec « Oublier ces liens sur cet appareil ».</p>
<h2>Newsletter</h2>
<p>Si vous vous inscrivez à la newsletter (formulaire en bas de page, ou case à cocher sur la page Panier, jamais cochée d'avance), nous enregistrons votre adresse e-mail, la langue du site, l'endroit de l'inscription, la date et le texte que vous avez accepté (preuve de votre consentement). Ces informations sont stockées dans la même base de données hébergée par Cloudflare, accessible uniquement par nous. Elles servent uniquement à vous envoyer nos nouveautés et nos offres, et à appliquer la remise de bienvenue à votre première commande passée avec cette adresse. Elles ne sont ni vendues ni cédées.</p>
<p>Vous pouvez vous désinscrire à tout moment, en un clic, grâce au lien présent dans chaque e-mail, ou en nous écrivant. Votre adresse est conservée tant que vous restez inscrit. Après une désinscription, nous gardons l'adresse, les dates d'inscription et de désinscription et le texte accepté pendant 3 ans, pour ne plus vous écrire et pouvoir prouver votre choix ; ces informations sont ensuite effacées automatiquement.</p>
<h2>Mesure d'audience</h2>
<p>Le site utilise Cloudflare Web Analytics, qui mesure la fréquentation sans cookies et sans suivi individuel.</p>
<h2>Vos droits</h2>
<p>Vous pouvez demander l'accès, la rectification ou la suppression de vos données en écrivant à <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>`);

}
for (const L of LANGS) build(L);
writeFileSync(OUT + 'data/catalogue.json', JSON.stringify(CATALOGUE, null, 1) + '\n');
const csvCell = (x) => '"' + String(x ?? '').replace(/"/g, '""') + '"';
writeFileSync(OUT + 'catalogue-meta.csv', [META_COLS.join(','), ...META_ROWS.map((r) => META_COLS.map((c) => csvCell(r[c])).join(','))].join('\n') + '\n');

// ---- Fichiers techniques
const sitePages = ['index.html', ...products.map((p) => p.slug + '.html'), ...(MONO ? [] : ['idees-cadeaux.html']), 'professionnels.html', 'livraison-retours.html', 'contact.html'];
writeFileSync(OUT + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${LANGS.flatMap((l) => sitePages.map((f) => `<url><loc>${urlOf(l, f)}</loc>${LANGS.map((m) => `<xhtml:link rel="alternate" hreflang="${m}" href="${urlOf(m, f)}"/>`).join('')}</url>`)).join('\n')}\n</urlset>\n`);
// Anciens noms des pages anglaises → nouveaux noms (sans .html), lu par le worker pour les redirections 301
writeFileSync(OUT + 'data/adresses-en.json', JSON.stringify(Object.fromEntries(Object.entries(EN_NAMES).map(([a, b]) => [a.replace(/\.html$/, ''), b.replace(/\.html$/, '')])), null, 1) + '\n');
writeFileSync(OUT + 'robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
// Icône d'onglet : le sac jaune du logo du propriétaire (img/logo-lesoukoriental.png, 500x500), sur une pastille blanche arrondie
const LOGO64 = readFileSync(OUT + 'img/logo-lesoukoriental.png').toString('base64');
writeFileSync(OUT + 'img/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="132 73 235 235"><defs><clipPath id="r"><rect x="132" y="73" width="235" height="235" rx="44"/></clipPath></defs><g clip-path="url(#r)"><rect x="132" y="73" width="235" height="235" fill="#fff"/><image width="500" height="500" href="data:image/png;base64,${LOGO64}" xlink:href="data:image/png;base64,${LOGO64}"/></g></svg>\n`);
// Base D1 des commandes : ajoutée seulement quand son identifiant est renseigné dans data/cloudflare.json
// ({"d1_database_id": "..."}), pour que la publication ne casse pas tant que la base n'existe pas.
const CF = existsSync(OUT + 'data/cloudflare.json') ? JSON.parse(readFileSync(OUT + 'data/cloudflare.json', 'utf8')) : {};
const d1 = CF.d1_database_id ? `,\n  "d1_databases": [{ "binding": "DB", "database_name": "lesoukoriental-commandes", "database_id": "${CF.d1_database_id}", "migrations_dir": "migrations" }],\n  "triggers": { "crons": ["0 3 * * *"] }` : '';
writeFileSync(OUT + 'wrangler.jsonc', `{\n  "name": "lesoukoriental",\n  "main": "worker/index.js",\n  "compatibility_date": "2025-01-01",\n  "assets": { "directory": "./", "binding": "ASSETS", "not_found_handling": "404-page" },\n  "workers_dev": true${d1}\n}\n`);
writeFileSync(OUT + '.assetsignore', `wrangler.jsonc\nREADME.md\n.gitignore\n.assetsignore\n.git\n.wrangler\nnode_modules\n_originals\ndata\nworker\nmigrations\nstripe-produits.md\n`);
writeFileSync(OUT + '.gitignore', `.DS_Store\n_originals/\nnode_modules/\n.wrangler/\n.dev.vars\n`);

// Liste des liens Stripe à créer
let md = `# Liens de paiement Stripe à créer\n\nPour chaque ligne : Stripe → Payment Links → Nouveau lien. Activez « Collecter les adresses de livraison » et ajoutez vos frais de port.\nCollez ensuite chaque lien (https://buy.stripe.com/…) dans data/stripe-links.json (ou envoyez-les-moi).\n\n| Produit | Prix | Variante (un lien par variante si le prix change, sinon un seul lien) |\n|---|---|---|\n`;
for (const p of products) md += `| ${p.display} | ${p.models.map((m) => (m.name ? m.name + ' ' : '') + money(m.price)).join(' ; ')} | ${p.models.length > 1 ? 'un lien par modèle' : p.variants.length ? p.variants.map((v) => v.name + ' : ' + v.values.join(' / ')).join(' ; ') : '—'} |\n`;
writeFileSync(OUT + 'stripe-produits.md', md);
console.log('ok', products.length, 'produits', LANGS.length, 'langues');
if (missing.size) console.log('MANQUANTES:', [...missing].map((m) => m.slice(0, 70)));
