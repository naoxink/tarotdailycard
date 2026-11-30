const { createApp, ref, computed, onMounted } = Vue;

createApp({
  setup() {

    // ============================================================
    // Navegación (sincronizada con el hash)
    // ============================================================
    const vistaInicial = 'diario';
    const vistasValidas = ['diario', 'glosario', 'test', 'anadir'];

    const vista = ref(vistaInicial);

    const parseHash = () => {
      const hash = location.hash.replace('#', '');
      // Cualquier hash antiguo (dashboard, tiradas, mazos, tirada/...) cae en el diario
      vista.value = vistasValidas.includes(hash) ? hash : vistaInicial;
    };
    parseHash();
    window.addEventListener('hashchange', parseHash);

    const irA = (v) => {
      vista.value = v;
      location.hash = v;
    };

    // ============================================================
    // Utilidades compartidas
    // ============================================================
    const nombresMeses = {
      "01": "Enero", "02": "Febrero", "03": "Marzo", "04": "Abril",
      "05": "Mayo", "06": "Junio", "07": "Julio", "08": "Agosto",
      "09": "Septiembre", "10": "Octubre", "11": "Noviembre", "12": "Diciembre"
    };

    const palos = ['Espadas', 'Bastos', 'Copas', 'Pentáculos', 'Arcanos mayores'];

    const getSuitFromCarta = (carta) => {
      const l = carta.toLowerCase();
      if (l.includes('espadas')) return 'Espadas';
      if (l.includes('bastos')) return 'Bastos';
      if (l.includes('copas')) return 'Copas';
      if (l.includes('pentáculos') || l.includes('pentaculos')) return 'Pentáculos';
      return 'Arcanos mayores';
    };

    const obtenerClaseBadge = (tipoOPalo) => {
      if (!tipoOPalo) return '';
      const t = tipoOPalo.toLowerCase();
      if (t.includes('mayor')) return 'badge-arcanos';
      if (t.includes('basto')) return 'badge-bastos';
      if (t.includes('pentáculo') || t.includes('oro')) return 'badge-pentaculos';
      if (t.includes('espada')) return 'badge-espadas';
      if (t.includes('copa')) return 'badge-copas';
      return '';
    };

    const colorPalo = (palo) => ({
      'Espadas': '#5f7d95',
      'Bastos': '#a34e36',
      'Copas': '#3a9fb7',
      'Pentáculos': '#d4af37',
      'Arcanos mayores': '#a855f7'
    }[palo] || 'var(--text-muted)');

    const hoy = new Date();
    const anioActual = hoy.getFullYear();
    const mesActualStr = String(hoy.getMonth() + 1).padStart(2, '0');
    const hoyString = String(hoy.getDate()).padStart(2, '0') + '.' + mesActualStr + '.' + anioActual;

    // ---------- Fusionar pendientes guardados en localStorage ----------
    const CLAVE_PENDIENTES_REGISTROS = 'tarotlog_pendientes_registros';
    const CLAVE_ULTIMO_MAZO = 'tarotlog_ultimo_mazo';
    const MAZOS_BASE = [
      'El gran tarot esotérico', 'Lost Hollow Tarot', 'Maravilla Tarot',
      'Night Sun Tarot', 'Pagan Otherworlds', 'Tarot del Toro', 'Goetia'
    ];
    const leerUltimoMazo = () => {
      try { return localStorage.getItem(CLAVE_ULTIMO_MAZO) || ''; }
      catch (e) { return ''; }
    };
    const leerPendientesRegistros = () => {
      try { return JSON.parse(localStorage.getItem(CLAVE_PENDIENTES_REGISTROS) || '[]'); }
      catch (e) { return []; }
    };

    // Identifica una entrada por fecha + carta
    const clavePend = (r) => `${r.fecha}|${(r.carta || '').trim().toLowerCase()}`;

    // `registros` todavía solo contiene lo que viene del repo (cartas_2026.js)
    const clavesRepo = new Set(registros.map(clavePend));
    const yaSubido = (r) => clavesRepo.has(clavePend(r));

    const pendientesRegistrosIniciales = leerPendientesRegistros();
    const pendientesNuevos = pendientesRegistrosIniciales.filter(r => !yaSubido(r));
    const numSinSubir = pendientesNuevos.length;
    const numYaSubidos = pendientesRegistrosIniciales.length - numSinSubir;

    // Solo se fusionan los que NO están ya en el repo (evita duplicados)
    if (pendientesNuevos.length) {
      registros.push(...pendientesNuevos);
      registros.sort((a, b) => parseFecha(b.fecha) - parseFecha(a.fecha));
    }

    const mazosConocidos = [...new Set([...MAZOS_BASE, ...registros.map(r => r.mazo).filter(Boolean)])];

    // `registros` y `especiales` vienen de cartas.js / cartas_2026.js (scope global, no cambian tras cargar)
    const entradasTotales = registros.length;

    const contadorCartas = registros.reduce((acc, item) => {
      acc[item.carta] = (acc[item.carta] || 0) + 1;
      return acc;
    }, {});
    const cartasDistintas = Object.keys(contadorCartas).length;
    const maxRepeticiones = registros.length ? Math.max(...Object.values(contadorCartas)) : 0;
    const cartasFrecuentes = registros.length
      ? Object.entries(contadorCartas).filter(([, c]) => c === maxRepeticiones).map(([c]) => c)
      : ['N/A'];

    const getMostRepeated = (counts) => {
      const entries = Object.entries(counts);
      if (!entries.length) return 'N/A';
      const max = Math.max(...entries.map(([, c]) => c));
      return entries.filter(([, c]) => c === max).map(([s]) => s).join(', ') + ` (${max})`;
    };

    const suitCount = registros.reduce((acc, item) => {
      const s = getSuitFromCarta(item.carta);
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    }, {});
    const paloFrecuente = getMostRepeated(suitCount);

    const racha = (() => {
      const fmt = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const fechas = new Set(registros.map(r => {
        const [d, m, y] = r.fecha.split('.');
        return `${y}-${m}-${d}`;
      }));
      let cursor = new Date();
      if (!fechas.has(fmt(cursor))) cursor.setDate(cursor.getDate() - 1);
      let n = 0;
      while (fechas.has(fmt(cursor))) {
        n++;
        cursor.setDate(cursor.getDate() - 1);
      }
      return n;
    })();

    const registradoHoy = registros.some(r => r.fecha === hoyString);
    const registroHoy = registros.find(r => r.fecha === hoyString) || null;

    const ultimasEntradas = registros.slice(0, 5);

    // ---------- Gráfica de palos del mes (opcional: ya no se pinta en ninguna vista) ----------
    const graficaPalosMesHtml = (() => {
      const registrosMes = registros.filter(item => {
        const [, m, y] = item.fecha.split('.').map(Number);
        return y === anioActual && m === hoy.getMonth() + 1;
      });
      const counts = registrosMes.reduce((acc, item) => {
        const s = getSuitFromCarta(item.carta);
        acc[s] = (acc[s] || 0) + 1;
        return acc;
      }, {});
      const total = Object.values(counts).reduce((s, c) => s + c, 0);
      let html = '<div class="chart-title">Distribución de palos este mes</div>';
      if (!total) {
        html += '<p class="fallback-message">No hay datos para este mes.</p>';
        return html;
      }
      palos.forEach(suit => {
        const count = counts[suit] || 0;
        const percent = total > 0 ? Math.round((count / total) * 100) : 0;
        const barWidth = percent === 0 ? '1px' : `${percent}%`;
        const barColor = percent === 0 ? 'var(--accent-glow)' : 'var(--accent)';
        html += `
          <div class="chart-bar">
            <span class="chart-label">${suit}</span>
            <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${barWidth};background:${barColor}"></div></div>
            <span class="chart-percent">${percent}%</span>
          </div>`;
      });
      return html;
    })();

    // ---------- Gráfica de tendencia anual (opcional: ya no se pinta en ninguna vista) ----------
    const graficaAnualHtml = (() => {
      const registrosAnio = registros.filter(item => {
        const [, , y] = item.fecha.split('.').map(Number);
        return y === anioActual;
      });
      if (registrosAnio.length === 0) {
        return '<div class="chart-title">Tendencia anual (% mensual)</div><p class="fallback-message">Aún no hay registros este año.</p>';
      }

      const mesActual = hoy.getMonth();
      const mesesDelAnio = Array.from({ length: 12 }, () => ({
        Espadas: 0, Bastos: 0, Copas: 0, "Pentáculos": 0, "Arcanos mayores": 0, total: 0
      }));

      registrosAnio.forEach(item => {
        const [, mes] = item.fecha.split('.').map(Number);
        const idx = mes - 1;
        const suit = getSuitFromCarta(item.carta);
        mesesDelAnio[idx][suit]++;
        mesesDelAnio[idx].total++;
      });

      const width = 700, height = 240;
      const paddingLeft = 42, paddingRight = 16, paddingTop = 16, paddingBottom = 32;
      const chartWidth = width - paddingLeft - paddingRight;
      const chartHeight = height - paddingTop - paddingBottom;

      const coloresPalos = {
        Bastos: "#a34e36", "Pentáculos": "#d4af37", Espadas: "#5f7d95",
        Copas: "#3a9fb7", "Arcanos mayores": "#a855f7"
      };

      const lineasPuntos = { Espadas: [], Bastos: [], Copas: [], "Pentáculos": [], "Arcanos mayores": [] };

      mesesDelAnio.forEach((mes, idx) => {
        if (idx > mesActual) {
          for (const p in lineasPuntos) lineasPuntos[p].push(null);
          return;
        }
        const x = paddingLeft + (idx / 11) * chartWidth;
        for (const palo in lineasPuntos) {
          if (mes.total === 0) { lineasPuntos[palo].push(null); continue; }
          const porcentaje = (mes[palo] / mes.total) * 100;
          const y = paddingTop + chartHeight - (porcentaje / 100) * chartHeight;
          lineasPuntos[palo].push({ x, y });
        }
      });

      function crearPathSuave(puntos) {
        let d = '', segmento = [];
        function dibujarSegmento(seg) {
          if (seg.length === 0) return;
          if (seg.length === 1) { d += `M ${seg[0].x} ${seg[0].y}`; return; }
          d += `M ${seg[0].x} ${seg[0].y}`;
          for (let i = 1; i < seg.length; i++) {
            const p0 = seg[i - 1], p1 = seg[i];
            const cx = (p0.x + p1.x) / 2;
            d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
          }
        }
        puntos.forEach(p => { if (p) segmento.push(p); else { dibujarSegmento(segmento); segmento = []; } });
        dibujarSegmento(segmento);
        return d;
      }

      let svg = `<svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;display:block;">`;

      for (let i = 0; i <= 4; i++) {
        const porcentaje = i * 25;
        const y = paddingTop + chartHeight - (porcentaje / 100) * chartHeight;
        svg += `<line x1="${paddingLeft}" y1="${y}" x2="${width - paddingRight}" y2="${y}" stroke="rgba(255,255,255,0.08)" stroke-width="1" stroke-dasharray="4,4"/>
          <text x="${paddingLeft - 8}" y="${y + 4}" font-size="10" text-anchor="end" fill="#9aa5c0">${porcentaje}%</text>`;
      }

      for (const palo in lineasPuntos) {
        const d = crearPathSuave(lineasPuntos[palo]);
        if (!d) continue;
        svg += `<path d="${d}" fill="none" stroke="${coloresPalos[palo]}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
        lineasPuntos[palo].forEach(p => {
          if (!p) return;
          svg += `<circle cx="${p.x}" cy="${p.y}" r="3.5" fill="${coloresPalos[palo]}"/>`;
        });
      }

      const nombresCortos = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
      nombresCortos.forEach((nombre, idx) => {
        const x = paddingLeft + (idx / 11) * chartWidth;
        svg += `<text x="${x}" y="${height - paddingBottom + 18}" font-size="10" text-anchor="middle" fill="#9aa5c0">${nombre}</text>`;
      });
      svg += `</svg>`;

      let leyenda = '<div class="chart-legend">';
      for (const palo in coloresPalos) {
        leyenda += `<div class="legend-item"><span class="legend-color" style="background:${coloresPalos[palo]}"></span><span class="legend-text">${palo}</span></div>`;
      }
      leyenda += '</div>';

      return `<div class="chart-title">Tendencia anual (% mensual)</div>${svg}${leyenda}`;
    })();

    // ============================================================
    // DIARIO
    // ============================================================
    // "4 - Gamigin - Reina de pentáculos" -> { num, nombre, carta } (solo mazo Goetia)
    const partirGoetia = (item) => {
      if (!(item.mazo || '').toLowerCase().includes('goetia')) return null;
      const m = item.carta.match(/^(\d+)\s*-\s*(.+?)\s*-\s*(.+)$/);
      return m ? { num: m[1], nombre: m[2], carta: m[3] } : null;
    };

    const filtroDiarioTexto = ref('');
    const filtroDiarioPalo = ref('');
    const filtroCartaActiva = ref(null);

    const registrosFiltrados = computed(() => {
      if (filtroCartaActiva.value) {
        const objetivo = filtroCartaActiva.value.toLowerCase();
        return registros.filter(r => r.carta.trim().toLowerCase() === objetivo);
      }
      return registros.filter(r => {
        const texto = (r.carta + ' ' + r.nota + ' ' + (r.mazo || '')).toLowerCase();
        const coincideTexto = !filtroDiarioTexto.value || texto.includes(filtroDiarioTexto.value.toLowerCase());
        const coincidePalo = !filtroDiarioPalo.value || getSuitFromCarta(r.carta) === filtroDiarioPalo.value;
        return coincideTexto && coincidePalo;
      });
    });

    const registrosAgrupados = computed(() => {
      const grupos = [];
      const mapa = new Map();
      registrosFiltrados.value.forEach(item => {
        const [, mes, anio] = item.fecha.split('.');
        const clave = `${mes}.${anio}`;
        if (!mapa.has(clave)) {
          const grupo = { clave, nombre: `${nombresMeses[mes]} ${anio}`, items: [] };
          mapa.set(clave, grupo);
          grupos.push(grupo);
        }
        mapa.get(clave).items.push(item);
      });
      grupos.forEach((g, i) => { g.esPrimero = i === 0; });
      return grupos;
    });

    const toggleHistorial = (carta) => {
      const limpio = carta.trim();
      filtroCartaActiva.value = (filtroCartaActiva.value && filtroCartaActiva.value.toLowerCase() === limpio.toLowerCase())
        ? null : limpio;
    };

    const verEnDiario = (carta) => {
      irA('diario');
      filtroCartaActiva.value = carta.trim();
    };

    // Mini calendario: últimos 3 meses (el actual queda el último del array = más a la derecha)
    const generarMesCalendario = (anio, mesIdx) => {
      const diasEnMes = new Date(anio, mesIdx + 1, 0).getDate();
      const primerDiaSemana = (new Date(anio, mesIdx, 1).getDay() + 6) % 7; // lunes=0
      const mapaPorDia = {};

      registros.forEach(r => {
        const [d, m, y] = r.fecha.split('.').map(Number);
        if (y === anio && m === mesIdx + 1) mapaPorDia[d] = r;
      });

      const celdas = [];
      for (let i = 0; i < primerDiaSemana; i++) celdas.push(null);

      for (let d = 1; d <= diasEnMes; d++) {
        const reg = mapaPorDia[d];
        const esHoy = anio === hoy.getFullYear() && mesIdx === hoy.getMonth() && d === hoy.getDate();
        celdas.push(reg
          ? { dia: d, carta: reg.carta, nota: reg.nota, palo: getSuitFromCarta(reg.carta), esHoy }
          : { dia: d, vacio: true, esHoy });
      }

      const fechaRef = new Date(anio, mesIdx, 1);
      const nombreMes = fechaRef.toLocaleDateString('es-ES', { month: 'long' });
      const nombreCapitalizado = nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1);

      return { clave: `${anio}-${mesIdx}`, nombre: nombreCapitalizado, anio, dias: celdas };
    };

    const ultimosTresMeses = computed(() => {
      const meses = [];
      for (let i = 2; i >= 0; i--) {
        const ref = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
        meses.push(generarMesCalendario(ref.getFullYear(), ref.getMonth()));
      }
      return meses;
    });

    // ============================================================
    // GLOSARIO (fuente compartida en glosario.js)
    // ============================================================
    const glosarioCompleto = window.GLOSARIO_DATA || [];

    const filtroGlosarioTexto = ref('');
    const filtroGlosarioCategoria = ref('todas');

    const categoriasGlosario = computed(() => {
      const orden = ['Arcanos Mayores', 'Elementos', 'Numerología', 'Astrología', 'Símbolos', 'Colores', 'Animales', 'Cabalá', 'Ars Goetia'];
      const presentes = new Set(glosarioCompleto.map(item => item.categoria));
      return orden.filter(c => presentes.has(c));
    });

    const glosarioFiltrado = computed(() => {
      const q = filtroGlosarioTexto.value.trim().toLowerCase();
      return glosarioCompleto
        .filter(item => {
          const coincideTexto = !q || (item.palabra + ' ' + item.definicion).toLowerCase().includes(q);
          const coincideCategoria = filtroGlosarioCategoria.value === 'todas' || item.categoria === filtroGlosarioCategoria.value;
          return coincideTexto && coincideCategoria;
        })
        .sort((a, b) => a.palabra.localeCompare(b.palabra, 'es'));
    });

    // Agrupado por letra inicial, para la vista compacta con salto alfabético
    const glosarioAgrupadoPorLetra = computed(() => {
      const grupos = [];
      const mapa = new Map();
      glosarioFiltrado.value.forEach(item => {
        const letra = item.palabra.charAt(0).toUpperCase();
        if (!mapa.has(letra)) {
          const grupo = { letra, items: [] };
          mapa.set(letra, grupo);
          grupos.push(grupo);
        }
        mapa.get(letra).items.push(item);
      });
      return grupos;
    });

    const letrasDisponibles = computed(() => glosarioAgrupadoPorLetra.value.map(g => g.letra));

    const irALetra = (letra) => {
      const el = document.getElementById('gloss-letra-' + letra);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const claseBadgeGlosario = (categoria) => ({
      'Elementos': 'badge-gloss-elementos',
      'Numerología': 'badge-gloss-numerologia',
      'Astrología': 'badge-gloss-astrologia',
      'Símbolos': 'badge-gloss-simbolos',
      'Colores': 'badge-gloss-colores',
      'Animales': 'badge-gloss-animales'
    }[categoria] || '');

    // ============================================================
    // TEST DE GLOSARIO
    // ============================================================

    // Dificultades base; el número de preguntas se ajusta al tamaño de la
    // categoría elegida (por si fuera pequeña).
    const testDificultadesBase = [
      { id: 'facil',   nombre: 'Fácil',   preguntas: 5,  descripcion: 'Conceptos básicos y símbolos' },
      { id: 'media',   nombre: 'Media',   preguntas: 10, descripcion: 'Añade valores numéricos y cartas asociadas' },
      { id: 'dificil', nombre: 'Difícil', preguntas: 20, descripcion: 'Elementos de los signos y significados cabalísticos' },
      { id: 'maestro', nombre: 'Maestro', preguntas: 30, descripcion: 'Preguntas inversas y distractores muy parecidos' }
    ];

    // Categoría elegida (se recuerda entre sesiones)
    const CLAVE_TEST_CATEGORIA = 'tarotlog_test_categoria';
    const leerCategoriaTest = () => {
      try { return localStorage.getItem(CLAVE_TEST_CATEGORIA) || 'todas'; }
      catch (e) { return 'todas'; }
    };
    const testCategoria = ref(leerCategoriaTest());
    if (testCategoria.value !== 'todas' && !categoriasGlosario.value.includes(testCategoria.value)) {
      testCategoria.value = 'todas';
    }

    const elegirCategoriaTest = (cat) => {
      testCategoria.value = cat;
      try { localStorage.setItem(CLAVE_TEST_CATEGORIA, cat); } catch (e) {}
    };

    const poolTest = computed(() =>
      testCategoria.value === 'todas'
        ? glosarioCompleto
        : glosarioCompleto.filter(i => i.categoria === testCategoria.value)
    );

    const categoriasTestOpciones = computed(() => [
      { id: 'todas', nombre: 'Todas', total: glosarioCompleto.length },
      ...categoriasGlosario.value.map(c => ({
        id: c, nombre: c, total: glosarioCompleto.filter(i => i.categoria === c).length
      }))
    ]);

    const testDificultadesDisponibles = computed(() =>
      testDificultadesBase.map(d => ({ ...d, preguntas: Math.min(d.preguntas, poolTest.value.length) }))
    );

    const testEstado = ref('seleccion'); // 'seleccion' | 'jugando' | 'resultado'
    const testDificultadSeleccionada = ref(null);
    const testPreguntas = ref([]);
    const testIndiceActual = ref(0);
    const testPuntuacion = ref(0);
    const compartiendoTest = ref(false);

    const barajar = (array) => {
      const copia = [...array];
      for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
      }
      return copia;
    };

    const capitalizar = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const nombreItem = (i) => capitalizar(i.palabra);
    const esSimbolica = (i) => i.categoria === 'Astrología' || i.categoria === 'Cabalá';

    // Datos "escondidos" dentro de las definiciones
    const extraerCarta = (d) => { const m = d.match(/Se asocia (?:tradicionalmente )?con ([^.]+)\./); return m ? m[1].trim() : null; };
    const extraerGlifo = (d) => { const m = d.match(/Simbolizado por (\S+?)\./); return m ? m[1] : null; };
    const extraerValor = (d) => { const m = d.match(/valor numérico (\d+)/); return m ? m[1] : null; };
    const extraerElemento = (d) => { const m = d.match(/Signo de (fuego|tierra|aire|agua)/i); return m ? m[1].toLowerCase() : null; };
    const extraerRepresenta = (d) => { const m = d.match(/Representa ([^.]+)\./); return m ? capitalizar(m[1].trim()) : null; };
    const esSigno = (i) => i.categoria === 'Astrología' && !!extraerElemento(i.definicion);

    const etiquetaCategoria = {
      'Elementos': 'elemento', 'Numerología': 'número', 'Símbolos': 'símbolo',
      'Colores': 'color', 'Animales': 'animal'
    };

    // 1 correcta + 3 distractores únicos; null si no hay suficientes
    const construirOpciones = (correcto, candidatos) => {
      const unicos = [...new Set(candidatos.filter(t => t && t !== correcto))];
      if (unicos.length < 3) return null;
      return barajar([
        { texto: correcto, esCorrecta: true },
        ...barajar(unicos).slice(0, 3).map(t => ({ texto: t, esCorrecta: false }))
      ]);
    };

    const mismaCategoria = (item) => glosarioCompleto.filter(i => i.categoria === item.categoria);

    const generadoresTest = {
      // Término -> definición (solo términos no simbólicos)
      significado: (item) => {
        if (esSimbolica(item)) return null;
        const opciones = construirOpciones(item.definicion, glosarioCompleto.map(i => i.definicion));
        return opciones && { enunciado: '¿Qué significa?', destacado: `"${nombreItem(item)}"`, respuestaCorrecta: item.definicion, opciones, grande: false };
      },
      // Definición -> término
      inverso: (item) => {
        if (esSimbolica(item)) return null;
        const opciones = construirOpciones(nombreItem(item), mismaCategoria(item).map(nombreItem));
        return opciones && {
          enunciado: `¿Qué ${etiquetaCategoria[item.categoria] || 'término'} corresponde a esta definición?`,
          destacado: item.definicion, respuestaCorrecta: nombreItem(item), opciones, grande: false
        };
      },
      // Símbolo (♈, א…) -> nombre
      glifo: (item) => {
        const glifo = esSimbolica(item) && extraerGlifo(item.definicion);
        if (!glifo) return null;
        const opciones = construirOpciones(nombreItem(item), mismaCategoria(item).map(nombreItem));
        return opciones && {
          enunciado: item.categoria === 'Cabalá' ? '¿Qué letra hebrea es esta?' : '¿A qué signo, planeta o astro pertenece este símbolo?',
          destacado: glifo, respuestaCorrecta: nombreItem(item), opciones, grande: true
        };
      },
      // Valor numérico -> letra hebrea
      valor: (item) => {
        const valor = item.categoria === 'Cabalá' && extraerValor(item.definicion);
        if (!valor) return null;
        const opciones = construirOpciones(nombreItem(item), mismaCategoria(item).map(nombreItem));
        return opciones && {
          enunciado: '¿Qué letra hebrea tiene este valor numérico?',
          destacado: valor, respuestaCorrecta: nombreItem(item), opciones, grande: true
        };
      },
      // Letra / signo / planeta -> carta del tarot
      carta: (item) => {
        const carta = esSimbolica(item) && extraerCarta(item.definicion);
        if (!carta) return null;
        const cartasPosibles = mismaCategoria(item).map(i => extraerCarta(i.definicion));
        const opciones = construirOpciones(carta, cartasPosibles);
        if (!opciones) return null;
        const glifo = extraerGlifo(item.definicion);
        return {
          enunciado: `¿Con qué carta del tarot se asocia ${item.categoria === 'Cabalá' ? 'esta letra hebrea' : 'este signo o astro'}?`,
          destacado: glifo ? `${glifo}  ${nombreItem(item)}` : nombreItem(item),
          respuestaCorrecta: carta, opciones, grande: true
        };
      },
      // Maestro: definición correcta entre definiciones de la MISMA categoría
      significadoCategoria: (item) => {
        if (esSimbolica(item)) return null;
        const opciones = construirOpciones(item.definicion, mismaCategoria(item).map(i => i.definicion));
        return opciones && { enunciado: '¿Qué significa?', destacado: `"${nombreItem(item)}"`, respuestaCorrecta: item.definicion, opciones, grande: false };
      },
      // Carta -> letra / signo / astro
      cartaInversa: (item) => {
        const carta = esSimbolica(item) && extraerCarta(item.definicion);
        if (!carta) return null;
        const opciones = construirOpciones(nombreItem(item), mismaCategoria(item).map(nombreItem));
        return opciones && {
          enunciado: `¿Qué ${item.categoria === 'Cabalá' ? 'letra hebrea' : 'signo o astro'} se asocia tradicionalmente con esta carta?`,
          destacado: carta, respuestaCorrecta: nombreItem(item), opciones, grande: true
        };
      },
      // Letra hebrea -> valor numérico
      valorInverso: (item) => {
        const valor = item.categoria === 'Cabalá' && extraerValor(item.definicion);
        if (!valor) return null;
        const opciones = construirOpciones(valor, mismaCategoria(item).map(i => extraerValor(i.definicion)));
        return opciones && {
          enunciado: '¿Qué valor numérico tiene esta letra hebrea?',
          destacado: `${extraerGlifo(item.definicion) || ''}  ${nombreItem(item)}`.trim(),
          respuestaCorrecta: valor, opciones, grande: true
        };
      },
      // Nombre -> símbolo (♈, א…)
      glifoInverso: (item) => {
        const glifo = esSimbolica(item) && extraerGlifo(item.definicion);
        if (!glifo) return null;
        const opciones = construirOpciones(glifo, mismaCategoria(item).map(i => extraerGlifo(i.definicion)));
        return opciones && {
          enunciado: item.categoria === 'Cabalá' ? '¿Cuál es el símbolo de esta letra hebrea?' : '¿Cuál es el símbolo de este signo o astro?',
          destacado: nombreItem(item), respuestaCorrecta: glifo, opciones, grande: true, opcionesGrandes: true
        };
      },
      // Letra hebrea -> qué representa
      representa: (item) => {
        const r = item.categoria === 'Cabalá' && extraerRepresenta(item.definicion);
        if (!r) return null;
        const opciones = construirOpciones(r, mismaCategoria(item).map(i => extraerRepresenta(i.definicion)));
        return opciones && {
          enunciado: '¿Qué representa esta letra hebrea?',
          destacado: `${extraerGlifo(item.definicion) || ''}  ${nombreItem(item)}`.trim(),
          respuestaCorrecta: r, opciones, grande: true
        };
      },
      // Qué representa -> letra hebrea
      representaInverso: (item) => {
        const r = item.categoria === 'Cabalá' && extraerRepresenta(item.definicion);
        if (!r) return null;
        const opciones = construirOpciones(nombreItem(item), mismaCategoria(item).map(nombreItem));
        return opciones && { enunciado: '¿Qué letra hebrea representa esto?', destacado: r, respuestaCorrecta: nombreItem(item), opciones, grande: false };
      },
      // Signo -> elemento
      elementoSigno: (item) => {
        const el = esSigno(item) && extraerElemento(item.definicion);
        if (!el) return null;
        const opciones = construirOpciones(capitalizar(el), ['Fuego', 'Tierra', 'Aire', 'Agua']);
        return opciones && {
          enunciado: '¿De qué elemento es este signo?',
          destacado: `${extraerGlifo(item.definicion) || ''}  ${nombreItem(item)}`.trim(),
          respuestaCorrecta: capitalizar(el), opciones, grande: true
        };
      },
      // Elemento -> signo (distractores de otros elementos)
      signoElemento: (item) => {
        const el = esSigno(item) && extraerElemento(item.definicion);
        if (!el) return null;
        const distractores = glosarioCompleto
          .filter(i => esSigno(i) && extraerElemento(i.definicion) !== el)
          .map(nombreItem);
        const opciones = construirOpciones(nombreItem(item), distractores);
        return opciones && {
          enunciado: '¿Cuál de estos signos pertenece al elemento…?',
          destacado: capitalizar(el), respuestaCorrecta: nombreItem(item), opciones, grande: true
        };
      }
    };

    const tiposPorDificultad = {
      facil:   ['significado', 'inverso', 'glifo'],
      media:   ['significado', 'inverso', 'glifo', 'valor', 'carta'],
      dificil: ['inverso', 'carta', 'valor', 'glifo', 'elementoSigno', 'representa'],
      maestro: ['significadoCategoria', 'inverso', 'cartaInversa', 'valorInverso', 'glifoInverso',
                'representa', 'representaInverso', 'signoElemento']
    };

    const iniciarTest = (dificultadId) => {
      const dificultad = testDificultadesDisponibles.value.find(d => d.id === dificultadId);
      if (!dificultad || poolTest.value.length === 0) return;

      const permitidos = tiposPorDificultad[dificultadId] || tiposPorDificultad.media;
      const preguntas = [];

      for (const item of barajar(poolTest.value)) {
        if (preguntas.length >= dificultad.preguntas) break;
        for (const tipo of barajar(permitidos)) {
          const q = generadoresTest[tipo](item);
          if (q) {
            preguntas.push({ ...q, tipo, categoria: item.categoria, respondida: false, opcionElegida: null });
            break;
          }
        }
      }

      testPreguntas.value = preguntas;
      testDificultadSeleccionada.value = dificultad;
      testIndiceActual.value = 0;
      testPuntuacion.value = 0;
      testEstado.value = 'jugando';
    };

    const repetirTest = () => iniciarTest(testDificultadSeleccionada.value.id);

    const descripcionConfigTest = computed(() => {
      const cat = testCategoria.value === 'todas' ? 'Todas las categorías' : testCategoria.value;
      return `${testDificultadSeleccionada.value ? testDificultadSeleccionada.value.nombre : ''} · ${cat}`;
    });

    const preguntaActualTest = computed(() => testPreguntas.value[testIndiceActual.value] || null);

    const responderTest = (opcion) => {
      const pregunta = preguntaActualTest.value;
      if (!pregunta || pregunta.respondida) return;
      pregunta.respondida = true;
      pregunta.opcionElegida = opcion;
      if (opcion.esCorrecta) testPuntuacion.value++;
    };

    const siguientePreguntaTest = () => {
      if (testIndiceActual.value < testPreguntas.value.length - 1) {
        testIndiceActual.value++;
      } else {
        testEstado.value = 'resultado';
      }
    };

    const reiniciarTest = () => {
      testEstado.value = 'seleccion';
      testDificultadSeleccionada.value = null;
      testPreguntas.value = [];
      testIndiceActual.value = 0;
      testPuntuacion.value = 0;
    };

    const porcentajeAciertosTest = computed(() => {
      if (!testPreguntas.value.length) return 0;
      return Math.round((testPuntuacion.value / testPreguntas.value.length) * 100);
    });

    const mensajeResultadoTest = computed(() => {
      const pct = porcentajeAciertosTest.value;
      if (pct === 100) return '¡Perfecto! Dominas el glosario del tarot por completo.';
      if (pct >= 80) return '¡Muy bien! Tienes un conocimiento sólido del glosario.';
      if (pct >= 50) return 'Vas por buen camino, sigue repasando el glosario.';
      return 'Te vendría bien repasar más el glosario. ¡Sigue practicando!';
    });

    // Genera una imagen PNG (vía canvas) con el resultado del test, lista para compartir o descargar.
    const generarImagenResultadoTest = () => new Promise((resolve) => {
      const width = 900, height = 600;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');

      const gradiente = ctx.createLinearGradient(0, 0, width, height);
      gradiente.addColorStop(0, '#05060b');
      gradiente.addColorStop(0.5, '#0b0d16');
      gradiente.addColorStop(1, '#05060b');
      ctx.fillStyle = gradiente;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = 'rgba(212, 175, 55, 0.5)';
      ctx.lineWidth = 3;
      ctx.strokeRect(12, 12, width - 24, height - 24);

      ctx.textAlign = 'center';

      ctx.fillStyle = '#d4af37';
      ctx.font = '700 34px Georgia, serif';
      ctx.fillText('🔮 TAROT LOG', width / 2, 95);

      ctx.fillStyle = '#f4d35e';
      ctx.font = '600 26px Georgia, serif';
      ctx.fillText('Test de Glosario', width / 2, 138);

      ctx.fillStyle = '#9aa5c0';
      ctx.font = '400 18px sans-serif';
      ctx.fillText(descripcionConfigTest.value, width / 2, 172);

      ctx.fillStyle = '#f1f5f9';
      ctx.font = '700 96px Georgia, serif';
      ctx.fillText(`${testPuntuacion.value} / ${testPreguntas.value.length}`, width / 2, 310);

      ctx.fillStyle = '#d4af37';
      ctx.font = '600 40px Georgia, serif';
      ctx.fillText(`${porcentajeAciertosTest.value}% de aciertos`, width / 2, 368);

      // Mensaje final con ajuste simple de línea, por si es largo
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '400 20px sans-serif';
      const palabras = mensajeResultadoTest.value.split(' ');
      let linea = '', y = 420;
      const maxAncho = width - 120;
      palabras.forEach(palabra => {
        const pruebaLinea = linea ? `${linea} ${palabra}` : palabra;
        if (ctx.measureText(pruebaLinea).width > maxAncho) {
          ctx.fillText(linea, width / 2, y);
          linea = palabra;
          y += 28;
        } else {
          linea = pruebaLinea;
        }
      });
      if (linea) ctx.fillText(linea, width / 2, y);

      ctx.fillStyle = '#9aa5c0';
      ctx.font = '400 14px sans-serif';
      ctx.fillText(new Date().toLocaleDateString('es-ES'), width / 2, height - 30);

      canvas.toBlob(blob => resolve(blob), 'image/png');
    });

    const compartirResultadoTest = async () => {
      compartiendoTest.value = true;
      try {
        const blob = await generarImagenResultadoTest();
        const textoCompartir = `🔮 He sacado ${testPuntuacion.value}/${testPreguntas.value.length} (${porcentajeAciertosTest.value}%) en el Test de Glosario de Tarot Log · ${descripcionConfigTest.value}`;
        const archivo = new File([blob], 'tarot-log-test-glosario.png', { type: 'image/png' });

        if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
          await navigator.share({ title: 'Test de Glosario - Tarot Log', text: textoCompartir, files: [archivo] });
        } else if (navigator.share) {
          await navigator.share({ title: 'Test de Glosario - Tarot Log', text: textoCompartir });
        } else {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'tarot-log-test-glosario.png';
          a.click();
          URL.revokeObjectURL(url);
        }
      } catch (e) {
        if (e.name !== 'AbortError') {
          console.error('Error al compartir el resultado del test', e);
          alert('No se pudo compartir el resultado.');
        }
      } finally {
        compartiendoTest.value = false;
      }
    };

    // ============================================================
    // AÑADIR (formulario + localStorage + exportación)
    // ============================================================
    const pendientesRegistros = ref(pendientesRegistrosIniciales);

    const hoyISO = `${hoy.getFullYear()}-${mesActualStr}-${String(hoy.getDate()).padStart(2, '0')}`;

    const mazoPorDefecto = leerUltimoMazo() || (registros.find(r => r.mazo) || {}).mazo || '';
    const formRegistro = ref({ fecha: hoyISO, carta: '', nota: '', mazo: mazoPorDefecto });

    // --- Ayuda Goetia: sugerencia por número + rellenar desde el glosario ---
    const formatearCartaGoetia = (raw) => {
      const c = raw.trim();

      // Arcano mayor: "V - El Papa" -> "El Papa (V)"
      let m = c.match(/^([IVXL]+)\s*-\s*(.+)$/);
      if (m) return `${m[2]} (${m[1]})`;

      // Numerales: "Copas 09" -> "09 de copas" · "Copas 01" -> "As de copas"
      m = c.match(/^(Bastos|Copas|Oros|Espadas)\s+(\d{2})$/i);
      if (m) {
        const palo = m[1].toLowerCase() === 'oros' ? 'pentáculos' : m[1].toLowerCase();
        return m[2] === '01' ? `As de ${palo}` : `${m[2]} de ${palo}`;
      }

      // Figuras: "Paje de Bastos" -> "Sota de bastos", "Reina de Oros" -> "Reina de pentáculos"
      m = c.match(/^(Rey|Reina|Paje|Caballero) de (Bastos|Copas|Oros|Espadas)$/i);
      if (m) {
        const figura = m[1].toLowerCase() === 'paje' ? 'Sota' : capitalizar(m[1].toLowerCase());
        const palo = m[2].toLowerCase() === 'oros' ? 'pentáculos' : m[2].toLowerCase();
        return `${figura} de ${palo}`;
      }

      return c; // El Loco, etc.
    };

    const parseGoetia = (item) => {
      if (item.categoria !== 'Ars Goetia') return null;
      const d = item.definicion;
      const num = (d.match(/Demonio nº (\d+)/i) || d.match(/Nº (\d+)/i) || [])[1];
      const carta = (d.match(/Carta: ([^.]+)\./) || [])[1];
      if (!num || !carta) return null;
      const n = Number(num);
      const cartaFmt = formatearCartaGoetia(carta);
      return {
        num: n,
        nombre: item.palabra,
        significado: (d.match(/Significado: ([^.]+)\./) || [])[1] || '',
        naturaleza: (d.match(/Naturaleza: ([^.]+)\./) || [])[1] || '',
        texto: `${n} - ${item.palabra} - ${cartaFmt}`
      };
    };

    const goetiaPorNumero = {};
    glosarioCompleto.forEach(item => {
      const g = parseGoetia(item);
      if (g) goetiaPorNumero[g.num] = g;
    });

    const mazoEsGoetia = computed(() => formRegistro.value.mazo.trim().toLowerCase().includes('goetia'));

    // Si el mazo es Goetia y la carta empieza por un número, propone la carta completa
    const sugerenciaGoetia = computed(() => {
      if (!mazoEsGoetia.value) return null;
      const m = formRegistro.value.carta.match(/^\s*(\d{1,2})(?!\d)/);
      if (!m) return null;
      const s = goetiaPorNumero[Number(m[1])];
      if (!s || formRegistro.value.carta.trim() === s.texto) return null;
      return s;
    });

    const aplicarSugerenciaGoetia = () => {
      if (sugerenciaGoetia.value) formRegistro.value.carta = sugerenciaGoetia.value.texto;
    };

    // Desde el glosario: rellena el formulario y salta a "Añadir"
    const esCartaUsable = (item) => item.categoria === 'Arcanos Mayores' || item.categoria === 'Ars Goetia';

    const usarEnFormulario = (item) => {
      if (item.categoria === 'Ars Goetia') {
        const g = parseGoetia(item);
        if (!g) return;
        formRegistro.value.carta = g.texto;
        formRegistro.value.mazo = 'Goetia';
      } else {
        formRegistro.value.carta = capitalizar(item.palabra);
      }
      irA('anadir');
    };

    const guardarRegistro = () => {
      if (!formRegistro.value.carta.trim()) { alert('Indica la carta.'); return; }
      const [y, m, d] = formRegistro.value.fecha.split('-');
      const mazo = formRegistro.value.mazo.trim();
      const nuevo = { fecha: `${d}.${m}.${y}`, carta: formRegistro.value.carta.trim(), nota: formRegistro.value.nota.trim() };
      if (mazo) nuevo.mazo = mazo;
      try { localStorage.setItem(CLAVE_ULTIMO_MAZO, mazo); } catch (e) {}
      const actuales = leerPendientesRegistros();
      actuales.push(nuevo);
      localStorage.setItem(CLAVE_PENDIENTES_REGISTROS, JSON.stringify(actuales));
      location.reload();
    };

    const borrarPendienteRegistro = (idx) => {
      const actuales = leerPendientesRegistros();
      actuales.splice(idx, 1);
      localStorage.setItem(CLAVE_PENDIENTES_REGISTROS, JSON.stringify(actuales));
      location.reload();
    };

    const limpiarSubidos = () => {
      if (!numYaSubidos) return;
      if (!confirm(`¿Quitar de este dispositivo ${numYaSubidos} registro(s) que ya están en el repositorio?`)) return;
      const restantes = leerPendientesRegistros().filter(r => !yaSubido(r));
      localStorage.setItem(CLAVE_PENDIENTES_REGISTROS, JSON.stringify(restantes));
      location.reload();
    };

    // --- Editar nota de un pendiente ---
    const editandoIdx = ref(null);
    const notaEditada = ref('');

    const editarPendienteRegistro = (idx) => {
      editandoIdx.value = idx;
      notaEditada.value = pendientesRegistros.value[idx].nota || '';
    };

    const cancelarEdicionPendiente = () => {
      editandoIdx.value = null;
      notaEditada.value = '';
    };

    const guardarEdicionPendiente = () => {
      const actuales = leerPendientesRegistros();
      const idx = editandoIdx.value;
      if (idx === null || !actuales[idx]) { cancelarEdicionPendiente(); return; }
      actuales[idx].nota = notaEditada.value.trim();
      localStorage.setItem(CLAVE_PENDIENTES_REGISTROS, JSON.stringify(actuales));
      location.reload(); // igual que guardar/borrar: refresca diario, calendario y exportación
    };

    // --- Exportar (copiar al portapapeles + mostrar texto) ---
    const exportacion = ref(null); // { titulo, texto, instrucciones, copiado }

    const copiarAlPortapapeles = async (texto) => {
      try {
        await navigator.clipboard.writeText(texto);
        return true;
      } catch (e) {
        // Fallback para contextos sin Clipboard API
        const ta = document.createElement('textarea');
        ta.value = texto;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (_) {}
        ta.remove();
        return ok;
      }
    };

    const mostrarExportacion = async (titulo, texto, instrucciones) => {
      const copiado = await copiarAlPortapapeles(texto);
      exportacion.value = { titulo, texto, instrucciones, copiado };
    };

    const recopiarExportacion = async () => {
      if (!exportacion.value) return;
      exportacion.value.copiado = await copiarAlPortapapeles(exportacion.value.texto);
    };

    const cerrarExportacion = () => { exportacion.value = null; };

    const exportarRegistros = () => {
      const sinSubir = pendientesRegistros.value.filter(r => !yaSubido(r));
      if (!sinSubir.length) { alert('No hay registros pendientes de subir.'); return; }

      // Más recientes primero, igual que en cartas_2026.js
      const ordenados = [...sinSubir]
        .sort((a, b) => parseFecha(b.fecha) - parseFecha(a.fecha));

      const texto = ordenados.map(r =>
        `    {\n` +
        `      "fecha": ${JSON.stringify(r.fecha)},\n` +
        `      "carta": ${JSON.stringify(r.carta)},\n` +
        `      "nota": ${JSON.stringify(r.nota || '')}${r.mazo ? ',' : ''}\n` +
        (r.mazo ? `      "mazo": ${JSON.stringify(r.mazo)}\n` : '') +
        `    },`
      ).join('\n');

      mostrarExportacion(
        'Registros nuevos',
        texto + '\n',
        'Pega este texto justo debajo de la línea  "registros": [  en cartas_2026.js y haz commit.'
      );
    };

    // ============================================================
    // BÚSQUEDA GLOBAL (diario + glosario)
    // ============================================================
    const busquedaGlobal = ref('');
    const mostrarBusqueda = ref(false);
    const onBlurBusqueda = () => setTimeout(() => { mostrarBusqueda.value = false; }, 150);

    const resultadosBusqueda = computed(() => {
      const q = busquedaGlobal.value.trim().toLowerCase();
      if (q.length < 2) return [];
      const resultados = [];

      registros.forEach(r => {
        if ((r.carta + ' ' + r.nota + ' ' + (r.mazo || '')).toLowerCase().includes(q)) {
          resultados.push({ key: 'd-' + r.fecha, tipo: 'Diario', texto: `${r.fecha} · ${r.carta}`, vista: 'diario', carta: r.carta });
        }
      });

      glosarioCompleto.forEach(item => {
        if ((item.palabra + ' ' + item.definicion).toLowerCase().includes(q)) {
          resultados.push({
            key: 'g-' + item.palabra,
            tipo: 'Glosario',
            texto: item.palabra.charAt(0).toUpperCase() + item.palabra.slice(1),
            vista: 'glosario',
            termino: item.palabra
          });
        }
      });

      return resultados.slice(0, 8);
    });

    const irAResultado = (r) => {
      irA(r.vista);
      if (r.vista === 'diario') {
        filtroDiarioTexto.value = '';
        filtroCartaActiva.value = r.carta ? r.carta.trim() : null;
      }
      if (r.vista === 'glosario') {
        filtroGlosarioTexto.value = r.termino;
        filtroGlosarioCategoria.value = 'todas';
      }
      busquedaGlobal.value = '';
      mostrarBusqueda.value = false;
    };

    return {
      vista, irA, vistaInicial,
      anioActual, mesActualStr, nombresMeses, hoyString, palos, colorPalo, obtenerClaseBadge,

      especiales, entradasTotales, cartasDistintas, cartasFrecuentes, maxRepeticiones,
      paloFrecuente, racha, registradoHoy, registroHoy, ultimasEntradas,
      graficaPalosMesHtml, graficaAnualHtml,

      filtroDiarioTexto, filtroDiarioPalo, filtroCartaActiva,
      registrosAgrupados, toggleHistorial, verEnDiario, ultimosTresMeses,

      busquedaGlobal, mostrarBusqueda, onBlurBusqueda, resultadosBusqueda, irAResultado,

      formRegistro, guardarRegistro,
      pendientesRegistros, borrarPendienteRegistro, exportarRegistros,
      editandoIdx, notaEditada, editarPendienteRegistro, cancelarEdicionPendiente, guardarEdicionPendiente,
      exportacion, recopiarExportacion, cerrarExportacion, mazosConocidos,

      filtroGlosarioTexto, filtroGlosarioCategoria, categoriasGlosario,
      glosarioFiltrado, glosarioAgrupadoPorLetra, letrasDisponibles, irALetra, claseBadgeGlosario,

      testDificultadesDisponibles, testEstado, testDificultadSeleccionada,
      testPreguntas, testIndiceActual, testPuntuacion, preguntaActualTest,
      iniciarTest, responderTest, siguientePreguntaTest, reiniciarTest,
      porcentajeAciertosTest, mensajeResultadoTest, compartirResultadoTest, compartiendoTest,
      testCategoria, categoriasTestOpciones, elegirCategoriaTest, repetirTest, descripcionConfigTest,

      sugerenciaGoetia, aplicarSugerenciaGoetia, esCartaUsable, usarEnFormulario,
      numSinSubir, numYaSubidos, yaSubido, limpiarSubidos,
      registrosAgrupados, toggleHistorial, partirGoetia, verEnDiario, ultimosTresMeses,
    };
  }
}).mount('#app');
