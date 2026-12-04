/* ═══════════════════════════════════════════════════════════════
   SELECTOR DE CURSO DEL PORTAL (1º / 2º ASIR)
   - Cambia de panel con las pestañas y con el hash (#primero, #segundo).
   - Recuerda el último curso elegido en localStorage.
   - Al abrir 2º carga los bancos de segundo/<id>/preguntas.js y pone
     en cada tarjeta cuántas preguntas tiene (o «Próximamente»).
   ═══════════════════════════════════════════════════════════════ */
document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "asir_portal_course";
  const tabs = [...document.querySelectorAll(".course-tab")];
  const panels = [...document.querySelectorAll(".course-panel")];
  const badge = document.getElementById("course-badge");
  const valid = tabs.map((t) => t.dataset.course);
  let banksLoaded = false;

  function loadBanks() {
    if (banksLoaded) return;
    banksLoaded = true;
    document.querySelectorAll("[data-bank]").forEach((card) => {
      const id = card.dataset.bank;
      const script = document.createElement("script");
      script.src = `segundo/${id}/preguntas.js`;
      script.onload = () => updateCard(card, (window.BANCO_2 || {})[id] || []);
      document.head.appendChild(script);
    });
  }

  function updateCard(card, preguntas) {
    const count = card.querySelector(".bank-count");
    const go = card.querySelector(".go");
    if (!preguntas.length) return;
    card.classList.remove("is-soon");
    const porIntento = Math.min(30, preguntas.length);
    count.textContent = `${preguntas.length} preguntas · ${porIntento} por intento.`;
    go.textContent = "Empezar →";
  }

  function show(course, { save = true } = {}) {
    if (!valid.includes(course)) course = valid[0];
    tabs.forEach((t) => {
      const active = t.dataset.course === course;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
      if (active && badge) badge.textContent = t.dataset.badge;
    });
    panels.forEach((p) => { p.hidden = p.dataset.course !== course; });
    if (course === "segundo") loadBanks();
    if (save) localStorage.setItem(STORAGE_KEY, course);
  }

  tabs.forEach((t) =>
    t.addEventListener("click", () => {
      history.replaceState(null, "", `#${t.dataset.course}`);
      show(t.dataset.course);
    }),
  );

  window.addEventListener("hashchange", () => show(location.hash.slice(1)));

  const fromHash = location.hash.slice(1);
  show(valid.includes(fromHash) ? fromHash : localStorage.getItem(STORAGE_KEY) || valid[0], {
    save: valid.includes(fromHash),
  });
});
