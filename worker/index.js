// Worker du site Le Souk Oriental
// - sert les pages statiques (binding ASSETS) ;
// - POST /api/commande : enregistre les coordonnées saisies avant le paiement PayPal dans la base D1 (binding DB) ;
// - GET /admin/commandes (et .csv) : consultation par le propriétaire, protégée par mot de passe (secret ADMIN_PASSWORD).
// Aucune donnée de paiement n'est reçue ici : le paiement se fait uniquement chez PayPal.

import LIV from '../data/livraison.json';
// Catalogue généré par gen-shop.mjs (produits visibles seulement) : vrais prix, catégories, stock et variantes
import CAT from '../data/catalogue.json';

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
    return env.ASSETS.fetch(request);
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
  const articles = [], alertes = [], parModele = new Map();
  for (const a of brutArticles) {
    const quantite = Number(a && a.quantite);
    if (!Number.isInteger(quantite) || quantite < 1 || quantite > 20) return json({ ok: false, erreur: 'article' }, 400);
    const fiche = a && typeof a.slug === 'string' && Object.hasOwn(CAT, a.slug) ? CAT[a.slug] : null;
    const mi = Number(a && a.modele);
    const mod = fiche && Number.isInteger(mi) && mi >= 0 && mi < fiche.modeles.length ? fiche.modeles[mi] : null;
    if (!mod) return json({ ok: false, erreur: 'article' }, 400);
    const choix = Array.isArray(a.choix) ? a.choix : null, valeurs = Array.isArray(a.valeurs) ? a.valeurs : [];
    let prix = mod.prix; const opts = [];
    for (let j = 0; j < mod.variantes.length; j++) {
      const va = mod.variantes[j];
      let k = choix ? Number(choix[j]) : -1;
      if (!Number.isInteger(k) || k < 0 || k >= va.valeurs.length) {
        // Panier ajouté avant cette version : choix retrouvé par son texte, dans l'une des 4 langues
        const txt = String(valeurs[j] ?? '');
        k = va.valeurs.indexOf(txt);
        for (const l of Object.values(va.langues)) if (k < 0) k = l.indexOf(txt);
      }
      if (k < 0 || k >= va.valeurs.length) return json({ ok: false, erreur: 'article' }, 400);
      if (va.prix && va.prix[k] != null) prix = va.prix[k];
      opts.push(`${va.nom} : ${va.valeurs[k]}`);
    }
    const produit = fiche.titre + (fiche.modeles.length > 1 && mod.nom ? ' – ' + mod.nom : '');
    const cle = a.slug + '#' + mi;
    parModele.set(cle, { produit, stock: mod.stock, qte: ((parModele.get(cle) || {}).qte || 0) + quantite });
    const affiche = Number(a.prix);
    if (a.prix != null && Math.round(affiche * 100) !== Math.round(prix * 100)) alertes.push(`prix modifié par le client : ${produit} ${eur(affiche)} affiché, ${eur(prix)} attendu`);
    articles.push({ produit, options: opts.join(', '), prix, quantite, categorie: fiche.cat });
  }
  for (const m of parModele.values()) if (m.qte > m.stock) alertes.push(`stock dépassé : ${m.produit}, ${m.qte} demandé(s), ${m.stock} en stock`);
  const z = zoneDe(code);
  // Règle d'Omar : tapis livrés seulement dans certaines zones (catégorie lue dans le catalogue)
  const tapisOk = LIV.restrictions && LIV.restrictions.tapis;
  if (tapisOk && !tapisOk.includes(z.id) && articles.some((a) => a.categorie === 'tapis')) return json({ ok: false, erreur: 'tapis' }, 400);
  const pc = articles.reduce((s, a) => s + Math.round(a.prix * 100) * a.quantite, 0);
  if (pc > 2000000) return json({ ok: false, erreur: 'montant' }, 400);
  const lc = pc >= Math.round(z.seuil * 100) ? 0 : Math.round(z.tarif * 100);
  // Total affiché au client (et donc envoyé à PayPal) différent du vrai total : la commande est gardée avec le VRAI total et une alerte
  if (d.total_affiche != null && Math.round(Number(d.total_affiche) * 100) !== pc + lc) alertes.push(`total modifié : ${eur(Number(d.total_affiche))} affiché, ${eur((pc + lc) / 100)} attendu`);
  const suivi = codeSuivi();
  const resume = articles.map((a) => `${a.quantite} × ${a.produit}${a.options ? ' (' + a.options + ')' : ''}`).join(' ; ').slice(0, 1000);
  const r = await env.DB.prepare(
    'INSERT INTO commandes (cree_le, produit, options, montant, nom, email, tel, adresse, cp, ville, pays, langue, page, pays_code, zone, livraison, total, alerte, suivi) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).bind(new Date().toISOString(), resume, '', pc / 100, v.nom, v.email, v.tel, v.adresse, v.cp, v.ville, nomPays(code), v.langue, v.page, code, z.id, lc / 100, (pc + lc) / 100, alertes.length ? alertes.join(' ; ').slice(0, 1000) : null, suivi).run();
  const id = r.meta && r.meta.last_row_id;
  await env.DB.batch(articles.map((a) => env.DB.prepare('INSERT INTO commande_articles (commande_id, produit, options, prix, quantite, categorie) VALUES (?, ?, ?, ?, ?, ?)').bind(id, a.produit, a.options, a.prix, a.quantite, a.categorie)));
  return json({ ok: true, numero: id, suivi });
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
  const cols = ['id', 'cree_le', 'payee', 'alerte', 'produit', 'montant', 'livraison', 'total', 'nom', 'email', 'tel', 'adresse', 'cp', 'ville', 'pays', 'zone', 'langue'];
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
  const base = lang === 'fr' ? '/' : `/${lang}/`;
  let pays = c.pays;
  try { if (c.pays_code) pays = new Intl.DisplayNames([loc], { type: 'region' }).of(c.pays_code) || c.pays; } catch {}
  return page(lang, T.t, `<p><a href="${base}">Le Souk Oriental</a></p><h1>${e(T.t)}</h1>
<p>${e(T.bonjour.replace('{p}', prenom))}</p>
<div class="box"><p>${e(T.num.replace('{n}', c.id).replace('{d}', date))}</p><p>${e(T.etat)} : <span class="etat">${e(c.payee ? T.payee : T.recue)}</span></p></div>
<div class="box"><h2 style="font-size:1.05rem;margin:0 0 6px">${e(T.art)}</h2><ul>${arts.map((a) => `<li><span>${e(a.quantite)} × ${e(a.produit)}${a.options ? `<small>${e(a.options)}</small>` : ''}</span><span>${m(a.prix * a.quantite)}</span></li>`).join('')}</ul>
<dl style="margin-top:12px"><dt>${e(T.sous)}</dt><dd>${m(c.montant)}</dd><dt>${e(T.liv)}</dt><dd>${Number(c.livraison) ? m(c.livraison) : e(T.off)}</dd><dt class="tot">${e(T.tot)}</dt><dd class="tot">${m(c.total ?? c.montant)}</dd><dt>${e(T.pays)}</dt><dd>${e(pays)}</dd></dl></div>
<p class="fine">${e(T.prive)}</p><p>${e(T.q)} <a href="${base}contact.html">${e(T.contact)}</a> · <a href="${base}">${e(T.retour)}</a></p>`);
}
