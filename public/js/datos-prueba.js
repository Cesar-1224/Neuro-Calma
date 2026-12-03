/*
 * NeuroCalma — datos de prueba IDENTIFICADOS para iniciar el análisis de patrones (v5.6).
 *
 * - Son personas ficticias. Cada registro lleva  prueba: 'PRUEBA-X'  y un id  PRUEBA-X-001…
 * - Se generan siempre iguales (semilla fija), así el análisis se puede repetir y comparar.
 * - Nunca se guardan en Firestore: la app solo los muestra cuando eliges un conjunto de prueba en «Mis patrones».
 * - Cada conjunto trae el patrón que se le metió a propósito («esperado»), para comprobar que el análisis lo encuentra.
 */
import { franjaDe } from './analisis.js';

export const CONJUNTOS_PRUEBA = [
  {
    id: 'PRUEBA-A', nombre: 'Prueba A · estudiante con sensibilidad auditiva',
    descripcion: 'Universidad. El ruido y la gente en la escuela por la tarde son lo más difícil; el transporte de la mañana también pesa.',
    perfil: { sentidos: { auditivo: 4, visual: 2, tactil: 1 }, calman: ['sensorial', 'presion'], evitar: ['social'] },
    esperado: { franja: 'tarde', lugar: 'escuela', estimulo: 'ruido', estrategia: 'sensorial' },
    escenarios: [
      { peso: 9, lugar: 'escuela', horas: [13, 14, 15, 16, 17], detonantes: [['ruido'], ['ruido', 'multitud'], ['ruido', 'exigencia']], int: [7, 9], estrategias: ['sensorial', 'sensorial', 'respiracion'] },
      { peso: 4, lugar: 'transporte', horas: [7, 8], detonantes: [['multitud'], ['multitud', 'olor']], int: [5, 7], estrategias: ['presente', 'sensorial'] },
      { peso: 3, lugar: 'casa', horas: [20, 21, 22], detonantes: [['cansancio'], ['ruido']], int: [4, 6], estrategias: ['descanso', 'presion'] },
      { peso: 2, lugar: 'evento', horas: [19, 21], detonantes: [['ruido', 'luz', 'multitud']], int: [8, 9], estrategias: ['sensorial'] },
    ],
  },
  {
    id: 'PRUEBA-B', nombre: 'Prueba B · trabajadora de oficina con sensibilidad a la luz',
    descripcion: 'Oficina con lámparas fluorescentes y muchas pantallas por la mañana; exigencia por la tarde; vecinos ruidosos en la noche.',
    perfil: { sentidos: { visual: 4, auditivo: 3, interoceptivo: 2 }, calman: ['descanso', 'respiracion'], evitar: [] },
    esperado: { franja: 'manana', lugar: 'trabajo', estimulo: 'luz', estrategia: 'descanso' },
    escenarios: [
      { peso: 9, lugar: 'trabajo', horas: [9, 10, 11], detonantes: [['luz'], ['luz', 'pantallas'], ['luz', 'ruido']], int: [6, 8], estrategias: ['descanso', 'descanso', 'sensorial'] },
      { peso: 4, lugar: 'trabajo', horas: [15, 16, 17], detonantes: [['exigencia'], ['exigencia', 'social']], int: [5, 8], estrategias: ['planeacion', 'respiracion'] },
      { peso: 3, lugar: 'casa', horas: [22, 23], detonantes: [['ruido']], int: [4, 6], estrategias: ['sensorial'] },
      { peso: 2, lugar: 'publico', horas: [18, 19], detonantes: [['luz', 'multitud']], int: [5, 7], estrategias: ['presente'] },
    ],
  },
  {
    id: 'PRUEBA-C', nombre: 'Prueba C · persona que se satura en multitudes y transporte',
    descripcion: 'Trayectos largos en transporte lleno por la mañana, plazas y eventos con mucha gente; olores fuertes.',
    perfil: { sentidos: { olfativo: 4, tactil: 3, auditivo: 3 }, calman: ['presente', 'movimiento'], evitar: ['respiracion'] },
    esperado: { franja: 'manana', lugar: 'transporte', estimulo: 'multitud', estrategia: 'presente' },
    escenarios: [
      { peso: 9, lugar: 'transporte', horas: [6, 7, 8, 9], detonantes: [['multitud'], ['multitud', 'olor'], ['multitud', 'contacto']], int: [6, 9], estrategias: ['presente', 'presente', 'movimiento'] },
      { peso: 4, lugar: 'publico', horas: [12, 13, 17], detonantes: [['multitud', 'ruido'], ['olor']], int: [5, 7], estrategias: ['movimiento', 'presente'] },
      { peso: 2, lugar: 'evento', horas: [20, 22], detonantes: [['multitud', 'ruido', 'luz']], int: [8, 10], estrategias: ['sensorial'] },
      { peso: 2, lugar: 'trabajo', horas: [11, 16], detonantes: [['cambio'], ['social']], int: [4, 6], estrategias: ['planeacion'] },
    ],
  },
];

/** Generador pseudoaleatorio con semilla (mismos datos en cada corrida). */
function azarCon(semilla) {
  let s = semilla >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const elegir = (lista, azar) => lista[Math.floor(azar() * lista.length)];

/**
 * Genera los registros de un conjunto de prueba.
 * @param {string} id      PRUEBA-A, PRUEBA-B o PRUEBA-C
 * @param {object} op      { ahora: Date (fin del periodo), semanas: 8, total: 48 }
 */
export function generarDatosPrueba(id, { ahora = new Date(), semanas = 8, total = 48 } = {}) {
  const c = CONJUNTOS_PRUEBA.find(x => x.id === id);
  if (!c) throw new Error('No existe el conjunto de prueba ' + id);
  const azar = azarCon([...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7));
  const bolsa = c.escenarios.flatMap(e => Array(e.peso).fill(e));
  const fin = new Date(ahora); fin.setHours(23, 0, 0, 0);
  const dias = semanas * 7;
  const lista = [];
  for (let i = 0; i < total; i++) {
    const e = elegir(bolsa, azar);
    const fecha = new Date(fin);
    fecha.setDate(fecha.getDate() - Math.floor(azar() * dias));
    fecha.setHours(elegir(e.horas, azar), Math.floor(azar() * 60), 0, 0);
    if (fecha > ahora) fecha.setDate(fecha.getDate() - 1);   // nunca registros en el futuro
    // tendencia: las semanas recientes un poco menos intensas (la persona aprende estrategias)
    const reciente = (fin - fecha) / (dias * 864e5) < 0.5 ? -1 : 0;
    const intensidad = Math.max(1, Math.min(10, e.int[0] + Math.floor(azar() * (e.int[1] - e.int[0] + 1)) + reciente));
    const estrategia = azar() < 0.8 ? elegir(e.estrategias, azar) : null;
    const efecto = estrategia === c.esperado.estrategia ? 3 + Math.floor(azar() * 3) : 1 + Math.floor(azar() * 2);
    const intensidad_despues = estrategia && azar() < 0.85 ? Math.max(0, intensidad - efecto) : null;
    lista.push({
      id: `${id}-${String(i + 1).padStart(3, '0')}`, prueba: id, origen: 'prueba',
      fecha, lugar: e.lugar, detonantes: elegir(e.detonantes, azar), intensidad, intensidad_despues, estrategia,
      actividad: '', notas: `Dato de prueba ${id} (persona ficticia).`,
    });
  }
  return lista.sort((a, b) => b.fecha - a.fecha);
}

/** ¿El análisis encontró el patrón que se le metió al conjunto? Devuelve [{ criterio, esperado, obtenido, ok }]. */
export function validarPatron(id, analisis) {
  const c = CONJUNTOS_PRUEBA.find(x => x.id === id);
  const franja = [...analisis.franjas].sort((x, y) => y.n - x.n)[0];
  const det = analisis.detonantes.filter(d => d.id !== 'otro')[0];
  const est = analisis.estrategias.filter(e => e.conResultado >= 2)[0];
  return [
    { criterio: 'Horario con más situaciones', esperado: c.esperado.franja, obtenido: franja && franja.id },
    { criterio: 'Lugar con más situaciones', esperado: c.esperado.lugar, obtenido: analisis.lugares[0] && analisis.lugares[0].id },
    { criterio: 'Estímulo más frecuente', esperado: c.esperado.estimulo, obtenido: det && det.id },
    { criterio: 'Estrategia que más baja la intensidad', esperado: c.esperado.estrategia, obtenido: est && est.id },
  ].map(x => ({ ...x, ok: x.esperado === x.obtenido }));
}

export { franjaDe };
