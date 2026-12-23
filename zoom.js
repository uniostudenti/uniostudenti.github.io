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
  var VW, VH, M, W, Z, zs, tick = false, k, tlH = [], fcW = [], fcH = [];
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
    fcs.forEach(function(e, i){ fcW[i] = e.offsetWidth; fcH[i] = e.offsetHeight; });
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
  function frame(){
    tick = false;
    var r = pin.getBoundingClientRect(), span = r.height - VH;
    var p = clamp(-r.top / span, 0, 1), i, w;
    if (r.bottom < -100 || r.top > VH + 100) return;
    var ph = pose(p);
    rig.style.transform = 'translate3d(' + ph.tx.toFixed(1) + 'px,' + ph.ty.toFixed(1) + 'px,0) rotateX(' + ph.rx.toFixed(2) + 'deg) rotateY(' + ph.ry.toFixed(2) + 'deg) rotateZ(' + ph.rz.toFixed(2) + 'deg) scale(' + ph.s.toFixed(4) + ')';
    rig.style.opacity = ph.op.toFixed(3);
    var H0 = W / .4613, H = H0 * ph.s, top = ph.ty - H / 2;
    // luce che scorre sul vetro e ombra a terra
    gl.style.setProperty('--gl', (50 + ph.ry * 3.2 + Math.sin(p * 18) * 14 + (p * 140) % 100 - 50 * 0).toFixed(1) + '%');
    var fl = (1 - sm(p, .30, .40)) * .0 + (sm(p, .0, .1) * (1 - sm(p, .12, .3)));
    floor.style.opacity = fl.toFixed(3);
    floor.style.transform = 'translate3d(' + ph.tx.toFixed(0) + 'px,' + (ph.ty + H0 * ph.s * .5 + 14).toFixed(0) + 'px,0) scaleX(' + (W * ph.s / 300).toFixed(2) + ')';
    // pezzi che cadono
    var pulse = 0, set = M ? MOB : DESK;
    pcs.forEach(function(el, j){
      var a = .01 + .022 * j, t = clamp((p - a) / .09, 0, 1), sp = set[j];
      var sx = sp[0] * VW, sy = sp[1] * VH + (M ? .1 * VH : 0);
      var te = t * t * (1.6 - .6 * t);
      var tx = lerp(sx, ph.tx, te) + Math.sin(t * 7 + j) * VW * .012 * (1 - t);
      var ty2 = lerp(sy, top + H * .12, te);
      var sc = lerp(1, .3, te), rot = lerp(sp[2], 0, te);
      var op = t < .78 ? 1 : (1 - t) / .22;
      if (t >= 1) el.style.visibility = 'hidden';
      else { el.style.visibility = ''; el.style.opacity = op.toFixed(3); el.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + ty2.toFixed(1) + 'px,0) rotate(' + rot.toFixed(1) + 'deg) scale(' + sc.toFixed(3) + ')'; }
      if (t > .7 && t < 1) pulse = Math.max(pulse, Math.sin((t - .7) / .3 * Math.PI));
    });
    dim.style.opacity = (.22 * (1 - sm(p, .02, .22))).toFixed(3);
    glow.style.opacity = (Math.min(1, pulse * .9) * (1 - sm(p, .2, .3))).toFixed(3);
    glow.style.transform = 'translate3d(' + ph.tx.toFixed(0) + 'px,' + (ph.ty - H * .3).toFixed(0) + 'px,0) scale(' + (.6 + pulse * .5).toFixed(2) + ')';
    // intro
    var io = 1 - sm(p, .03, .12);
    intro.style.opacity = (io * io).toFixed(3);
    intro.classList.toggle('off', io < .6);
    intro.style.transform = (M ? '' : 'translateY(-50%) ') + 'translate3d(0,' + (-(1 - io) * 24).toFixed(0) + 'px,0)';
    hint.style.opacity = (1 - sm(p, 0, .03)).toFixed(3);
    // capitoli
    var ch = 0;
    for (k = 0; k < 4; k++) if (p >= B[k]) ch = k + 1;
    var fadeOut = 1 - sm(p, END - .005, END + .03);
    var vpH = vp.clientHeight, vpW = vp.clientWidth;
    for (i = 0; i < 5; i++) {
      var hi = i === 0 ? sm(p, START, START + .05) : step(B[i - 1], p);
      var lo = i < 4 ? step(B[i], p) : 0;
      w = Math.max(0, hi - lo);
      var wc = w * fadeOut;
      var cap = caps[i];
      cap.style.opacity = wc.toFixed(3);
      cap.style.visibility = wc <= .001 ? 'hidden' : '';
      var dirn = (i > 0 && p < B[i - 1] + HW) ? 24 : -24;
      cap.style.transform = (M ? '' : 'translateY(-50%) ') + 'translate3d(0,' + ((1 - w) * dirn).toFixed(0) + 'px,0)';
      var g = gws[i + 1];
      g.style.opacity = (wc * .1).toFixed(3);
      g.style.transform = 'translate3d(' + (((.5 - (p - START) / (END - START)) * VW * .5) - g.offsetWidth / 2).toFixed(0) + 'px,0,0)';
      dots[i].classList.toggle('on', i === ch && p >= START && p < .95);
      // schermate (cumulative) e sfondi
      var cum = i === 0 ? 1 : step(B[i - 1], p), el = chs[i];
      el.style.opacity = cum.toFixed(3);
      el.style.transform = i === 0 ? '' : 'scale(' + (1 + .05 * (1 - cum)).toFixed(4) + ')';
      bgs[i].style.opacity = (i === 0 ? 1 : cum).toFixed(3);
      // la pagina scorre dentro il telefono
      var l0 = i === 0 ? START + .04 : B[i - 1] + HW * .6, l1 = i < 4 ? B[i] - HW * .6 : END - .01;
      var f = clamp((p - l0) / (l1 - l0), 0, 1); f = f * f * (3 - 2 * f) * .35 + f * .65;
      var imgH = vpW * (parseFloat(el.getAttribute('data-h')) / 393), mx = Math.max(0, 1 - vpH / imgH);
      el.firstElementChild.style.transform = 'translate3d(0,' + (-f * mx * 100).toFixed(3) + '%,0)';
      // funzioni che compaiono
      var kk = 0;
      fcs.forEach(function(c, n){
        if (+c.getAttribute('data-c') !== i) return;
        if (VW < 1180) { c.style.opacity = 0; return; }
        var th = .05 + kk * .3, fo = sm(f, th, th + .1) * wc; kk++;
        c.style.opacity = fo.toFixed(3);
        if (fo <= 0) return;
        var side = c.getAttribute('data-s'), yf = +c.getAttribute('data-y'), cx = VW / 2 + ph.tx, pw = W * ph.s;
        var x = side === 'R' ? cx + pw / 2 - 26 : cx - pw / 2 - fcW[n] + 26;
        var y = VH / 2 + ph.ty + yf * H - fcH[n] / 2;
        var sh = (1 - fo) * 22 * (side === 'R' ? 1 : -1);
        c.style.transform = 'translate3d(' + (x + sh).toFixed(0) + 'px,' + y.toFixed(0) + 'px,0) scale(' + (.9 + .1 * fo).toFixed(3) + ')';
      });
    }
    var g0 = gws[0], gi = 1 - sm(p, .18, .28);
    g0.style.opacity = (gi * .1).toFixed(3);
    g0.style.transform = 'translate3d(' + (-g0.offsetWidth / 2 + (M ? 0 : -.14 * VW) - p * VW * .3).toFixed(0) + 'px,0,0)';
    bgbox.style.opacity = (1 - sm(p, .93, 1)).toFixed(3);
    inn.setAttribute('data-ch', ch);
    // vapore
    st.forEach(function(el, j){
      var q = clamp((p - .9 - j * .004) / .09, 0, 1);
      el.style.opacity = (Math.sin(q * Math.PI) * .5).toFixed(3);
      el.style.transform = 'translate3d(' + (ph.tx + Math.sin(q * 5 + j * 1.7) * VW * .05 + (j - 4) * VW * (M ? .035 : .018)).toFixed(0) + 'px,' + (top + H * .1 - q * VH * .6).toFixed(0) + 'px,0) scale(' + (.7 + q * 1.5 + (j % 3) * .2).toFixed(2) + ')';
    });
    if (M) dotbox.style.opacity = (p >= START && p < .95) ? 1 : 0;
  }
  function req(){ if (!tick) { tick = true; requestAnimationFrame(frame); } }
  window.__unioReq = req;
  if (!location.hash) scrollTo(0, 0);
  measure(); frame();
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', function(){ measure(); req(); });
  addEventListener('orientationchange', function(){ setTimeout(function(){ measure(); req(); }, 200); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ measure(); req(); });
  addEventListener('load', function(){ measure(); req(); });
})();
