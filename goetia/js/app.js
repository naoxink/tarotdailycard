(function () {
  'use strict';
  var DATA = window.ESPIRITUS || [];
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ---------- utilidades ---------- */
  var plural = { 'Rey': 'Reyes', 'Duque': 'Duques', 'Príncipe': 'Príncipes', 'Marqués': 'Marqueses',
                 'Conde': 'Condes', 'Presidente': 'Presidentes', 'Caballero': 'Caballeros' };
  var ORDEN_RANGOS = ['Rey', 'Duque', 'Príncipe', 'Marqués', 'Conde', 'Presidente', 'Caballero'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function primario(r) { return r.split(' ')[0]; }
  function norm(s) { return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function sinHtml(s) { return (s || '').replace(/<[^>]+>/g, ' '); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function imgIll(d) { return 'img/ilustraciones/' + pad(d.n) + '-' + d.slug + '.jpg'; }
  function imgSello(d) { return 'img/sellos/' + pad(d.n) + '-' + d.slug + '.png'; }
  function imgOro(d) { return 'img/sellos-oro/' + pad(d.n) + '-' + d.slug + '.png'; }
  function porSlug(s) { for (var i = 0; i < DATA.length; i++) if (DATA[i].slug === s) return DATA[i]; return null; }

  // texto de búsqueda precalculado
  DATA.forEach(function (d) {
    d._busca = norm([d.nombre, d.variantes.join(' '), d.rango, d.ambitos.join(' '), sinHtml(d.aspecto),
                     sinHtml(d.oficio), sinHtml(d.notas), (d.ampliacion || []).map(sinHtml).join(' ')].join(' '));
  });

  /* ---------- índice ---------- */
  var filtroRango = 'Todos';
  var inputQ = $('#q');

  function pintaChips() {
    var cont = $('#chips'), cuentas = { Todos: DATA.length };
    DATA.forEach(function (d) { var p = primario(d.rango); cuentas[p] = (cuentas[p] || 0) + 1; });
    var html = ['Todos'].concat(ORDEN_RANGOS).map(function (r) {
      var etq = r === 'Todos' ? 'Todos' : plural[r];
      return '<button type="button" class="chip" data-r="' + r + '" aria-pressed="' + (r === filtroRango) + '">' +
             etq + ' <small>' + (cuentas[r] || 0) + '</small></button>';
    }).join('');
    cont.innerHTML = html;
  }

  function pintaRejilla() {
    var q = norm(inputQ.value.trim());
    var lista = DATA.filter(function (d) {
      if (filtroRango !== 'Todos' && primario(d.rango) !== filtroRango) return false;
      return !q || d._busca.indexOf(q) !== -1;
    });
    $('#cuenta').textContent = lista.length === DATA.length ? DATA.length + ' espíritus'
      : lista.length + ' de ' + DATA.length + ' espíritus';
    $('#rejilla').innerHTML = lista.map(function (d) {
      return '<li><a class="tarjeta" href="#' + d.slug + '">' +
        '<img src="' + imgOro(d) + '" alt="Sello de ' + esc(d.nombre) + '" loading="lazy" width="130" height="130">' +
        '<span class="t-n">' + pad(d.n) + '</span>' +
        '<span class="t-nombre">' + esc(d.nombre) + '</span>' +
        '<span class="t-rango">' + esc(d.rango) + '</span></a></li>';
    }).join('') || '<li class="vacio">Sin resultados.</li>';
  }

  $('#chips').addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    filtroRango = b.getAttribute('data-r'); pintaChips(); pintaRejilla();
  });
  inputQ.addEventListener('input', pintaRejilla);

  /* ---------- jerarquía ---------- */
  function pintaJerarquia() {
    var tot = 0, grupos = {};
    DATA.forEach(function (d) { tot += d.legiones; (grupos[primario(d.rango)] = grupos[primario(d.rango)] || []).push(d); });
    $('#tot-leg').textContent = tot.toLocaleString('es-ES');
    $('#tabla-rangos tbody').innerHTML = ORDEN_RANGOS.filter(function (r) { return grupos[r]; }).map(function (r) {
      return '<tr><td>' + plural[r] + '</td><td>' + grupos[r].length + '</td><td>' +
        grupos[r].map(function (d) { return '<a href="#' + d.slug + '">' + esc(d.nombre) + '</a> (' + d.n + ')'; }).join(', ') +
        '</td></tr>';
    }).join('');
  }

  /* ---------- ficha ---------- */
  function seccion(t, cuerpo) { return cuerpo ? '<h2>' + t + '</h2><p>' + cuerpo + '</p>' : ''; }

  function pintaFicha(d) {
    var i = DATA.indexOf(d), ant = DATA[(i + 71) % 72], sig = DATA[(i + 1) % 72];
    var amp = (d.ampliacion && d.ampliacion.length)
      ? '<h2>Más información</h2>' + d.ampliacion.map(function (p) { return '<p>' + p + '</p>'; }).join('') : '';
    var alias = d.variantes.length ? '<p class="alias">También: ' + d.variantes.map(esc).join(', ') + '</p>' : '';
    $('#v-ficha').innerHTML =
      '<div class="ficha">' +
      '<p class="kicker">N.º ' + pad(d.n) + ' · ' + esc(d.rango.toUpperCase()) + '</p>' +
      '<h1>' + esc(d.nombre) + '</h1>' + alias +
      '<div class="ficha-grid">' +
        '<figure class="ilustra"><img src="' + imgIll(d) + '" alt="Ilustración de ' + esc(d.nombre) + '">' +
          '<figcaption>Ilustración moderna (recreación artística)</figcaption></figure>' +
        '<div class="lado">' +
          '<figure class="sello"><img src="' + imgSello(d) + '" alt="Sello de ' + esc(d.nombre) + '">' +
            '<figcaption>Sello según Mathers y Crowley (1904)</figcaption></figure>' +
          '<dl class="datos">' +
            '<dt>Rango</dt><dd>' + esc(d.rango) + '</dd>' +
            '<dt>Legiones</dt><dd>' + d.legiones + '</dd>' +
            '<dt>Orden</dt><dd>' + (d.orden ? esc(d.orden) : '—') + '</dd>' +
            '<dt>Ámbitos</dt><dd>' + d.ambitos.map(esc).join(' · ') + '</dd>' +
          '</dl>' +
        '</div>' +
      '</div>' +
      seccion('Aspecto', d.aspecto) + seccion('Oficio y poderes', d.oficio) + seccion('Notas', d.notas) + amp +
      '<h2>Correspondencias modernas</h2>' +
      '<p class="corr">Ángel del <i>Shem HaMephorash</i>: <b>' + esc(d.angel) + '</b> · ' + esc(d.decanato) + ', ' +
        esc(d.turno) + ' · regente del decanato: ' + esc(d.regente) + '.</p>' +
      '<nav class="pasos" aria-label="Navegación entre fichas">' +
        '<a href="#' + ant.slug + '" rel="prev">← ' + pad(ant.n) + ' ' + esc(ant.nombre) + '</a>' +
        '<a href="#indice">Índice</a>' +
        '<a href="#' + sig.slug + '" rel="next">' + pad(sig.n) + ' ' + esc(sig.nombre) + ' →</a>' +
      '</nav></div>';
    document.title = d.nombre + ' · Ars Goetia';
  }

  /* ---------- enrutado por hash ---------- */
  var TITULOS = { indice: 'Ars Goetia · Los setenta y dos espíritus', introduccion: 'Introducción · Ars Goetia',
                  jerarquia: 'Jerarquía · Ars Goetia', fuentes: 'Fuentes · Ars Goetia' };
  function muestra(id) {
    document.querySelectorAll('.vista').forEach(function (v) { v.hidden = (v.id !== id); });
  }
  function ruta() {
    var h = decodeURIComponent(location.hash.replace(/^#/, ''));
    var nav = 'indice';
    if (TITULOS[h] && h !== 'indice') { muestra('v-' + h); nav = h; document.title = TITULOS[h]; }
    else if (porSlug(h)) { pintaFicha(porSlug(h)); muestra('v-ficha'); nav = ''; }
    else { muestra('v-indice'); document.title = TITULOS.indice; }
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
  }

  pintaChips(); pintaRejilla(); pintaJerarquia();
  window.addEventListener('hashchange', ruta);
  ruta();
})();
