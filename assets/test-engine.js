/* ═══════════════════════════════════════════════════════════════
   MOTOR DE TEST COMPARTIDO (2º ASIR)
   Misma lógica que los tests de 1º: hasta 30 preguntas aleatorias,
   puntuación +0,33 / −0,11 / 0 y registro de fallos en ErrorLab2 (2º).
   Sin JSX ni Babel: React.createElement directo.

   Uso en una página:
     window.TestEngine.mount({
       subject: "ASO · Administración de Sistemas Operativos",
       badge: "🖥️ ASO · 2º ASIR",
       title: "Administración de Sistemas Operativos",
       backHref: "../../index.html#segundo",
       preguntas: window.BANCO_2.aso,
     });

   Opciones extra (Mix Test y Laboratorio de errores):
     getPreguntas: () => [...]   lee el banco en cada intento (en vez de preguntas)
     agruparPor: "sigla"         reparte por asignatura en lugar de por unidad
     registrarFallos: false      no guarda fallos (el laboratorio)
     lead / emptyText            textos del encabezado
     onCorregir(mostradas, respuestas)  acción extra al corregir
     onBorrar: () => {...}       muestra «Borrar fallos» (pide confirmación y recarga)
   ═══════════════════════════════════════════════════════════════ */
(function () {
  const h = React.createElement;
  const PUNTOS_ACIERTO = 0.33;
  const PUNTOS_FALLO = 0.11;
  const MAX_PREGUNTAS = 30;

  function mezclarArray(lista) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }

  /* Simulacro de examen final: si las preguntas llevan "unidad",
     reparte el total entre todas las unidades (lo más igualado posible)
     para que en cada intento salgan preguntas de todos los temas. */
  function seleccionarPorUnidades(preguntas, total, campo = "unidad") {
    const grupos = new Map();
    preguntas.forEach((p) => {
      const u = p[campo] || "—";
      if (!grupos.has(u)) grupos.set(u, []);
      grupos.get(u).push(p);
    });
    if (grupos.size <= 1) return mezclarArray(preguntas).slice(0, total);

    const unidades = mezclarArray([...grupos.keys()]);
    const cupo = new Map(unidades.map((u) => [u, 0]));
    let restantes = total;
    while (restantes > 0) {
      let asignado = false;
      for (const u of unidades) {
        if (restantes === 0) break;
        if (cupo.get(u) < grupos.get(u).length) {
          cupo.set(u, cupo.get(u) + 1);
          restantes--;
          asignado = true;
        }
      }
      if (!asignado) break;
    }

    const elegidas = [];
    unidades.forEach((u) => elegidas.push(...mezclarArray(grupos.get(u)).slice(0, cupo.get(u))));
    return mezclarArray(elegidas);
  }

  function BackLink({ href }) {
    return h(
      "a",
      { href, className: "back-link back-link-final" },
      h("span", { className: "neon-arrow" }, "←"),
      " Volver al portal",
    );
  }

  function TestInteractivo(cfg) {
    const fuente = () => (cfg.getPreguntas ? cfg.getPreguntas() : cfg.preguntas) || [];
    const [preguntas, setPreguntas] = React.useState(fuente);
    const total = Math.min(cfg.total || MAX_PREGUNTAS, preguntas.length);
    const obtenerTest = (banco = preguntas) =>
      seleccionarPorUnidades(banco, Math.min(cfg.total || MAX_PREGUNTAS, banco.length), cfg.agruparPor);

    const [mostradas, setMostradas] = React.useState(() => obtenerTest());
    const [respuestas, setRespuestas] = React.useState(() => Array(total).fill(null));
    const [corregido, setCorregido] = React.useState(false);

    const respondidas = respuestas.filter((r) => r !== null).length;
    const aciertos = respuestas.reduce(
      (acc, r, i) => (r !== null && r === mostradas[i]?.correcta ? acc + 1 : acc), 0);
    const fallos = respuestas.reduce(
      (acc, r, i) => (r !== null && r !== mostradas[i]?.correcta ? acc + 1 : acc), 0);
    const enBlanco = mostradas.length - respondidas;
    const puntaje = (aciertos * PUNTOS_ACIERTO - fallos * PUNTOS_FALLO).toFixed(2);
    const maximo = mostradas.length * PUNTOS_ACIERTO;
    const porcentaje = maximo ? Math.max(0, Math.round((Number(puntaje) / maximo) * 100)) : 0;

    const seleccionar = (p, r) => {
      if (corregido) return;
      setRespuestas((prev) => {
        const copia = [...prev];
        copia[p] = copia[p] === r ? null : r;
        return copia;
      });
    };

    const corregir = () => {
      const lab = cfg.errorLab || window.ErrorLab2;
      if (lab && cfg.registrarFallos !== false) {
        /* Cada fallo se guarda con su asignatura (en el Mix Test hay varias). */
        const grupos = new Map();
        mostradas.forEach((p, i) => {
          const subject = p.subject || cfg.subject;
          if (!grupos.has(subject)) grupos.set(subject, { qs: [], rs: [] });
          grupos.get(subject).qs.push(p);
          grupos.get(subject).rs.push(respuestas[i]);
        });
        grupos.forEach((g, subject) => lab.recordFailures(subject, g.qs, g.rs));
      }
      if (cfg.onCorregir) cfg.onCorregir(mostradas, respuestas);
      setCorregido(true);
    };

    const reiniciar = () => {
      const banco = fuente();
      setPreguntas(banco);
      const nuevo = obtenerTest(banco);
      setMostradas(nuevo);
      setRespuestas(Array(nuevo.length).fill(null));
      setCorregido(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const borrar = () => {
      if (!window.confirm("¿Borrar todos los fallos guardados de este laboratorio? No se puede deshacer.")) return;
      cfg.onBorrar();
      reiniciar();
    };

    const hero = h(
      "section",
      { className: "hero", style: { padding: "28px 24px" } },
      h("span", { className: "badge" }, cfg.badge),
      h("h1", { className: "test-title" }, cfg.title),
      h("p", { className: "lead" },
        preguntas.length
          ? (cfg.lead ? cfg.lead(total, preguntas.length) : `Simulacro de examen final: ${total} preguntas por intento repartidas entre todas las unidades (banco de ${preguntas.length}). Al reiniciar, el sistema vuelve a barajar y genera un test distinto.`)
          : (cfg.emptyText || "Esta asignatura todavía no tiene preguntas. Se irán añadiendo a medida que avance el curso.")),
      h("p", { className: "lead", style: { marginTop: "10px", fontSize: "0.98rem" } },
        "Sistema de puntuación: correcta +0,33, incorrecta -0,11, en blanco 0."),
      preguntas.length > 0 && h(
        "div",
        { className: "stats" },
        h("div", { className: "stat" }, h("b", null, mostradas.length), "Preguntas"),
        h("div", { className: "stat" }, h("b", null, respondidas), "Respondidas"),
        h("div", { className: "stat" }, h("b", null, corregido ? puntaje : "—"), "Puntos"),
      ),
    );

    const tarjetas = mostradas.map((p, i) =>
      h(
        "div",
        { key: i, className: `card${corregido && respuestas[i] === null ? " card-blank" : ""}` },
        (p.sigla || p.unidad) && h("span", { className: "unit-tag" }, [p.sigla, p.unidad].filter(Boolean).join(" · ")),
        h("h2", { className: "question-title" }, `${i + 1}. ${p.enunciado}`),
        p.opciones.map((op, j) => {
          const seleccionado = respuestas[i] === j;
          const esCorrecta = p.correcta === j;
          let clases = "answer-btn";
          if (seleccionado) clases += " answer-selected";
          if (corregido && respuestas[i] !== null && seleccionado && !esCorrecta) clases += " answer-wrong";
          if (corregido && respuestas[i] !== null && esCorrecta) clases += " answer-correct";
          return h("button", { key: j, className: clases, onClick: () => seleccionar(i, j) }, op);
        }),
        corregido && p.explicacion && h("p", { className: "result-sub", style: { textAlign: "left" } }, p.explicacion),
      ),
    );

    const resultado = h(
      "div",
      { className: "result-section" },
      h(
        "div",
        { className: "actions" },
        h(BackLink, { href: cfg.backHref }),
        preguntas.length > 0 && h("button", { className: "btn-correct", onClick: corregir }, "Corregir test"),
        preguntas.length > 0 && h("button", { className: "btn-reset", onClick: reiniciar }, "Reiniciar"),
        preguntas.length > 0 && cfg.onBorrar && h("button", { className: "btn-reset btn-danger", onClick: borrar }, "Borrar fallos"),
      ),
      corregido && h(
        React.Fragment,
        null,
        h("p", { className: "result-text" }, `Puntuación: ${puntaje} puntos`),
        h("p", { className: "result-sub" }, `${aciertos} correctas, ${fallos} incorrectas y ${enBlanco} en blanco.`),
        h("div", { className: "progress" }, h("span", { style: { width: `${porcentaje}%` } })),
      ),
    );

    return h(
      "div",
      { className: "page-shell" },
      h(
        "div",
        { className: "test-container" },
        h("div", { className: "topbar" }, h(BackLink, { href: cfg.backHref })),
        hero,
        h("div", { style: { height: "18px" } }),
        tarjetas,
        resultado,
        h("footer", null, "2º ASIR · Tests autocorregibles"),
      ),
    );
  }

  window.TestEngine = {
    mount(cfg) {
      document.title = `${cfg.title} · Test Interactivo`;
      ReactDOM.createRoot(document.getElementById("root")).render(h(TestInteractivo, cfg));
    },
  };
})();
