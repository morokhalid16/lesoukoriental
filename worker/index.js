// Worker du site Le Souk Oriental
// - sert les pages statiques (binding ASSETS) ;
// - POST /api/commande : enregistre les coordonnées saisies avant le paiement PayPal dans la base D1 (binding DB) ;
// - GET /admin/commandes (et .csv) : consultation par le propriétaire, protégée par mot de passe (secret ADMIN_PASSWORD).
// Aucune donnée de paiement n'est reçue ici : le paiement se fait uniquement chez PayPal.

import LIV from '../data/livraison.json';
// Catalogue généré par gen-shop.mjs (produits visibles seulement) : vrais prix, catégories, stock et variantes
import CAT from '../data/catalogue.json';
// Remises du panier (coffrets, lots, précommande, bienvenue) : même fichier que la page
import REM from '../data/remises.json';
import ADRESSES_EN from '../data/adresses-en.json';

// Retrouve un article dans le catalogue : page, modèle, choix des variantes (par position, ou par texte dans l'une des 4 langues
// pour les paniers plus anciens). Renvoie le vrai prix (en centimes) et les options en français, ou null si l'article n'existe pas.
function resoudre(slug, modele, choix, valeurs) {
  const fiche = typeof slug === 'string' && Object.hasOwn(CAT, slug) ? CAT[slug] : null;
  const mi = Number(modele);
  const mod = fiche && Number.isInteger(mi) && mi >= 0 && mi < fiche.modeles.length ? fiche.modeles[mi] : null;
  if (!mod) return null;
  const ch = Array.isArray(choix) ? choix : null, vals = Array.isArray(valeurs) ? valeurs : [];
  let prix = mod.prix; const opts = [], ks = [];
  for (let j = 0; j < mod.variantes.length; j++) {
    const va = mod.variantes[j];
    let k = ch ? Number(ch[j]) : -1;
    if (!Number.isInteger(k) || k < 0 || k >= va.valeurs.length) {
      const txt = String(vals[j] ?? '');
      k = va.valeurs.indexOf(txt);
      for (const l of Object.values(va.langues)) if (k < 0) k = l.indexOf(txt);
    }
    if (k < 0 || k >= va.valeurs.length) return null;
    if (va.prix && va.prix[k] != null) prix = va.prix[k];
    opts.push(`${va.nom} : ${va.valeurs[k]}`); ks.push(k);
  }
  const produit = fiche.titre + (fiche.modeles.length > 1 && mod.nom ? ' – ' + mod.nom : '');
  return { fiche, mod, mi, slug, prixC: Math.round(prix * 100), options: opts.join(', '), produit, cle: `${slug}#${mi}#${ks.join('.')}` };
}
// Précommande active : « actif » ET délai écrit dans les 4 langues (même règle que la page)
function preActive(slug) {
  const x = REM.precommande.produits[slug];
  return !!(x && x.actif && x.delai && ['fr', 'en', 'es', 'ar'].every((l) => x.delai[l]));
}

const LIMITES = { nom: 120, email: 160, tel: 40, adresse: 200, cp: 20, ville: 100, pays: 40, produit: 200, options: 300, langue: 5, page: 200 };
// Pays acceptés : ceux du formulaire (data/livraison.json) ; la livraison est recalculée ici avec la même table que la page
const PAYS = new Set(LIV.pays_proposes);
function zoneDe(code) {
  return LIV.zones.find((z) => z.pays.includes(code)) || LIV.zones.find((z) => z.id === LIV.defaut);
}
function nomPays(code) {
  try { return new Intl.DisplayNames(['fr'], { type: 'region' }).of(code); } catch { return code; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/commande') return commande(request, env, url);
    if (url.pathname === '/admin/commandes' || url.pathname === '/admin/commandes.csv') return admin(request, env, url);
    if (url.pathname.startsWith('/commande/')) return suiviPage(request, env, url);
    if (url.pathname === '/api/newsletter') return newsletter(request, env, url);
    if (url.pathname.startsWith('/newsletter/desinscription/')) return desinscription(request, env, url);
    if (url.pathname === '/admin/abonnes' || url.pathname === '/admin/abonnes.csv') return adminAbonnes(request, env, url);
    // L'anglais est servi à la racine depuis le 25/12, avec des noms de pages anglais (data/adresses-en.json, généré).
    // Redirections permanentes : /en/… → même page sans /en ; ancien nom français d'une page anglaise → nouveau nom.
    let chemin = url.pathname, viaEn = false;
    if (chemin === '/en' || chemin.startsWith('/en/')) { chemin = chemin.slice(3) || '/'; viaEn = true; }
    const ancien = chemin.replace(/^\//, '').replace(/\.html$/, '');
    if (Object.hasOwn(ADRESSES_EN, ancien)) return Response.redirect(`${url.origin}/${ADRESSES_EN[ancien]}${url.search}`, 301);
    if (viaEn) return Response.redirect(`${url.origin}${chemin}${url.search}`, 301);
    const rep = await env.ASSETS.fetch(request);
    // Adresse inconnue : page 404 de la boutique, dans la langue de l'adresse (pages seulement, pas les images ni les fichiers)
    if (rep.status === 404 && request.method === 'GET' && !/\.(?!html$)[a-z0-9]+$/i.test(chemin)) {
      const lg = (chemin.match(/^\/(fr|es|ar)(?=\/|$)/) || [''])[0];
      const p404 = await env.ASSETS.fetch(new Request(`${url.origin}${lg}/404`));
      if (p404.body) return new Response(p404.body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
    }
    return rep;
  },
  // Tâche planifiée (une fois par jour) : durées de conservation annoncées dans la politique de confidentialité
  async scheduled(event, env) {
    if (!env.DB) return;
    await env.DB.batch([
      env.DB.prepare("DELETE FROM commandes WHERE payee = 0 AND cree_le < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days')"),
      env.DB.prepare("DELETE FROM commandes WHERE payee = 1 AND cree_le < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-3 years')"),
      // Articles des commandes effacées ci-dessus
      env.DB.prepare('DELETE FROM commande_articles WHERE commande_id NOT IN (SELECT id FROM commandes)'),
    ]);
    // Newsletter : une adresse désinscrite est gardée 3 ans (preuve du choix, et pour ne plus écrire), puis effacée.
    // À part, pour ne jamais bloquer le nettoyage des commandes si la table n'existe pas encore.
    try {
      await env.DB.prepare("DELETE FROM abonnes WHERE etat = 'desinscrit' AND desinscrit_le < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-3 years')").run();
    } catch {}
  },
};

const eur = (x) => (Number.isFinite(x) ? (Math.round(x * 100) % 100 ? x.toFixed(2).replace('.', ',') : String(Math.round(x))) : '?') + ' €';
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

async function commande(request, env, url) {
  if (request.method !== 'POST') return json({ ok: false, erreur: 'méthode' }, 405);
  // Uniquement depuis le site lui-même
  const origin = request.headers.get('origin');
  if (!origin || new URL(origin).host !== url.host) return json({ ok: false, erreur: 'origine' }, 403);
  if (!env.DB) return json({ ok: false, erreur: 'base non configurée' }, 503);
  const brut = await request.text();
  if (brut.length > 20000) return json({ ok: false, erreur: 'trop long' }, 413);
  let d;
  try { d = JSON.parse(brut); } catch { return json({ ok: false, erreur: 'format' }, 400); }
  if (d.site) return json({ ok: true }); // champ piège anti-robots : on ne garde rien
  const v = {};
  for (const [k, max] of Object.entries(LIMITES)) v[k] = String(d[k] ?? '').trim().slice(0, max);
  if (!v.nom || !v.adresse || !v.cp || !v.ville || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) return json({ ok: false, erreur: 'champs' }, 400);
  const code = v.pays;
  if (!/^[A-Z]{2}$/.test(code) || !PAYS.has(code)) return json({ ok: false, erreur: 'pays' }, 400);
  // Panier : 1 à 30 articles ; le sous-total, la livraison et le total sont recalculés ici
  const brutArticles = Array.isArray(d.articles) ? d.articles : [];
  if (!brutArticles.length || brutArticles.length > 30) return json({ ok: false, erreur: 'panier' }, 400);
  // Chaque article est retrouvé dans le catalogue (page, modèle, choix des variantes) : le prix, la catégorie et le stock
  // viennent du catalogue, jamais du navigateur. Article inconnu ou produit masqué : commande refusée.
  // Montants en CENTIMES. Remises (data/remises.json) : une seule par article (coffret, sinon précommande, sinon lot).
  const articles = [], alertes = [], remisesTxt = [], parModele = new Map(), groupes = new Map();
  const stock = (x, q) => { const k = x.slug + '#' + x.mi; parModele.set(k, { produit: x.produit, stock: x.mod.stock, qte: ((parModele.get(k) || {}).qte || 0) + q }); };
  for (const a of brutArticles) {
    const quantite = Number(a && a.quantite);
    if (!Number.isInteger(quantite) || quantite < 1 || quantite > 20) return json({ ok: false, erreur: 'article' }, 400);
    if (a && a.coffret != null) {
      // Coffret : composition et prix fixes (data/remises.json) ; chaque article garde ses variantes et compte dans le stock.
      // Une ligne par article dans la base, au prorata de son prix séparé (la somme fait exactement le prix du coffret).
      const def = REM.coffrets.find((c) => c.actif && c.id === a.coffret);
      const parts = Array.isArray(a.parts) ? a.parts : [];
      if (!def || parts.length !== def.articles.length) return json({ ok: false, erreur: 'article' }, 400);
      const res = def.articles.map((da, i) => (parts[i] && parts[i].slug === da.slug && Number(parts[i].modele) === da.modele ? resoudre(parts[i].slug, parts[i].modele, parts[i].choix, parts[i].valeurs) : null));
      if (res.some((x) => !x)) return json({ ok: false, erreur: 'article' }, 400);
      const somme = res.reduce((s, x) => s + x.prixC, 0), pcof = Math.round(def.prix * 100);
      let reste = pcof;
      res.forEach((x, i) => {
        const part = i === res.length - 1 ? reste : Math.round((pcof * x.prixC) / somme);
        reste -= part;
        stock(x, quantite);
        articles.push({ produit: x.produit, options: [x.options, `Coffret « ${def.nom} »`].filter(Boolean).join(' ; '), prixC: part, quantite, categorie: x.fiche.cat });
      });
      if (somme > pcof) remisesTxt.push(`Coffret « ${def.nom} » −${eur(((somme - pcof) * quantite) / 100)}`);
      if (a.prix != null && Math.round(Number(a.prix) * 100) !== pcof) alertes.push(`prix modifié par le client : coffret « ${def.nom} » ${eur(Number(a.prix))} affiché, ${eur(def.prix)} attendu`);
      continue;
    }
    const x = resoudre(a && a.slug, a && a.modele, a && a.choix, a && a.valeurs);
    if (!x) return json({ ok: false, erreur: 'article' }, 400);
    stock(x, quantite);
    if (a.prix != null && Math.round(Number(a.prix) * 100) !== x.prixC) alertes.push(`prix modifié par le client : ${x.produit} ${eur(Number(a.prix))} affiché, ${eur(x.prixC / 100)} attendu`);
    const ligne = { produit: x.produit, options: x.options, prixC: x.prixC, quantite, categorie: x.fiche.cat, slug: x.slug };
    articles.push(ligne);
    // Pièces identiques = même produit, même modèle, mêmes variantes (même si le navigateur les envoie sur plusieurs lignes)
    // « melange » : toutes les couleurs du produit comptent ensemble (duo de deux couleurs)
    const lotx = REM.lots.produits[x.slug], cle = lotx && lotx.melange ? x.slug : x.cle;
    const g = groupes.get(cle) || { qte: 0, lignes: [], nom: lotx && lotx.melange ? x.fiche.titre : x.produit };
    g.qte += quantite; g.lignes.push(ligne); groupes.set(cle, g);
  }
  for (const g of groupes.values()) {
    const slug = g.lignes[0].slug;
    const pre = preActive(slug), lot = REM.lots.produits[slug];
    const taux = pre ? REM.precommande.taux : lot && lot.actif && g.qte >= REM.lots.minimum ? REM.lots.taux : 0;
    if (!taux) continue;
    const nom = pre ? `Précommande −${taux} %` : `Remise lot −${taux} %`;
    let total = 0;
    for (const l of g.lignes) {
      const r = Math.round((l.prixC * taux) / 100);
      l.prixC -= r; total += r * l.quantite;
      l.options = [l.options, nom].filter(Boolean).join(' ; ');
    }
    remisesTxt.push(`${nom} (${g.nom}) −${eur(total / 100)}`);
  }
  for (const m of parModele.values()) if (m.qte > m.stock) alertes.push(`stock dépassé : ${m.produit}, ${m.qte} demandé(s), ${m.stock} en stock`);
  const z = zoneDe(code);
  // Règle d'Omar : tapis livrés seulement dans certaines zones (catégorie lue dans le catalogue)
  const tapisOk = LIV.restrictions && LIV.restrictions.tapis;
  if (tapisOk && !tapisOk.includes(z.id) && articles.some((a) => a.categorie === 'tapis')) return json({ ok: false, erreur: 'tapis' }, 400);
  const apres = articles.reduce((s, a) => s + a.prixC * a.quantite, 0);   // articles après remises (coffrets, lots, précommande)
  if (apres > 2000000) return json({ ok: false, erreur: 'montant' }, 400);
  const livDe = (m) => (m >= Math.round(z.seuil * 100) ? 0 : Math.round(z.tarif * 100));
  // Total affiché au client, AVANT l'offre de bienvenue (que seul le serveur accorde) : s'il diffère, alerte (la commande garde le VRAI total)
  const sansBienv = apres + livDe(apres);
  if (d.total_affiche != null && Math.round(Number(d.total_affiche) * 100) !== sansBienv) alertes.push(`total modifié : ${eur(Number(d.total_affiche))} affiché, ${eur(sansBienv / 100)} attendu`);
  // Offre de bienvenue : e-mail inscrit à la newsletter (table abonnes de Nora, état en_attente ou confirme) et aucune commande payée
  // avec cet e-mail ; montant des articles après les autres remises ≥ minimum. Table absente (newsletter pas encore en ligne) : pas d'offre.
  let bienv = 0;
  const B = REM.bienvenue;
  if (B && B.actif && apres >= Math.round(B.minimum * 100)) {
    const mail = v.email.toLowerCase();
    let ab = null;
    try { ab = await env.DB.prepare('SELECT etat FROM abonnes WHERE email = ?').bind(mail).first(); } catch { ab = null; }
    if (ab && (ab.etat === 'en_attente' || ab.etat === 'confirme')) {
      const deja = await env.DB.prepare('SELECT 1 AS x FROM commandes WHERE lower(email) = ? AND payee = 1 LIMIT 1').bind(mail).first();
      if (deja) alertes.push('bienvenue non appliquée : cet e-mail a déjà une commande payée');
      else { bienv = Math.round(B.montant * 100); remisesTxt.push(`Bienvenue −${eur(B.montant)}`); }
    }
  }
  const pc = apres - bienv;          // montant des articles à payer
  const lc = livDe(pc);              // livraison calculée APRÈS toutes les remises (règle d'Omar)
  const suivi = codeSuivi();
  const resume = articles.map((a) => `${a.quantite} × ${a.produit}${a.options ? ' (' + a.options + ')' : ''}`).join(' ; ').slice(0, 1000);
  const r = await env.DB.prepare(
    'INSERT INTO commandes (cree_le, produit, options, montant, nom, email, tel, adresse, cp, ville, pays, langue, page, pays_code, zone, livraison, total, alerte, suivi, remises) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).bind(new Date().toISOString(), resume, '', pc / 100, v.nom, v.email, v.tel, v.adresse, v.cp, v.ville, nomPays(code), v.langue, v.page, code, z.id, lc / 100, (pc + lc) / 100,
    alertes.length ? alertes.join(' ; ').slice(0, 1000) : null, suivi, remisesTxt.length ? remisesTxt.join(' ; ').slice(0, 1000) : null).run();
  const id = r.meta && r.meta.last_row_id;
  await env.DB.batch(articles.map((a) => env.DB.prepare('INSERT INTO commande_articles (commande_id, produit, options, prix, quantite, categorie) VALUES (?, ?, ?, ?, ?, ?)').bind(id, a.produit, a.options, a.prixC / 100, a.quantite, a.categorie)));
  // Le navigateur reçoit le total recalculé (utilisé pour PayPal quand l'offre de bienvenue s'applique)
  return json({ ok: true, numero: id, suivi, total: (pc + lc) / 100, livraison: lc / 100, bienvenue: bienv / 100 });
}

// Comparaison à temps constant du mot de passe
function egal(a, b) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

const PRIVE = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' };

async function admin(request, env, url) {
  if (!env.ADMIN_PASSWORD || !env.DB) return new Response('Introuvable', { status: 404, headers: PRIVE });
  const auth = request.headers.get('authorization') || '';
  let mdp = '';
  try { mdp = atob(auth.replace(/^Basic\s+/i, '')).split(':').slice(1).join(':'); } catch {}
  if (!auth.startsWith('Basic ') || !egal(mdp, env.ADMIN_PASSWORD)) {
    return new Response('Accès réservé', { status: 401, headers: { ...PRIVE, 'www-authenticate': 'Basic realm="Commandes", charset="UTF-8"' } });
  }
  // Marquer une commande comme payée (après vérification dans PayPal) : formulaire de cette page, même site uniquement
  if (request.method === 'POST') {
    const origin = request.headers.get('origin');
    if (!origin || new URL(origin).host !== url.host) return new Response('Origine refusée', { status: 403, headers: PRIVE });
    const f = await request.formData();
    const id = Number(f.get('id'));
    if (Number.isInteger(id) && id > 0) {
      await env.DB.prepare('UPDATE commandes SET payee = 1, payee_le = ? WHERE id = ? AND payee = 0').bind(new Date().toISOString(), id).run();
    }
    return new Response(null, { status: 303, headers: { ...PRIVE, location: '/admin/commandes' } });
  }
  const { results } = await env.DB.prepare('SELECT * FROM commandes ORDER BY id DESC LIMIT 1000').all();
  // « produit » = la liste des articles (quantité × produit (options)) ; montant = sous-total du panier
  const cols = ['id', 'cree_le', 'payee', 'alerte', 'produit', 'remises', 'montant', 'livraison', 'total', 'nom', 'email', 'tel', 'adresse', 'cp', 'ville', 'pays', 'zone', 'langue'];
  if (url.pathname.endsWith('.csv')) {
    const cell = (x) => '"' + String(x ?? '').replace(/"/g, '""') + '"';
    const csv = '﻿' + [cols.join(';'), ...results.map((r) => cols.map((c) => cell(r[c])).join(';'))].join('\r\n');
    return new Response(csv, { headers: { ...PRIVE, 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="commandes.csv"' } });
  }
  const e = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Commandes</title>
<style>body{font:14px system-ui,sans-serif;margin:20px;color:#2b1d14}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #eee;padding:6px 8px;text-align:left;vertical-align:top}th{background:#f6efe2}a{color:#1f4e79}</style></head><body>
<h1>Commandes (${results.length})</h1><p>Coordonnées saisies avant le paiement : vérifiez dans PayPal que le paiement a bien été reçu avant d'expédier, puis cliquez sur « Payée ». <strong>Une commande non marquée « Payée » est effacée automatiquement 30 jours après</strong> (commandes payées : 3 ans). <a href="/admin/commandes.csv">Télécharger en CSV</a></p>
<table><tr>${cols.map((c) => `<th>${e(c)}</th>`).join('')}</tr>${results.map((r) => `<tr>${cols.map((c) => `<td>${c === 'payee' ? (r.payee ? 'oui' : `<form method="post"><input type="hidden" name="id" value="${e(r.id)}"><button>Payée</button></form>`) : c === 'alerte' && r.alerte ? `<strong style="color:#b00020">⚠ ${e(r.alerte)}</strong>` : e(r[c])}</td>`).join('')}</tr>`).join('')}</table></body></html>`;
  return new Response(html, { headers: { ...PRIVE, 'content-type': 'text/html; charset=utf-8' } });
}

// ---- Lien privé « Suivre ma commande » (sans compte, sans e-mail)
// Code aléatoire de 256 bits (43 caractères base64url), créé à l'enregistrement de la commande.
function codeSuivi() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const TXT = {
  fr: { t: 'Suivi de votre commande', bonjour: 'Bonjour {p},', num: 'Commande n° {n} du {d}', etat: 'État', recue: 'Commande reçue : en attente de la confirmation du paiement PayPal.', payee: 'Paiement reçu : votre commande est en préparation.', art: 'Articles', sous: 'Sous-total', liv: 'Livraison', off: 'offerte', tot: 'Total', pays: 'Pays de livraison', prive: 'Ce lien est privé : toute personne qui le possède peut voir cette page. Ne le partagez pas.', q: 'Une question ?', contact: 'Écrivez-nous', retour: 'Retour à la boutique' },
  en: { t: 'Your order status', bonjour: 'Hello {p},', num: 'Order no. {n} of {d}', etat: 'Status', recue: 'Order received: awaiting PayPal payment confirmation.', payee: 'Payment received: your order is being prepared.', art: 'Items', sous: 'Subtotal', liv: 'Shipping', off: 'free', tot: 'Total', pays: 'Shipping country', prive: 'This link is private: anyone who has it can see this page. Do not share it.', q: 'A question?', contact: 'Write to us', retour: 'Back to the shop' },
  es: { t: 'Seguimiento de tu pedido', bonjour: 'Hola, {p}:', num: 'Pedido n.º {n} del {d}', etat: 'Estado', recue: 'Pedido recibido: pendiente de la confirmación del pago de PayPal.', payee: 'Pago recibido: tu pedido se está preparando.', art: 'Artículos', sous: 'Subtotal', liv: 'Envío', off: 'gratis', tot: 'Total', pays: 'País de envío', prive: 'Este enlace es privado: cualquiera que lo tenga puede ver esta página. No lo compartas.', q: '¿Alguna pregunta?', contact: 'Escríbenos', retour: 'Volver a la tienda' },
  ar: { t: 'تتبّع طلبك', bonjour: 'مرحبًا {p}،', num: 'الطلب رقم {n} بتاريخ {d}', etat: 'الحالة', recue: 'تم استلام الطلب: في انتظار تأكيد الدفع عبر PayPal.', payee: 'تم استلام الدفع: طلبك قيد التحضير.', art: 'المنتجات', sous: 'المجموع الفرعي', liv: 'التوصيل', off: 'مجاني', tot: 'المجموع', pays: 'بلد التوصيل', prive: 'هذا الرابط خاص: يمكن لأي شخص يملكه رؤية هذه الصفحة. لا تشاركه.', q: 'لديك سؤال؟', contact: 'راسلنا', retour: 'العودة إلى المتجر' },
};
const LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', ar: 'ar-MA' };
const REMTXT = { fr: 'Remises', en: 'Discounts', es: 'Descuentos', ar: 'التخفيضات' };

async function suiviPage(request, env, url) {
  const code = url.pathname.slice('/commande/'.length);
  const e = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const page = (lang, titre, corps, status = 200) => new Response(`<!DOCTYPE html><html lang="${lang}"${lang === 'ar' ? ' dir="rtl"' : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>${e(titre)} – Le Souk Oriental</title>
<style>body{font:16px/1.55 system-ui,sans-serif;margin:0;color:#2b1d14;background:#fbf6ee}main{max-width:640px;margin:0 auto;padding:28px 20px}h1{font-size:1.5rem;margin:.2em 0 .6em}.box{background:#fff;border:1px solid #e6dcc9;border-radius:12px;padding:16px 18px;margin:14px 0}.etat{font-weight:600}ul{list-style:none;padding:0;margin:0}li{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #f0e8da}li small{display:block;color:#7a6a58}dl{display:grid;grid-template-columns:1fr auto;gap:6px 12px;margin:0}dd{margin:0;text-align:end}.tot{font-weight:700}.fine{font-size:.85rem;color:#7a6a58}a{color:#b5532f}</style></head><body><main>${corps}</main></body></html>`,
    { status, headers: { ...PRIVE, 'content-type': 'text/html; charset=utf-8' } });
  const introuvable = () => page('fr', 'Lien introuvable', `<h1>Lien introuvable</h1><p>Ce lien de suivi n'existe pas, ou la commande a été effacée.</p><p lang="en">This tracking link does not exist, or the order has been deleted.</p><p lang="es">Este enlace de seguimiento no existe o el pedido se ha borrado.</p><p lang="ar" dir="rtl">رابط التتبّع هذا غير موجود، أو تم حذف الطلب.</p><p><a href="/">Le Souk Oriental</a></p>`, 404);
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Méthode refusée', { status: 405, headers: PRIVE });
  if (!env.DB || !/^[A-Za-z0-9_-]{43}$/.test(code)) return introuvable();
  const c = await env.DB.prepare('SELECT id, cree_le, payee, nom, pays, pays_code, montant, livraison, total, langue FROM commandes WHERE suivi = ?').bind(code).first();
  if (!c) return introuvable();
  const { results: arts } = await env.DB.prepare('SELECT produit, options, prix, quantite FROM commande_articles WHERE commande_id = ? ORDER BY id').bind(c.id).all();
  const lang = TXT[c.langue] ? c.langue : 'fr', T = TXT[lang], loc = LOCALES[lang];
  const m = (x) => new Intl.NumberFormat(loc, { style: 'currency', currency: 'EUR' }).format(Number(x) || 0);
  const date = new Date(c.cree_le).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' });
  const prenom = String(c.nom || '').trim().split(/\s+/)[0] || '';   // prénom seulement : ni nom de famille, ni adresse, ni téléphone, ni e-mail
  const base = lang === 'en' ? '/' : `/${lang}/`;   // anglais à la racine du site
  // Remises non visibles sur les lignes d'articles (en pratique : l'offre de bienvenue ; coffrets, lots et précommande
  // sont déjà dans le prix de chaque ligne, avec leur mention dans les options) = somme des lignes − montant enregistré
  const remise = Math.round(arts.reduce((s, a) => s + Number(a.prix) * Number(a.quantite), 0) * 100 - Number(c.montant) * 100) / 100;
  let pays = c.pays;
  try { if (c.pays_code) pays = new Intl.DisplayNames([loc], { type: 'region' }).of(c.pays_code) || c.pays; } catch {}
  return page(lang, T.t, `<p><a href="${base}">Le Souk Oriental</a></p><h1>${e(T.t)}</h1>
<p>${e(T.bonjour.replace('{p}', prenom))}</p>
<div class="box"><p>${e(T.num.replace('{n}', c.id).replace('{d}', date))}</p><p>${e(T.etat)} : <span class="etat">${e(c.payee ? T.payee : T.recue)}</span></p></div>
<div class="box"><h2 style="font-size:1.05rem;margin:0 0 6px">${e(T.art)}</h2><ul>${arts.map((a) => `<li><span>${e(a.quantite)} × ${e(a.produit)}${a.options ? `<small>${e(a.options)}</small>` : ''}</span><span>${m(a.prix * a.quantite)}</span></li>`).join('')}</ul>
<dl style="margin-top:12px">${remise > 0.004 ? `<dt>${e(REMTXT[lang])}</dt><dd>−${m(remise)}</dd>` : ''}<dt>${e(T.sous)}</dt><dd>${m(c.montant)}</dd><dt>${e(T.liv)}</dt><dd>${Number(c.livraison) ? m(c.livraison) : e(T.off)}</dd><dt class="tot">${e(T.tot)}</dt><dd class="tot">${m(c.total ?? c.montant)}</dd><dt>${e(T.pays)}</dt><dd>${e(pays)}</dd></dl></div>
<p class="fine">${e(T.prive)}</p><p>${e(T.q)} <a href="${base}contact.html">${e(T.contact)}</a> · <a href="${base}">${e(T.retour)}</a></p>`);
}

// ---- Newsletter (inscription, désinscription, liste pour le propriétaire)
// Table « abonnes » (migrations/0007_abonnes.sql). États : 'en_attente' (inscrit, pas encore confirmé par e-mail),
// 'confirme' (double opt-in fait), 'desinscrit'. La remise de bienvenue (Adam) lit « etat » par « email » (en minuscules).
// Texte exact montré au visiteur au moment de son choix (preuve du consentement), par endroit et par langue.
const CONSENTEMENT = {
  pied_de_page: {
    fr: "Recevez nos nouveautés. Inscrivez-vous et profitez de 5 € offerts sur votre première commande dès 50 €. [Je m'inscris] Désinscription en un clic dans chaque e-mail.",
    en: 'Get our latest pieces. Sign up and get €5 off your first order of €50 or more. [Sign up] Unsubscribe in one click from any email.',
    es: 'Recibe nuestras novedades. Suscríbete y disfruta de 5 € de descuento en tu primer pedido a partir de 50 €. [Suscribirme] Puedes darte de baja con un clic en cada correo.',
    ar: 'توصّل بجديدنا. اشترك واحصل على خصم 5 يورو على طلبك الأول ابتداءً من 50 يورو. [اشترك] يمكنك إلغاء الاشتراك بنقرة واحدة من أي رسالة.',
  },
  panier: {
    fr: 'Je souhaite recevoir les nouveautés et offres du Souk Oriental par e-mail (désinscription en un clic). [case cochée]',
    en: "I'd like to receive news and offers from Le Souk Oriental by email (unsubscribe in one click). [box ticked]",
    es: 'Quiero recibir las novedades y ofertas de Le Souk Oriental por correo electrónico (baja con un clic). [casilla marcada]',
    ar: 'أرغب في تلقي جديد وعروض Le Souk Oriental عبر البريد الإلكتروني (إلغاء الاشتراك بنقرة واحدة). [خانة محددة]',
  },
};

async function newsletter(request, env, url) {
  if (request.method !== 'POST') return json({ ok: false, erreur: 'méthode' }, 405);
  // Même protection que /api/commande : uniquement depuis le site, taille limitée, champ piège anti-robots
  const origin = request.headers.get('origin');
  if (!origin || new URL(origin).host !== url.host) return json({ ok: false, erreur: 'origine' }, 403);
  if (!env.DB) return json({ ok: false, erreur: 'technique' }, 503);
  const brut = await request.text();
  if (brut.length > 2000) return json({ ok: false, erreur: 'trop long' }, 413);
  let d;
  try { d = JSON.parse(brut); } catch { return json({ ok: false, erreur: 'format' }, 400); }
  if (d.site) return json({ ok: true });
  const email = String(d.email ?? '').trim().toLowerCase().slice(0, 160);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ ok: false, erreur: 'email' }, 400);
  const langue = ['fr', 'en', 'es', 'ar'].includes(d.langue) ? d.langue : 'fr';
  const source = d.source === 'panier' ? 'panier' : 'pied_de_page';
  const texte = CONSENTEMENT[source][langue];
  const now = new Date().toISOString();
  try {
    const deja = await env.DB.prepare('SELECT etat, jeton FROM abonnes WHERE email = ?').bind(email).first();
    if (!deja) {
      const jeton = codeSuivi();
      await env.DB.prepare('INSERT INTO abonnes (email, etat, cree_le, maj_le, langue, source, consentement_le, consentement_texte, jeton) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(email, 'en_attente', now, now, langue, source, now, texte, jeton).run();
      await envoyerConfirmation(env, url, email, jeton, langue);
    } else if (deja.etat === 'desinscrit') {
      // Nouvelle inscription après une désinscription : nouveau consentement
      await env.DB.prepare("UPDATE abonnes SET etat = 'en_attente', maj_le = ?, langue = ?, source = ?, consentement_le = ?, consentement_texte = ?, desinscrit_le = NULL, confirme_le = NULL WHERE email = ?")
        .bind(now, langue, source, now, texte, email).run();
      await envoyerConfirmation(env, url, email, deja.jeton, langue);
    }
    // Déjà inscrit : rien ne change. La réponse est la même dans tous les cas, pour ne pas révéler qui est inscrit.
    return json({ ok: true });
  } catch {
    return json({ ok: false, erreur: 'technique' }, 503);
  }
}

// E-MAIL DE CONFIRMATION (double opt-in) : À BRANCHER ICI quand le propriétaire aura un outil d'envoi (Brevo conseillé).
// Il faudra : la clé de l'outil en secret Cloudflare (npx wrangler secret put …, jamais dans le dépôt), puis envoyer
// l'e-mail 1 de Mehdi (rapports/marketing/2026-12-25-textes-offres.md, section D) avec un lien de confirmation
// construit sur le jeton, et une route qui passe l'état à 'confirme' (confirme_le = date). Pour l'instant : rien n'est envoyé.
async function envoyerConfirmation(env, url, email, jeton, langue) {
  return; // aucun envoi tant que l'outil n'existe pas
}

const TXT_NL = {
  fr: { t: 'Désinscription de la newsletter', q: 'Voulez-vous vous désinscrire de la newsletter du Souk Oriental ?', b: 'Me désinscrire', fait: 'Vous êtes désinscrit(e). Vous ne recevrez plus nos e-mails. À bientôt peut-être !', retour: 'Retour à la boutique' },
  en: { t: 'Unsubscribe from the newsletter', q: 'Do you want to unsubscribe from the Le Souk Oriental newsletter?', b: 'Unsubscribe', fait: "You've been unsubscribed. You won't receive our emails any more. Hope to see you again!", retour: 'Back to the shop' },
  es: { t: 'Darse de baja de la newsletter', q: '¿Quieres darte de baja de la newsletter de Le Souk Oriental?', b: 'Darme de baja', fait: 'Te has dado de baja. Ya no recibirás nuestros correos. ¡Hasta pronto!', retour: 'Volver a la tienda' },
  ar: { t: 'إلغاء الاشتراك في النشرة', q: 'هل تريد إلغاء اشتراكك في نشرة Le Souk Oriental؟', b: 'إلغاء اشتراكي', fait: 'تم إلغاء اشتراكك، ولن تصلك رسائلنا بعد الآن. نأمل أن نراك قريباً!', retour: 'العودة إلى المتجر' },
};

function pageSimple(lang, titre, corps, status = 200) {
  const e = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return new Response(`<!DOCTYPE html><html lang="${lang}"${lang === 'ar' ? ' dir="rtl"' : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>${e(titre)} – Le Souk Oriental</title>
<style>body{font:16px/1.55 system-ui,sans-serif;margin:0;color:#2b1d14;background:#fbf6ee}main{max-width:560px;margin:0 auto;padding:40px 20px}h1{font-size:1.4rem}button{font:inherit;font-weight:600;padding:11px 22px;border:0;border-radius:999px;background:#b5532f;color:#fff;cursor:pointer}a{color:#b5532f}</style></head><body><main>${corps}</main></body></html>`,
    { status, headers: { ...PRIVE, 'content-type': 'text/html; charset=utf-8' } });
}

// Désinscription en un clic : le lien (avec le jeton) ouvre une page avec un seul bouton. Le changement se fait au clic (POST),
// pour qu'un logiciel qui ouvre les liens des e-mails tout seul ne désinscrive personne par erreur.
// Le POST accepte aussi la désinscription « en un clic » des messageries (List-Unsubscribe-Post, sans en-tête Origin).
async function desinscription(request, env, url) {
  const jeton = url.pathname.slice('/newsletter/desinscription/'.length);
  const e = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const introuvable = () => pageSimple('fr', 'Lien introuvable', `<h1>Lien introuvable</h1><p>Ce lien de désinscription n'existe pas ou n'est plus valable.</p><p lang="en">This unsubscribe link does not exist or is no longer valid.</p><p lang="es">Este enlace para darse de baja no existe o ya no es válido.</p><p lang="ar" dir="rtl">رابط إلغاء الاشتراك هذا غير موجود أو لم يعد صالحًا.</p><p><a href="/">Le Souk Oriental</a></p>`, 404);
  if (!env.DB || !/^[A-Za-z0-9_-]{43}$/.test(jeton)) return introuvable();
  let a;
  try { a = await env.DB.prepare('SELECT id, etat, langue FROM abonnes WHERE jeton = ?').bind(jeton).first(); } catch { a = null; }
  if (!a) return introuvable();
  const lang = TXT_NL[a.langue] ? a.langue : 'fr', T = TXT_NL[lang], base = lang === 'en' ? '/' : `/${lang}/`;
  const fait = () => pageSimple(lang, T.t, `<h1>${e(T.t)}</h1><p>${e(T.fait)}</p><p><a href="${base}">${e(T.retour)}</a></p>`);
  if (request.method === 'POST') {
    const origin = request.headers.get('origin');
    if (origin && new URL(origin).host !== url.host) return new Response('Origine refusée', { status: 403, headers: PRIVE });
    if (a.etat !== 'desinscrit') {
      const now = new Date().toISOString();
      await env.DB.prepare("UPDATE abonnes SET etat = 'desinscrit', desinscrit_le = ?, maj_le = ? WHERE id = ?").bind(now, now, a.id).run();
    }
    return fait();
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Méthode refusée', { status: 405, headers: PRIVE });
  if (a.etat === 'desinscrit') return fait();
  return pageSimple(lang, T.t, `<h1>${e(T.t)}</h1><p>${e(T.q)}</p><form method="post"><button type="submit">${e(T.b)}</button></form><p><a href="${base}">${e(T.retour)}</a></p>`);
}

// Liste des abonnés pour le propriétaire, sous le même mot de passe que /admin/commandes.
// CSV : ?etat=confirme (par défaut) ou ?etat=en_attente (pour envoyer l'e-mail de confirmation avec l'outil d'envoi).
async function adminAbonnes(request, env, url) {
  if (!env.ADMIN_PASSWORD || !env.DB) return new Response('Introuvable', { status: 404, headers: PRIVE });
  const auth = request.headers.get('authorization') || '';
  let mdp = '';
  try { mdp = atob(auth.replace(/^Basic\s+/i, '')).split(':').slice(1).join(':'); } catch {}
  if (!auth.startsWith('Basic ') || !egal(mdp, env.ADMIN_PASSWORD)) {
    return new Response('Accès réservé', { status: 401, headers: { ...PRIVE, 'www-authenticate': 'Basic realm="Commandes", charset="UTF-8"' } });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Méthode refusée', { status: 405, headers: PRIVE });
  let results = [];
  try { ({ results } = await env.DB.prepare('SELECT * FROM abonnes ORDER BY id DESC LIMIT 5000').all()); }
  catch { return new Response("La table des abonnés n'existe pas encore (migration 0007 à appliquer).", { status: 503, headers: { ...PRIVE, 'content-type': 'text/plain; charset=utf-8' } }); }
  const lien = (r) => `${url.origin}/newsletter/desinscription/${r.jeton}`;
  if (url.pathname.endsWith('.csv')) {
    const etat = url.searchParams.get('etat') === 'en_attente' ? 'en_attente' : 'confirme';
    const cols = ['email', 'langue', 'etat', 'cree_le', 'source', 'consentement_le', 'consentement_texte', 'confirme_le', 'lien_desinscription'];
    const cell = (x) => '"' + String(x ?? '').replace(/"/g, '""') + '"';
    const lignes = results.filter((r) => r.etat === etat).map((r) => cols.map((c) => cell(c === 'lien_desinscription' ? lien(r) : r[c])).join(';'));
    return new Response('﻿' + [cols.join(';'), ...lignes].join('\r\n'), { headers: { ...PRIVE, 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="abonnes-${etat}.csv"` } });
  }
  const e = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n = (x) => results.filter((r) => r.etat === x).length;
  const cols = ['email', 'etat', 'cree_le', 'langue', 'source', 'confirme_le', 'desinscrit_le'];
  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Abonnés</title>
<style>body{font:14px system-ui,sans-serif;margin:20px;color:#2b1d14}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #eee;padding:6px 8px;text-align:left}th{background:#f6efe2}a{color:#1f4e79}</style></head><body>
<h1>Abonnés à la newsletter</h1><p>En attente de confirmation : <strong>${n('en_attente')}</strong> · Confirmés : <strong>${n('confirme')}</strong> · Désinscrits : <strong>${n('desinscrit')}</strong></p>
<p>Télécharger : <a href="/admin/abonnes.csv?etat=confirme">abonnés confirmés (CSV)</a> · <a href="/admin/abonnes.csv?etat=en_attente">inscriptions en attente de confirmation (CSV)</a>. N'écrivez jamais aux désinscrits. <a href="/admin/commandes">Commandes</a></p>
<table><tr>${cols.map((c) => `<th>${e(c)}</th>`).join('')}</tr>${results.map((r) => `<tr>${cols.map((c) => `<td>${e(r[c])}</td>`).join('')}</tr>`).join('')}</table></body></html>`;
  return new Response(html, { headers: { ...PRIVE, 'content-type': 'text/html; charset=utf-8' } });
}
