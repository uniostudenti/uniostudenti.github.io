/* ==========================================================
   IMPOSTAZIONI DEL SITO: cambia solo qui.
   Quando gli store sono pronti incolla i link tra le virgolette:
   i bottoni, i testi e la pagina /scarica/ cambiano da soli.
   ========================================================== */
window.SITO = {
  APP_STORE: '',      // es. 'https://apps.apple.com/it/app/unio/id1234567890'
  GOOGLE_PLAY: '',    // es. 'https://play.google.com/store/apps/details?id=it.unioapp.unio'
  INSTAGRAM: 'https://www.instagram.com/unio_students/',
  TIKTOK: 'https://www.tiktok.com/@unio_students',
  MAIL: 'unio.studenti@gmail.com'
};

(function(){
  var C = window.SITO, tutti = function(s, f){ [].forEach.call(document.querySelectorAll(s), f); };
  var ok = function(u){ return /^https:\/\//.test(u || ''); };
  var ua = navigator.userAgent || '';
  var ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/i.test(ua);
  var LINK = { ios: C.APP_STORE, android: C.GOOGLE_PLAY };
  var uscita = ok(LINK.ios) || ok(LINK.android);
  var mio = ios ? 'ios' : android ? 'android' : '';
  var di = function(it, en){ return document.documentElement.lang === 'en' ? en : it; };

  // Privacy e termini sono solo in italiano: da lì si torna alla prima pagina da cui si è arrivati, nella sua lingua.
  var prima = document.referrer;
  if (prima.indexOf(location.origin + '/') === 0 && !/\/(privacy|termini|elimina-account|scarica)\//.test(prima)) tutti('[data-casa]', function(a){ a.href = prima; });

  tutti('[data-social="instagram"]', function(a){ a.href = C.INSTAGRAM; });
  tutti('[data-social="tiktok"]', function(a){ a.href = C.TIKTOK; });
  tutti('[data-mail]', function(a){ a.href = 'mailto:' + C.MAIL; });
  tutti('[data-anno]', function(e){ e.textContent = new Date().getFullYear(); });

  // L'app è uscita (almeno su uno store): spariscono "seguici" e "quando esce", arrivano i bottoni.
  if (uscita) {
    var manca = mio && !ok(LINK[mio]);          // chi apre ha un telefono su cui l'app non c'è ancora
    tutti('[data-stores]', function(box){
      box.hidden = false;
      [].forEach.call(box.querySelectorAll('[data-store]'), function(a){
        var u = LINK[a.dataset.store];
        if (ok(u)) { a.href = u; a.rel = 'noopener'; }
        else { a.classList.add('presto'); a.querySelector('small').textContent = di('Presto su', 'Coming soon to'); }
        if (mio && a.dataset.store !== mio) a.hidden = true;
      });
    });
    tutti('[data-segui]', function(a){ a.hidden = !manca; });
    tutti('[data-stores]', function(b){ if (manca) b.hidden = true; });
    tutti('[data-nota]', function(p){ p.textContent = manca ? di('Presto su ', 'Coming soon to ') + (ios ? 'App Store.' : 'Google Play.') : ok(LINK.ios) && ok(LINK.android) ? di('Gratis, per iPhone e Android.', 'Free, for iPhone and Android.') : di('Gratis.', 'Free.'); });
    if (!manca) {
      tutti('[data-pill]', function(a){ a.textContent = di('Scarica', 'Download'); if (mio) a.href = LINK[mio]; });
      tutti('[data-titolo]', function(h){ h.textContent = di('Scarica UNIO.', 'Get UNIO.'); });
      tutti('[data-prima]', function(d){ d.remove(); });
    }
  }
  // Pagina /scarica/: chi ha già lo store giusto ci va subito.
  if (document.body.dataset.pagina === 'scarica' && mio && ok(LINK[mio])) location.replace(LINK[mio]);
})();

// QR delle locandine: unioapp.it/?da=iin -> +1 al conteggio di quella locandina.
// Si salva solo il numero per giorno, niente su chi apre la pagina. Il "da" sparisce
// dall'indirizzo, così ricaricare o condividere il link non conta due volte.
(function(){
  try {
    var u = new URL(location.href), da = (u.searchParams.get('da') || '').toLowerCase();
    if (!/^[a-z0-9_-]{1,30}$/.test(da)) return;
    u.searchParams.delete('da');
    history.replaceState(null, '', u.pathname + u.search + u.hash);
    if (location.hostname !== 'unioapp.it' && location.hostname !== 'www.unioapp.it') return;
    var eventi = {}; eventi['qr:' + da] = 1;
    fetch('https://fpngzvadezjcqvnfzcfk.supabase.co/rest/v1/rpc/app_conta', {
      method: 'POST', keepalive: true, credentials: 'omit',
      headers: { 'Content-Type': 'application/json', apikey: 'sb_publishable_UBkF_bZAQs0IYet87k_3gA_QVH1brQ1' },
      body: JSON.stringify({ p_piattaforma: 'sito', p_versione: '1', p_eventi: eventi })
    }).catch(function(){});
  } catch (e) {}
})();
