// Calendario colaborativo.
// Las fechas llegan por un formulario de Google a una hoja de cálculo. La hoja
// se publica como CSV y aquí solo se muestran las filas marcadas como aprobadas.
// Instrucciones de montaje: ver README.md ("Calendario colaborativo").

const CALENDARIO_CONFIG = {
  // Hoja de Google: Archivo > Compartir > Publicar en la Web > formato CSV.
  // Ejemplo: "https://docs.google.com/spreadsheets/d/e/XXXX/pub?output=csv"
  csvUrl: "",
  // Enlace al formulario de Google donde se proponen fechas (botón "Proponer una fecha").
  // "#" es provisional hasta que exista el formulario.
  formUrl: "#",
  // Eventos que se muestran a la vez antes de pulsar "Ver más".
  porPagina: 10,
};

(function () {
  const seccion = document.getElementById("calendario");
  if (!seccion) return;

  const lista = document.getElementById("calendario-lista");
  const estado = document.getElementById("calendario-estado");
  const filtro = document.getElementById("calendario-provincia");
  const masBtn = document.getElementById("calendario-mas");
  const proponer = document.getElementById("calendario-proponer");

  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
    "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

  let eventos = [];
  let visibles = CALENDARIO_CONFIG.porPagina;

  if (CALENDARIO_CONFIG.formUrl) {
    proponer.href = CALENDARIO_CONFIG.formUrl;
  } else {
    proponer.hidden = true;
  }

  // --- Lectura de datos -------------------------------------------------

  // Parser CSV con soporte de comillas, comas y saltos de línea dentro de campos.
  function parseCSV(texto) {
    const filas = [];
    let fila = [];
    let campo = "";
    let enComillas = false;
    for (let i = 0; i < texto.length; i++) {
      const c = texto[i];
      if (enComillas) {
        if (c === '"' && texto[i + 1] === '"') {
          campo += '"';
          i++;
        } else if (c === '"') {
          enComillas = false;
        } else {
          campo += c;
        }
      } else if (c === '"') {
        enComillas = true;
      } else if (c === ",") {
        fila.push(campo);
        campo = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && texto[i + 1] === "\n") i++;
        fila.push(campo);
        filas.push(fila);
        fila = [];
        campo = "";
      } else {
        campo += c;
      }
    }
    if (campo !== "" || fila.length) {
      fila.push(campo);
      filas.push(fila);
    }
    return filas;
  }

  const normalizar = (s) =>
    s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

  // Cada campo se localiza por el nombre de su cabecera, no por su posición,
  // para que reordenar columnas o cambiar el texto de la pregunta no rompa nada.
  const CAMPOS = {
    titulo: ["titulo", "evento", "nombre", "que"],
    fecha: ["fecha", "dia"],
    hora: ["hora"],
    provincia: ["provincia", "zona", "ambito"],
    lugar: ["lugar", "localizacion", "ubicacion", "donde"],
    enlace: ["enlace", "link", "web", "url"],
    descripcion: ["descripcion", "detalle", "info"],
    aprobado: ["aprobado", "publicar", "visible"],
  };

  function indicesDeColumnas(cabecera) {
    const norm = cabecera.map(normalizar);
    const indices = {};
    for (const [campo, pistas] of Object.entries(CAMPOS)) {
      indices[campo] = norm.findIndex((h) => pistas.some((p) => h.startsWith(p)));
    }
    return indices;
  }

  function parseFecha(texto) {
    let m = texto.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    m = texto.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    return null;
  }

  // Devuelve "HH:MM" o "" si no hay hora válida.
  function parseHora(texto) {
    const m = texto.trim().match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap])?\.?m?\.?/i);
    if (!m) return "";
    let h = +m[1];
    if (m[3]) {
      const pm = m[3].toLowerCase() === "p";
      if (pm && h < 12) h += 12;
      if (!pm && h === 12) h = 0;
    }
    if (h > 23 || +m[2] > 59) return "";
    return String(h).padStart(2, "0") + ":" + m[2];
  }

  const esAprobado = (v) => /^(si|s|x|ok|true|1|aprobad[oa]|publicar)$/.test(normalizar(v));

  // Solo enlaces http(s): el contenido lo envía cualquiera.
  function urlSegura(texto) {
    try {
      const url = new URL(texto.trim());
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch (e) {
      return "";
    }
  }

  function filasAEventos(filas) {
    if (filas.length < 2) return [];
    const idx = indicesDeColumnas(filas[0]);
    const celda = (fila, campo) => (idx[campo] >= 0 ? (fila[idx[campo]] || "").trim() : "");

    return filas.slice(1).flatMap((fila) => {
      if (!esAprobado(celda(fila, "aprobado"))) return [];
      const fecha = parseFecha(celda(fila, "fecha"));
      const titulo = celda(fila, "titulo");
      if (!fecha || !titulo) return [];
      return [{
        fecha,
        titulo,
        hora: parseHora(celda(fila, "hora")),
        provincia: celda(fila, "provincia"),
        lugar: celda(fila, "lugar"),
        enlace: urlSegura(celda(fila, "enlace")),
        descripcion: celda(fila, "descripcion"),
      }];
    });
  }

  // --- Pintado ----------------------------------------------------------

  function el(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto) nodo.textContent = texto;
    return nodo;
  }

  function tarjeta(ev) {
    const art = el("article", "cal-evento");

    const fecha = el("div", "cal-fecha");
    fecha.append(
      el("span", "cal-dia", String(ev.fecha.getDate())),
      el("span", "cal-mes", MESES[ev.fecha.getMonth()].slice(0, 3))
    );

    const cuerpo = el("div", "cal-cuerpo");
    cuerpo.append(el("h3", "cal-titulo", ev.titulo));

    const cuando = DIAS[ev.fecha.getDay()] + (ev.hora ? ", " + ev.hora + " h" : "");
    cuerpo.append(el("p", "cal-meta", cuando));

    const donde = [ev.provincia, ev.lugar].filter(Boolean).join(" · ");
    if (donde) cuerpo.append(el("p", "cal-meta", donde));
    if (ev.descripcion) cuerpo.append(el("p", "cal-desc", ev.descripcion));

    if (ev.enlace) {
      const a = el("a", "cal-enlace", "Más información");
      a.href = ev.enlace;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      cuerpo.append(a);
    }

    art.append(fecha, cuerpo);
    return art;
  }

  function pintar() {
    const provincia = filtro.value;
    const coincidentes = eventos.filter((e) => !provincia || e.provincia === provincia);

    lista.replaceChildren();
    estado.hidden = coincidentes.length > 0;
    if (!coincidentes.length) {
      estado.textContent = eventos.length
        ? "No hay fechas próximas para esta provincia."
        : "Todavía no hay fechas próximas. ¡Propón la primera!";
    }

    let mesActual = "";
    coincidentes.slice(0, visibles).forEach((ev) => {
      const mes = MESES[ev.fecha.getMonth()] + " " + ev.fecha.getFullYear();
      if (mes !== mesActual) {
        mesActual = mes;
        lista.append(el("h3", "cal-mes-titulo", mes));
      }
      lista.append(tarjeta(ev));
    });

    masBtn.hidden = coincidentes.length <= visibles;
  }

  function rellenarFiltro() {
    const provincias = [...new Set(eventos.map((e) => e.provincia).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, "es"));
    provincias.forEach((p) => {
      const op = document.createElement("option");
      op.value = p;
      op.textContent = p;
      filtro.append(op);
    });
    filtro.hidden = provincias.length < 2;
    filtro.previousElementSibling.hidden = filtro.hidden;
  }

  filtro.addEventListener("change", () => {
    visibles = CALENDARIO_CONFIG.porPagina;
    pintar();
  });
  masBtn.addEventListener("click", () => {
    visibles += CALENDARIO_CONFIG.porPagina;
    pintar();
  });

  function mostrar(todos) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    eventos = todos
      .filter((e) => e.fecha >= hoy)
      .sort((a, b) => a.fecha - b.fecha || a.hora.localeCompare(b.hora));
    rellenarFiltro();
    pintar();
  }

  // PROVISIONAL: fechas inventadas para ver el diseño mientras no hay hoja.
  // Se usan solo si csvUrl está vacío; borrar esta función al conectar la hoja.
  function eventosDeEjemplo() {
    const dentroDe = (dias) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() + dias);
      return d;
    };
    return [
      { fecha: dentroDe(5), hora: "18:00", provincia: "Sevilla", titulo: "Asamblea de centros (ejemplo)",
        lugar: "Online", enlace: "", descripcion: "Fecha de prueba para ver cómo se muestra el calendario." },
      { fecha: dentroDe(9), hora: "17:30", provincia: "Granada", titulo: "Concentración ante la Delegación (ejemplo)",
        lugar: "Delegación de Educación", enlace: "https://example.org", descripcion: "" },
      { fecha: dentroDe(16), hora: "", provincia: "Toda Andalucía", titulo: "Jornada de puertas abiertas (ejemplo)",
        lugar: "", enlace: "", descripcion: "Los eventos pueden no tener hora, lugar ni enlace." },
      { fecha: dentroDe(40), hora: "19:00", provincia: "Málaga", titulo: "Charla sobre ratios (ejemplo)",
        lugar: "IES de ejemplo", enlace: "", descripcion: "" },
    ];
  }

  if (!CALENDARIO_CONFIG.csvUrl) {
    mostrar(eventosDeEjemplo());
    return;
  }

  fetch(CALENDARIO_CONFIG.csvUrl)
    .then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.text();
    })
    .then((texto) => mostrar(filasAEventos(parseCSV(texto))))
    .catch(() => {
      estado.hidden = false;
      estado.textContent = "No se ha podido cargar el calendario. Inténtalo de nuevo más tarde.";
    });
})();
