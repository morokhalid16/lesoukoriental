(function () {
  var I = window.I18N || { buy: 'Acheter', pay: 'Payer avec PayPal', sending: 'Envoi…', err: "Votre adresse n'a pas pu être envoyée. Écrivez-nous à", photo: 'Photo' };
  document.querySelectorAll('.lang a').forEach(function (a) { a.addEventListener('click', function () { try { localStorage.setItem('lang', a.dataset.lang); } catch (e) {} }); });
  // Filtre par catégorie (accueil)
  var chips = document.querySelectorAll('.chip');
  var cards = document.querySelectorAll('.shop .pcard');
  var search = document.getElementById('psearch'), noRes = document.getElementById('noresult'), curF = 'all';
  // Texte sans accents ni majuscules, pour la recherche
  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function setFilter(f) {
    curF = f;
    chips.forEach(function (c) { var on = c.dataset.filter === f; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    // « Tout » : une carte par page ; catégorie : une carte par modèle. Recherche : tous les mots tapés doivent se trouver dans la carte
    var words = norm(search ? search.value : '').split(/\s+/).filter(Boolean), n = 0;
    cards.forEach(function (c) {
      var v = c.dataset.view;
      var show = f === 'all' && !words.length ? v !== 'modele' : (v !== 'groupe' && (f === 'all' || c.dataset.cat === f));
      if (show && words.length) { var txt = norm(c.textContent); show = words.every(function (w) { return txt.indexOf(w) >= 0; }); }
      if (show) n++;
      c.classList.toggle('hide', !show);
    });
    if (noRes) noRes.hidden = n > 0;
  }
  if (search) search.addEventListener('input', function () { setFilter(curF); });
  chips.forEach(function (c) { c.addEventListener('click', function () { setFilter(c.dataset.filter); }); });
  var q = new URLSearchParams(location.search).get('cat');
  if (q && chips.length) setFilter(q);

  // Modèles, variantes et bouton d'achat
  var buy = document.getElementById('buy');
  var dataEl = document.getElementById('mdata');
  var models = []; try { models = JSON.parse(dataEl.textContent); } catch (e) {}
  var msel = document.getElementById('msel');
  var vbox = document.getElementById('vbox');
  var btn = document.getElementById('buybtn');   // seulement si un lien Stripe existe pour ce produit
  var links = {}; if (buy) { try { links = JSON.parse(buy.dataset.links || '{}'); } catch (e) {} }
  function cur() { return models[msel ? +msel.value : 0] || models[0]; }
  function esc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function thumbs(m) {
    var g = document.querySelector('.gthumbs');
    var big = m.big || m.imgs.map(function (n) { return '/img/' + n + '.jpg'; });
    var small = m.small || m.imgs.map(function (n) { return '/img/' + n + '-s.jpg'; });
    document.getElementById('gmain').src = big[0];
    if (!g) return;
    g.innerHTML = m.imgs.map(function (n, i) { return '<button type="button" class="' + (i ? '' : 'on') + '" data-src="' + big[i] + '" aria-label="' + I.photo + ' ' + (i + 1) + '"><img src="' + small[i] + '" alt=""></button>'; }).join('');
    g.style.display = m.imgs.length > 1 ? '' : 'none';
    bindThumbs();
  }
  function bindThumbs() {
    document.querySelectorAll('.gthumbs button').forEach(function (b) {
      b.onclick = function () {
        document.getElementById('gmain').src = b.dataset.src;
        document.querySelectorAll('.gthumbs button').forEach(function (x) { x.classList.toggle('on', x === b); });
      };
    });
  }
  // Prix du modèle, ou de la valeur choisie si la variante a un prix par valeur
  function amount() {
    var m = cur(), p = m.price;
    var sels = vbox ? vbox.querySelectorAll('.vsel') : [];
    m.variants.forEach(function (v, i) { if (v.prices && sels[i]) { var k = v.values.indexOf(sels[i].value); if (k >= 0) p = v.prices[k]; } });
    return p;
  }
  // Livraison par zone (table data/livraison.json, injectée dans window.LIVRAISON) : calculs en centimes
  var LIV = window.LIVRAISON || { defaut: '', zones: [], restrictions: {} };
  var paysSel = document.getElementById('pays');
  function zoneOf(code) {
    var z = null;
    LIV.zones.forEach(function (x) { if (!z && x.pays.indexOf(code) >= 0) z = x; });
    if (!z) LIV.zones.forEach(function (x) { if (x.id === LIV.defaut) z = x; });
    return z;
  }
  function cents(n) { return Math.round(n * 100); }
  function fmt(c) { return (c % 100 ? (c / 100).toFixed(2).replace('.', ',') : String(c / 100)) + ' €'; }
  // Calcul de la livraison, réutilisable : (montant en €, code pays) → { zone, livraison, total (en €), tapis_autorise } ; null si pas de pays
  // Ici, le montant est le SOUS-TOTAL DU PANIER (une seule livraison par commande).
  function calculLivraison(montant, pays) {
    var z = pays ? zoneOf(pays) : null; if (!z) return null;
    var p = cents(montant), l = p >= cents(z.seuil) ? 0 : cents(z.tarif);
    var r = LIV.restrictions && LIV.restrictions.tapis;
    return { zone: z.id, livraison: l / 100, total: (p + l) / 100, tapis_autorise: !r || r.indexOf(z.id) >= 0 };
  }
  window.calculLivraison = calculLivraison;
  function showPrice() {
    var p = amount();
    var pr = document.getElementById('pprice'); if (pr) pr.textContent = (p % 1 ? p.toFixed(2).replace('.', ',') : p) + ' €';
  }
  function onModel() {
    var m = cur();
    thumbs(m);
    var pd = document.getElementById('pdesc'); if (pd) { pd.innerHTML = m.rest || ''; pd.hidden = !m.rest; }
    var pl = document.getElementById('plead'); if (pl) { pl.innerHTML = m.lead || ''; pl.hidden = !m.lead; }
    var ps = document.getElementById('pspecs'), psl = document.getElementById('pspecsl'); if (ps && psl) { psl.innerHTML = m.specs || ''; ps.hidden = !m.specs; }
    if (vbox) {
      vbox.innerHTML = m.variants.map(function (v) { return '<label class="vlabel">' + esc(v.name) + '<select class="vsel" data-name="' + esc(v.name) + '">' + v.values.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select></label>'; }).join('');
      vbox.querySelectorAll('.vsel').forEach(function (s) { s.addEventListener('change', update); });
    }
    update();
  }
  // Photo de la variante choisie (ex. une photo par couleur : « photos » = numéros des photos du modèle)
  function varPhoto() {
    var m = cur(), sels = vbox ? vbox.querySelectorAll('.vsel') : [];
    m.variants.forEach(function (v, i) {
      if (!v.photos || !sels[i]) return;
      var k = v.photos[v.values.indexOf(sels[i].value)] - 1;
      var big = m.big || m.imgs.map(function (n) { return '/img/' + n + '.jpg'; });
      if (!(k >= 0) || !big[k]) return;
      document.getElementById('gmain').src = big[k];
      document.querySelectorAll('.gthumbs button').forEach(function (b, j) { b.classList.toggle('on', j === k); });
    });
  }
  function update() {
    showPrice();
    varPhoto();
    if (!buy) return;
    var m = cur();
    if (btn) {                              // lien de paiement Stripe (aucun aujourd'hui) : comportement d'origine
      var vals = Array.prototype.map.call(document.querySelectorAll('.vsel'), function (s) { return s.value; });
      var link = links[msel ? m.name : vals[0]] || buy.dataset.link;
      if (link) { btn.href = link; btn.textContent = I.buy; }
      return;
    }
    var qEl = document.getElementById('qty');
    if (qEl && m.qty) { qEl.max = m.qty; if (+qEl.value > m.qty) qEl.value = m.qty; }
  }

  // ---- Panier : gardé dans le navigateur du client (localStorage), sans compte client
  var CKEY = 'souk-panier';
  var cartEl = document.getElementById('cart');
  var payBtn = document.getElementById('paybtn');
  function cartGet() { try { var c = JSON.parse(localStorage.getItem(CKEY) || '[]'); return Array.isArray(c) ? c : []; } catch (e) { return []; } }
  function cartSet(c) { try { localStorage.setItem(CKEY, JSON.stringify(c)); } catch (e) {} cartCount(); }
  function cartCount() {
    var n = 0; cartGet().forEach(function (it) { n += it.qty; });
    var b = document.getElementById('ccount'); if (b) { b.textContent = n; b.hidden = !n; }
  }
  // Quantité déjà dans le panier pour un même produit et un même modèle (le stock est compté par modèle),
  // y compris les articles qui font partie d'un coffret
  function inCart(c, slug, m, sauf) {
    var n = 0;
    c.forEach(function (it) {
      if (it.id === sauf) return;
      if (it.type === 'coffret') (it.parts || []).forEach(function (p) { if (p.slug === slug && p.m === m) n += it.qty; });
      else if (it.slug === slug && it.m === m) n += it.qty;
    });
    return n;
  }
  // Stock encore libre pour une ligne du panier (coffret : le plus petit des stocks de ses articles)
  function libreDe(c, it) {
    if (it.type !== 'coffret') return it.max - inCart(c, it.slug, it.m, it.id);
    var l = Infinity; (it.parts || []).forEach(function (p) { l = Math.min(l, p.max - inCart(c, p.slug, p.m, it.id)); });
    return l === Infinity ? 0 : l;
  }
  cartCount();

  // ---- Remises (règles de data/remises.json, injectées dans window.REMISES ; le serveur refait le même calcul)
  var REMI = window.REMISES || { coffrets: [], lots: { produits: [] }, pre: { produits: [] }, bienvenue: null };
  // Articles qui ne sont plus en vente (produit archivé, coffret retiré) : retirés du panier gardé dans le navigateur,
  // sinon le client verrait un total et ouvrirait PayPal pour un article que le serveur refuse.
  var retires = 0;
  if (Array.isArray(window.ENVENTE)) {
    var vente = {}; window.ENVENTE.forEach(function (s) { vente[s] = 1; });
    var cof = {}; (REMI.coffrets || []).forEach(function (x) { cof[x.id] = 1; });
    var avant = cartGet(), garde = avant.filter(function (it) {
      if (it.type === 'coffret') return cof[it.coffret] && (it.parts || []).every(function (p) { return vente[p.slug]; });
      return vente[it.slug];
    });
    retires = avant.length - garde.length;
    if (retires) cartSet(garde);
  }
  // Une seule remise par article : coffret, sinon précommande, sinon lot (dès N pièces identiques = même ligne du panier)
  function remises(items) {
    var sub = 0, lignes = [], tapis = false, melange = REMI.lots.melange || [], qtes = {};
    // « melange » : toutes les couleurs d'un même produit comptent ensemble (duo de deux couleurs)
    items.forEach(function (it) { if (it.type !== 'coffret') qtes[it.slug] = (qtes[it.slug] || 0) + it.qty; });
    items.forEach(function (it) {
      if (it.type === 'coffret') {
        var somme = 0;
        (it.parts || []).forEach(function (p) { somme += cents(p.prix); if (p.cat === 'tapis') tapis = true; });
        sub += somme * it.qty;
        var ec = (somme - cents(it.prix)) * it.qty;
        if (ec > 0) lignes.push({ l: it.label, c: -ec });
        return;
      }
      var u = cents(it.prix);
      sub += u * it.qty; if (it.cat === 'tapis') tapis = true;
      if (REMI.pre.produits.indexOf(it.slug) >= 0) lignes.push({ l: I.pre + ' · ' + it.label, c: -Math.round(u * REMI.pre.taux / 100) * it.qty });
      else if (REMI.lots.produits.indexOf(it.slug) >= 0 && (melange.indexOf(it.slug) >= 0 ? qtes[it.slug] : it.qty) >= REMI.lots.minimum) {
        var rl = -Math.round(u * REMI.lots.taux / 100) * it.qty, deja = null;
        if (melange.indexOf(it.slug) >= 0) lignes.forEach(function (x) { if (x.s === it.slug) deja = x; });   // une seule ligne de remise pour toutes les couleurs
        if (deja) deja.c += rl; else lignes.push({ l: melange.indexOf(it.slug) >= 0 ? I.lot : I.lot + ' · ' + it.label, c: rl, s: it.slug });
      }
    });
    var r = 0; lignes.forEach(function (x) { r += x.c; });
    return { sub: sub, lignes: lignes, apres: sub + r, tapis: tapis };
  }
  // Lien de paiement : même compte PayPal qu'avant, seul le montant (en centimes ici) change
  function lienPaypal(c) { return 'https://www.paypal.me/jdfaded/' + (c % 100 ? (c / 100).toFixed(2) : c / 100) + 'EUR'; }

  // Coffrets (page Idées cadeaux) : « Ajouter le coffret au panier » avec le choix des variantes de chaque article
  document.querySelectorAll('.cbuy').forEach(function (box) {
    var data; try { data = JSON.parse(box.querySelector('.cdata').textContent); } catch (e) { return; }
    var btnc = box.querySelector('.cadd'), msg = box.querySelector('.cmsg');
    if (!btnc) return;
    btnc.addEventListener('click', function () {
      var sets = box.querySelectorAll('.cpart'), k = 0;
      var parts = data.parts.map(function (p) {
        var sels = p.vnames.length ? sets[k++].querySelectorAll('.vsel') : [];
        return { slug: p.slug, m: p.m, label: p.label, titre: p.titre, prix: p.prix, max: p.max, cat: p.cat, img: p.img, page: p.page,
          vi: Array.prototype.map.call(sels, function (s) { return s.selectedIndex; }),
          options: Array.prototype.map.call(sels, function (s, i) { return p.vnames[i] + ' : ' + s.value; }).join(', ') };
      });
      var id = 'coffret#' + data.id + '#' + parts.map(function (p) { return p.vi.join('.'); }).join('|');
      var c = cartGet(), it = null;
      c.forEach(function (x) { if (x.id === id) it = x; });
      var nouveau = { type: 'coffret', id: id, coffret: data.id, qty: 1, prix: data.prix, label: (I.coffret || '{n}').replace('{n}', data.label), parts: parts, img: parts[0].img, page: location.pathname };
      if (libreDe(c, it || nouveau) < 1) { msg.textContent = I.maxed; return; }
      if (it) it.qty += 1; else c.push(nouveau);
      cartSet(c);
      msg.textContent = I.cadded || I.added;
    });
  });
  window.addEventListener('storage', function (e) { if (e.key === CKEY) { cartCount(); if (cartEl) renderCart(); } });

  // Page produit : « Ajouter au panier »
  var addbtn = document.getElementById('addbtn');
  if (buy && addbtn) addbtn.addEventListener('click', function () {
    var m = cur(), mi = msel ? +msel.value : 0, slug = buy.dataset.slug;
    var sels = vbox ? vbox.querySelectorAll('.vsel') : [];
    var opts = Array.prototype.map.call(sels, function (s) { return s.dataset.name + ' : ' + s.value; }).join(', ');
    var vals = Array.prototype.map.call(sels, function (s) { return s.value; }).join('|');
    var vi = Array.prototype.map.call(sels, function (s) { return s.selectedIndex; });   // choix par position, quelle que soit la langue
    var qEl = document.getElementById('qty'), msg = document.getElementById('addmsg');
    var max = m.qty || +qEl.max || 1;
    var n = Math.max(1, Math.floor(+qEl.value || 1));
    var c = cartGet(), deja = inCart(c, slug, mi);
    if (deja + n > max) n = max - deja;
    if (n <= 0) { msg.textContent = I.maxed; return; }
    var id = slug + '#' + mi + '#' + vals, it = null;
    c.forEach(function (x) { if (x.id === id) it = x; });
    if (it) it.qty += n;
    else c.push({ id: id, slug: slug, m: mi, vi: vi, max: max, cat: buy.dataset.cat, qty: n, prix: amount(), options: opts,
      label: buy.dataset.label + (msel ? ' – ' + m.label : ''), titre: buy.dataset.title + (msel ? ' – ' + m.name : ''),
      img: (m.small || [])[0] || '', page: location.pathname + (msel ? '?modele=' + encodeURIComponent(m.from) : '') });
    cartSet(c);
    msg.textContent = deja + n >= max ? I.added + ' ' + I.maxed : I.added;
  });

  // Boutique monoproduit : couleur(s), une ou deux théières, puis panier.
  var tb = document.getElementById('tbuy');
  if (tb) (function () {
    var D; try { D = JSON.parse(document.getElementById('tdata').textContent); } catch (e) { return; }
    var sel = [D.depart, D.second], duo = false, el = function (x) { return document.getElementById(x); };
    var mq = new URLSearchParams(location.search).get('modele');
    D.modeles.forEach(function (m, i) { if (m.from === mq) sel[0] = i; });
    if (sel[1] === sel[0]) sel[1] = sel[0] === D.depart ? D.second : D.depart;
    var unit = cents(D.prix), prixDuo = 2 * (unit - Math.round(unit * REMI.lots.taux / 100));
    function maj() {
      var a = D.modeles[sel[0]], b = D.modeles[sel[1]];
      el('tprix').textContent = fmt(duo ? prixDuo : unit);
      el('t1').src = a.cut; el('t1').alt = D.label + ' – ' + a.label;
      if (duo) { el('t2').src = b.cut; el('t2').alt = D.label + ' – ' + b.label; }
      el('tscene').classList.toggle('duo', duo);
      el('tn0').textContent = a.label; el('tn1').textContent = b.label; el('tsec').hidden = !duo;
      tb.querySelectorAll('[data-lot]').forEach(function (x) { x.setAttribute('aria-pressed', (x.dataset.lot === '2') === duo ? 'true' : 'false'); });
      tb.querySelectorAll('[data-rang]').forEach(function (x) { x.setAttribute('aria-pressed', sel[+x.dataset.rang] === +x.dataset.i ? 'true' : 'false'); });
      if (el('tport1')) { el('tport1').hidden = duo; el('tport2').hidden = !duo; }
      el('tmsg').textContent = '';
    }
    tb.querySelectorAll('[data-lot]').forEach(function (b) { b.addEventListener('click', function () { duo = b.dataset.lot === '2'; maj(); }); });
    tb.querySelectorAll('[data-rang]').forEach(function (b) { b.addEventListener('click', function () { sel[+b.dataset.rang] = +b.dataset.i; maj(); }); });
    document.querySelectorAll('[data-choix]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); sel[0] = +a.dataset.choix; maj(); window.scrollTo(0, 0); }); });
    var bd = document.querySelector('[data-duo]');
    if (bd) bd.addEventListener('click', function (e) { e.preventDefault(); duo = true; maj(); window.scrollTo(0, 0); });
    var film = document.querySelector('.tfilm video');
    if (film && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { film.removeAttribute('autoplay'); film.pause(); film.controls = true; }
    el('tadd').addEventListener('click', function () {
      var c = cartGet(), choix = duo ? sel.slice() : [sel[0]], ok = true;
      choix.forEach(function (i) {
        var m = D.modeles[i], id = D.slug + '#' + i + '#', it = null;
        if (inCart(c, D.slug, i) + 1 > m.qty) { ok = false; return; }
        c.forEach(function (x) { if (x.id === id) it = x; });
        if (it) it.qty += 1;
        else c.push({ id: id, slug: D.slug, m: i, vi: [], max: m.qty, cat: D.cat, qty: 1, prix: D.prix, options: '', label: D.label + ' – ' + m.label, titre: D.titre + ' – ' + m.nom, img: m.small, page: location.pathname + '?modele=' + encodeURIComponent(m.from) });
      });
      if (!ok) { el('tmsg').textContent = I.maxed; return; }
      cartSet(c); location.href = D.panier;
    });
    maj();
  })();

  // Page Panier
  // Livraison calculée sur le montant des articles APRÈS remises (règle d'Omar)
  function cartTotals() {
    var c = cartGet(), R = remises(c);
    var liv = calculLivraison(R.apres / 100, paysSel ? paysSel.value : '');
    return { items: c, sub: R.sub, R: R, liv: liv, bloque: !!(liv && R.tapis && !liv.tapis_autorise) };
  }
  function cartRecap(bienv) {
    var t = cartTotals();
    document.getElementById('rsub').textContent = fmt(t.sub);
    var lignes = t.R.lignes.slice(); if (bienv) lignes.push({ l: I.bienv, c: -bienv.remise });
    document.getElementById('rrem').innerHTML = lignes.map(function (x) { return '<dt>' + esc(x.l) + '</dt><dd>−' + fmt(-x.c) + '</dd>'; }).join('');
    var liv = bienv ? { livraison: bienv.livraison / 100, total: bienv.total / 100 } : t.liv;
    document.getElementById('rliv').textContent = liv ? (liv.livraison ? fmt(cents(liv.livraison)) : I.free) : I.choose;
    document.getElementById('rtot').textContent = fmt(liv ? cents(liv.total) : t.R.apres);
    var nz = document.getElementById('nozone'); nz.hidden = !t.bloque; nz.textContent = I.nozone || '';
    // Offre de bienvenue : vérifiée par le serveur à l'enregistrement (e-mail inscrit à la newsletter, 1re commande payée)
    var bi = document.getElementById('binfo');
    if (bi) { bi.hidden = !!bienv || !(REMI.bienvenue && t.R.apres >= cents(REMI.bienvenue.minimum)); bi.textContent = I.binfo || ''; }
    payBtn.classList.toggle('off', t.bloque); payBtn.setAttribute('aria-disabled', t.bloque ? 'true' : 'false');
    // Montant envoyé à PayPal : total du panier (articles après remises + livraison de la zone)
    var c = bienv ? bienv.total : (t.liv ? cents(t.liv.total) : t.R.apres);
    payBtn.href = lienPaypal(c); payBtn.target = '_blank'; payBtn.rel = 'noopener';
    return t;
  }
  function renderCart() {
    var c = cartGet();
    document.getElementById('cempty').hidden = c.length > 0;
    document.getElementById('cbox').hidden = !c.length;
    var ul = document.getElementById('citems');
    if (retires && I.gone && !document.getElementById('cgone')) {
      var g = document.createElement('p'); g.id = 'cgone'; g.className = 'fine'; g.setAttribute('role', 'status'); g.textContent = I.gone;
      cartEl.insertBefore(g, cartEl.firstChild);
    }
    ul.innerHTML = c.map(function (it) {
      // Coffret : une ligne avec ses 2 articles (et leurs options), au prix du coffret
      var details = it.type === 'coffret'
        ? (it.parts || []).map(function (p) { return '<span class="copts">' + esc(p.label) + (p.options ? ' (' + esc(p.options) + ')' : '') + '</span>'; }).join('')
        : (it.options ? '<span class="copts">' + esc(it.options) + '</span>' : '');
      return '<li class="citem' + (it.type === 'coffret' ? ' ccoffret' : '') + '"><a class="cimg" href="' + esc(it.page) + '"><img src="' + esc(it.img) + '" alt="" width="84" height="112"></a>'
        + '<div class="cinfo"><a class="cname" href="' + esc(it.page) + '">' + esc(it.label) + '</a>' + details
        + '<span class="cprice">' + fmt(cents(it.prix)) + '</span></div>'
        + '<div class="cqty"><label>' + esc(I.qty) + ' <input type="number" min="1" max="' + (it.qty + Math.max(0, libreDe(c, it) - it.qty)) + '" value="' + it.qty + '" data-id="' + esc(it.id) + '" inputmode="numeric"></label>'
        + '<button type="button" class="linkbtn" data-rm="' + esc(it.id) + '">' + esc(I.remove) + '</button></div></li>';
    }).join('');
    ul.querySelectorAll('input[data-id]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var c2 = cartGet();
        c2.forEach(function (it) {
          if (it.id !== inp.dataset.id) return;
          var libre = libreDe(c2, it);   // stock restant (coffret : celui de chacun de ses articles)
          it.qty = Math.max(1, Math.min(Math.floor(+inp.value || 1), libre));
        });
        cartSet(c2); renderCart();
      });
    });
    ul.querySelectorAll('button[data-rm]').forEach(function (b) {
      b.addEventListener('click', function () { cartSet(cartGet().filter(function (it) { return it.id !== b.dataset.rm; })); renderCart(); });
    });
    if (c.length) cartRecap();
  }
  // Liens « Suivre ma commande » gardés dans ce navigateur (10 derniers), affichés sur la page Panier
  var SKEY = 'souk-suivi';
  function suiviGet() { try { var s = JSON.parse(localStorage.getItem(SKEY) || '[]'); return Array.isArray(s) ? s.filter(function (x) { return x && /^[A-Za-z0-9_-]{43}$/.test(x.c); }) : []; } catch (e) { return []; } }
  function suiviAjout(code) {
    var s = suiviGet().filter(function (x) { return x.c !== code; });
    s.unshift({ c: code, d: new Date().toISOString().slice(0, 10) });
    try { localStorage.setItem(SKEY, JSON.stringify(s.slice(0, 10))); } catch (e) {}
    suiviAfficher();
  }
  function suiviAfficher() {
    var box = document.getElementById('suivis'); if (!box) return;
    var s = suiviGet(); box.hidden = !s.length;
    document.getElementById('suivil').innerHTML = s.map(function (x) {
      var d = x.d; try { d = new Date(x.d + 'T12:00:00').toLocaleDateString(I.lang || 'fr', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) {}
      return '<li><a href="/commande/' + x.c + '" target="_blank" rel="noopener">' + esc((I.trackof || '{d}').replace('{d}', d)) + '</a></li>';
    }).join('');
  }
  var suivix = document.getElementById('suivix');
  if (suivix) suivix.addEventListener('click', function () { try { localStorage.removeItem(SKEY); } catch (e) {} suiviAfficher(); });
  suiviAfficher();

  // Message sous le bouton (sans fenêtre d'alerte)
  function note(html) {
    var p = document.getElementById('after') || document.createElement('p');
    p.id = 'after'; p.className = 'fine after'; p.innerHTML = html;
    payBtn.parentNode.insertBefore(p, payBtn.nextSibling);
  }
  if (cartEl && payBtn) {
    // Sans argument : l'événement « change » ne doit pas être pris pour une offre de bienvenue (sinon total « NaN € »)
    if (paysSel) paysSel.addEventListener('change', function () { cartRecap(); });
    document.getElementById('cclear').addEventListener('click', function () { cartSet([]); var a = document.getElementById('after'); if (a) a.remove(); renderCart(); });
    payBtn.addEventListener('click', function (e) {
      e.preventDefault();
      var f = document.getElementById('addr');
      if (!f.reportValidity()) return;
      var t = cartRecap();
      if (!t.items.length || !t.liv || t.bloque) return;   // pays obligatoire ; tapis hors zones livrées : pas de paiement
      var d = {}; new FormData(f).forEach(function (v, k) { d[k] = v; });
      var pay = payBtn.href;
      var w = window.open('', '_blank');     // ouvert tout de suite pour ne pas être bloqué par le navigateur
      function go() { if (w) w.location = pay; else location.href = pay; }
      // Si l'enregistrement échoue : PayPal s'ouvre quand même, et un simple message (texte, sans lien ni messagerie) donne l'adresse de la boutique
      function secours() { note(esc(I.err) + ' ' + esc(cartEl.dataset.email)); }
      var order = { nom: d.nom, email: d.email, tel: d.tel, adresse: d.adresse, cp: d.cp, ville: d.ville, pays: d.pays, site: d.site || '',
        // Le serveur retrouve lui-même le prix, la catégorie et le stock dans le catalogue (slug, modèle, choix) ;
        // le prix et le total affichés ne servent qu'à repérer un écart.
        articles: t.items.map(function (it) {
          if (it.type === 'coffret') return { coffret: it.coffret, quantite: it.qty, prix: it.prix,
            parts: (it.parts || []).map(function (p) { return { slug: p.slug, modele: p.m, choix: p.vi || [] }; }) };
          return { slug: it.slug, modele: it.m, choix: it.vi || null, valeurs: String(it.id || '').split('#').slice(2).join('#').split('|'),
            produit: it.titre, options: it.options, prix: it.prix, quantite: it.qty };
        }),
        // Total affiché AVANT l'offre de bienvenue (que seul le serveur peut accorder)
        total_affiche: t.liv ? t.liv.total : t.R.apres / 100,
        langue: I.lang || '', page: location.pathname };
      payBtn.textContent = I.sending;
      var fini = false;
      var minuteur = setTimeout(function () { if (!fini) { fini = true; payBtn.textContent = I.pay; go(); secours(); } }, 6000);
      fetch('/api/commande', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(order) })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (fini) return; fini = true; clearTimeout(minuteur); payBtn.textContent = I.pay;
          // Offre de bienvenue accordée par le serveur : PayPal reçoit le total recalculé par le serveur
          var bienv = null;
          if (r && r.ok && r.bienvenue > 0 && r.total > 0) {
            bienv = { remise: cents(r.bienvenue), livraison: cents(r.livraison || 0), total: cents(r.total) };
            cartRecap(bienv); pay = payBtn.href;
          }
          go();
          if (!(r && r.ok)) { secours(); return; }
          // Lien privé de suivi (code aléatoire créé par le serveur), gardé dans ce navigateur
          var ok = typeof r.suivi === 'string' && /^[A-Za-z0-9_-]{43}$/.test(r.suivi);
          if (ok) suiviAjout(r.suivi);
          // Case newsletter cochée : inscription APRÈS l'enregistrement de la commande (la bienvenue ne vaut pas pour cette commande)
          if (d.newsletter) nlEnvoi(d.email, 'panier');
          note((bienv ? esc((I.bapplied || '').replace('{t}', fmt(bienv.total))) + ' ' : '') + esc(I.saved) + (ok ? ' <a href="/commande/' + r.suivi + '" target="_blank" rel="noopener">' + esc(I.track) + '</a>' : ''));
        })
        .catch(function () { if (fini) return; fini = true; clearTimeout(minuteur); payBtn.textContent = I.pay; go(); secours(); });
    });
    renderCart();
  }

  if (dataEl) {
    bindThumbs();
    // Adresse « ?modele=… » : lien partageable et conservé au changement de langue
    var syncUrl = function () {
      try {
        var u = new URL(location.href); u.searchParams.set('modele', cur().from);
        history.replaceState(null, '', u.pathname + u.search + u.hash);
        document.querySelectorAll('.lang a').forEach(function (a) { a.setAttribute('href', a.getAttribute('href').split('?')[0] + u.search); });
      } catch (e) {}
    };
    if (msel) msel.addEventListener('change', function () { onModel(); syncUrl(); });
    document.querySelectorAll('.vsel').forEach(function (s) { if (s !== msel) s.addEventListener('change', update); });
    var mq = new URLSearchParams(location.search).get('modele');
    var mi = -1; models.forEach(function (m, i) { if (m.from === mq) mi = i; });
    if (msel && mi > 0) { msel.value = String(mi); onModel(); syncUrl(); }
    else { if (msel && mi === 0) syncUrl(); update(); }
  }

  // Newsletter : inscription (pied de page, ou case du panier). Seuls l'e-mail, la langue et l'endroit sont envoyés.
  function nlEnvoi(email, source, site) {
    return fetch('/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, langue: I.lang || document.documentElement.lang || 'fr', source: source, site: site || '' }) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); });
  }
  var nlForm = document.getElementById('nlform');
  if (nlForm) nlForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = document.getElementById('nlmsg'), em = nlForm.email.value.trim(), btn = nlForm.querySelector('button');
    function dire(t, err) { msg.textContent = t; msg.classList.toggle('err', !!err); msg.hidden = false; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { dire(nlForm.dataset.invalide, true); return; }
    btn.disabled = true;
    nlEnvoi(em, 'pied_de_page', nlForm.site.value)
      .then(function (r) {
        if (r && r.ok) { dire(nlForm.dataset.ok); nlForm.email.value = ''; }
        else dire(r && r.erreur === 'email' ? nlForm.dataset.invalide : nlForm.dataset.erreur, true);
      })
      .catch(function () { dire(nlForm.dataset.erreur, true); })
      .then(function () { btn.disabled = false; });
  });

  // Favoris : liste de pages produits gardée dans le navigateur (aucun compte, aucune donnée personnelle)
  var FKEY = 'souk_favoris';
  function favGet() { try { var f = JSON.parse(localStorage.getItem(FKEY) || '[]'); return Array.isArray(f) ? f : []; } catch (e) { return []; } }
  function favSet(f) { try { localStorage.setItem(FKEY, JSON.stringify(f)); } catch (e) {} favShow(); }
  var favBtn = document.getElementById('favbtn'), favGrid = document.getElementById('favgrid');
  function favShow() {
    var f = favGet(), fc = document.getElementById('fcount');
    if (fc) { fc.textContent = f.length; fc.hidden = !f.length; }
    if (favBtn) {
      var on = f.indexOf(favBtn.dataset.slug) >= 0;
      favBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      favBtn.querySelector('span').textContent = on ? favBtn.dataset.on : favBtn.dataset.off;
    }
    if (favGrid) {
      var n = 0;
      favGrid.querySelectorAll('.pcard').forEach(function (c) { var on = f.indexOf(c.dataset.slug) >= 0; c.classList.toggle('hide', !on); if (on) n++; });
      var em = document.getElementById('favempty'); if (em) em.hidden = n > 0;
    }
  }
  if (favBtn) favBtn.addEventListener('click', function () {
    var f = favGet(), s = favBtn.dataset.slug, i = f.indexOf(s);
    if (i >= 0) f.splice(i, 1); else f.push(s);
    favSet(f);
  });
  window.addEventListener('storage', function (e) { if (e.key === FKEY) favShow(); });
  favShow();
})();
