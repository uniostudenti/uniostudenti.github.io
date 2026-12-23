/* Movimento della home: ingressi, parallasse 3D, inclinazione col mouse. Si spegne con "riduci movimento". */
(function(){
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rv = [].slice.call(document.querySelectorAll('.rv,.line'));
  if (reduce || !('IntersectionObserver' in window)) { rv.forEach(function(e){ e.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: .12, rootMargin: '0px 0px -5% 0px' });
  rv.forEach(function(e){ io.observe(e); });

  // progresso di scorrimento -1..1 per ogni elemento [data-par], solo se visibile
  var els = [].slice.call(document.querySelectorAll('[data-par]')), vis = [];
  var po = new IntersectionObserver(function(es){
    es.forEach(function(e){ var i = vis.indexOf(e.target); if (e.isIntersecting) { if (i < 0) vis.push(e.target); } else if (i >= 0) vis.splice(i, 1); });
    upd();
  }, { rootMargin: '25% 0px' });
  els.forEach(function(e){ po.observe(e); });
  var tick = false;
  function upd(){
    tick = false; if (!vis.length) return; var h = window.innerHeight;
    // prima leggo tutte le posizioni, poi scrivo
    vis.map(function(e){ var r = e.getBoundingClientRect(); return ((r.top + r.height / 2) - h / 2) / (h / 2 + r.height / 2); })
      .forEach(function(p, i){ vis[i].style.setProperty('--p', Math.max(-1, Math.min(1, p)).toFixed(3)); });
  }
  addEventListener('scroll', function(){ if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
  addEventListener('resize', upd);

  // inclinazione col mouse nell'eroe (solo dove c'è un mouse)
  var hero = document.querySelector('.hero2');
  if (hero && matchMedia('(pointer:fine)').matches) {
    hero.addEventListener('pointermove', function(e){
      var r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3));
      hero.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3));
    });
  }
})();
