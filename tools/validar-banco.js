#!/usr/bin/env node
/* Valida un banco de preguntas de 2º ASIR.
   Uso: node tools/validar-banco.js segundo/aso/preguntas.js
   Comprueba campos, índice de la correcta, opciones repetidas, enunciados
   duplicados, reparto por unidad y posición de la respuesta correcta. */
const fs = require("fs");
const vm = require("vm");

const file = process.argv[2];
if (!file) { console.error("Uso: node tools/validar-banco.js <preguntas.js>"); process.exit(2); }

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(file, "utf8"), ctx);
const bancos = ctx.window.BANCO_2 || {};
const [id] = Object.keys(bancos);
const preguntas = bancos[id] || [];
const errores = [];
const porUnidad = {};
const posicion = {};
const vistos = new Map();
const norm = (t) => String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

preguntas.forEach((p, i) => {
  const n = `#${i + 1}`;
  if (!p.unidad || !/^UD\d{2}$/.test(p.unidad)) errores.push(`${n}: "unidad" debe ser UDnn (vale ${p.unidad})`);
  if (!p.enunciado || typeof p.enunciado !== "string") errores.push(`${n}: falta enunciado`);
  if (!Array.isArray(p.opciones) || p.opciones.length !== 4) errores.push(`${n}: debe tener 4 opciones`);
  else if (new Set(p.opciones.map(norm)).size !== p.opciones.length) errores.push(`${n}: opciones repetidas`);
  if (!Number.isInteger(p.correcta) || p.correcta < 0 || p.correcta >= (p.opciones || []).length) errores.push(`${n}: "correcta" fuera de rango`);
  if (!p.explicacion) errores.push(`${n}: falta explicación`);
  const k = norm(p.enunciado || "");
  if (vistos.has(k)) errores.push(`${n}: enunciado duplicado de #${vistos.get(k)}`);
  vistos.set(k, i + 1);
  porUnidad[p.unidad] = (porUnidad[p.unidad] || 0) + 1;
  posicion[p.correcta] = (posicion[p.correcta] || 0) + 1;
});

console.log(`Banco "${id}": ${preguntas.length} preguntas`);
console.log("Por unidad:", Object.keys(porUnidad).sort().map((u) => `${u}=${porUnidad[u]}`).join("  "));
console.log("Posición de la correcta:", [0, 1, 2, 3].map((k) => `${"ABCD"[k]}=${posicion[k] || 0}`).join("  "));
/* La correcta no debe delatarse por ser la opción más larga. */
const masLarga = preguntas.filter((p) => {
  if (!Array.isArray(p.opciones)) return false;
  const lens = p.opciones.map((o) => String(o).length);
  const lc = lens[p.correcta];
  return lens.every((l, j) => j === p.correcta || l < lc);
}).length;
const pctLarga = preguntas.length ? Math.round((masLarga / preguntas.length) * 100) : 0;
console.log(`Correcta = opción más larga: ${masLarga} (${pctLarga} %, con 4 opciones lo esperable al azar es ~25 %)`);
if (pctLarga > 35) errores.push(`La correcta es la opción más larga en el ${pctLarga} % de las preguntas (máximo 35 %): iguala longitudes o alarga distractores`);
if (preguntas.length >= 20 && pctLarga < 12) errores.push(`La correcta casi nunca es la opción más larga (${pctLarga} %, mínimo 12 %): también es una pista («descarta la más larga»)`);

const masCorta = preguntas.filter((p) => {
  if (!Array.isArray(p.opciones)) return false;
  const lens = p.opciones.map((o) => String(o).length);
  const lc = lens[p.correcta];
  return lens.every((l, j) => j === p.correcta || l > lc);
}).length;
const pctCorta = preguntas.length ? Math.round((masCorta / preguntas.length) * 100) : 0;
console.log(`Correcta = opción más corta: ${masCorta} (${pctCorta} %)`);
if (pctCorta > 35) errores.push(`La correcta es la opción más corta en el ${pctCorta} % de las preguntas (máximo 35 %)`);

const max = Math.max(...Object.values(posicion));
if (preguntas.length && max / preguntas.length > 0.4) errores.push("La respuesta correcta está demasiado concentrada en una posición (>40 %)");
if (errores.length) { console.log(`\n${errores.length} errores:\n- ` + errores.join("\n- ")); process.exit(1); }
console.log("OK");
