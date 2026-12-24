/* Pagina principale. Si scorre e si entra nell'app: i riquadri cadono nel telefono, il telefono si avvicina,
   le schermate cambiano. Solo transform e opacity, un disegno per fotogramma e solo mentre si muove qualcosa. */
(function(){
  var root = document.documentElement;
  var $ = function(s, r){ return [].slice.call((r || document).querySelectorAll(s)); };
  if (!root.classList.contains('js')) return;

  // ——— blocchi che entrano
  var rv = $('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function(e){ io.observe(e); });
  } else rv.forEach(function(e){ e.classList.add('in'); });

  // ——— schermate dopo la prima: si scaricano quando la pagina è già pronta
  function scarica(i){ if (i.dataset.src) { i.src = i.dataset.src; i.removeAttribute('data-src'); } }
  function carica(){
    $('.ch img[data-src]').forEach(function(i){ scarica(i); if (i.decode) i.decode().catch(function(){}); });
  }
  if (document.readyState === 'complete') carica(); else addEventListener('load', carica);

  // ——— la prima schermata
  var pin = document.querySelector('.pin'), dentro = pin.querySelector('.pin-in'), scena = pin.querySelector('.scena'), barra = document.querySelector('.nav .bar'), rig = pin.querySelector('.rig'), intro = pin.querySelector('.intro'), azione = intro.querySelector('.azione'), vp = pin.querySelector('.vp');
  var bgs = $('.bgs b'), testi = pin.querySelector('.caps'), caps = $('.cap'), chs = $('.ch'), pcs = $('.pc');
  var tls = chs.map(function(c){ return c.firstElementChild; });
  var START = .13, B = [.32, .49, .66, .83], HW = .022;
  // dove stanno i riquadri all'inizio: x, y (in frazioni di schermo, dal centro) e inclinazione
  var DESK = [[.36,-.25,6],[.07,-.13,-10],[.11,-.29,8],[.38,.06,9],[.35,.34,-5],[.09,.33,7],[.38,.2,-8]];
  // sul telefono la y va da 0 (sotto i testi) a 1 (fondo dello schermo); x 2 = non si disegna
  var MOB  = [[-.34,.26,-8],[.35,.24,8],[2,0,0],[-.35,.74,-7],[2,0,0],[2,0,0],[.31,.72,6]];
  // il colore attorno alla pagina (barra dell'ora, molla in cima) segue il capitolo
  var TINTE = ['#2a5fdc', '#6a3fc4', '#c2570c', '#0f7a52', '#16245e'], CREMA = '#f4ecdc', tema = document.querySelector('meta[name="theme-color"]'), tinta;
  // VH: la parte di schermo che si vede sempre. LH: lo schermo intero, quando il telefono nasconde la barra dell'indirizzo
  var VW, VH, LH, SW, M, W, H, Z0, Z1, Y0, Y1, sotto, tlMax, tick = false, P = -1, last = 0;

  function clamp(x,a,b){ return x < a ? a : x > b ? b : x; }
  function sm(p,a,b){ var t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a,b,t){ return a + (b - a) * t; }
  function css(el, k, v){ var c = el.__c || (el.__c = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } }
  function fade(el, o){ var on = o > .001; css(el, 'visibility', on ? 'visible' : 'hidden'); if (on) css(el, 'opacity', o >= .999 ? '1' : o.toFixed(3)); return on; }
  // i testi si spengono solo alla vista: VoiceOver e TalkBack li leggono tutti, in qualunque punto della pagina
  function vedi(el, o){ css(el, 'opacity', o >= .999 ? '1' : o > .001 ? o.toFixed(3) : '0'); return o > .001; }
  function t3(x, y){ return 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; }

  function measure(){
    VW = root.clientWidth; VH = scena.clientHeight; LH = dentro.clientHeight;
    M = window.stretto.matches;                // la regola è nell'intestazione della pagina
    root.classList.toggle('pm', M);
    SW = M ? VW : Math.min(VW, 1440);          // sugli schermi larghissimi la scena resta raccolta
    W = rig.offsetWidth; H = W * 852 / 393;
    if (M) {
      // il telefono parte subito sotto i testi, qualunque sia la loro altezza
      sotto = intro.offsetTop + intro.offsetHeight + 22;
      Z0 = clamp((VH - sotto) * 1.22 / H, .44, .79);
      Y0 = sotto + H * Z0 / 2 - VH / 2;
      Z1 = Math.min(1.07, .86 * VW / W, VH * .8 / H);
      Y1 = Math.max(0, barra.getBoundingClientRect().bottom + 10 - (VH - H * Z1) / 2);   // mai sotto la barra in alto
    } else { Z0 = .64; Y0 = .03 * VH; Y1 = 33; Z1 = Math.min(1.02, (VH - 94) / H); }   // 94 = barra in alto e un po' d'aria
    pcs.forEach(function(el, j){ if ((M ? MOB : DESK)[j][0] <= 1) scarica(el.firstElementChild); });   // quelli che sul telefono non si vedono non si scaricano
    // quando il telefono nasconde la barra dell'indirizzo i testi scendono nello spazio in più, senza finirci sotto
    var giu = M ? Math.round(clamp((innerHeight - VH) * .7, 0, 60)) : 0;
    css(testi, 'transform', giu ? 'translateY(' + giu + 'px)' : 'none');
    var vh = vp.clientHeight;
    tlMax = tls.map(function(t){ return clamp(vp.clientWidth * t.getAttribute('height') / t.getAttribute('width') - vh, 0, vh * .55); });
  }

  function draw(p){
    var a = sm(p, .03, .16), c = sm(p, .15, .2), i;
    var tx = M ? 0 : .19 * SW, ty = lerp(Y0, Y1, a), s = lerp(Z0, Z1, a);
    css(rig, 'transform', t3(tx, ty) + ' rotateX(' + lerp(M ? 6 : 10, 0, a).toFixed(2) + 'deg) rotateY(' + (lerp(M ? -14 : -24, M ? 0 : -8, a) + c * (M ? 2 : 4) * Math.sin(p * 26)).toFixed(2) + 'deg) rotateZ(' + lerp(M ? 2 : 4, 0, a).toFixed(2) + 'deg) scale(' + s.toFixed(4) + ')');
    var bocca = ty - H * s * .36;
    pcs.forEach(function(el, j){
      var sp = (M ? MOB : DESK)[j], t = clamp((p - .008 - .008 * j) / .085, 0, 1);
      if (!fade(el, sp[0] > 1 ? 0 : t < .75 ? 1 : (1 - t) * 4)) return;
      var e = t * t * (1.6 - .6 * t), y = M ? sotto + sp[1] * (VH - sotto) - VH / 2 : (sp[1] + .02) * VH;
      css(el, 'transform', t3(lerp(sp[0] * SW, tx, e), lerp(y, bocca, e)) + ' rotate(' + lerp(sp[2], 0, e).toFixed(2) + 'deg) scale(' + lerp(1, .3, e).toFixed(3) + ')');
    });
    var io = 1 - sm(p, .02, .09);
    css(azione, 'visibility', io > .001 ? 'visible' : 'hidden');
    if (vedi(intro, io)) css(intro, 'transform', (M ? '' : 'translateY(-50%) ') + t3(0, (io - 1) * 24));
    for (i = 0; i < 5; i++) {
      var su = i ? sm(p, B[i-1] - HW, B[i-1] + HW) : 1, giu = i < 4 ? sm(p, B[i] - HW, B[i] + HW) : 0;
      // la schermata nuova entra da destra come nell'app; la vecchia si spegne solo quando è coperta
      var o = giu >= 1 ? 0 : su; fade(bgs[i], o);
      if (fade(chs[i], o > 0 ? 1 : 0)) {
        if (i) css(chs[i], 'transform', 'translate3d(' + ((1 - su) * 100).toFixed(2) + '%,0,0)');
        var l0 = i ? B[i-1] : START + .03, l1 = i < 4 ? B[i] : 1;
        css(tls[i], 'transform', t3(0, -sm(p, l0, l1) * tlMax[i]));
      }
      // il testo vecchio esce prima che entri il nuovo: mai due scritte una sull'altra
      var w = (i ? sm(p, B[i-1], B[i-1] + HW) : sm(p, START - .02, START + .02)) * (i < 4 ? 1 - sm(p, B[i] - HW, B[i]) : 1);
      if (vedi(caps[i], w)) css(caps[i], 'transform', (M ? '' : 'translateY(-50%) ') + t3(0, (1 - w) * (i < 4 && p > B[i] - HW ? -18 : 18)));
    }
  }

  function colora(i){
    if (i === tinta) return;
    tinta = i; var c = i < 0 ? CREMA : TINTE[i];
    root.style.backgroundColor = c; if (tema) tema.content = c;
    if (i >= 0) dentro.style.backgroundColor = c;
  }

  // L'animazione insegue lo scorrimento con un filo di inerzia: gli scatti della rotella diventano un movimento continuo.
  var TAU = matchMedia('(pointer:fine)').matches ? 110 : 45;
  function loop(now){
    tick = false;
    var r = pin.getBoundingClientRect(), span = r.height - LH, T = clamp(-r.top / span, 0, 1);
    var dt = last ? Math.min(64, now - last) : 16;
    if (P < 0 || r.bottom < 0 || Math.abs(T - P) * span < .4) P = T; else P += (T - P) * (1 - Math.exp(-dt / TAU));
    draw(P); colora(r.bottom < 60 ? -1 : B.filter(function(b){ return P > b; }).length);
    if (P !== T) { last = now; req(); } else last = 0;
  }
  function req(){ if (!tick) { tick = true; requestAnimationFrame(loop); } }
  measure(); loop(0);
  // le parole si vedono subito; telefono e riquadri entrano quando le loro immagini sono pronte, o comunque dopo poco
  function entra(){ root.classList.add('via'); }
  Promise.all($('.ch:first-child img,.nv,.pc img[src]').map(function(i){ return i.decode ? i.decode().catch(function(){}) : 0; })).then(entra);
  setTimeout(entra, 1200);
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', function(){
    var w = VW, h = VH, l = LH; measure();
    if (w !== VW || h !== VH || l !== LH) P = -1;      // la barra dell'indirizzo che va e viene non fa saltare l'animazione
    req();
  });
  addEventListener('load', function(){ measure(); req(); });
})();
