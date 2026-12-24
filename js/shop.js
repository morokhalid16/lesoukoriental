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
  function update() {
    showPrice();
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
    btn.href = 'https://www.paypal.me/jdfaded/' + price + 'EUR'; btn.target = '_blank'; btn.rel = 'noopener'; btn.textContent = I.pay;
    btn.dataset.pp = btn.href;
  }
  var KEY = '';  // clé Web3Forms (voir README)
  if (buy) btn.addEventListener('click', function (e) {
    if (!btn.dataset.pp) return;           // lien Stripe : comportement normal
    e.preventDefault();
    var f = document.getElementById('addr');
    if (!f.reportValidity()) return;
    var d = {}; new FormData(f).forEach(function (v, k) { d[k] = v; });
    var pay = btn.dataset.pp;
    var txt = 'Produit : ' + buy.dataset.title2 + '\nPrix : ' + amount() + ' €\n\nNom : ' + d.nom + '\nE-mail : ' + d.email + '\nTéléphone : ' + d.tel + '\nAdresse : ' + d.adresse + ', ' + d.cp + ' ' + d.ville + ', ' + d.pays;
    var w = window.open('', '_blank');
    function go() { if (w) w.location = pay; else location.href = pay; }
    if (!KEY) { go(); location.href = 'mailto:' + buy.dataset.email + '?subject=' + encodeURIComponent('Commande : ' + buy.dataset.title2) + '&body=' + encodeURIComponent(txt); return; }
    btn.textContent = I.sending;
    fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: KEY, subject: 'Nouvelle commande : ' + buy.dataset.title2, from_name: 'Le Souk Oriental', replyto: d.email, message: txt }) })
      .then(function (r) { return r.json(); })
      .then(function (r) { btn.textContent = I.pay; if (r.success) go(); else { if (w) w.close(); alert(I.err + ' ' + buy.dataset.email); } })
      .catch(function () { btn.textContent = I.pay; if (w) w.close(); alert(I.err + ' ' + buy.dataset.email); });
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
