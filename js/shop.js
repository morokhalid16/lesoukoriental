(function () {
  // Filtre par catégorie (accueil)
  var chips = document.querySelectorAll('.chip');
  var cards = document.querySelectorAll('.shop .pcard');
  function setFilter(f) {
    chips.forEach(function (c) { c.classList.toggle('on', c.dataset.filter === f); });
    cards.forEach(function (c) { c.classList.toggle('hide', f !== 'all' && c.dataset.cat !== f); });
  }
  chips.forEach(function (c) { c.addEventListener('click', function () { setFilter(c.dataset.filter); }); });
  var q = new URLSearchParams(location.search).get('cat');
  if (q && chips.length) setFilter(q);

  // Galerie produit
  var main = document.getElementById('gmain');
  document.querySelectorAll('.gthumbs button').forEach(function (b) {
    b.addEventListener('click', function () {
      main.src = b.dataset.src;
      document.querySelectorAll('.gthumbs button').forEach(function (x) { x.classList.toggle('on', x === b); });
    });
  });

  // Bouton d'achat : lien Stripe si disponible, sinon commande par e-mail
  var buy = document.getElementById('buy');
  if (!buy) return;
  var btn = document.getElementById('buybtn');
  var links = {}; try { links = JSON.parse(buy.dataset.links || '{}'); } catch (e) {}
  var sels = document.querySelectorAll('.vsel');
  function update() {
    var vals = Array.prototype.map.call(sels, function (s) { return s.value; });
    var link = links[vals[0]] || buy.dataset.link;
    if (link) { btn.href = link; btn.textContent = 'Acheter'; return; }
    var opts = Array.prototype.map.call(sels, function (s) { return s.dataset.name + ' : ' + s.value; }).join(', ');
    var subject = 'Commande : ' + buy.dataset.title + (opts ? ' (' + opts + ')' : '');
    var mail = 'mailto:' + buy.dataset.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent('Bonjour,\n\nJ\'ai payé : ' + buy.dataset.title + (opts ? '\n' + opts : '') + '\nQuantité : 1\nNom et adresse de livraison (Maroc ou France) : \nTéléphone : \n\nMerci.');
    var mb = document.getElementById('mailbtn'); if (mb) mb.href = mail;
    var price = buy.dataset.price;
    if (price) { btn.href = 'https://www.paypal.me/jdfaded/' + price + 'EUR'; btn.target = '_blank'; btn.rel = 'noopener'; btn.textContent = 'Payer avec PayPal'; }
    else { btn.href = mail; btn.textContent = 'Commander par e-mail'; }
  }
  sels.forEach(function (s) { s.addEventListener('change', update); });
  update();
})();
