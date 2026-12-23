/* Movimento premium del sito (vedi movimento.css). Tutto con transform/opacity, un solo requestAnimationFrame per scorrimento. */
(function(){
  var root = document.documentElement;
  if (root.classList.contains('rm') || !root.classList.contains('js')) return;
  root.classList.add('mv-on');
  var fine = matchMedia('(pointer:fine)').matches;
  var $$ = function(s, r){ return [].slice.call((r || document).querySelectorAll(s)); };
  function clamp(x,a,b){ return x < a ? a : x > b ? b : x; }

  // —— barra di avanzamento
  var bar = document.createElement('div'); bar.className = 'mv-bar'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);

  // —— titoli a parole
  function splitWords(h){
    var n = 0, label = h.textContent.replace(/\s+/g, ' ').trim();
    h.setAttribute('aria-label', label); h.classList.add('mv-h');
    (function walk(node){
      [].slice.call(node.childNodes).forEach(function(c){
        if (c.nodeType === 3) {
          var parts = c.nodeValue.split(/(\s+)/), f = document.createDocumentFragment();
          parts.forEach(function(w){
            if (!w) return;
            if (/^\s+$/.test(w)) { f.appendChild(document.createTextNode(' ')); return; }
            var o = document.createElement('span'), i = document.createElement('span');
            o.className = 'mv-w'; o.setAttribute('aria-hidden', 'true'); i.style.setProperty('--i', n++); i.textContent = w; o.appendChild(i); f.appendChild(o);
          });
          c.parentNode.replaceChild(f, c);
        } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
      });
    })(h);
  }
  $$('.more2 h2.big, .trust2 h2.big, .faq2 h2.big, .cta2 h2.big').forEach(function(h){ h.classList.remove('rv'); splitWords(h); });

  // —— elementi che entrano
  $$('.more2 .sub, .trust2 .sub').forEach(function(e){ e.classList.remove('rv'); e.classList.add('mv-t'); e.style.setProperty('--i', 4); });
  $$('.more2 .pills span').forEach(function(e, i){ e.classList.add('mv-p'); e.style.setProperty('--i', i); });
  $$('.more2 .pills, .more2 .eb').forEach(function(e){ e.classList.remove('rv'); });
  $$('.trust2 .trust>div').forEach(function(e, i){ e.classList.remove('rv'); e.classList.add('mv-t'); e.style.setProperty('--i', i * 1.6 + 2); });
  $$('.faq2 details').forEach(function(e, i){ e.classList.add('mv-f'); e.style.setProperty('--i', i); });
  $$('.cta2 .sub, .cta2 .stores, .cta2 .social').forEach(function(e, i){ e.classList.remove('rv'); e.classList.add('mv-t'); e.style.setProperty('--i', 5 + i); });
  var seen = $$('.mv-h,.mv-t,.mv-p,.mv-f');
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('mv-in'); io.unobserve(e.target); } });
  }, { threshold: .15, rootMargin: '0px 0px -6% 0px' });
  seen.forEach(function(e){ io.observe(e); });
  // pills: il contenitore fa entrare tutte insieme, con ritardo a cascata
  var pills = document.querySelector('.more2 .pills');
  if (pills) { var po = new IntersectionObserver(function(es){ if (es[0].isIntersecting) { $$('.mv-p', pills).forEach(function(p){ p.classList.add('mv-in'); }); po.disconnect(); } }, { threshold: .1 }); po.observe(pills); }

  // —— pezzi fluttuanti nella chiusura
  var cta = document.querySelector('.cta2'), fls = [];
  if (cta) {
    [['a','libretto',621],['b','spese',621],['c','solo',187],['d','mensa',557]].forEach(function(d){
      var w = document.createElement('div'); w.className = 'mv-fl ' + d[0]; w.setAttribute('aria-hidden', 'true');
      w.innerHTML = '<img src="img/pezzo-' + d[1] + '.webp" alt="" width="800" height="' + d[2] + '" loading="lazy" decoding="async">';
      cta.insertBefore(w, cta.firstChild); fls.push({ el: w, k: d[0] === 'a' ? -80 : d[0] === 'b' ? -130 : d[0] === 'c' ? -180 : -60, r: d[0] === 'a' ? -9 : d[0] === 'b' ? 8 : d[0] === 'c' ? 7 : -7 });
    });
  }

  // —— alone che segue il mouse nel telefono 3D
  var pin = document.querySelector('.pin-in'), orb = null;
  if (pin && fine) { orb = document.createElement('div'); orb.className = 'mv-orb'; orb.setAttribute('aria-hidden', 'true'); var gws = pin.querySelector('.gws'); pin.insertBefore(orb, gws ? gws.nextSibling : pin.firstChild); }

  // —— stato condiviso: puntatore e velocità (letti da zoom.js)
  var mv = window.__mv = { x: 0, y: 0, v: 0 }, tx = 0, ty = 0;
  var lastY = scrollY, vel = 0, running = false, bands = document.querySelector('.bandwrap'), anims = null, tilt = null;
  var VH = innerHeight, bandOn = false, maxY = 1, bandNear = false, ctaNear = false;
  // misure lette solo quando la pagina cambia altezza, non a ogni fotogramma
  function size(){ VH = innerHeight; maxY = Math.max(1, root.scrollHeight - VH); }
  size(); addEventListener('resize', size); addEventListener('load', size);
  if (window.ResizeObserver) new ResizeObserver(size).observe(document.body);
  var no = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.target === bands) bandNear = e.isIntersecting; else ctaNear = e.isIntersecting; }); kick(); }, { rootMargin: '100px 0px' });
  if (bands) no.observe(bands); if (cta) no.observe(cta);
  if (fine) addEventListener('pointermove', function(e){ tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; kick(); }, { passive: true });
  addEventListener('scroll', kick, { passive: true });
  function kick(){ if (!running) { running = true; requestAnimationFrame(loop); } }

  function loop(){
    var y = scrollY, dv = y - lastY, c = ctaNear ? cta.getBoundingClientRect() : null; lastY = y;
    vel += (clamp(dv / 60, -1, 1) - vel) * .12;
    mv.x += (tx - mv.x) * .08; mv.y += (ty - mv.y) * .08; mv.v = vel;
    bar.style.transform = 'scaleX(' + clamp(y / maxY, 0, 1).toFixed(4) + ')';
    if (window.__unioReq) window.__unioReq();
    if (orb) orb.style.transform = 'translate3d(' + (mv.x * 140).toFixed(1) + 'px,' + (mv.y * 100).toFixed(1) + 'px,0)';
    // fasce
    if (bands) {
      if (bandNear) {
        bands.style.setProperty('--sk', vel.toFixed(3)); bandOn = true;
        if (!anims) anims = $$('.band .tr', bands).map(function(t){ return t.getAnimations()[0]; }).filter(Boolean);
        var rate = 1 + Math.abs(vel) * 5;
        anims.forEach(function(a){ a.updatePlaybackRate(rate); });
      } else if (bandOn) { bandOn = false; bands.style.setProperty('--sk', 0); if (anims) anims.forEach(function(a){ a.updatePlaybackRate(1); }); }
    }
    // chiusura
    if (cta) {
      if (ctaNear) {
        var p = clamp(((c.top + c.height / 2) - VH / 2) / (VH / 2 + c.height / 2), -1, 1);
        fls.forEach(function(f){ f.el.style.transform = 'translate3d(0,' + (p * f.k).toFixed(1) + 'px,0) rotate(' + (f.r + p * 6).toFixed(1) + 'deg)'; });
        var ic = cta.querySelector('.ic'); if (ic) { ic.style.setProperty('--ix', (-mv.y * 22).toFixed(1) + 'deg'); ic.style.setProperty('--iy', (mv.x * 30).toFixed(1) + 'deg'); }
      }
    }
    var moving = Math.abs(vel) > .004 || Math.abs(tx - mv.x) > .0015 || Math.abs(ty - mv.y) > .0015;
    if (moving) requestAnimationFrame(loop);
    else { running = false; mv.v = 0; if (window.__unioReq) window.__unioReq(); }
  }
  kick();

  // —— carte che si inclinano e store "magnetici" (solo con il mouse)
  if (fine) {
    $$('.trust2 .trust>div').forEach(function(c){
      c.addEventListener('pointermove', function(e){
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.classList.add('tilting');
        c.style.setProperty('--rx', ((.5 - y) * 12).toFixed(2) + 'deg'); c.style.setProperty('--ry', ((x - .5) * 14).toFixed(2) + 'deg');
        c.style.setProperty('--gx', (x * r.width).toFixed(0) + 'px'); c.style.setProperty('--gy', (y * r.height).toFixed(0) + 'px');
      });
      c.addEventListener('pointerleave', function(){ c.classList.remove('tilting'); c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    });
    $$('.cta2 .store, .nav2 .pill').forEach(function(b){
      b.addEventListener('pointermove', function(e){
        var r = b.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / r.width, y = (e.clientY - r.top - r.height / 2) / r.height;
        b.style.transition = 'transform .12s linear'; b.style.transform = 'translate3d(' + (x * 12).toFixed(1) + 'px,' + (y * 9).toFixed(1) + 'px,0)';
      });
      b.addEventListener('pointerleave', function(){ b.style.transition = 'transform .5s cubic-bezier(.3,1.5,.5,1)'; b.style.transform = ''; });
    });
  }
})();
