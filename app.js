/* Generado por construir_web.py a partir de PEGAR_3_entrada_Index.html. No editar a mano. */
(function () {
  var MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  var DIAS = ['L','M','X','J','V','S','D'];
  var S = { base: null, per: null, datos: null, mes: null, borrador: null, sucio: false, tab: 'cal', como: '', estModo: 'publicado' };
  var $ = function (id) { return document.getElementById(id); };

  var CLAVE_SESION = 'guardias_web_sesion';
  function leerToken() { try { return localStorage.getItem(CLAVE_SESION) || ''; } catch (e) { return ''; } }
  function guardarToken(t) { try { if (t) localStorage.setItem(CLAVE_SESION, t); else localStorage.removeItem(CLAVE_SESION); } catch (e) {} }

  function hoja(cuerpo) {
    cuerpo.web = 1;
    return fetch(CONFIG.URL_HOJA, { method: 'POST', body: JSON.stringify(cuerpo), redirect: 'follow' })
      .catch(function () { throw new Error('Sin conexión. Comprueba internet y vuelve a intentarlo.'); })
      .then(function (r) { return r.text(); })
      .then(function (t) {
        var o; try { o = JSON.parse(t); } catch (e) { throw new Error('No se pudo conectar con la hoja de datos. Avisa al administrador.'); }
        if (o.err) throw new Error(o.err);
        return o.ok;
      });
  }

  function api(fn) {
    var args = Array.prototype.slice.call(arguments, 1);
    return hoja({ sesion: leerToken(), fn: fn, args: args }).catch(function (e) {
      if (e.message === 'SESION') {
        guardarToken(''); mostrarLogin();
        var e2 = new Error('Tu sesión ha caducado. Vuelve a entrar.'); e2.sesion = true; throw e2;
      }
      throw e;
    });
  }

  /* Llamadas sobre el adjunto que se está viendo (el administrador puede elegir a otro). */
  function apiP(fn) {
    var args = Array.prototype.slice.call(arguments, 1);
    if (S.como) return api.apply(null, ['admin_' + fn, S.como].concat(args));
    return api.apply(null, [fn].concat(args));
  }
  function tope(msg) {
    if (S.como) { toast('Aviso: ' + msg + ' Como administrador puedes guardarlo igualmente.'); return false; }
    toast(msg); return true;
  }

  var tTimer;
  function toast(m) { var t = $('toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(tTimer); tTimer = setTimeout(function () { t.style.display = 'none'; }, 3500); }
  function ver(id) { ['vAviso','vLogin','vCargando','vApp'].forEach(function (v) { $(v).classList.toggle('hidden', v !== id); }); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }

  function fLarga(f) { var p = f.split('-'); var d = new Date(Date.UTC(+p[0], +p[1]-1, +p[2]));
    var dia = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'][d.getUTCDay()];
    return dia + ' ' + (+p[2]) + ' de ' + MESES[+p[1]-1]; }
  function fCorta(f) { var p = f.split('-'); return (+p[2]) + '/' + (+p[1]) + '/' + p[0]; }
  function sumar(f, n) { var p = f.split('-'); var d = new Date(Date.UTC(+p[0], +p[1]-1, +p[2] + n));
    return d.getUTCFullYear() + '-' + ('0'+(d.getUTCMonth()+1)).slice(-2) + '-' + ('0'+d.getUTCDate()).slice(-2); }
  function dias(ini, fin) { var o = []; for (var f = ini; f <= fin && o.length < 1000; f = sumar(f, 1)) o.push(f); return o; }

  function aviso(titulo, texto) { $('avTitulo').textContent = titulo; $('avTexto').textContent = texto; ver('vAviso'); }

  function inicio() {
    if (!leerToken()) { mostrarLogin(); return; }
    ver('vCargando');
    api('entrar').then(arrancar).catch(function (e) {
      if (e.sesion) return;
      var m = e.message;
      if (m.indexOf('NO_ALTA:') === 0) { guardarToken(''); aviso('Tu correo no está en la lista', 'El correo ' + m.slice(8) + ' no está en la lista de adjuntos. Pide al administrador que lo revise.'); }
      else aviso('No se ha podido entrar', m);
    });
  }
  $('btnReintentar').addEventListener('click', inicio);

  /* ---------- Entrar con Google ---------- */
  var gsiListo = false, botonPintado = false;
  function pintarBoton() {
    if (!gsiListo || botonPintado || $('vLogin').classList.contains('hidden')) return;
    google.accounts.id.initialize({ client_id: CONFIG.CLIENT_ID, callback: conGoogle, auto_select: false,
      cancel_on_tap_outside: true, use_fedcm_for_button: true, itp_support: true });
    google.accounts.id.renderButton($('gBoton'), { theme: 'filled_blue', size: 'large', text: 'signin_with',
      shape: 'pill', locale: 'es', width: Math.min(320, $('gBoton').clientWidth || 300) });
    botonPintado = true;
  }
  (function () {   // la librería de Google se carga aquí (sin código dentro del HTML, por seguridad)
    var sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true;
    sc.onload = function () { gsiListo = true; pintarBoton(); };
    sc.onerror = function () { $('lErr').textContent = 'No se ha podido cargar el botón de Google. Comprueba la conexión y recarga.'; };
    document.head.appendChild(sc);
  })();
  function conGoogle(resp) {
    $('lErr').textContent = ''; ver('vCargando');
    hoja({ accion: 'google', idToken: resp.credential }).then(function (r) { guardarToken(r.sesion); inicio(); })
      .catch(function (e) {
        var m = e.message; mostrarLogin();
        if (m.indexOf('NO_ALTA:') === 0) $('lErr').textContent = 'El correo ' + m.slice(8) + ' no está en la lista de adjuntos. Entra con la cuenta de Google de tu correo del servicio o pide al administrador que lo revise.';
        else $('lErr').textContent = m;
      });
  }
  function mostrarLogin() {
    $('who').textContent = ''; ver('vLogin');
    if (!gsiListo) $('lErr').textContent = navigator.onLine === false ? 'Sin conexión.' : '';
    pintarBoton();
  }
  $('btnSalir').addEventListener('click', function () {
    var t = leerToken(); guardarToken(''); S.base = null; S.sucio = false;
    hoja({ accion: 'salir', sesion: t }).catch(function () {});
    try { google.accounts.id.disableAutoSelect(); } catch (e) {}
    mostrarLogin();
  });

  /* ---------- Instalar como app ---------- */
  var avisoInstalar = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); avisoInstalar = e; $('btnInstalar').classList.remove('hidden'); });
  $('btnInstalar').addEventListener('click', function () {
    if (!avisoInstalar) return; avisoInstalar.prompt();
    avisoInstalar.userChoice.then(function () { avisoInstalar = null; $('btnInstalar').classList.add('hidden'); });
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});

  function arrancar(base) {
    S.base = base;
    $('who').textContent = base.nombre.split(',').reverse().join(' ').trim();
    $('ctaCorreo').textContent = base.correo;
    $('tabRes').classList.toggle('hidden', !base.admin);
    // Estadística: todos la ven (solo lo publicado); borrador, días conflictivos y saldo final, solo administradores (12/12/2026).
    $('tabEst').classList.remove('hidden');
    ['estModo', 'confCard', 'saldoCard'].forEach(function (id) { $(id).classList.toggle('hidden', !base.admin); });
    $('estTodos').classList.toggle('hidden', !!base.admin);
    if (!base.admin) S.estModo = 'publicado';
    $('comoBox').classList.toggle('hidden', !base.admin);
    if (base.admin && !S.adjs) cargarAdjuntos();
    if (base.admin) cargarConflictos();
    var sel = $('selPer'); sel.innerHTML = '';
    if (!base.periodos.length) { ver('vApp'); $('perInfo').textContent = 'Todavía no hay ningún periodo abierto.'; $('perEstado').textContent = '';
      ['pCal','pAus','pEnt','pRes'].forEach(function (p) { $(p).classList.add('hidden'); }); $('tabs').classList.add('hidden'); return; }
    $('tabs').classList.remove('hidden');
    var elegido = null;
    base.periodos.forEach(function (p) {
      var o = el('option', '', p.nombre + (p.visible ? '' : ' (oculto)')); o.value = p.id; sel.appendChild(o);
      if (!elegido && p.editable) elegido = p.id;
    });
    sel.value = elegido || base.periodos[base.periodos.length - 1].id;
    var tipos = $('aTipo'); tipos.innerHTML = '';
    base.tipos.forEach(function (t) { var o = el('option', '', t); o.value = t; tipos.appendChild(o); });
    var sf = $('selFijo'); sf.innerHTML = '';
    var o0 = el('option', '', 'Ninguno'); o0.value = ''; sf.appendChild(o0);
    base.diasFijo.forEach(function (d) { var o = el('option', '', 'Todos los ' + d); o.value = d; sf.appendChild(o); });
    var sp = $('selParcial'); sp.innerHTML = '';
    var p0 = el('option', '', 'Ninguno'); p0.value = ''; sp.appendChild(p0);
    base.diasFijo.forEach(function (d) { var o = el('option', '', 'Todos los ' + d); o.value = d; sp.appendChild(o); });
    cargarPeriodo();
  }

  $('selPer').addEventListener('change', function () {
    if (S.sucio) { toast('Guarda o deshaz los cambios antes de cambiar de periodo.'); $('selPer').value = S.per.id; return; }
    cargarPeriodo();
  });

  function cargarPeriodo() {
    var id = $('selPer').value;
    S.per = S.base.periodos.filter(function (p) { return p.id === id; })[0];
    $('perInfo').textContent = 'Del ' + fCorta(S.per.inicio) + ' al ' + fCorta(S.per.fin);
    ver('vCargando');
    apiP('misDatos', id).then(function (d) {
      S.datos = d; ver('vApp');
      var meses = []; for (var f = S.per.inicio.slice(0,7) + '-01'; f.slice(0,7) <= S.per.fin.slice(0,7); f = sumar(f.slice(0,7) + '-28', 7).slice(0,7) + '-01') meses.push(f.slice(0,7));
      S.meses = meses;
      if (!S.mes || meses.indexOf(S.mes) < 0) S.mes = meses[0];
      pintarTodo();
    }).catch(function (e) { ver('vApp'); toast(e.message); });
  }

  function aplicar(d) { S.datos = d; S.sucio = false; pintarTodo(); }

  function pintarTodo() {
    var d = S.datos;
    var est = $('perEstado');
    if (!S.per.visible) { est.textContent = 'Oculto para los adjuntos'; est.className = 'pill'; }
    else if (!d.editable) { est.textContent = 'Cerrado, solo consulta'; est.className = 'pill'; }
    else if (d.confirmado) { est.textContent = 'Entregado'; est.className = 'pill ok'; }
    else { est.textContent = 'Abierto hasta el ' + fCorta(S.per.cierre); est.className = 'pill warn'; }
    resetBorrador();
    pintarMeses(); pintarCal(); pintarAus(); pintarEnt();
    if (S.tab === 'res') cargarResumen();
  }

  /* ---------- Pestañas ---------- */
  $('tabs').addEventListener('click', function (ev) {
    var b = ev.target.closest('.tab'); if (!b) return;
    S.tab = b.getAttribute('data-t');
    Array.prototype.forEach.call($('tabs').children, function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); });
    $('pCal').classList.toggle('hidden', S.tab !== 'cal');
    $('pAus').classList.toggle('hidden', S.tab !== 'aus');
    $('pEnt').classList.toggle('hidden', S.tab !== 'ent');
    $('pRes').classList.toggle('hidden', S.tab !== 'res');
    $('pEst').classList.toggle('hidden', S.tab !== 'est');
    if (S.tab === 'est') cargarEst();
    $('pMis').classList.toggle('hidden', S.tab !== 'mis');
    if (S.tab === 'mis') cargarMis();
    $('pCta').classList.toggle('hidden', S.tab !== 'cta');
    if (S.tab === 'res') cargarResumen();
    if (S.tab === 'ent') pintarEnt();
    barra();
  });

  /* ---------- Calendario ---------- */
  var NOMBRE = { Fuerte: 'Duro', 'Sin presencia': 'Sin presencia', Preferencia: 'Me viene bien' };
  S.modo = 'Fuerte';
  function dsem(f) { var p = f.split('-'); return (new Date(Date.UTC(+p[0], +p[1]-1, +p[2])).getUTCDay() + 6) % 7; }
  function mayus(m) { return MESES[+m.slice(5)-1].replace(/^./, function (x) { return x.toUpperCase(); }); }

  function resetBorrador() {
    var b = { marcas: {} };
    S.datos.bloqueos.filter(function (x) { return x.fecha.slice(0,7) === S.mes; })
      .forEach(function (x) { b.marcas[x.fecha] = x.tipo === 'Blando' ? 'Sin presencia' : x.tipo; });
    S.borrador = b; S.sucio = false; barra();
  }

  function pintarMeses() {
    var c = $('meses'); c.innerHTML = '';
    S.meses.forEach(function (m) {
      var b = el('button', 'tab', mayus(m));
      b.setAttribute('aria-selected', m === S.mes ? 'true' : 'false');
      b.addEventListener('click', function () {
        if (m === S.mes) return;
        if (S.sucio) { toast('Guarda o deshaz los cambios de este mes antes de cambiar.'); return; }
        S.mes = m; resetBorrador(); pintarMeses(); pintarCal();
      });
      c.appendChild(b);
    });
  }

  $('modos').addEventListener('click', function (ev) {
    var b = ev.target.closest('.modo'); if (!b) return;
    S.modo = b.getAttribute('data-m');
    Array.prototype.forEach.call($('modos').children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
  });

  function marcasAusencia() {
    var m = {};
    S.datos.ausencias.forEach(function (a) {
      dias(a.inicio, a.fin).forEach(function (f) { m[f] = a.tipo; });
      if (a.tipo === 'Vacaciones') {
        var v = sumar(a.inicio, -1), r = sumar(a.fin, 1);
        if (!m[v]) m[v] = 'Víspera de vacaciones';
        if (!m[r]) m[r] = 'Vuelta de vacaciones';
      }
    });
    return m;
  }

  function noMarcable(f, aus) {
    var B = S.base;
    if (f < S.per.inicio || f > S.per.fin) return { k: 'off', t: '' };
    if ((B.desde && f < B.desde) || (B.hasta && f > B.hasta)) return { k: 'off', t: 'Fuera' };
    if (B.fijas[f]) return { k: 'fija', t: 'Fija', info: B.fijas[f] };
    if (aus[f]) return { k: 'aus', t: aus[f].indexOf('spera') >= 0 ? 'Vísp.' : aus[f].indexOf('Vuelta') === 0 ? 'Vuelta' : 'Aus.', info: aus[f] };
    var fx = fijosDe(f).fijo;
    if (fx && B.diasFijo[dsem(f)] === fx) return { k: 'fijo', t: 'Fijo', info: 'bloqueo fijo de los ' + fx };
    return null;
  }

  function estadoDia(f, aus) {
    var n = noMarcable(f, aus); if (n) return n;
    var m = S.borrador.marcas[f];
    if (m === 'Fuerte') return { k: 'duro', t: 'Duro' };
    if (m === 'Preferencia' && esParcial(f)) return { k: 'pref', t: 'Bien', info: 'me viene bien (para localizada: es tu día fijo sin presencia)' };
    if (!m && esParcial(f)) return { k: 'blando', t: 'Solo loc.', info: 'día fijo sin presencia de los ' + fijosDe(f).parcial };
    if (m === 'Sin presencia') return { k: 'blando', t: 'Solo loc.', info: 'sin presencia (sí localizada)' };
    if (m === 'Preferencia') return { k: 'pref', t: 'Bien' };
    return { k: 'libre', t: '' };
  }

  function esParcial(f) { var p = fijosDe(f).parcial; return !!p && S.base.diasFijo[dsem(f)] === p; }
  /** Fijos del mes de la fecha f («aaaa-mm-dd» o «aaaa-mm»): { fijo, parcial }. Mes a mes desde el 12/12/2026. */
  function fijosDe(f) { return ((S.datos && S.datos.fijos) || {})[String(f || S.mes).slice(0, 7)] || { fijo: '', parcial: '' }; }
  function nomMes() { return S.mes ? MESES[+S.mes.slice(5) - 1] : 'este mes'; }

  function cuentas() {
    var c = { Fuerte: 0, 'Sin presencia': 0, Preferencia: 0 }, M = S.borrador.marcas;
    Object.keys(M).forEach(function (f) { c[M[f]] = (c[M[f]] || 0) + 1; });
    return c;
  }

  // Misma regla que el servidor: debe quedar al menos un viernes, un sábado y un domingo sin ningún bloqueo (duro o sin presencia).
  // Devuelve los que faltan (p. ej. ['un sábado']). No se exige un día si ninguno de ese tipo está disponible.
  function vsdLibres(aus) {
    var y = +S.mes.slice(0,4), mo = +S.mes.slice(5), nd = new Date(Date.UTC(y, mo, 0)).getUTCDate(), faltan = [];
    [[4, 'un viernes'], [5, 'un sábado'], [6, 'un domingo']].forEach(function (x) {
      var posibles = 0, libres = 0;
      for (var d = 1; d <= nd; d++) {
        var f = S.mes + '-' + ('0'+d).slice(-2);
        if (dsem(f) !== x[0]) continue;
        var n = noMarcable(f, aus); if (n && n.k !== 'fijo') continue;
        posibles++; var mk = S.borrador.marcas[f]; if (mk !== 'Fuerte' && mk !== 'Sin presencia') libres++;
      }
      if (posibles && !libres) faltan.push(x[1]);
    });
    return faltan;
  }

  function pintarCal() {
    var cal = $('cal'); cal.innerHTML = '';
    var editable = S.datos.editable;
    $('modosBox').classList.toggle('hidden', !editable);
    DIAS.forEach(function (d) { cal.appendChild(el('div', 'dow', d)); });
    var y = +S.mes.slice(0,4), mo = +S.mes.slice(5);
    var primero = (new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 6) % 7;
    for (var i = 0; i < primero; i++) cal.appendChild(el('div', 'day empty'));
    var aus = marcasAusencia(), nCob = { P: 0, L: 0 };
    var nd = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    for (var dnum = 1; dnum <= nd; dnum++) {
      var f = S.mes + '-' + ('0' + dnum).slice(-2);
      var st = estadoDia(f, aus);
      var b = el('button', 'day ' + st.k + (dsem(f) >= 4 ? ' we' : '') + (!editable ? ' lock' : ''));
      b.type = 'button';
      b.appendChild(el('span', 'n', String(dnum)));
      b.appendChild(el('span', 't', st.t));
      var cobD = (S.base.cobertura || {})[f];
      if (cobD && st.k !== 'off') { b.appendChild(el('span', 'c ' + cobD, cobD)); nCob[cobD]++; }
      b.setAttribute('aria-label', fLarga(f) + (st.info ? ', ' + st.info : st.t ? ', ' + st.t : ''));
      b.dataset.f = f; b.dataset.k = st.k; if (st.info) b.dataset.info = st.info;
      if (cobD && st.k !== 'off') b.setAttribute('aria-label', b.getAttribute('aria-label') + ', guardia de ' + (cobD === 'P' ? 'presencia' : 'localizada'));
      cal.appendChild(b);
    }
    // Tipo de guardia de cada día según la cobertura de residentes (12/12/2026): P = presencia (residente menor o sin residente), L = localizada (residente mayor).
    var cr = $('cobRes'); cr.innerHTML = '';
    if (nCob.P + nCob.L) {
      cr.appendChild(el('span', 'c P', 'P')); cr.appendChild(document.createTextNode('presencia (' + nCob.P + ' días)   '));
      cr.appendChild(el('span', 'c L', 'L')); cr.appendChild(document.createTextNode('localizada (' + nCob.L + ' días)'));
      cr.appendChild(el('div', 'muted', 'Así será la guardia de ese día, según el calendario de residentes. Si un día es L, no hace falta marcarlo «sin presencia».'));
    } else cr.appendChild(el('span', 'muted', 'Este mes aún no se sabe qué días son de presencia o localizada (falta el calendario de residentes).'));
    var faltan = vsdLibres(aus), av = $('avisoFinde');
    av.classList.toggle('hidden', !faltan.length);
    av.textContent = 'Tienes que dejar al menos ' + faltan.join(', ').replace(/, ([^,]*)$/, ' y $1') + ' del mes completamente libre (sin bloqueo duro ni «sin presencia»). Así no se podrá guardar.';
    pintarListas();
  }

  $('cal').addEventListener('click', function (ev) {
    var b = ev.target.closest('.day'); if (!b || !b.dataset.f) return;
    var f = b.dataset.f, k = b.dataset.k;
    if (k === 'fija') { toast(fLarga(f) + ': ' + (b.dataset.info || 'guardia fija') + '. Tiene reparto aparte.'); return; }
    if (k === 'aus') { toast(fLarga(f) + ': ' + b.dataset.info + '. Ese día no tendrás guardia.'); return; }
    if (k === 'fijo') { toast(fLarga(f) + ': ya lo cubre tu ' + b.dataset.info + '.'); return; }
    if (k === 'off') return;
    if (!S.datos.editable) { toast('Este periodo está cerrado. Solo puedes consultarlo.'); return; }
    var B = S.borrador, T = S.base.topes, actual = B.marcas[f], modo = S.modo;
    if (modo === 'Sin presencia' && esParcial(f)) { toast(fLarga(f) + ': ya es «sin presencia» por tu día fijo de los ' + fijosDe(f).parcial + '.'); return; }
    function quitar() { delete B.marcas[f]; }
    if (modo === 'Borrar' || actual === modo) { if (!actual) return; quitar(); }
    else {
      var c = cuentas();
      if (actual) c[actual]--;
      if (modo === 'Fuerte' && c.Fuerte >= T.fuerte) { if (tope('Máximo ' + T.fuerte + ' bloqueos duros al mes.')) return; }
      if (modo === 'Sin presencia' && c['Sin presencia'] >= T.sinPres) { if (tope('Máximo ' + T.sinPres + ' días sin presencia al mes.')) return; }
      if (modo === 'Preferencia' && c.Preferencia >= T.prefs) { if (tope('Máximo ' + T.prefs + ' días «me viene bien» al mes.')) return; }
      quitar(); B.marcas[f] = modo;
    }
    S.sucio = true; pintarCal(); barra();
  });

  function pintarListas() {
    var B = S.borrador, ed = S.datos.editable, T = S.base.topes, c = cuentas();
    var ct = $('contador'); ct.innerHTML = '';
    [['Bloqueos duros', c.Fuerte, T.fuerte], ['Sin presencia', c['Sin presencia'], T.sinPres],
     ['Me viene bien', c.Preferencia, T.prefs]].forEach(function (r) {
      ct.appendChild(el('span', '', r[0])); ct.appendChild(el('b', '', r[1] + ' de ' + r[2]));
    });
    var fm = fijosDe(S.mes);
    var sf = $('selFijo'); sf.value = fm.fijo || ''; sf.disabled = !ed;
    var sp = $('selParcial'); sp.value = fm.parcial || ''; sp.disabled = !ed;
    $('fMesTxt').textContent = nomMes(); $('pMesTxt').textContent = nomMes();
  }

  function barra() {
    $('saveBar').style.display = (S.sucio && S.tab === 'cal') ? 'block' : 'none';
    $('saveTxt').textContent = 'Cambios sin guardar en ' + (S.mes ? MESES[+S.mes.slice(5)-1] : '');
  }

  $('btnDeshacer').addEventListener('click', function () { resetBorrador(); pintarCal(); });
  $('btnGuardar').addEventListener('click', function () {
    var B = S.borrador, lista = [];
    Object.keys(B.marcas).sort().forEach(function (f) { lista.push({ fecha: f, tipo: B.marcas[f] }); });
    var btn = $('btnGuardar'); btn.disabled = true; btn.textContent = 'Guardando…';
    apiP('guardarBloqueosMes', S.per.id, S.mes, lista).then(function (d) { aplicar(d); toast(d.aviso || 'Guardado.'); if (S.base.admin) cargarConflictos(); })
      .catch(function (e) { toast(e.message); })
      .then(function () { btn.disabled = false; btn.textContent = 'Guardar mes'; });
  });

  $('selFijo').addEventListener('change', function () {
    var sf = $('selFijo'), v = sf.value; $('fErr').textContent = '';
    if (S.sucio) { $('fErr').textContent = 'Antes, guarda o deshaz los cambios del calendario.'; sf.value = fijosDe(S.mes).fijo || ''; return; }
    if (v && !window.confirm('Se bloquearán todos los ' + v + ' de ' + nomMes() + '. Las marcas que tengas esos días se quitarán. ¿Seguir?')) { sf.value = fijosDe(S.mes).fijo || ''; return; }
    sf.disabled = true;
    var nm = nomMes();
    apiP('guardarFijo', S.per.id, v, 'Completo', S.mes).then(function (d) { aplicar(d); toast(v ? 'Bloqueo fijo de ' + nm + ': todos los ' + v + '.' : 'Bloqueo fijo de ' + nm + ' quitado.'); })
      .catch(function (e) { $('fErr').textContent = e.message; sf.value = fijosDe(S.mes).fijo || ''; })
      .then(function () { sf.disabled = !S.datos.editable; });
  });

  $('selParcial').addEventListener('change', function () {
    var sp = $('selParcial'), v = sp.value; $('pErr').textContent = '';
    if (S.sucio) { $('pErr').textContent = 'Antes, guarda o deshaz los cambios del calendario.'; sp.value = fijosDe(S.mes).parcial || ''; return; }
    if (v && v === fijosDe(S.mes).fijo) { $('pErr').textContent = 'Los ' + v + ' ya son tu bloqueo fijo completo. Elige otro día.'; sp.value = fijosDe(S.mes).parcial || ''; return; }
    if (v && !window.confirm('Todos los ' + v + ' de ' + nomMes() + ' serán «sin presencia» (sí localizada). Las marcas «sin presencia» que tengas esos días se quitarán. ¿Seguir?')) { sp.value = fijosDe(S.mes).parcial || ''; return; }
    sp.disabled = true;
    var nm = nomMes();
    apiP('guardarFijo', S.per.id, v, 'Sin presencia', S.mes).then(function (d) { aplicar(d); toast(v ? 'Día fijo sin presencia de ' + nm + ': todos los ' + v + '.' : 'Día fijo sin presencia de ' + nm + ' quitado.'); })
      .catch(function (e) { $('pErr').textContent = e.message; sp.value = fijosDe(S.mes).parcial || ''; })
      .then(function () { sp.disabled = !S.datos.editable; });
  });

  /* ---------- Ausencias ---------- */
  function pintarAus() {
    var ed = S.datos.editable;
    $('ausForm').classList.toggle('hidden', !ed);
    $('aIni').min = S.per.inicio; $('aIni').max = S.per.fin;
    var ul = $('ausLista'); ul.innerHTML = '';
    if (!S.datos.ausencias.length) ul.appendChild(el('li', 'muted', 'Ninguna.'));
    S.datos.ausencias.forEach(function (a) {
      var li = el('li');
      var g = el('span', 'grow');
      g.appendChild(el('div', '', a.tipo));
      g.appendChild(el('div', 'muted', a.inicio === a.fin ? fLarga(a.inicio) : 'Del ' + fCorta(a.inicio) + ' al ' + fCorta(a.fin)));
      li.appendChild(g);
      if (ed && a.borrable) {
        var x = el('button', 'btn small', 'Quitar');
        x.onclick = function () {
          if (!window.confirm('¿Quitar esta ausencia?')) return;
          x.disabled = true;
          apiP('borrarAusencia', S.per.id, a.id).then(function (d) { aplicar(d); toast('Ausencia quitada.'); })
            .catch(function (e) { x.disabled = false; toast(e.message); });
        };
        li.appendChild(x);
      }
      ul.appendChild(li);
    });
  }

  $('aIni').addEventListener('change', function () { if (!$('aFin').value || $('aFin').value < $('aIni').value) $('aFin').value = $('aIni').value; });

  $('btnAus').addEventListener('click', function () {
    $('aErr').textContent = '';
    if (S.sucio) { $('aErr').textContent = 'Antes, guarda o deshaz los cambios de la pestaña Bloqueos.'; return; }
    var b = $('btnAus'); b.disabled = true;
    apiP('guardarAusencia', S.per.id, { tipo: $('aTipo').value, inicio: $('aIni').value, fin: $('aFin').value })
      .then(function (d) { $('aIni').value = ''; $('aFin').value = ''; aplicar(d); toast('Ausencia añadida.'); })
      .catch(function (e) { $('aErr').textContent = e.message; })
      .then(function () { b.disabled = false; });
  });

  /* ---------- Entregar ---------- */
  function pintarEnt() {
    var d = S.datos;
    var txt = !d.editable ? 'Este periodo está cerrado.' :
      d.confirmado ? 'Entregaste el ' + d.confirmado + '. Puedes seguir haciendo cambios hasta el ' + fCorta(S.per.cierre) + '; no hace falta volver a confirmar.' :
      'Cuando hayas marcado tus ausencias y bloqueos de todo el periodo, confirma la entrega. El plazo acaba el ' + fCorta(S.per.cierre) + '.';
    $('entTexto').textContent = txt;
    var ul = $('entResumen'); ul.innerHTML = '';
    S.meses.forEach(function (m) {
      var c = { Fuerte: 0, 'Sin presencia': 0, Preferencia: 0 };
      d.bloqueos.forEach(function (x) { var t = x.tipo === 'Blando' ? 'Sin presencia' : x.tipo; if (x.fecha.slice(0,7) === m) c[t] = (c[t] || 0) + 1; });
      var fm = fijosDe(m);
      ul.appendChild(el('li', '', mayus(m) + ': ' + c.Fuerte + ' duros, ' + c['Sin presencia'] + ' sin presencia, ' + c.Preferencia + ' «me viene bien»; fijo: ' + (fm.fijo || 'ninguno') + '; fijo sin presencia: ' + (fm.parcial || 'ninguno')));
    });
    ul.appendChild(el('li', '', 'Ausencias: ' + d.ausencias.length));
    $('btnEnt').classList.toggle('hidden', !d.editable || !!d.confirmado);
  }

  $('btnEnt').addEventListener('click', function () {
    $('eErr').textContent = '';
    if (S.sucio) { $('eErr').textContent = 'Tienes cambios sin guardar en Bloqueos.'; return; }
    var b = $('btnEnt'); b.disabled = true;
    apiP('confirmarEntrega', S.per.id).then(function (d) { aplicar(d); toast('Entrega confirmada. ¡Gracias!'); })
      .catch(function (e) { $('eErr').textContent = e.message; }).then(function () { b.disabled = false; });
  });

  /* ---------- Resumen ---------- */
  function corto(x) { return !x ? '–' : x.indexOf('/') >= 0 ? x : x.slice(0, 2); }
  function cargarResumen() {
    var t = $('resTabla'); t.innerHTML = '<tr><td class="muted">Cargando…</td></tr>';
    api('resumen', S.per.id).then(function (filas) {
      t.innerHTML = '';
      var h = el('tr');
      ['Adjunto', 'Duros', 'S/pres.', 'Bien', 'Fijo', 'Aus.', 'Entreg.'].forEach(function (c, i) { h.appendChild(el('th', i && i < 6 ? 'num' : '', c)); });
      t.appendChild(h);
      var pend = 0;
      filas.forEach(function (r) {
        var tr = el('tr');
        var pn = r.nombre.split(','); tr.appendChild(el('td', '', ((pn[1] || '').trim() + ' ' + pn[0].trim().split(' ')[0]).trim()));
        tr.appendChild(el('td', 'num', String(r.fuertes)));
        tr.appendChild(el('td', 'num', String(r.sinPres)));
        tr.appendChild(el('td', 'num', String(r.prefs)));
        tr.appendChild(el('td', 'num', corto(r.fijo) + (r.fijoParcial ? ' / ' + corto(r.fijoParcial) + '*' : '')));
        tr.appendChild(el('td', 'num', String(r.diasAusencia)));
        var c = el('td'); c.appendChild(el('span', 'pill ' + (r.confirmado ? 'ok' : 'warn'), r.confirmado ? r.confirmado.slice(5, 10).split('-').reverse().join('/') : 'No'));
        if (!r.confirmado) pend++;
        tr.appendChild(c); t.appendChild(tr);
      });
      var tr2 = el('tr'); var td = el('td', 'muted', 'Faltan por entregar: ' + pend); td.colSpan = 7; tr2.appendChild(td); t.appendChild(tr2);
    }).catch(function (e) { t.innerHTML = ''; toast(e.message); });
  }
  $('btnRes').addEventListener('click', cargarResumen);

  /* ---------- Modo administrador: ver como otro adjunto ---------- */
  function cargarAdjuntos() {
    api('admin_adjuntos').then(function (l) {
      S.adjs = l; var sc = $('selComo'); sc.innerHTML = '';
      var o = el('option', '', 'Yo (' + S.base.nombre.split(',').reverse().join(' ').trim() + ')'); o.value = ''; sc.appendChild(o);
      l.forEach(function (a) {
        if (a.correo === S.base.correo) return;
        var x = el('option', '', a.nombre + (a.correo ? '' : ' (sin correo en la hoja)')); x.value = a.correo; x.disabled = !a.correo; sc.appendChild(x);
      });
      sc.value = S.como;
    }).catch(function (e) { toast(e.message); });
  }
  $('selComo').addEventListener('change', function () {
    if (S.sucio) { toast('Guarda o deshaz los cambios antes de cambiar de adjunto.'); $('selComo').value = S.como; return; }
    S.como = $('selComo').value;
    var av = $('comoAviso');
    if (S.como) { var n = $('selComo').options[$('selComo').selectedIndex].textContent;
      av.textContent = 'Estás viendo y editando los datos de ' + n + '. Sin plazos y sin topes: lo que guardes queda marcado como hecho por el administrador.'; }
    av.classList.toggle('hidden', !S.como);
    cargarPeriodo();
    if (S.tab === 'mis') cargarMis();
  });

  /* ---------- Estadística (todos: lo publicado; administradores: también el borrador) ---------- */
  $('estModo').addEventListener('click', function (ev) {
    var b = ev.target.closest('.tab'); if (!b) return;
    S.estModo = b.getAttribute('data-m');
    Array.prototype.forEach.call($('estModo').children, function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
    cargarEst();
  });
  $('estVista').addEventListener('change', pintarEst);
  $('btnEst').addEventListener('click', cargarEst);
  function cargarEst() {
    $('estInfo').textContent = 'Calculando…'; $('estTabla').innerHTML = '';
    (S.base && S.base.admin ? api('admin_estadistica', S.estModo) : api('estadistica')).then(function (e) { S.est = e; pintarEst(); })
      .catch(function (e) { $('estInfo').textContent = ''; toast(e.message); });
  }
  function pintarEst() {
    var e = S.est; if (!e) return;
    var t = $('estTabla'); t.innerHTML = '';
    if (!e.meses.length) { $('estInfo').textContent = e.modo === 'publicado' ? 'Todavía no hay ningún mes publicado.' : 'Todavía no se ha generado el borrador.'; return; }
    $('estInfo').textContent = 'Meses incluidos: ' + e.meses.map(function (m) { return MESES[m - 1].slice(0, 3); }).join(', ') + '.' + (e.sinCubrir ? ' Días sin cubrir: ' + e.sinCubrir + '.' : '');
    var v = $('estVista').value, cols;
    t.classList.toggle('completa', v === 'completa'); $('estLeyenda').classList.toggle('hidden', v !== 'completa');
    $('estNota').textContent = v === 'completa' ? 'Número grande: guardias hechas. Debajo: saldo frente a lo que le toca hasta la fecha (+ = ha hecho de más, − = de menos). Las fijas ya están incluidas en las demás columnas.'
      : 'Hechas / esperado hasta la fecha (cuota del año). Saldo: rojo = ha hecho de más, azul = de menos.';
    if (v === 'completa') { pintarEstCompleta(e, t); return; }
    if (v === 'tipo') cols = [['Localizada', 'Localizadas'], ['Presencia', 'Presencia']];
    else if (v === 'vsd') cols = [['Viernes', 'Viernes'], ['Sábado', 'Sábados'], ['Domingo', 'Domingos']];
    else if (v === 'vsdtipo') cols = [['Presencia', 'V-S-D/F presencia'], ['Localizada', 'V-S-D/F localizada']];
    else cols = null;
    var h = el('tr'); h.appendChild(el('th', '', 'Adjunto'));
    if (cols) cols.forEach(function (c) { h.appendChild(el('th', 'num', c[1])); h.appendChild(el('th', 'num', 'Saldo')); });
    else { h.appendChild(el('th', 'num', 'Fines de semana')); h.appendChild(el('th', 'num', 'De ellas, fijas')); }
    t.appendChild(h);
    e.filas.forEach(function (f) {
      var tr = el('tr'); tr.appendChild(el('td', '', nombreCorto(f.nombre)));
      if (cols) cols.forEach(function (c) {
        var x = v === 'tipo' ? f.c[c[0]] : v === 'vsdtipo' ? sumaT(f, c[0]) : sumaC(f, c[0]);
        tr.appendChild(el('td', 'num', x.hechas + ' / ' + red(x.esperado) + ' (' + red(x.cuota) + ')'));
        var s = Math.round((x.hechas - x.esperado) * 10) / 10;
        tr.appendChild(el('td', 'num ' + (s >= 1 ? 'mas' : s <= -1 ? 'menos' : ''), (s > 0 ? '+' : '') + red(s)));
      });
      else { tr.appendChild(el('td', 'num', String(f.findes))); tr.appendChild(el('td', 'num', String(f.fijas))); }
      t.appendChild(tr);
    });
  }
  /** Tabla como la hoja «Recuentos» del Excel: P, L, total, 8 casillas, grupos V-S-D/F y fijas, cada casilla con su saldo y color. */
  function pintarEstCompleta(e, t) {
    var cols = [['P', 'Presencia'], ['L', 'Localizada'], ['T', 'Total'],
      ['LJ Presencia', 'L-J P'], ['LJ Localizada', 'L-J L'], ['Viernes Presencia', 'V P'], ['Viernes Localizada', 'V L'],
      ['Sábado Presencia', 'S P'], ['Sábado Localizada', 'S L'], ['Domingo Presencia', 'D/F P'], ['Domingo Localizada', 'D/F L'],
      ['VSD Presencia', 'V-S-D/F P'], ['VSD Localizada', 'V-S-D/F L']];
    function val(f, k) {
      if (k === 'P') return f.c.Presencia; if (k === 'L') return f.c.Localizada;
      if (k === 'T') return suma([f.c.Presencia, f.c.Localizada]);
      var tipo = k.split(' ')[1];
      if (k.indexOf('VSD') === 0) return sumaT(f, tipo);
      if (k.indexOf('LJ') === 0) { var g = sumaT(f, tipo), x = f.c[tipo];   // lunes-jueves = total del tipo − V-S-D/F
        return { hechas: x.hechas - g.hechas, esperado: x.esperado - g.esperado, cuota: x.cuota - g.cuota }; }
      return f.c[k];
    }
    function suma(l) { return l.reduce(function (o, x) { return { hechas: o.hechas + x.hechas, esperado: o.esperado + x.esperado, cuota: o.cuota + x.cuota }; }, { hechas: 0, esperado: 0, cuota: 0 }); }
    function celda(x, conColor) {
      var s = Math.round((x.hechas - x.esperado) * 10) / 10, a = Math.abs(s);
      var td = el('td', !conColor ? '' : a <= 0.5 ? 's-ok' : a > 1 ? 's-fuera' : s > 0 ? 's-mas' : 's-menos');
      td.appendChild(el('b', '', String(x.hechas))); td.appendChild(el('small', '', (s > 0 ? '+' : s < 0 ? '−' : '±') + red(a)));
      td.title = 'Hechas ' + x.hechas + ' · le tocan ' + red(x.esperado) + ' hasta la fecha · ' + red(x.cuota) + ' en el año';
      return td;
    }
    var h = el('tr'); h.appendChild(el('th', '', 'Adjunto'));
    cols.forEach(function (c) { h.appendChild(el('th', '', c[1])); }); h.appendChild(el('th', '', 'Fijas'));
    t.appendChild(h);
    e.filas.forEach(function (f) {
      var tr = el('tr'); tr.appendChild(el('td', '', nombreCorto(f.nombre)));
      cols.forEach(function (c) { tr.appendChild(celda(val(f, c[0]), true)); });
      tr.appendChild(el('td', '', String(f.fijas))); t.appendChild(tr);
    });
    var tr = el('tr', 'tot'); tr.appendChild(el('td', '', 'TOTAL'));
    cols.forEach(function (c) { var x = suma(e.filas.map(function (f) { return val(f, c[0]); })); tr.appendChild(el('td', '', String(x.hechas))); });
    tr.appendChild(el('td', '', String(e.filas.reduce(function (a, f) { return a + f.fijas; }, 0)))); t.appendChild(tr);
  }
  function sumaC(f, dia) { var a = f.c[dia + ' Localizada'], b = f.c[dia + ' Presencia'];
    return { hechas: a.hechas + b.hechas, esperado: a.esperado + b.esperado, cuota: a.cuota + b.cuota }; }
  // Grupo V-S-D/festivo de un tipo (pedido 12/12/2026): viernes + sábados + domingos/festivos de presencia o de localizada.
  function sumaT(f, tipo) { var o = { hechas: 0, esperado: 0, cuota: 0 };
    ['Viernes', 'Sábado', 'Domingo'].forEach(function (d) { var x = f.c[d + ' ' + tipo]; o.hechas += x.hechas; o.esperado += x.esperado; o.cuota += x.cuota; });
    return o; }
  function red(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }
  function cargarConflictos() {
    var ul = $('confLista'); ul.innerHTML = ''; ul.appendChild(el('li', 'muted', 'Calculando…'));
    api('admin_conflictos').then(function (l) {
      S.conf = l; ul.innerHTML = '';
      var av = $('avisoConf');
      av.classList.toggle('hidden', !l.length);
      av.textContent = l.length === 1 ? 'Hay 1 día conflictivo (nadie disponible). Toca para verlo.' : 'Hay ' + l.length + ' días conflictivos (nadie disponible). Toca para verlos.';
      if (!l.length) { ul.appendChild(el('li', 'muted', 'Ninguno. Todos los días tienen al menos una persona disponible.')); return; }
      l.forEach(function (c) {
        var li = el('li');
        var txt = el('span', 'grow');
        txt.appendChild(el('b', '', fLarga(c.fecha) + (c.tipo ? ' (' + c.tipo.toLowerCase() + ')' : '')));
        txt.appendChild(el('div', 'muted', c.bloquean.length ? 'Lo han bloqueado: ' + c.bloquean.map(function (b) { return nombreCorto(b.nombre) + ' (' + b.motivo + ')'; }).join(', ') : 'Todos están ausentes: no hay a quién sortear.'));
        li.appendChild(txt); ul.appendChild(li);
      });
    }).catch(function (e) { ul.innerHTML = ''; ul.appendChild(el('li', 'muted', e.message)); });
  }
  $('btnConf').addEventListener('click', cargarConflictos);
  $('avisoConf').addEventListener('click', function () { var b = document.querySelector('button[data-t=est]'); if (b) b.click(); });

  $('btnSaldo').addEventListener('click', function () {
    var b = $('btnSaldo');
    if (!b.dataset.ok) { b.dataset.ok = '1'; b.textContent = 'Pulsa otra vez para confirmar'; setTimeout(function () { b.dataset.ok = ''; b.textContent = 'Guardar saldo final del año'; }, 5000); return; }
    b.disabled = true; b.dataset.ok = '';
    api('admin_guardarSaldoFinal').then(function (m) { toast(m); }).catch(function (e) { toast(e.message); })
      .then(function () { b.disabled = false; b.textContent = 'Guardar saldo final del año'; });
  });

  /* ---------- Mis guardias ---------- */
  /** «Alba (R. mayor)», «Xavi (R. menor)» o «Sin residente». */
  function resiTxt(g) {
    if (!g.residente) return '';
    var t = { 'Residente mayor': 'R. mayor', 'Residente menor': 'R. menor' }[g.residente];
    return g.resiNombre && t ? g.resiNombre + ' (' + t + ')' : g.residente;
  }
  function nombreCorto(n) { var p = n.split(','); return ((p[1] || '').trim() + ' ' + p[0].trim().split(' ')[0]).trim(); }
  function filaGuardia(g, conNombre) {
    var li = el('li', g.mia && conNombre ? 'mia' : '');
    li.style.display = 'flex'; li.style.justifyContent = 'space-between'; li.style.gap = '8px';
    var izq = el('span', '');
    var linea = el('span', '', fLarga(g.fecha) + (conNombre ? ' · ' + (g.nombre === 'SIN CUBRIR' ? 'SIN CUBRIR' : nombreCorto(g.nombre)) : ''));
    if (g.mia && conNombre) linea.style.fontWeight = '700';
    izq.appendChild(linea);
    var det = [resiTxt(g), g.fija ? 'guardia fija' + (g.motivo ? ' (' + g.motivo + ')' : '') : '', g.borrador ? 'borrador' : ''].filter(Boolean).join(' · ');
    if (det) { var dd = el('div', 'muted', det); dd.style.fontSize = '13px'; izq.appendChild(dd); }
    li.appendChild(izq);
    var clase = g.tipo === 'Presencia' ? 'pill warn' : g.tipo === 'Localizada' ? 'pill ok' : 'pill';
    var pl = el('span', clase, (g.tipo || 'Sin tipo') + (g.cambio ? ' · cambio' : ''));
    pl.style.whiteSpace = 'nowrap'; pl.style.flexShrink = '0'; li.appendChild(pl);
    return li;
  }
  function cargarMis() {
    $('misTexto').textContent = 'Cargando…'; $('misLista').innerHTML = ''; $('cuadLista').innerHTML = '';
    var adm = !!(S.base && S.base.admin);
    $('misModo').classList.toggle('hidden', !adm); $('misModoInfo').classList.toggle('hidden', !adm);
    apiP('misGuardias', S.misModo || 'publicado').then(function (d) {
      S.mis = d;
      if (!d.meses.length) { $('misTexto').textContent = 'Todavía no hay guardias que enseñar. Cuando el administrador publique el reparto, aparecerán aquí tus guardias.'; $('cuadCard').classList.toggle('hidden', !adm); $('cuadLista').innerHTML = ''; $('misMeses').innerHTML = ''; return; }
      $('cuadCard').classList.remove('hidden');
      var hoy = S.base.hoy, mias = d.guardias.filter(function (g) { return g.mia; });
      var prox = mias.filter(function (g) { return g.fecha >= hoy; });
      $('misTexto').textContent = (d.publicados.length ? 'Meses publicados: ' + d.publicados.map(mayus).join(', ') + '. ' : 'Todavía no hay meses publicados; se ven las guardias fijas' + (d.conBorrador ? ' y el borrador' : '') + '. ') +
        (prox.length ? 'Tienes ' + prox.length + ' guardias desde hoy.' : 'No tienes guardias pendientes.');
      var ul = $('misLista'); (prox.length ? prox : mias).forEach(function (g) { ul.appendChild(filaGuardia(g, false)); });
      var mm = $('misMeses'); mm.innerHTML = '';
      if (!S.misMes || d.meses.indexOf(S.misMes) < 0) S.misMes = d.meses.filter(function (m) { return m >= hoy.slice(0, 7); })[0] || d.meses[d.meses.length - 1];
      d.meses.forEach(function (m) {
        var b = el('button', 'tab', mayus(m)); b.setAttribute('aria-selected', m === S.misMes ? 'true' : 'false');
        b.onclick = function () { S.misMes = m; cargarCuad(); Array.prototype.forEach.call(mm.children, function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); }); };
        mm.appendChild(b);
      });
      cargarCuad();
    }).catch(function (e) { $('misTexto').textContent = ''; toast(e.message); });
  }
  function nombrePila(n) { if (n === 'SIN CUBRIR') return 'FALTA'; var p = n.split(','), x = (p[1] || p[0]).trim().split(' ')[0]; return x.length > 7 ? x.slice(0, 6) + '.' : x; }
  function cargarCuad() {
    var vista = S.cuadVista || 'cal';
    var delMes = S.mis.guardias.filter(function (g) { return g.fecha.slice(0, 7) === S.misMes; });
    var ul = $('cuadLista'); ul.innerHTML = '';
    var cal = $('cuadCal'); cal.innerHTML = '';
    ['cuadCal', 'cuadLeyenda', 'cuadAyuda'].forEach(function (id) { $(id).classList.toggle('hidden', vista !== 'cal'); });
    ul.classList.toggle('hidden', vista === 'cal');
    if (vista !== 'cal') { delMes.forEach(function (g) { ul.appendChild(filaGuardia(g, true)); }); return; }
    var porDia = {}; delMes.forEach(function (g) { porDia[g.fecha] = g; });
    DIAS.forEach(function (d) { cal.appendChild(el('div', 'dow', d)); });
    var y = +S.misMes.slice(0, 4), mo = +S.misMes.slice(5);
    var primero = (new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 6) % 7;
    for (var i = 0; i < primero; i++) cal.appendChild(el('div', 'day empty'));
    var nd = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    var RES = { 'Residente mayor': 'R. mayor', 'Residente menor': 'R. menor', 'Sin residente': 'sin R.' };
    for (var dn = 1; dn <= nd; dn++) {
      var f = S.misMes + '-' + ('0' + dn).slice(-2), g = porDia[f];
      var cls = 'day lock' + (dsem(f) >= 4 ? ' we' : '');
      if (g) cls += (g.tipo === 'Presencia' ? ' pres' : g.tipo === 'Localizada' ? ' loc' : '') + (g.borrador ? ' borr' : '') + (g.mia ? ' mia' : '');
      else cls += ' vacio';
      var b = el('button', cls); b.type = 'button';
      b.appendChild(el('span', 'n', String(dn)));
      b.appendChild(el('span', 'q', g ? nombrePila(g.nombre) : ''));
      if (g && g.residente) b.appendChild(el('span', 'r', g.resiNombre || RES[g.residente] || ''));
      var det = g ? fLarga(f) + ': ' + (g.nombre === 'SIN CUBRIR' ? 'sin cubrir' : g.nombre.split(',').reverse().join(' ').trim()) + ' · ' + (g.tipo || 'sin tipo').toLowerCase() +
        (g.residente ? ' · ' + resiTxt(g) : '') + (g.fija ? ' · guardia fija' + (g.motivo ? ' (' + g.motivo + ')' : '') : '') + (g.borrador ? ' · borrador' : '') + (g.cambio ? ' · cambio entre compañeros' : '')
        : fLarga(f) + ': todavía sin publicar.';
      b.setAttribute('aria-label', det);
      (function (txt) { b.onclick = function () { toast(txt); }; })(det);
      cal.appendChild(b);
    }
  }
  $('cuadVista').addEventListener('click', function (ev) {
    var b = ev.target.closest('.tab'); if (!b) return;
    S.cuadVista = b.getAttribute('data-v');
    Array.prototype.forEach.call($('cuadVista').children, function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
    if (S.mis) cargarCuad();
  });
  $('btnMis').addEventListener('click', cargarMis);
  $('misModo').addEventListener('click', function (ev) {
    var b = ev.target.closest('.tab'); if (!b) return;
    S.misModo = b.getAttribute('data-m');
    Array.prototype.forEach.call($('misModo').children, function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
    cargarMis();
  });

  /* ---------- Cuenta ---------- */
  window.addEventListener('beforeunload', function (e) { if (S.sucio) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- Inicio ---------- */
  inicio();
})();
