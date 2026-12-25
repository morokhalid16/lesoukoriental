(function () {
  var I = window.I18N || { buy: 'Acheter', pay: 'Payer avec PayPal', sending: 'Envoi…', err: "Votre adresse n'a pas pu être envoyée. Écrivez-nous à", photo: 'Photo' };
  document.querySelectorAll('.lang a').forEach(function (a) { a.addEventListener('click', function () { try { localStorage.setItem('lang', a.dataset.lang); } catch (e) {} }); });
  // Filtre par catégorie (accueil)
  var chips = document.querySelectorAll('.chip');
  var cards = document.querySelectorAll('.shop .pcard');
  function setFilter(f) {
    chips.forEach(function (c) { var on = c.dataset.filter === f; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    // « Tout » : une carte par page ; catégorie : une carte par modèle
    cards.forEach(function (c) {
      var v = c.dataset.view;
      var show = f === 'all' ? v !== 'modele' : (v !== 'groupe' && c.dataset.cat === f);
      c.classList.toggle('hide', !show);
    });
  }
  chips.forEach(function (c) { c.addEventListener('click', function () { setFilter(c.dataset.filter); }); });
  var q = new URLSearchParams(location.search).get('cat');
  if (q && chips.length) setFilter(q);

  // Modèles, variantes et bouton d'achat
  var buy = document.getElementById('buy');
  var dataEl = document.getElementById('mdata');
  var models = []; try { models = JSON.parse(dataEl.textContent); } catch (e) {}
  var msel = document.getElementById('msel');
  var vbox = document.getElementById('vbox');
  var btn = document.getElementById('buybtn');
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
  // Calcul de la livraison, réutilisable (aujourd'hui le prix du produit, demain le sous-total du panier) :
  // (montant en €, code pays) → { zone, livraison, total (en €), tapis_autorise } ; null si pays inconnu
  function calculLivraison(montant, pays) {
    var z = pays ? zoneOf(pays) : null; if (!z) return null;
    var p = cents(montant), l = p >= cents(z.seuil) ? 0 : cents(z.tarif);
    var r = LIV.restrictions && LIV.restrictions.tapis;
    return { zone: z.id, livraison: l / 100, total: (p + l) / 100, tapis_autorise: !r || r.indexOf(z.id) >= 0 };
  }
  window.calculLivraison = calculLivraison;
  // Pour cette page : produit, livraison et total en centimes ; bloque = tapis vers une zone non livrée
  function quote(price) {
    var c = calculLivraison(price, paysSel ? paysSel.value : '');
    if (!c) return null;
    return { zone: c.zone, produit: cents(price), livraison: cents(c.livraison), total: cents(c.total), bloque: !!(buy && buy.dataset.cat === 'tapis' && !c.tapis_autorise) };
  }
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
    var m = cur(), price = amount();
    var sels = document.querySelectorAll('.vsel');
    var vals = Array.prototype.map.call(sels, function (s) { return s.value; });
    var key = msel ? m.name : vals[0];
    var link = links[key] || buy.dataset.link;
    if (link) { btn.href = link; btn.textContent = I.buy; return; }
    var opts = Array.prototype.map.call(sels, function (s) { return s.dataset.name + ' : ' + s.value; }).join(', ');
    var title = buy.dataset.title + (msel ? ' – ' + m.name : '');
    var subject = 'Commande : ' + title + (opts && !msel ? ' (' + opts + ')' : (opts ? ' (' + opts + ')' : ''));
    var mail = 'mailto:' + buy.dataset.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent('Bonjour,\n\nJ\'ai payé : ' + title + (opts ? '\n' + opts : '') + '\nQuantité : 1\nNom et adresse de livraison (Maroc ou France) : \nTéléphone : \n\nMerci.');
    buy.dataset.mail = mail; buy.dataset.title2 = title + (opts ? ' (' + opts + ')' : '');
    // Montant envoyé à PayPal : prix du produit + livraison de la zone du pays choisi (même compte PayPal qu'avant, seul le montant change)
    var q = quote(price);
    var recap = document.getElementById('recap'), nz = document.getElementById('nozone');
    if (recap) {
      recap.hidden = !q || q.bloque;
      if (q) { document.getElementById('rprod').textContent = fmt(q.produit); document.getElementById('rliv').textContent = q.livraison ? fmt(q.livraison) : I.free; document.getElementById('rtot').textContent = fmt(q.total); }
    }
    if (nz) { nz.hidden = !(q && q.bloque); nz.textContent = I.nozone || ''; }
    btn.classList.toggle('off', !!(q && q.bloque)); btn.setAttribute('aria-disabled', q && q.bloque ? 'true' : 'false');
    var c = q ? q.total : cents(price);
    btn.href = 'https://www.paypal.me/jdfaded/' + (c % 100 ? (c / 100).toFixed(2) : c / 100) + 'EUR'; btn.target = '_blank'; btn.rel = 'noopener'; btn.textContent = I.pay;
    btn.dataset.pp = btn.href;
  }
  if (paysSel) paysSel.addEventListener('change', update);
  // Message sous le bouton (sans fenêtre d'alerte)
  function note(html) {
    var p = document.getElementById('after') || document.createElement('p');
    p.id = 'after'; p.className = 'fine after'; p.innerHTML = html;
    btn.parentNode.insertBefore(p, btn.nextSibling);
  }
  if (buy) btn.addEventListener('click', function (e) {
    if (!btn.dataset.pp) return;           // lien Stripe : comportement normal
    e.preventDefault();
    var f = document.getElementById('addr');
    if (!f.reportValidity()) return;
    var d = {}; new FormData(f).forEach(function (v, k) { d[k] = v; });
    var price = amount(), q = quote(price);
    if (!q || q.bloque) return;            // pays obligatoire ; tapis hors zones livrées : pas de commande
    update();                              // lien PayPal recalculé avec le total du pays choisi
    var pay = btn.dataset.pp;
    var w = window.open('', '_blank');     // ouvert tout de suite pour ne pas être bloqué par le navigateur
    function go() { if (w) w.location = pay; else location.href = pay; }
    // Si l'enregistrement échoue : PayPal s'ouvre quand même, et un simple message (texte, sans lien ni messagerie) donne l'adresse de la boutique
    function secours() { note(esc(I.err) + ' ' + esc(buy.dataset.email)); }
    var sels = document.querySelectorAll('.vsel');
    var order = { nom: d.nom, email: d.email, tel: d.tel, adresse: d.adresse, cp: d.cp, ville: d.ville, pays: d.pays, site: d.site || '',
      produit: buy.dataset.title2, options: Array.prototype.map.call(sels, function (s) { return s.dataset.name + ' : ' + s.value; }).join(', '),
      montant: price, livraison: q.livraison / 100, total: q.total / 100, zone: q.zone, langue: I.lang || '', page: location.pathname };
    btn.textContent = I.sending;
    var fini = false;
    var minuteur = setTimeout(function () { if (!fini) { fini = true; btn.textContent = I.pay; go(); secours(); } }, 6000);
    fetch('/api/commande', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(order) })
      .then(function (r) { return r.json(); })
      .then(function (r) { if (fini) return; fini = true; clearTimeout(minuteur); btn.textContent = I.pay; go(); if (r && r.ok) note(esc(I.saved)); else secours(); })
      .catch(function () { if (fini) return; fini = true; clearTimeout(minuteur); btn.textContent = I.pay; go(); secours(); });
  });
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
})();
