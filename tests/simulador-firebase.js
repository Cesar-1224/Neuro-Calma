/*
 * Simulador de js/neurocalma-firebase.js para las pruebas de usabilidad y accesibilidad (scripts/probar-accesibilidad.mjs).
 * Sin red ni Firebase: sesión de prueba, motor real, datos de prueba PRUEBA-A y comentarios en memoria (window.__comentarios).
 * NUNCA se publica: el script lo sirve en lugar del archivo real solo durante la prueba.
 */
import { MotorInteligente } from './motor.js';
import { analizarRegistros, resumirRegistros, recomendar, generarPlan } from './analisis.js';
import { generarDatosPrueba, CONJUNTOS_PRUEBA } from './datos-prueba.js';
import { normalizarModo } from './mejorada.js';

const usuario = { uid: 'prueba-usabilidad', email: 'prueba@neurocalma.mx', nombre: 'Persona de prueba', metodos: ['password'] };
let motor = null;
const registros = generarDatosPrueba('PRUEBA-A');
let perfil = { sentidos: { auditivo: 4 }, detonantes: [], calman: ['sensorial'], evitar: [], notas: '', baja_estimulacion: false };
const convs = []; const msgs = new Map(); let oyentesConv = [];
window.__comentarios = [];
const cargarMotor = async () => motor || (motor = new MotorInteligente(await (await fetch('base_conocimiento.json')).json()));
const avisarConvs = () => oyentesConv.forEach(f => f(convs.slice()));
let modo = 'normal'; const oyentesModo = new Set();

const NeuroCalma = {
  configurado: true, version: '5.6', plataforma: () => 'web', metodosDisponibles: () => ({ google: true, apple: false }),
  get usuario() { return usuario; },
  onEstado(cb) { setTimeout(() => cb({ tipo: 'dentro', usuario }), 0); return () => {}; },
  onSesion(cb) { return NeuroCalma.onEstado(cb); },
  escucharPerfil(cb) { setTimeout(() => cb({ nombre: usuario.nombre, total_preguntas: 0 }), 0); return () => {}; },
  escucharConversaciones(cb) { oyentesConv.push(cb); setTimeout(() => cb(convs.slice()), 0); return () => { oyentesConv = oyentesConv.filter(f => f !== cb); }; },
  async mensajes(id) { return (msgs.get(id) || []).slice(); },
  escucharMensajes(id, cb) { cb((msgs.get(id) || []).slice()); return () => {}; },
  async preguntar(q, convId = null) {
    const m = await cargarMotor();
    const id = convId || 'c' + (convs.length + 1);
    const hist = msgs.get(id) || [];
    const r = m.procesar(q, null, { historial: hist, nombre: usuario.nombre });
    const mu = { id: 'm' + hist.length, rol: 'usuario', contenido: q }, mb = { id: 'm' + (hist.length + 1), rol: 'asistente', contenido: r.respuesta, item_id: r.item_id, respuesta_idx: r.respuesta_idx };
    msgs.set(id, [...hist, mu, mb]);
    if (!convId) convs.unshift({ id, titulo: q.slice(0, 40), total_mensajes: 2, actualizado_en: new Date().toISOString() });
    avisarConvs();
    return { conversacion_id: id, conversacion_nueva: !convId, mensaje_usuario_id: mu.id,
      respuesta: { id: mb.id, contenido: r.respuesta, item_id: r.item_id, respuesta_idx: r.respuesta_idx, valorable: !!r.item_id, es_crisis: r.es_crisis, origen: 'local' } };
  },
  async opinar() {}, async valorar() {}, async renombrar() {}, async borrarConversacion() {}, async borrarDesde() {},
  async editarMensaje(c, m, t) { return NeuroCalma.preguntar(t, c); },
  async salir() {}, errorAmigable: e => (e && e.message) || String(e), esCancelacion: () => false,
  cargarMotor, async perfilSensorial() { return { ...perfil }; }, async guardarPerfil(c) { perfil = { ...perfil, ...c }; },
  async registros() { return registros.slice(); }, async guardarRegistro(r) { registros.unshift({ id: 'nuevo' + registros.length, ...r }); }, async borrarRegistro() {},
  async patrones() {
    const m = await cargarMotor(); const a = analizarRegistros(registros);
    return { analisis: a, resumen: resumirRegistros(a), perfil, registros: registros.slice(), recomendaciones: recomendar(m.kb, { perfil, analisis: a, limite: 5 }),
      plan: generarPlan(m.kb, { perfil, analisis: a }) };
  },
  async planPara(ctx) { const m = await cargarMotor(); return generarPlan(m.kb, { perfil, analisis: analizarRegistros(registros), contexto: ctx }); },
  async resumenIA() { return null; },
  ia: { disponible: () => false, configurada: () => true, modo: () => modo, permitida: () => modo === 'mejorada',
    fijarModo(x) { modo = normalizarModo(x); oyentesModo.forEach(f => f(modo)); return modo; }, alCambiarModo(f) { oyentesModo.add(f); }, permitir(si) { this.fijarModo(si ? 'mejorada' : 'normal'); } },
  async enviarComentario(c) { window.__comentarios.push(c); },
  admin: { esAdmin: async () => false },
  _conjuntos: CONJUNTOS_PRUEBA,
};
window.NeuroCalma = NeuroCalma;
window.dispatchEvent(new Event('neurocalma-listo'));
export default NeuroCalma;
