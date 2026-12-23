/* ==========================================================
   IMPOSTAZIONI DEL SITO: cambia solo qui.
   Quando gli store sono pronti incolla i link tra le virgolette.
   ========================================================== */
window.SITO = {
  NOME: 'UNIO',
  APP_STORE: '',      // es. 'https://apps.apple.com/it/app/unio/id1234567890'
  GOOGLE_PLAY: '',    // es. 'https://play.google.com/store/apps/details?id=it.unio.app'
  INSTAGRAM: 'https://www.instagram.com/unio_students/',
  TIKTOK: 'https://www.tiktok.com/@unio_students',
  MAIL: 'unio.studenti@gmail.com',
  IN_ARRIVO: 'In arrivo'   // scritta sui bottoni finché i link sono vuoti
};

(function(){
  var C = window.SITO;
  var ok = function(u){ return /^https:\/\//.test(u || ''); };
  var ua = navigator.userAgent || '';
  var ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/i.test(ua);

  // Bottoni degli store
  document.querySelectorAll('[data-store]').forEach(function(a){
    var u = a.dataset.store === 'ios' ? C.APP_STORE : C.GOOGLE_PLAY;
    if (ok(u)) { a.href = u; a.rel = 'noopener'; }
    else {
      a.removeAttribute('href'); a.classList.add('soon'); a.setAttribute('aria-disabled', 'true');
      var s = a.querySelector('small'); if (s) s.textContent = C.IN_ARRIVO;
    }
  });
  // Su telefono metto prima lo store giusto
  if (ios || android) document.querySelectorAll('.stores').forEach(function(box){
    var first = box.querySelector('[data-store="' + (ios ? 'ios' : 'android') + '"]');
    if (first) box.insertBefore(first, box.firstChild);
  });
  // Social e mail
  document.querySelectorAll('[data-social="instagram"]').forEach(function(a){ a.href = C.INSTAGRAM; });
  document.querySelectorAll('[data-social="tiktok"]').forEach(function(a){ a.href = C.TIKTOK; });
  document.querySelectorAll('[data-mail]').forEach(function(a){ a.href = 'mailto:' + C.MAIL; if (!a.children.length) a.textContent = C.MAIL; });
  document.querySelectorAll('[data-anno]').forEach(function(e){ e.textContent = new Date().getFullYear(); });

  // Pagina /scarica: porta subito allo store giusto
  if (document.body.dataset.pagina === 'scarica') {
    var to = ios ? C.APP_STORE : android ? C.GOOGLE_PLAY : '';
    var hint = document.getElementById('hint');
    if (ok(to)) { location.replace(to); }
    else if (hint) {
      hint.textContent = (C.APP_STORE || C.GOOGLE_PLAY) ? 'Scegli il tuo store.' : C.NOME + ' arriva presto sugli store. Seguici per sapere quando.';
    }
  }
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
