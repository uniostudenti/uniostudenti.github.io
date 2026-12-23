'use strict';
/* Elimina account, senza app: mail -> codice -> conferma. Parla direttamente con Supabase, senza librerie. */
(function(){
  var URL_ = 'https://fpngzvadezjcqvnfzcfk.supabase.co';
  var KEY = 'sb_publishable_UBkF_bZAQs0IYet87k_3gA_QVH1brQ1';   // chiave pubblica, la stessa dell'app
  var CARTELLE = ['annunci-foto', 'appunti'];                   // foto e PDF: tutti dentro la cartella con l'id dell'utente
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

  $('sendBtn').onclick = function(){
    mail = $('mail').value.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@studenti\.unipi\.it$/.test(mail)) { $('mail').classList.add('bad'); say('mailErr', 'Usa la mail @studenti.unipi.it con cui sei entrato in UNIO.'); $('mail').focus(); return; }
    say('mailErr', '');
    var fine = lavora('sendBtn', 'Invio…');
    // create_user:false -> da questa pagina non si crea mai un account nuovo
    api('POST', '/auth/v1/otp', { email: mail, create_user: false }).then(function(){
      fine(); $('codeTo').textContent = 'L’abbiamo mandato a ' + mail + '.'; $('code').value = ''; show('stepCode'); $('code').focus();
    }, function(e){
      fine();
      say('mailErr', /otp_disabled|user_not_found|signups not allowed/i.test(e.message + e.testo) ? 'Non troviamo un account UNIO con questa mail.'
        : e.stato === 429 ? 'Hai chiesto troppi codici. Aspetta un minuto e riprova.' : 'Non riusciamo a mandare il codice. Riprova tra qualche minuto.');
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
  function svuota(cartella){
    return api('POST', '/storage/v1/object/list/' + cartella, { prefix: uid, limit: 100, offset: 0 }).then(function(file){
      var nomi = (file || []).filter(function(f){ return f.id; }).map(function(f){ return uid + '/' + f.name; });
      if (!nomi.length) return;
      return api('DELETE', '/storage/v1/object/' + cartella, { prefixes: nomi }).then(function(tolti){
        if (!tolti || !tolti.length) throw new Error('file');       // niente giri a vuoto
        if (nomi.length === 100) return svuota(cartella);
      });
    });
  }
  function smarriti(){
    return api('GET', '/rest/v1/smarriti?select=foto&owner_id=eq.' + uid).then(function(righe){
      var nomi = [].concat.apply([], (righe || []).map(function(r){ return r.foto || []; })).filter(function(n){ return n.indexOf(uid + '/') === 0; });
      if (nomi.length) return api('DELETE', '/storage/v1/object/smarriti-foto', { prefixes: nomi });
    }).catch(function(){});
  }
  $('deleteBtn').onclick = function(){
    var fine = lavora('deleteBtn', 'Elimino…'); say('delErr', ''); $('cancelBtn').disabled = true;
    Promise.all(CARTELLE.map(svuota).concat(smarriti())).then(function(){ return api('POST', '/rest/v1/rpc/elimina_il_mio_account', {}); }).then(function(){
      token = ''; uid = ''; show('stepDone');
    }).catch(function(){
      fine(); $('cancelBtn').disabled = false; say('delErr', 'L’account non è stato eliminato. Riprova, o scrivici e lo facciamo noi.');
    });
  };
})();
