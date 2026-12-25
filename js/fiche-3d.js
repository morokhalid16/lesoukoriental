/* Fiches produits « style 3D » (refonte, partie 2). Ne change rien au panier ni au paiement :
   - les listes déroulantes de js/shop.js restent la source des choix ; les pastilles ne font que les piloter ;
   - la photo détourée (si elle existe) remplace la 1re photo du modèle, sur tablette et ordinateur (CSS) ;
   - compteur « 01 / 04 » des photos ; entrée en douceur au défilement (rien si « réduire les animations »). */
(function () {
  var main = document.querySelector('.p3d');
  if (!main) return;
  var gallery = main.querySelector('.gallery');
  var stage = main.querySelector('.gmain');
  var gmain = document.getElementById('gmain');
  var gcut = document.getElementById('gcut');
  var gcuta = document.getElementById('gcuta');
  var msel = document.getElementById('msel');
  var vbox = document.getElementById('vbox');
  var models = []; try { models = JSON.parse(document.getElementById('mdata').textContent); } catch (e) {}
  var cuts = {}; try { cuts = JSON.parse(gallery.dataset.cuts || '{}'); } catch (e) {}
  function cur() { return models[msel ? +msel.value : 0] || models[0] || {}; }
  function n2(n) { return (n < 10 ? '0' : '') + n; }

  // ---- Pastilles : un bouton par valeur ; la valeur choisie est en foncé. Le clic change la liste d'origine (événement « change »).
  function pills(sel) {
    if (!sel || sel.dataset.pills) return;
    sel.dataset.pills = '1';
    var box = document.createElement('div');
    box.className = 'pills';
    box.setAttribute('role', 'group');
    var lab = sel.closest('label');
    if (lab) box.setAttribute('aria-label', (lab.firstChild && lab.firstChild.textContent || '').trim());
    Array.prototype.forEach.call(sel.options, function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill';
      b.textContent = o.textContent;
      b.dataset.val = o.value;
      b.addEventListener('click', function () {
        if (sel.value === o.value) return;
        sel.value = o.value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        sync();
      });
      box.appendChild(b);
    });
    function sync() {
      Array.prototype.forEach.call(box.children, function (b) {
        var on = b.dataset.val === sel.value;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    sel.addEventListener('change', sync);
    sel.classList.add('vsel-pills');
    sel.setAttribute('tabindex', '-1');
    sel.setAttribute('aria-hidden', 'true');
    // Les pastilles se placent juste après l'étiquette (et non dedans) : le nom n'est lu qu'une fois par les lecteurs d'écran
    if (lab) { lab.classList.add('has-pills'); lab.parentNode.insertBefore(box, lab.nextSibling); }
    else sel.parentNode.insertBefore(box, sel.nextSibling);
    sync();
  }
  function allPills() {
    if (msel) pills(msel);
    if (vbox) Array.prototype.forEach.call(vbox.querySelectorAll('.vsel'), pills);
  }
  allPills();
  // js/shop.js reconstruit les listes quand on change de modèle : on recrée les pastilles
  if (vbox && window.MutationObserver) new MutationObserver(allPills).observe(vbox, { childList: true });

  // ---- Photo détourée « flottante » : visible quand la photo affichée est la 1re du modèle
  function stageMode() {
    var m = cur(), c = cuts[m.from];
    var first = m.big && m.big[0] && gmain && gmain.getAttribute('src') === m.big[0];
    if (c && typeof c === 'string') c = { p: c, a: '' };
    if (gcut) {
      // AVIF léger d'abord (balise <source>), PNG en secours pour les anciens navigateurs
      if (c && gcuta && gcuta.getAttribute('srcset') !== c.a) gcuta.setAttribute('srcset', c.a);
      if (c && gcut.getAttribute('src') !== c.p) gcut.setAttribute('src', c.p);
      gcut.hidden = !c;
    }
    stage.classList.toggle('cut', !!(c && first));
  }

  // ---- Compteur « 01 / 04 » : suit la miniature active
  var gcurEl = document.getElementById('gcur'), gtotEl = document.getElementById('gtot');
  function counter() {
    var th = main.querySelectorAll('.gthumbs button');
    if (!gcurEl || !th.length) return;
    var k = 0;
    Array.prototype.forEach.call(th, function (b, i) { if (b.classList.contains('on')) k = i; });
    gcurEl.textContent = n2(k + 1);
    gtotEl.textContent = n2(th.length);
    gcurEl.parentNode.style.display = th.length > 1 ? '' : 'none';
  }
  function refresh() { stageMode(); counter(); }
  if (window.MutationObserver) {
    if (gmain) new MutationObserver(refresh).observe(gmain, { attributes: true, attributeFilter: ['src'] });
    var gt = main.querySelector('.gthumbs');
    if (gt) new MutationObserver(counter).observe(gt, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  }
  refresh();

  // ---- Entrée en douceur au défilement (sauf « réduire les animations ») ; tout reste visible sans JavaScript
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calme || !('IntersectionObserver' in window)) return;
  var els = main.querySelectorAll('.pdetail > *, .pspecs, .pfaq, .reviews, .more');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  var vh = window.innerHeight || 800;
  // Ce qui est déjà à l'écran à l'arrivée (nom, prix, choix) s'affiche tout de suite, bien foncé : seul le bas de page entre en douceur
  els = Array.prototype.filter.call(els, function (el) { return el.getBoundingClientRect().top > vh; });
  els.forEach(function (el, i) {
    el.classList.add('rv');
    el.style.transitionDelay = Math.min(i, 6) * 40 + 'ms';
    io.observe(el);
  });
  // Filet de sécurité : tout apparaît au bout de 3 s quoi qu'il arrive
  setTimeout(function () { els.forEach(function (el) { el.classList.add('in'); }); }, 3000);
})();
