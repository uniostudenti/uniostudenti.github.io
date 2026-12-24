'use strict';
/* Elimina account, senza app: mail -> codice -> conferma. Parla direttamente con Supabase, senza librerie. */
(function(){
  var URL_ = 'https://fpngzvadezjcqvnfzcfk.supabase.co';
  var KEY = 'sb_publishable_UBkF_bZAQs0IYet87k_3gA_QVH1brQ1';   // chiave pubblica, la stessa dell'app
  var CARTELLE = ['annunci-foto', 'appunti', 'smarriti-foto'];  // foto e PDF: tutti dentro la cartella con l'id dell'utente
  var $ = function(id){ return document.getElementById(id); };
  var passi = ['stepMail', 'stepCode', 'stepConfirm', 'stepDone', 'stepKept'];
  var mail = '', token = '', uid = '';                          // restano solo in memoria: chiusa la pagina, spariscono

  function show(id){ passi.forEach(function(x){ $(x).hidden = x !== id; }); var h = $(id).querySelector('h2'); if (h) h.focus(); }
  function say(id, msg){ $(id).textContent = msg || ''; $(id).hidden = !msg; }
  function lavora(id, testo){ var b = $(id), prima = b.textContent; b.disabled = true; b.textContent = testo; return function(){ b.disabled = false; b.textContent = prima; }; }
  function api(metodo, via, corpo){
    var h = { apikey: KEY, 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    return fetch(URL_ + via, { method: metodo, headers: h, credentials: 'omit', body: corpo ? JSON.stringify(corpo) : undefined })
      .then(function(r){ return r.text().then(function(t){
        var d = null; try { d = t ? JSON.parse(t) : null; } catch (e) {}
        if (!r.ok) { var e = new Error((d && (d.error_code || d.msg || d.message)) || 'errore'); e.stato = r.status; e.testo = t; throw e; }
        return d;
      }); });
  }

  // Se su Supabase è acceso il controllo anti-robot, prima del codice serve un gettone: lo dà la pagina /verifica/, aperta sotto il tasto.
  // Il riquadro di Cloudflare è largo almeno 300 px: sui telefoni stretti esce un po' dal bordo interno, senza tagliarsi.
  function controllo(){
    return new Promise(function(fatto){
      var f = document.createElement('iframe'), scade = setTimeout(function(){ chiudi(''); }, 15000);
      f.src = '../verifica/'; f.title = 'Controllo di sicurezza'; f.style.cssText = 'display:block;width:max(100%,300px);height:70px;margin:12px calc(50% - max(50%,150px)) 0;border:0;color-scheme:light';
      function chiudi(gettone){ clearTimeout(scade); removeEventListener('message', ascolta); f.remove(); fatto(gettone); }
      function ascolta(e){
        if (e.source !== f.contentWindow || e.origin !== location.origin) return;
        clearTimeout(scade);   // la pagina ha risposto: da qui si aspetta la persona, senza fretta
        if (typeof e.data.unioVerifica === 'string') chiudi(e.data.unioVerifica);
      }
      addEventListener('message', ascolta);
      f.onload = function(){ f.contentWindow.postMessage({ tema: matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light' }, location.origin); };
      $('sendBtn').after(f);
    });
  }
  // create_user:false -> da questa pagina non si crea mai un account nuovo
  function chiediCodice(gettone){
    return api('POST', '/auth/v1/otp', { email: mail, create_user: false, gotrue_meta_security: { captcha_token: gettone } });
  }

  $('sendBtn').onclick = function(){
    mail = $('mail').value.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@studenti\.unipi\.it$/.test(mail)) { $('mail').classList.add('bad'); say('mailErr', 'Usa la mail @studenti.unipi.it con cui sei entrato in UNIO.'); $('mail').focus(); return; }
    say('mailErr', '');
    var fine = lavora('sendBtn', 'Invio…');
    chiediCodice().catch(function(e){
      if (e.message !== 'captcha_failed') throw e;
      return controllo().then(function(gettone){ if (!gettone) throw e; return chiediCodice(gettone); });
    }).then(function(){
      fine(); $('codeTo').textContent = 'L’abbiamo mandato a ' + mail + '.'; $('code').value = ''; show('stepCode'); $('code').focus();
    }, function(e){
      fine();
      say('mailErr', /otp_disabled|user_not_found|signups not allowed/i.test(e.message + e.testo) ? 'Non troviamo un account UNIO con questa mail.'
        : /after \d+ sec/i.test(e.testo) ? 'Hai appena chiesto un codice. Aspetta un minuto e riprova.' : 'Non riusciamo a mandare il codice. Riprova tra qualche minuto.');
    });
  };
  $('mail').addEventListener('input', function(){ $('mail').classList.remove('bad'); say('mailErr', ''); });
  $('mail').addEventListener('keydown', function(e){ if (e.key === 'Enter') $('sendBtn').click(); });

  $('backBtn').onclick = function(){ say('codeErr', ''); show('stepMail'); };
  $('code').addEventListener('input', function(e){ e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); if (e.target.value.length === 6) $('verifyBtn').click(); });
  $('code').addEventListener('keydown', function(e){ if (e.key === 'Enter') $('verifyBtn').click(); });
  $('verifyBtn').onclick = function(){
    if ($('verifyBtn').disabled) return;
    var code = $('code').value;
    if (code.length !== 6) { say('codeErr', 'Il codice ha 6 cifre.'); return; }
    var fine = lavora('verifyBtn', 'Controllo…');
    api('POST', '/auth/v1/verify', { type: 'email', email: mail, token: code }).then(function(d){
      fine(); if (!d || !d.access_token || !d.user) throw new Error('risposta');
      token = d.access_token; uid = d.user.id; say('codeErr', ''); show('stepConfirm');
    }).catch(function(e){
      fine(); say('codeErr', e.stato === 403 || e.stato === 400 ? 'Codice sbagliato o scaduto. Controlla, o torna indietro e chiedine uno nuovo.' : 'Qualcosa non ha funzionato. Riprova.');
    });
  };

  function esci(){ var p = api('POST', '/auth/v1/logout').catch(function(){}); token = ''; uid = ''; return p; }
  $('cancelBtn').onclick = function(){ esci(); show('stepKept'); };

  // Prima i file (cancellato l'account non si potrebbero più togliere), poi l'account con tutto il resto.
  // Un file che non si toglie non blocca niente: quelli rimasti senza annuncio li cancella il server da solo.
  function svuota(cartella){
    return api('POST', '/storage/v1/object/list/' + cartella, { prefix: uid, limit: 100, offset: 0 }).then(function(file){
      var nomi = (file || []).filter(function(f){ return f.id; }).map(function(f){ return uid + '/' + f.name; });
      if (!nomi.length) return;
      return api('DELETE', '/storage/v1/object/' + cartella, { prefixes: nomi }).then(function(tolti){
        if (tolti && tolti.length && nomi.length === 100) return svuota(cartella);
      });
    }).catch(function(){});
  }
  $('deleteBtn').onclick = function(){
    var fine = lavora('deleteBtn', 'Elimino…'); say('delErr', ''); $('cancelBtn').disabled = true;
    Promise.all(CARTELLE.map(svuota)).then(function(){ return api('POST', '/rest/v1/rpc/elimina_il_mio_account', {}); }).then(function(){
      token = ''; uid = ''; show('stepDone');
    }).catch(function(){
      fine(); $('cancelBtn').disabled = false; say('delErr', 'L’account non è stato eliminato. Riprova, o scrivici e lo facciamo noi.');
    });
  };
})();
