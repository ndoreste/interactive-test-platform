(function () {
/* Registro de preguntas falladas, separado por curso:
   - window.ErrorLab  → 1º ASIR (clave histórica, no cambia)
   - window.ErrorLab2 → 2º ASIR
   Los fallos de 2º que se guardaron antes de separar los cursos se
   mueven solos a ErrorLab2 (su asignatura empieza por una sigla de 2º). */
const KEY_1 = "openclaw_test_error_lab_v1";
const KEY_2 = "asir2_test_error_lab_v1";
const SIGLAS_2 = /^(ASO|SRI|SAD|ASGBD|IAW|MPO|MPO1|IPE2|DIG|SASP|ING) · /;

function createErrorLab(STORAGE_KEY) {

  function safeParse(raw) {
    try {
      const parsed = JSON.parse(raw || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function normalizeText(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function makeId(question) {
    return [
      normalizeText(question.subject || ""),
      normalizeText(question.enunciado || ""),
      ...(Array.isArray(question.opciones) ? question.opciones.map(normalizeText) : []),
    ].join("||");
  }

  function getQuestions() {
    return safeParse(localStorage.getItem(STORAGE_KEY));
  }

  function saveQuestions(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function recordFailures(subject, questions, answers) {
    const items = getQuestions();
    const byId = new Map(items.map((item) => [item.id, item]));

    (questions || []).forEach((question, index) => {
      const answer = answers ? answers[index] : null;
      if (answer === null || answer === undefined) return;
      if (answer === question.correcta) return;

      const enriched = {
        id: makeId({ ...question, subject }),
        subject,
        enunciado: question.enunciado,
        opciones: question.opciones,
        correcta: question.correcta,
        ...(question.explicacion ? { explicacion: question.explicacion } : {}),
        ...(question.unidad ? { unidad: question.unidad } : {}),
        ...(question.sigla ? { sigla: question.sigla } : {}),
        fails: 1,
        lastFailedAt: new Date().toISOString(),
      };

      const existing = byId.get(enriched.id);
      if (existing) {
        existing.fails = Number(existing.fails || 0) + 1;
        existing.lastFailedAt = enriched.lastFailedAt;
        existing.subject = existing.subject || subject;
        byId.set(enriched.id, existing);
      } else {
        byId.set(enriched.id, enriched);
      }
    });

    saveQuestions(Array.from(byId.values()));
  }

  function clearAll() {
    localStorage.removeItem(STORAGE_KEY);
  }

  function removeQuestion(question) {
    const id = question.id || makeId(question);
    saveQuestions(getQuestions().filter((item) => item.id !== id));
  }

  return {
    STORAGE_KEY,
    getQuestions,
    saveQuestions,
    recordFailures,
    removeQuestion,
    clearAll,
  };
}

window.ErrorLab = createErrorLab(KEY_1);
window.ErrorLab2 = createErrorLab(KEY_2);

/* Migración única: saca de 1º los fallos que son de 2º. */
try {
  const todos = window.ErrorLab.getQuestions();
  const de2 = todos.filter((q) => SIGLAS_2.test(q.subject || ""));
  if (de2.length) {
    const ids2 = new Set(window.ErrorLab2.getQuestions().map((q) => q.id));
    window.ErrorLab2.saveQuestions([
      ...window.ErrorLab2.getQuestions(),
      ...de2.filter((q) => !ids2.has(q.id)),
    ]);
    window.ErrorLab.saveQuestions(todos.filter((q) => !SIGLAS_2.test(q.subject || "")));
  }
} catch (e) {
  /* localStorage no disponible: no se migra nada */
}
})();
