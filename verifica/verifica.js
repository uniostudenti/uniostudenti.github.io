'use strict';
/* Controllo anti-robot gratuito di Cloudflare (Turnstile). L'app e "Elimina account" aprono questa pagina in un riquadro
   solo quando Supabase lo chiede, cioè quando è acceso in Authentication > Attack Protection.
   CHIAVE è la "site key" pubblica del widget creato su Cloudflare per unioapp.it: finché è vuota la pagina risponde subito di no. */
(function(){
  var CHIAVE = '';
  var CHI = ['capacitor://localhost', 'https://localhost', 'http://localhost', location.origin];   // app su iPhone, app su Android, questo sito
  var chiede = null;
  function di(gettone){ chiede.postMessage({ unioVerifica: gettone }, '*'); }   // null = la pagina c'è, '' = non riuscito
  function fallito(){ di(''); }

  addEventListener('message', function(e){
    if (chiede || e.source !== parent || CHI.indexOf(e.origin) < 0) return;
    chiede = e.source;
    if (!CHIAVE) return fallito();
    di(null);
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.onload = function(){
      turnstile.render('#qui', { sitekey: CHIAVE, theme: e.data.tema, size: 'flexible', callback: di, 'error-callback': fallito });
    };
    s.onerror = fallito;
    document.head.append(s);
  });
})();
