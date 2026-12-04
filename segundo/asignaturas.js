/* Lista de asignaturas de 2º ASIR.
   La usan el Mix Test, las Flashcards Mix y el Laboratorio de errores de 2º
   para cargar los bancos (segundo/<id>/preguntas.js) y para saber qué
   fallos guardados son de este curso. Al añadir una asignatura nueva,
   añádela aquí también. */
window.ASIGNATURAS_2 = [
  { id: "aso",   sigla: "ASO",    nombre: "Administración de Sistemas Operativos" },
  { id: "sri",   sigla: "SRI",    nombre: "Servicios de Red e Internet" },
  { id: "sad",   sigla: "SAD",    nombre: "Seguridad y Alta Disponibilidad" },
  { id: "asgbd", sigla: "ASGBD",  nombre: "Administración de SGBD" },
  { id: "iaw",   sigla: "IAW",    nombre: "Implantación de Aplicaciones Web" },
  { id: "mpo",   sigla: "MPO",    nombre: "Arquitectura de Computación en la Nube" },
  { id: "mpo1",  sigla: "MPO1",   nombre: "Computación en la Nube (optativo de 1º)" },
  { id: "ipe2",  sigla: "IPE2",   nombre: "Itinerario Personal para la Empleabilidad 2" },
  { id: "dig",   sigla: "DIG",    nombre: "Digitalización Aplicada" },
  { id: "sasp",  sigla: "SASP",   nombre: "Sostenibilidad Aplicada" },
  { id: "ing",   sigla: "ING",    nombre: "Inglés Profesional" },
];

/* Carga todos los bancos y devuelve una lista combinada; cada pregunta
   lleva subject (nombre completo, igual que en los tests sueltos) y sigla. */
window.cargarBancos2 = function (base) {
  return Promise.all(
    window.ASIGNATURAS_2.map(
      (a) =>
        new Promise((resolve) => {
          const s = document.createElement("script");
          s.src = `${base}${a.id}/preguntas.js`;
          s.onload = s.onerror = () => resolve();
          document.head.appendChild(s);
        }),
    ),
  ).then(() => {
    const bancos = window.BANCO_2 || {};
    return window.ASIGNATURAS_2.flatMap((a) =>
      (bancos[a.id] || []).map((p) => ({ ...p, sigla: a.sigla, subject: `${a.sigla} · ${a.nombre}` })),
    );
  });
};
