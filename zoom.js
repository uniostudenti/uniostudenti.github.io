/* Variante 3D della home: scorrendo, i pezzi dell'app cadono nel telefono, che si accende e ci porta dentro l'app.
   Dentro il telefono le pagine scorrono davvero e le funzioni compaiono una a una. */
(function(){
  var root = document.documentElement;
  if (root.classList.contains('rm') || !root.classList.contains('js')) return;
  var pin = document.querySelector('.pin'); if (!pin) return;
  var inn = pin.querySelector('.pin-in'), rig = pin.querySelector('.rig'), glow = pin.querySelector('.glow'), dim = pin.querySelector('.dim'), gl = pin.querySelector('.gl'), floor = pin.querySelector('.floor'), vp = pin.querySelector('.vp');
  var $ = function(s){ return [].slice.call(pin.querySelectorAll(s)); };
  var bgs = $('.bgs b'), gws = $('.gw'), caps = $('.cap'), dots = $('.dots i'), chs = $('.ch'), pcs = $('.pc'), st = $('.steam i'), fcs = $('.fc');
  var intro = pin.querySelector('.intro'), hint = pin.querySelector('.hint'), bgbox = pin.querySelector('.bgs'), dotbox = pin.querySelector('.dots');
  var B = [.44,.575,.71,.845], HW = .022, START = .27, END = .93;
  var DESK = [[.36,-.25,6],[.07,-.13,-10],[.10,-.255,10],[.38,.06,9],[.36,.34,-5],[.085,.335,7],[.38,.19,-8]];
  var MOB  = [[-.29,-.01,-8],[.33,.12,9],[.30,.29,7],[-.33,.255,-8],[.27,-.03,5],[-.25,.355,-5],[-.31,.145,6]];
  var VW, VH, M, W, Z, zs, tick = false, k, introOff = null, dotOn = null, chOn = null, tlMax = [], gwW = [];
  var tls = chs.map(function(c){ return c.firstElementChild; }), tlR = chs.map(function(c){ return parseFloat(c.getAttribute('data-h')) / 393; });
  var fcBy = [[],[],[],[],[]];
  fcs.forEach(function(e){ var a = fcBy[+e.getAttribute('data-c')]; a.push({ el: e, n: a.length, R: e.getAttribute('data-s') === 'R', y: +e.getAttribute('data-y'), w: 0, h: 0 }); });
  var shine = document.createElement('i'); gl.appendChild(shine);
  function clamp(x,a,b){ return x < a ? a : x > b ? b : x; }
  function sm(p,a,b){ var t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a,b,t){ return a + (b - a) * t; }
  function step(b,p){ return sm(p, b - HW, b + HW); }
  function measure(){
    VW = innerWidth; VH = innerHeight;
    M = (VW <= 900 && !(VH < 520 && VW > VH)) || VH > VW * 1.1;
    root.classList.toggle('pm', M);
    W = rig.offsetWidth || 260;
    Z = Math.min(1.5, (M ? .9 : 1.04) * VW / W);
    Z = Math.min(Z, (VH * (M ? .8 : .92)) / (W / .4613));
    zs = M ? (VH < 700 ? .5 : .62) : .86;
    // misure lette una volta sola, non a ogni fotogramma
    fcBy.forEach(function(a){ a.forEach(function(c){ c.w = c.el.offsetWidth; c.h = c.el.offsetHeight; if (VW < 1180) fade(c.el, 0); }); });
    gwW = gws.map(function(g){ return g.offsetWidth; });
    var vw = vp.clientWidth, vh = vp.clientHeight;
    tlMax = tlR.map(function(r){ return Math.max(0, vw * r - vh); });
  }
  function pose(p){
    var a = sm(p, .10, .30), c = sm(p, .28, .34), pop = 0, i;
    for (i = 0; i < 4; i++) pop = Math.max(pop, 1 - Math.abs(p - B[i]) / HW);
    pop = Math.max(0, pop);
    var tx = M ? 0 : .19 * VW;
    var ty = M ? lerp(.19 * VH, 0, a) : lerp(.02 * VH, .035 * VH, a);
    var s = lerp(zs, Z, a) * (1 + .02 * pop * c);
    var mv = window.__mv || { x: 0, y: 0, v: 0 };
    var rx = lerp(M ? 8 : 10, 0, a) + c * 2.2 * Math.cos(p * 33) - mv.y * 4 - mv.v * 3;
    var ry = lerp(M ? -18 : -24, M ? 0 : -9, a) + c * (M ? 3 : 5) * Math.sin(p * 40) + mv.x * 8;
    var rz = lerp(M ? 3 : 4, 0, a);
    var e = sm(p, .94, 1);
    s *= 1 - .4 * e; ty -= .05 * VH * e; rx += 14 * e;
    return { tx: tx, ty: ty, s: s, rx: rx, ry: ry, rz: rz, op: 1 - sm(p, .955, 1) };
  }
  // Scrive uno stile solo se è cambiato: il browser non ricalcola nulla per i pezzi fermi.
  function css(el, k, v){ var c = el.__c || (el.__c = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } }
  // Opacità: quello che non si vede viene spento del tutto, così la scheda grafica non lo disegna.
  function fade(el, o){ var on = o > .001; css(el, 'visibility', on ? '' : 'hidden'); if (on) css(el, 'opacity', o >= 1 ? '1' : o.toFixed(3)); return on; }
  function t3(x, y){ return 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; }
  function draw(p){
    var i, w, ph = pose(p);
    css(rig, 'transform', 'translate3d(' + ph.tx.toFixed(1) + 'px,' + ph.ty.toFixed(1) + 'px,0) rotateX(' + ph.rx.toFixed(2) + 'deg) rotateY(' + ph.ry.toFixed(2) + 'deg) rotateZ(' + ph.rz.toFixed(2) + 'deg) scale(' + ph.s.toFixed(4) + ')');
    css(rig, 'opacity', ph.op.toFixed(3));
    var H0 = W / .4613, H = H0 * ph.s, top = ph.ty - H / 2;
    // luce che scorre sul vetro (rientra solo quando è fuori dal telefono) e ombra a terra
    var lx = 50 + ph.ry * 3.2 + Math.sin(p * 18) * 14 + p * 140;
    lx = ((lx + 45) % 190 + 190) % 190 - 45;
    css(shine, 'transform', 'translate3d(' + (lx / 100 * W).toFixed(1) + 'px,0,0) rotate(22deg)');
    if (fade(floor, sm(p, .0, .1) * (1 - sm(p, .12, .3)))) css(floor, 'transform', t3(ph.tx, ph.ty + H * .5 + 14) + ' scaleX(' + (W * ph.s / 300).toFixed(2) + ')');
    // pezzi che cadono
    var pulse = 0, set = M ? MOB : DESK;
    pcs.forEach(function(el, j){
      var a = .01 + .022 * j, t = clamp((p - a) / .09, 0, 1), sp = set[j];
      if (!fade(el, t < .78 ? 1 : (1 - t) / .22)) return;
      var sx = sp[0] * VW, sy = sp[1] * VH + (M ? .1 * VH : 0);
      var te = t * t * (1.6 - .6 * t);
      var tx = lerp(sx, ph.tx, te) + Math.sin(t * 7 + j) * VW * .012 * (1 - t);
      css(el, 'transform', t3(tx, lerp(sy, top + H * .12, te)) + ' rotate(' + lerp(sp[2], 0, te).toFixed(2) + 'deg) scale(' + lerp(1, .3, te).toFixed(3) + ')');
      if (t > .7) pulse = Math.max(pulse, Math.sin((t - .7) / .3 * Math.PI));
    });
    fade(dim, .22 * (1 - sm(p, .02, .22)));
    if (fade(glow, Math.min(1, pulse * .9) * (1 - sm(p, .2, .3)))) css(glow, 'transform', t3(ph.tx, ph.ty - H * .3) + ' scale(' + (.6 + pulse * .5).toFixed(2) + ')');
    // intro
    var io = 1 - sm(p, .03, .12), off = io < .6;
    if (off !== introOff) { introOff = off; intro.classList.toggle('off', off); }
    if (fade(intro, io * io)) css(intro, 'transform', (M ? '' : 'translateY(-50%) ') + t3(0, -(1 - io) * 24));
    fade(hint, 1 - sm(p, 0, .03));
    // capitoli
    var ch = 0;
    for (k = 0; k < 4; k++) if (p >= B[k]) ch = k + 1;
    var fadeOut = 1 - sm(p, END - .005, END + .03), dot = p >= START && p < .95 ? ch : -1;
    if (dot !== dotOn) { dotOn = dot; dots.forEach(function(d, n){ d.classList.toggle('on', n === dot); }); }
    for (i = 0; i < 5; i++) {
      var hi = i === 0 ? sm(p, START, START + .05) : step(B[i - 1], p);
      var lo = i < 4 ? step(B[i], p) : 0;
      w = Math.max(0, hi - lo);
      var wc = w * fadeOut;
      var dirn = (i > 0 && p < B[i - 1] + HW) ? 24 : -24;
      if (fade(caps[i], wc)) css(caps[i], 'transform', (M ? '' : 'translateY(-50%) ') + t3(0, (1 - w) * dirn));
      if (fade(gws[i + 1], wc * .1)) css(gws[i + 1], 'transform', t3((.5 - (p - START) / (END - START)) * VW * .5 - gwW[i + 1] / 2, 0));
      // schermate (cumulative) e sfondi: si accende poco prima (così è già pronta) e si spegne quando la successiva la copre
      var cum = i === 0 ? 1 : step(B[i - 1], p), el = chs[i];
      var o = lo >= 1 ? 0 : Math.max(cum, i > 0 && p > B[i - 1] - HW - .05 ? .002 : 0);
      if (fade(bgs[i], o), fade(el, o)) {
        if (i) css(el, 'transform', 'scale(' + (1 + .05 * (1 - cum)).toFixed(4) + ')');
        // la pagina scorre dentro il telefono
        var l0 = i === 0 ? START + .04 : B[i - 1] + HW * .6, l1 = i < 4 ? B[i] - HW * .6 : END - .01;
        var f = clamp((p - l0) / (l1 - l0), 0, 1); f = f * f * (3 - 2 * f) * .35 + f * .65;
        css(tls[i], 'transform', 'translate3d(0,' + (-f * tlMax[i]).toFixed(2) + 'px,0)');
      }
      // funzioni che compaiono
      if (VW < 1180) continue;
      fcBy[i].forEach(function(c){
        var th = .05 + c.n * .3, fo = sm(f || 0, th, th + .1) * wc;
        if (!fade(c.el, fo)) return;
        var cx = VW / 2 + ph.tx, pw = W * ph.s;
        var x = c.R ? cx + pw / 2 - 26 : cx - pw / 2 - c.w + 26;
        css(c.el, 'transform', t3(x + (1 - fo) * 22 * (c.R ? 1 : -1), VH / 2 + ph.ty + c.y * H - c.h / 2) + ' scale(' + (.9 + .1 * fo).toFixed(3) + ')');
      });
    }
    if (fade(gws[0], (1 - sm(p, .18, .28)) * .1)) css(gws[0], 'transform', t3(-gwW[0] / 2 + (M ? 0 : -.14 * VW) - p * VW * .3, 0));
    fade(bgbox, 1 - sm(p, .93, 1));
    if (ch !== chOn) { chOn = ch; inn.setAttribute('data-ch', ch); }
    // vapore
    st.forEach(function(el, j){
      var q = clamp((p - .9 - j * .004) / .09, 0, 1);
      if (fade(el, Math.sin(q * Math.PI) * .5)) css(el, 'transform', t3(ph.tx + Math.sin(q * 5 + j * 1.7) * VW * .05 + (j - 4) * VW * (M ? .035 : .018), top + H * .1 - q * VH * .6) + ' scale(' + (.7 + q * 1.5 + (j % 3) * .2).toFixed(2) + ')');
    });
    if (M) css(dotbox, 'opacity', dot >= 0 ? '1' : '0');
  }
  // L'animazione insegue lo scorrimento con un filo di inerzia: gli scatti della rotella diventano un movimento continuo.
  var TAU = matchMedia('(pointer:fine)').matches ? 110 : 45, P = -1, last = 0;
  function loop(now){
    tick = false;
    var r = pin.getBoundingClientRect(), span = r.height - VH, T = clamp(-r.top / span, 0, 1);
    if (r.bottom < -100 || r.top > VH + 100) { P = T; last = 0; return; }
    var dt = last ? Math.min(64, now - last) : 16;
    if (P < 0 || Math.abs(T - P) * span < .4) P = T; else P += (T - P) * (1 - Math.exp(-dt / TAU));
    draw(P);
    if (P !== T) { last = now; req(); } else last = 0;
  }
  function req(){ if (!tick) { tick = true; requestAnimationFrame(loop); } }
  window.__unioReq = req;
  if (!location.hash) scrollTo(0, 0);
  measure(); loop(0);
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', function(){ measure(); req(); });
  addEventListener('orientationchange', function(){ setTimeout(function(){ measure(); req(); }, 200); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ measure(); req(); });
  addEventListener('load', function(){
    measure(); req();
    // le pagine lunghe vengono preparate subito, una alla volta, così non si inceppa quando compaiono
    (function next(n){ if (tls[n] && tls[n].decode) { var go = function(){ next(n + 1); }; tls[n].decode().then(go, go); } })(0);
  });
})();
