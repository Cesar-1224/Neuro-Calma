/*
 * NeuroCalma — motor conversacional local, versión 5 (corre en el navegador, sin servidor).
 *
 * Qué hace:
 *  · Comprensión: palabras, raíces (molesta/molesto, nerviosísimo), frases, errores de dedo, abreviaturas
 *    y modismos («toy», «xq», «agüitado», «encabronada»), letras repetidas («muuuy»).
 *    Detecta varios temas en un mensaje y ofrece el segundo después.
 *  · Si no está seguro, pregunta («¿te refieres a…?») en vez de adivinar.
 *  · Aprende vocabulario: palabras que no entendía y que luego se aclararon (por persona y, con
 *    suficientes coincidencias, para todos), y frases como «cuando digo X me refiero a Y».
 *  · Conversación: «sí», «no», «otra», «gracias», «me sirvió», «no me sirvió», «no entendí», «¿por qué?»,
 *    «dame pasos», «ya me lo dijiste», «más corto», «más detalle», «dime Ana», «mi plan», despedidas.
 *  · Escala 1-10 antes y después de una estrategia: si baja, aprende que esa estrategia funcionó.
 *  · Aprendizaje: cada respuesta compite por su promedio bayesiano de valoraciones de todas las personas,
 *    con exploración para las nuevas; cada persona tiene además lo que le sirvió, lo que no y un perfil de
 *    tipos de estrategia (respiración, movimiento, presión, etc.) que se aplica en todos los temas.
 *  · Seguridad: crisis y situaciones de peligro siempre van primero, con teléfonos de ayuda.
 *
 * El motor es puro (no toca la base de datos). Devuelve la respuesta y, en `memoria`, los cambios
 * que la capa de datos debe guardar: { perfil?, feedback?, lugar?, sinRespuesta?, aprende?, olvidar? }.
 */

import { detectarDetonantes, detectarLugar, nombreDe, resumirRegistros, LUGAR_FRASE } from './analisis.js';

export const VERSION_MOTOR = 5;
export const PRIOR_SIN_VALORAR = 7.0;   // valor que se supone para una respuesta sin valoraciones
export const PESO_PRIOR = 5;            // cuántas valoraciones «imaginarias» de 7 tiene cada respuesta (evita que un solo voto domine)
export const MIN_VOCAB_GLOBAL = 3;      // coincidencias necesarias para usar una palabra aprendida de otras personas

// ── seguridad ────────────────────────────────────────────
const CRISIS = [
  /quiero morir/, /me quiero morir/, /quiero morirme/, /suicid/, /matarme/, /me quiero matar/, /me voy a matar/, /quitarme la vida/,
  /no quiero (seguir )?vivir/, /ya no quiero vivir/, /acabar con (mi vida|todo)/, /hacerme dano/, /lastimarme/, /autolesi/, /cortarme/,
  /no vale la pena vivir/, /desaparecer para siempre/, /mejor (estaria|estarian) sin mi/, /ya no quiero estar aqui/, /no quiero existir/,
  /quisiera no existir/, /dejar de existir/, /ojala (me muriera|no despertar)/, /no quiero despertar/, /nadie me extranaria/,
  /tomarme todas las pastillas/, /me quiero aventar/, /voy a acabar con todo/, /pensamientos de muerte/,
  /quiero desaparecer( para siempre| de este mundo| de una vez| y ya)?$/, /ya no quiero seguir( asi| viviendo| aqui| con esto| con mi vida)?$/, /(quiero|me quiero) ir(me)? de este mundo/, /no quiero seguir aqui/, /mejor me muero/,
];
const PELIGRO = [
  /\bmi (papa|mama|pareja|novio|novia|esposo|esposa|hermano|hermana|padrastro|madrastra|tio|tia|jefe|ex) (me )?(pega|golpea|maltrata|amenaza|lastima|abusa)/,
  /\bme (golpea|golpean|maltrata|maltratan|amenaza|amenazan) (mi|mis)\b/, /\babusaron de mi\b/, /\bme violaron\b/, /\bme violo\b/, /\babuso sexual\b/,
  /\bme tocaron sin\b/, /\bme (acosa|esta acosando)\b/, /\bviolencia (en mi casa|domestica|familiar)\b/, /\btengo miedo de que me (pegue|mate|lastime)\b/,
  /\bme quiere(n)? (matar|lastimar|pegar)\b/,
];
export const RESPUESTA_CRISIS =
  'Gracias por contármelo. Lo que estás sintiendo importa y no tienes que pasarlo a solas. 💙\n\n' +
  'Ahora mismo lo más importante es que hables con una persona que pueda acompañarte:\n' +
  '• Línea de la Vida (México, 24 h, gratuita): 800 911 2000\n' +
  '• Si estás en peligro inmediato, llama al 911.\n' +
  '• Si estás en otro país, llama al número de emergencias local.\n\n' +
  'Si puedes, busca también a alguien de confianza que esté cerca y dile cómo te sientes. ' +
  'Mientras tanto, sigo aquí contigo: ¿quieres que respiremos juntos un momento?';
export const RESPUESTA_PELIGRO =
  'Gracias por contármelo. Lo que describes es serio y no es tu culpa. 💙\n\n' +
  '• Si estás en peligro ahora mismo, llama al 911.\n' +
  '• Línea de la Vida (México, 24 h, gratuita): 800 911 2000. También te orientan sobre dónde pedir apoyo.\n' +
  '• Si puedes, busca a una persona de confianza o un lugar seguro.\n\n' +
  'Mereces estar a salvo. Sigo aquí para acompañarte mientras buscas ayuda.';

/** Riesgo en un texto suelto (lo usa también la API para revisar antes y después de la IA). */
export function detectarRiesgo(texto) {
  const q0 = normalizar(texto), q = expandir(q0);
  if (CRISIS.some(re => re.test(q) || re.test(q0))) return 'crisis';
  if (PELIGRO.some(re => re.test(q) || re.test(q0))) return 'peligro';
  return null;
}

const FUERA_DE_TEMA = ['clima', 'politica', 'deporte', 'pelicula', 'videojuego', 'receta', 'precio', 'dolar', 'comprar', 'chistes', 'chiste',
  'memes', 'futbol', 'matematicas', 'programacion', 'elecciones', 'presidente', 'noticias', 'capital', 'traduce', 'traducir', 'tarea de'];

const MENU = 'ruido, luz, texturas, olores, sobrecarga, ansiedad, estrés, respiración, concentración, organización, sueño, escuela, trabajo, situaciones sociales, familia, cambios de rutina, emociones y autocuidado';

// ── abreviaturas y modismos (sobre texto normalizado) ────
const ABREV = {
  q: 'que', k: 'que', ke: 'que', qe: 'que', xq: 'porque', pq: 'porque', porq: 'porque', xk: 'porque', pk: 'porque', tmb: 'tambien', tb: 'tambien',
  tbn: 'tambien', tmbn: 'tambien', toy: 'estoy', toi: 'estoy', stoy: 'estoy', tas: 'estas', sta: 'esta', nose: 'no se', kiero: 'quiero', qiero: 'quiero',
  aki: 'aqui', bn: 'bien', muxo: 'mucho', mxo: 'mucho', mucjo: 'mucho', d: 'de', x: 'por', pa: 'para', porfa: 'por favor', xfa: 'por favor',
  pls: 'por favor', plis: 'por favor', tngo: 'tengo', tng: 'tengo', tenog: 'tengo', ntp: 'no te preocupes', ps: 'pues', pos: 'pues', weno: 'bueno',
  ahorita: 'ahora', orita: 'ahora', horita: 'ahora', nomas: 'nada mas', estrezado: 'estresado', estrezada: 'estresada', estrez: 'estres',
  estresao: 'estresado', ansieda: 'ansiedad', ancieda: 'ansiedad', ansiedda: 'ansiedad', ancioso: 'ansioso', anciosa: 'ansiosa', ansiosoa: 'ansioso',
  depre: 'deprimido', triztesa: 'tristeza', tristesa: 'tristeza', enojao: 'enojado', cansao: 'cansado', cansadisimo: 'cansado', cansadisima: 'cansada',
  preocupao: 'preocupado', nervioso_a: 'nervioso', dormi: 'dormi', sueño: 'sueno', insommio: 'insomnio', panik: 'panico', ok: 'ok', okey: 'ok',
  okay: 'ok', oki: 'ok', sip: 'si', sep: 'si', simon: 'si', nel: 'no', nop: 'no', nopi: 'no', ntc: 'no te creas', alv: '', nmms: '', nmm: '', wtf: '',
};
const STOP = new Set(('a al algo ante con contra de del desde el ella ellas ellos en entre era es esa ese eso esta este esto estoy fue ha hay la las le les lo los me mi mis muy nos o para pero por que se sea si sin sobre su sus te ti tu tus un una uno unos unas y ya yo como cuando donde mas menos tan tambien solo tengo tiene hago hacer puedo puede quiero siento estar ser hoy ahora asi bien mal ' +
  'wey guey we neta bro pues osea este oye mira jaja jajaja haha ok va bueno siempre todo toda todos todas nada mucho mucha muchos muchas poco dia dias rato vez veces ' +
  'hace tanto tanta tan nunca casi luego despues antes cosa cosas algo alguien nadie aqui alla ahi estoy estas estan esta estamos soy eres son fui era sido tener tuve ' +
  'he has han hemos ir voy vas va vamos van me te nos les ando anda andar estado sentir creo ver otra otro otros otras cada cual quien').split(' '));
const SUFIJOS = ['amientos', 'imientos', 'amiento', 'imiento', 'aciones', 'uciones', 'acion', 'ucion', 'mente',
  'citos', 'citas', 'itos', 'itas', 'cito', 'cita', 'ito', 'ita',
  'ando', 'iendo', 'ados', 'adas', 'idos', 'idas',
  'ieron', 'aron', 'amos', 'emos', 'imos', 'osos', 'osas', 'oso', 'osa', 'ado', 'ada', 'ido', 'ida', 'an', 'en', 'ar', 'er', 'ir', 'es', 'os', 'as', 's', 'o', 'a', 'e'];

export function normalizar(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD').replace(/\p{Mn}/gu, '')
    .replace(/[^\p{L}\p{N}_\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
/** Normaliza y además expande abreviaturas, quita letras repetidas («muuuy») y modismos de relleno. */
export function expandir(texto) {
  const q = normalizar(texto).replace(/([a-z])\1{2,}/g, '$1');
  return q.split(' ').map(t => (Object.prototype.hasOwnProperty.call(ABREV, t) ? ABREV[t] : t)).filter(Boolean).join(' ')
    // Modismos: «bien/súper/re/bastante + adjetivo» es «muy» («bien enojada», «súper tensa», «re cansado»)
    .replace(/\b(bien|super|re|bastante|medio|todo) (?=[a-z]{2,}[oae]s?\b)(?!(en|el|la|los|las|de|del|que|y|pero|porque|gracias|bien|mal|mas|todo|nada|si|no|se|me|te|le|lo|ese|esa|este|esta|eso|esto|hoy|ayer|tarde|temprano|ahora|luego)\b)/g, (m, w, _x, off, str) =>
      (/\b(el|al|del|un|los)\s*$/.test(str.slice(0, off)) ? m : 'muy '))
    // «me cuesta (mucho) trabajo» = «me cuesta», no habla del trabajo
    .replace(/\bcuesta (mucho |muchisimo )?trabajo\b/g, 'cuesta $1').replace(/\bcostando (mucho )?trabajo\b/g, 'costando $1')
    .replace(/\s+/g, ' ').trim();
}
/** Raíz aproximada en español (quita terminaciones comunes). */
export function raiz(palabra) {
  let w = String(palabra || '');
  if (w.length <= 4) return w;
  // Pronombres pegados al verbo: decirle → decir, calmarme → calmar, explicándole → explicando
  w = w.replace(/(ar|er|ir|ando|iendo)(selo|sela|selos|melo|mela|telo|nos|les|los|las|me|te|se|le|lo|la)$/, '$1');
  // Superlativos: saturadísimo → saturado, tristísima → tristo (misma raíz que triste)
  if (/isim[oa]s?$/.test(w) && w.length >= 9) w = w.replace(/isim[oa]s?$/, 'o');
  for (const s of SUFIJOS) if (w.endsWith(s) && w.length - s.length >= 4) return w.slice(0, -s.length);
  return w;
}
const tokens = q => (q ? q.split(' ').filter(t => t && !STOP.has(t)) : []);
/** ¿Aparecen todas las raíces de la frase en la lista, en el mismo orden? */
function enOrden(raices, lista, maxHueco = Infinity) {
  let j = 0;
  for (let n = 0; n < raices.length; n++) {
    const inicio = j;
    while (j < lista.length && lista[j] !== raices[n]) j++;
    if (j >= lista.length || (n > 0 && j - inicio > maxHueco)) return false;
    j++;
  }
  return true;
}
const nPalabras = q => (q ? q.split(' ').length : 0);

/** Proporción de similitud de difflib.SequenceMatcher (Ratcliff/Obershelp). */
export function ratioSecuencia(a, b) {
  const total = a.length + b.length;
  if (!total) return 1;
  const coincidencias = (a1, a2, b1, b2) => {
    let mejor = [a1, b1, 0];
    let previo = new Map();
    for (let i = a1; i < a2; i++) {
      const actual = new Map();
      for (let j = b1; j < b2; j++) {
        if (a[i] === b[j]) {
          const k = (previo.get(j - 1) || 0) + 1;
          actual.set(j, k);
          if (k > mejor[2]) mejor = [i - k + 1, j - k + 1, k];
        }
      }
      previo = actual;
    }
    const [i, j, k] = mejor;
    if (!k) return 0;
    return k + coincidencias(a1, i, b1, j) + coincidencias(i + k, a2, j + k, b2);
  };
  return (2 * coincidencias(0, a.length, 0, b.length)) / total;
}

// ── intenciones (sobre texto expandido) ──────────────────
const P = {
  saludo: /^(hola|holi|holis|holaa|buenas|buenos dias|buen dia|buenas tardes|buenas noches|hey|ey|que tal|que onda|saludos|que hubo|quiubo|que paso)\b/,
  despedida: /(^|\s)(adios|hasta luego|hasta pronto|nos vemos|bye|hasta manana|chao|chau|me tengo que ir|ya me voy|me voy ya|buenas noches me voy|me despido|cuidate)(\s|$)|^me voy$/,
  gracias: /\b(gracias|te lo agradezco|muy amable|eres lo maximo|mil gracias|grax|thx|muchas gracias)\b/,
  funciono: /\b(me (sirvio|funciono|ayudo|sirve|funciona|ayuda)|(ya )?(estoy|me siento) (un poco |algo |mas |un poquito |tantito )?mejor|ya me siento mejor|me siento mejor|estoy mejor|ya estoy mas tranquil[oa]|ya estoy tranquil[oa]|si funciona|si sirve|eso me ayuda|me calme|ya me calme|si me sirvio|si me funciono|me late eso|eso funciona)\b/,
  noFunciono: /\b(no (me )?(funciona|funciono|sirve|sirvio|ayuda|ayudo|resulto)|tampoco (me )?(funciona|funciono|sirve|sirvio|ayuda|ayudo)|eso tampoco|nada (me )?(funciona|sirve|ayuda)|ya (lo )?(intente|probe|hice) (y|pero) (no|sigo)|no paso nada|sigo igual|sigo mal|no me calmo|no me calme|no funciono|eso no sirve)\b/,
  afirmacion: /^(si|sii|claro|ok|va|vale|dale|de acuerdo|esta bien|me parece|por favor|si por favor|bueno|perfecto|andale|sale|si quiero|quiero|me late|orale|obvio|seguro|a ver|venga|si porfa|si va|si claro|ok va|por que no)\b/,
  negacion: /^(no|no no|para nada|no mucho|no gracias|todavia no|aun no|la verdad no|no realmente|nah|ahora no|no ahora|mejor no|no tanto|no creo|no quiero|no me late|no por ahora|no por el momento|no eso no|tampoco)( (gracias|la verdad|por ahora|todavia|aun|realmente|eso|asi esta bien|estoy bien))?$/,
  mas: /\b(otra|otro|mas ideas|algo mas|que mas|dame mas|otra cosa|otra tecnica|otro consejo|alguna otra|diferente|siguiente|continua|sigue|mas opciones|y que mas|otra opcion)\b/,
  noEntendi: /\b(no (te )?entendi|no entiendo|explicame|como asi|a que te refieres|que significa|no le entendi|no capto|no se a que te refieres)\b/,
  porque: /^(y )?(por que|porque|a que se debe|como funciona|y eso por que|y eso)( (eso|esto|pasa|me pasa|me pasa eso|pasa eso|funciona|sirve))?$/,
  pasos: /\b(como lo hago|como le hago|dame (los )?pasos|paso a paso|que hago exactamente|como se hace|explicame como|indicar como|dime que hacer|que hago ahora|que hacer ante (esto|eso)|como (actuo|actuar|manejo|manejar|enfrento|enfrentar|resuelvo|resolver|afronto|afrontar|controlo|controlar|lidio con|lidiar con|salgo de|salir de)( con)? (esto|eso|ante esto|ante eso|esta situacion|todo esto)|que (hago|debo hacer|puedo hacer|me recomiendas hacer|recomiendas) (con esto|con eso|ante esto|ante eso|ahora|en este caso))\b/,
  quienSoy: /\b(sabes quien soy|me reconoces|reconocerme|me puedes reconocer|te acuerdas de mi|como me llamo|sabes mi nombre|quien soy yo|me conoces|sabes como me llamo|sabes algo de mi|que sabes de mi)\b/,
  correccion: /\b(no me refiero a (eso|esto)|no me referia a (eso|esto)|no es eso|no era eso|eso no es lo que|no hablo de eso|no estoy hablando de eso|no te pregunte eso|no te estoy preguntando eso|me entendiste mal|no me entendiste|no dije eso|no se trata de eso|no va por ahi|no es por eso|no tiene que ver con (eso|lo que te dije))\b/,
  quejaFuerte: /\b(no tiene (ningun |nada de )?sentido|no tiene nada que ver|analizate|analiza (lo que|bien)|no me escuchas|no me estas escuchando|no estas entendiendo|que tiene que ver|me estas ignorando|respondes cualquier cosa|contestas cualquier cosa|no me estas ayudando|eso no responde|no respondes lo que|no contestas lo que|te perdiste|te estas perdiendo|no sigues la conversacion|pon atencion|que me estas diciendo|de que (me )?hablas|que dices|no entiendo lo que (me )?dices|eso que|no te entiendo|que tiene que ver eso)\b/,
  cierre: /\b(ya se que hacer|ya se lo que voy a hacer|ya entendi|ya quedo|eso es todo|es todo por ahora|eso era todo|con eso me quedo|ya con eso|listo gracias|ya me quedo claro|me quedo claro)\b/,
  repetido: /\b(ya me (lo )?dijiste|me repites|otra vez lo mismo|lo mismo de siempre|siempre dices lo mismo|ya lo se|eso ya lo se|ya me lo sabia)\b/,
  queja: /\b(no me ayudas|no sirves|eres inutil|no entiendes nada|no me entiendes|que mala|que malo|no me sirves|respuestas genericas|no me entiendes nada)\b/,
  corto: /\b(mas corto|mas breve|resumido|muy largo|menos texto|en pocas palabras|resumelo|resumeme|demasiado texto|es mucho texto|corto por favor)\b/,
  detallado: /\b(mas detalle|mas detalles|mas a detalle|explicame mas|mas informacion|mas info|version completa|todo completo|profundiza|completo por favor)\b/,
  recordar: /\b(recuerdas|te acuerdas|la vez pasada|la ultima vez|el otro dia|de que hablamos|que hablamos|que me (dijiste|recomendaste|sugeriste|aconsejaste)|conversaciones? (anteriores|pasadas)|antes me (dijiste|recomendaste)|historial)\b/,
  queFunciona: /\b(que me ha (funcionado|servido|ayudado)|que me funciono|que me sirvio|que me ayudo|que me funciona|que me sirve|como he estado|mi resumen|mis estrategias)\b/,
  plan: /\b(mi plan|hazme un plan|haz un plan|armame un plan|arma un plan|armemos un plan|plan de (calma|crisis|emergencia|accion)|plan para|que hago (cuando|si) (me )?(vuelve|pasa|vuelva)|plan personal)\b/,
  olvidar: /^(por favor |porfa |oye |puedes )?(olvida|borra|elimina|olvidate de|quiero que olvides|quiero que borres) (todo|lo que sabes|lo que recuerdas|mi memoria|tu memoria|mis datos|lo que te dije|todo lo que te dije|lo que sabes de mi)\b/,
  ensenar: /\bcuando (digo|escribo|pongo) (.{2,40}?) (me refiero a|quiero decir|hablo de|significa|es que)( que)? (.{2,80})$/,
  comoEstas: /\b(como estas|como te va|y tu como estas|que tal tu|como te sientes tu|cuentame de ti|como andas)\b/,
  quienEres: /\b(quien eres|que eres|como funcionas|eres una ia|eres un bot|eres real|eres humano|eres una persona|eres robot)\b/,
  capacidades: /\b(que puedes hacer|en que me (puedes )?ayudar|que sabes|para que sirves|que temas|de que puedo hablar|ayuda con que|que haces)\b/,
  continuacion: /^(y |pero |tambien|entonces|y si|y en|y para|y cuando|eso|esto|asi|igual|aun asi|en la|en el|en mi|con mi|cuando)/,
  apodo: /(?:^|\s)(?:dime|llamame|llámame|me llamo|mi nombre es|puedes decirme|prefiero que me digas)\s+([a-záéíóúñü]{2,20})/i,
};
const NO_APODO = new Set(['que', 'como', 'algo', 'mas', 'una', 'un', 'por', 'si', 'no', 'lo', 'la', 'el', 'cual', 'cuando', 'donde', 'pasos',
  'porque', 'tu', 'otra', 'otro', 'eso', 'esto', 'mejor', 'ideas', 'algun', 'alguna', 'tecnicas', 'consejos', 'cosas', 'tus', 'mis', 'todo', 'nada']);
const NUMEROS = { cero: 0, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };

// ── intensidad y emoción ─────────────────────────────────
const INTENSO = /\b(muy|demasiado|horrible|insoportable|no aguanto|ya no puedo|fatal|terrible|colapso|colapse|exploto|explote|desesperad[oa]|urgente|ayudame|ayuda|me estoy muriendo|al limite|no puedo mas|crisis|ya no se que hacer|auxilio|a punto de explotar|a punto de estallar|estoy que exploto)\b/;
// ── razonamiento: qué tipo de pregunta es, cuándo pasa, por qué pasa, si mejoró ──
const TIPO_PREGUNTA = [
  ['es_normal', /\b(es normal|esta bien que|es malo que|esta mal que|le pasa a mas gente|soy (el|la) unic[oa]|es raro que|me estoy volviendo loc[oa]|es grave)\b/],
  ['que_es', /^(que es|que son|que significa|a que se le llama|que quiere decir|en que consiste)\b/],
  ['por_que', /\b(por que me (pasa|siento|pongo|cuesta|afecta|molesta)|por que siento|por que soy asi|a que se debe|por que (estoy|ando))\b/],
  ['como', /^(como (puedo|hago|le hago|me|manejo|controlo|evito|dejo)|que hago|que puedo hacer|que me recomiendas)\b/],
];
const FUTURO = /\b(manana|pasado manana|la proxima semana|el proximo|la proxima|voy a ir|voy a tener|voy a viajar|tengo que ir|tengo que presentar|el lunes|el martes|el miercoles|el jueves|el viernes|el sabado|el domingo|el fin de semana|se acerca|se viene|dentro de|me toca)\b/;
const PASADO = /\b(ayer|anoche|tuve|me paso|el otro dia|hace rato|hace un rato|me puse|explote|grite|llore|fue horrible|estuvo horrible|me fue mal)\b/;
const CAUSA = /\b(porque|por que|ya que|desde que|por culpa de|a raiz de|por lo de|debido a)\b (.{4,})$/;
const TEMAS_EFECTO = new Set(['tristeza', 'enojo_frustracion', 'ansiedad_general', 'estres', 'validacion_emocional', 'emociones_regulacion', 'aburrimiento_motivacion', 'burnout']);
const SENTIR_TEMA = { tristeza: 'triste', enojo_frustracion: 'enojado/a', ansiedad_general: 'con ansiedad', estres: 'estresado/a', aburrimiento_motivacion: 'sin ganas',
  burnout: 'tan cansado/a', validacion_emocional: 'así', emociones_regulacion: 'así' };
const PROGRESO = /\b(ya no me (molesta|afecta|duele|da miedo|da ansiedad|estresa|cuesta|pega)( tanto)?|ya no (tengo|siento) tant[oa]|ya (puedo|pude|logre)|me siento mejor con|ya estoy mejor con|cada vez me cuesta menos|he mejorado|estoy mejorando|ya me siento mejor con)\b/;
const REF_PASO = /\b(?:paso|punto|opcion|idea|numero)?\s*(1|2|3|4|5|uno|dos|tres|cuatro|cinco|primer[oa]?|segund[oa]|tercer[oa]?|cuart[oa]|quint[oa]|ultim[oa])\b/;
const VERBO_REF = /\b(explicame|explica|como hago|como lo hago|como le hago|como se hace eso|como se hace|como hago el|no entiendo|no entendi|mas sobre|dime mas|detalla|amplia|a que te refieres con|como seria|como le hago con)\b/;
const ORDINAL = { 1: 1, uno: 1, primer: 1, primero: 1, primera: 1, 2: 2, dos: 2, segundo: 2, segunda: 2, 3: 3, tres: 3, tercer: 3, tercero: 3, tercera: 3,
  4: 4, cuatro: 4, cuarto: 4, cuarta: 4, 5: 5, cinco: 5, quinto: 5, quinta: 5 };
const TEMAS_PESADOS = new Set(['ansiedad_general', 'tristeza', 'panico', 'burnout', 'duelo', 'autoestima', 'meltdown', 'shutdown', 'sobrepensar', 'soledad']);
const LEVE = /\b(un poco|un poquito|poquito|tantito|algo|medio|ligeramente|leve)\b/;
// «un poco cansado» no es burnout: la versión ligera del tema.
const TEMA_LIGERO = { burnout: 'descanso_sensorial', panico: 'ansiedad_general', meltdown: 'sobrecarga_sensorial' };
const PERSONAS = [[/\bmi jef[ea]\b/, 'tu jefe'], [/\bmi mama\b/, 'tu mamá'], [/\bmi papa\b/, 'tu papá'], [/\bmis (papas|padres)\b/, 'tus papás'],
  [/\bmi (pareja|novio|novia|esposo|esposa)\b/, 'tu pareja'], [/\bmi herman[oa]\b/, 'tu familia'], [/\bmi familia\b/, 'tu familia'],
  [/\bmis (amigos|amigas)|mi (amigo|amiga|mejor amig[oa])\b/, 'tus amistades'], [/\bmis compa(neros|neras)\b/, 'tus compañeros'],
  [/\bmaestr[oa]|profe\b/, 'tus maestros']];
const EMOCIONES = [
  ['triste', /\b(triste|tristeza|llorar|lloro|llorando|deprimid[oa]|desanimad[oa]|aguitad[oa]|bajonead[oa])\b/],
  ['ansiedad', /\b(ansios[oa]|ansiedad|nervios[oa]|angustia|angustiad[oa]|preocupad[oa]|miedo|asustad[oa])\b/],
  ['enojo', /\b(enojad[oa]|enojo|coraje|rabia|ira|furios[oa]|frustrad[oa]|frustracion|hart[oa]|encabronad[oa])\b/],
  ['cansancio', /\b(cansad[oa]|agotad[oa]|exhaust[oa]|sin energia|sin fuerzas|reventad[oa])\b/],
  ['saturacion', /\b(saturad[oa]|abrumad[oa]|sobreestimulad[oa]|agobiad[oa]|desbordad[oa])\b/],
  ['estres', /\b(estresad[oa]|estres|presionad[oa])\b/],
  ['soledad', /\b(soledad|aislad[oa]|excluid[oa]|me siento sol[oa])\b/],
];
const EMPATIA = {
  triste: ['Siento que estés pasando por esto. ', 'Gracias por contármelo; está bien sentirse triste. ', 'Lamento que hoy pese tanto. ', 'Aquí estoy; no tienes que cargarlo solo/a. ',
    'La tristeza merece espacio, no prisa. ', 'Qué bueno que lo sacas en vez de guardártelo. ', 'Te leo con calma; esto se oye pesado. '],
  ansiedad: ['La ansiedad es muy incómoda; vamos a bajarla juntos. ', 'Entiendo, la preocupación cansa mucho. ', 'Vamos con calma; la ansiedad sube, pero también baja. ', 'Tiene sentido que estés inquieto/a. ',
    'Cuando la mente se adelanta, ayuda regresar a lo que sí está pasando ahora. ', 'Esa inquietud es real, aunque desde afuera no se note. ', 'Respira conmigo un momento; no hay prisa. '],
  enojo: ['Tiene sentido que te sientas así; el enojo también es información. ', 'Es válido sentir frustración. ', 'Se entiende el coraje. ', 'El enojo dice que algo te importa o que se cruzó un límite. ',
    'Con razón estás que no te calienta ni el sol. ', 'Esa frustración tiene motivo; vamos a darle salida sin que te cueste más. ', 'Primero que baje un poco la temperatura, luego vemos qué hacer. '],
  cansancio: ['Se nota que estás cargando mucho. ', 'El cansancio también merece atención. ', 'Tu cuerpo te está pidiendo una pausa. ', 'Con tan poca batería todo cuesta el doble. ',
    'Estar así de cansado/a no es flojera; es una señal. ', 'Hoy toca ir en modo ahorro de energía. ', 'Descansar también es avanzar. '],
  saturacion: ['Cuando todo es demasiado, lo primero es bajar el volumen. ', 'Entiendo, es mucha información a la vez. ', 'Vamos a quitarle estímulos a este momento. ', 'Suena a que tu cerebro está recibiendo de más. ',
    'Tu sistema nervioso está al tope; no es exageración. ', 'Menos es más ahorita: menos ruido, menos luz, menos decisiones. ', 'Vamos a hacerle espacio a tu cabeza. '],
  estres: ['Suena a que traes mucho encima. ', 'Entiendo, es mucha presión. ', 'Es mucho al mismo tiempo; vamos por partes. ', 'Con tanta carga, es normal sentirte así. ',
    'No tienes que resolver todo hoy. ', 'Cuando todo parece urgente, conviene elegir una sola cosa. ', 'Esa presión se siente en todo el cuerpo; vamos a aflojarla un poco. '],
  soledad: ['Gracias por decírmelo; aquí estoy contigo. ', 'Sentirse así duele. ', 'Me alegra que me lo cuentes. ', 'No estás solo/a en esta plática. ',
    'Sentirse aparte cansa mucho, aunque uno no lo diga. ', 'Tu necesidad de conexión es válida. ', 'Aquí hay un espacio para ti, sin juicios. '],
};

// ── lugares (contexto) ───────────────────────────────────
const LUGARES = [
  ['escuela', 'la escuela', /\b(escuela|clase|clases|salon|maestr[oa]|profe|universidad|prepa|secundaria|facultad|examen)\b/],
  ['trabajo', 'el trabajo', /\b(trabajo|oficina|jefe|jefa|chamba|junta|juntas|empresa)\b/],
  ['casa', 'casa', /\b(casa|cuarto|recamara|familia|mis papas|mi mama|mi papa|hermanos)\b/],
  ['transporte', 'el transporte', /\b(metro|camion|autobus|combi|transporte|metrobus|trafico|uber|taxi|calafia)\b/],
  ['evento', 'eventos con mucha gente', /\b(fiesta|fiestas|evento|eventos|concierto|conciertos|boda|bodas|festival|estadio|partido|antro|reunion)\b/],
  ['publico', 'lugares con mucha gente', /\b(super|supermercado|plaza|centro comercial|tianguis|mercado|tienda)\b/],
];

const LUGAR_TEMA = { escuela: 'escuela', trabajo: 'trabajo_acomodaciones', casa: 'conflictos_familia', transporte: 'transporte_publico', publico: 'multitudes_eventos', evento: 'multitudes_eventos' };

// ── grupos de temas ──────────────────────────────────────
const TEMAS_CONTEXTO = new Set(['escuela', 'trabajo_acomodaciones', 'conflictos_familia']);
// Temas generales: ceden ante uno más específico (p. ej. «en el metro me abrumo» → transporte).
const TEMAS_GENERALES = new Set(['validacion_emocional', 'sobrecarga_sensorial', 'emociones_regulacion', 'aceptacion_autocuidado', 'ansiedad_general', 'estres']);
const TEMAS_SIN_MEMORIA = new Set(['saludo_inicial', 'como_estas']);
// Si una emoción reactiva viene junto con su causa sensorial («tengo calor y me pongo de malas»), primero la causa.
const TEMAS_REACTIVOS = new Set(['enojo_frustracion', 'tristeza']);
const TEMAS_SENSORIALES = new Set(['ruido_oficina', 'luz_fluorescente', 'texturas_sensibles', 'olores', 'temperatura', 'transporte_publico',
  'multitudes_eventos', 'comida_sensorial', 'contacto_fisico', 'pantallas_digital', 'cambios_rutina']);
const TEMAS_EMOCIONALES = new Set(['validacion_emocional', 'soledad', 'como_estas', 'tristeza', 'enojo_frustracion', 'duelo', 'emociones_positivas',
  'autoestima', 'culpa_perfeccionismo', 'sensibilidad_rechazo', 'estres']);
const TEMAS_CALMA = new Set(['enojo_frustracion', 'tristeza', 'sobrecarga_sensorial', 'meltdown', 'panico', 'ansiedad_general', 'emociones_regulacion',
  'validacion_emocional', 'shutdown', 'tecnicas_respiracion', 'ruido_oficina', 'luz_fluorescente', 'olores', 'multitudes_eventos', 'transporte_publico',
  'estres', 'sobrepensar', 'tension_corporal', 'ansiedad_rendimiento']);
// Temas en los que tiene sentido medir «del 1 al 10» antes y después.
const TEMAS_ESCALA = new Set(['ansiedad_general', 'panico', 'sobrecarga_sensorial', 'meltdown', 'estres', 'sobrepensar', 'tension_corporal', 'enojo_frustracion',
  'tristeza', 'emociones_regulacion', 'validacion_emocional', 'ruido_oficina', 'ansiedad_rendimiento', 'multitudes_eventos', 'transporte_publico']);
const TIPOS_CALMA = new Set(['respiracion', 'sensorial', 'presion', 'presente']);
export const NOMBRE_TIPO = {
  respiracion: 'respiración', movimiento: 'movimiento', presion: 'presión profunda', sensorial: 'ajustes sensoriales', presente: 'volver al presente',
  pensamiento: 'ordenar pensamientos', expresion: 'expresarte (escribir, hablar)', social: 'apoyarte en otros y comunicar', planeacion: 'planear y organizarte',
  descanso: 'descanso', autocompasion: 'tratarte con amabilidad', profesional: 'apoyo profesional', info: 'entender lo que pasa',
};

// ── redacción ────────────────────────────────────────────
const elegir = (lista, azar) => lista[Math.floor(azar() * lista.length) % lista.length];
/** Elige de la lista evitando frases que ya aparecen en las últimas respuestas (para no sonar repetitivo). */
const elegirDistinto = (lista, azar, anterior) => {
  const libres = anterior ? lista.filter(x => !String(anterior).includes(x.trim().slice(0, 18))) : lista;
  return elegir(libres.length ? libres : lista, azar);
};
const primerNombre = n => String(n || '').trim().split(/\s+/)[0] || '';
const conNombre = (nombre, antes = ', ') => (nombre ? antes + nombre : '');
const minus = t => String(t).charAt(0).toLowerCase() + String(t).slice(1);
const enLugarDe = l => `en ${LUGAR_FRASE[l] || minus(nombreDe(l))}`;
const de = titulo => (titulo.startsWith('el ') ? 'del ' + titulo.slice(3) : 'de ' + titulo);
const a = titulo => (titulo.startsWith('el ') ? 'al ' + titulo.slice(3) : 'a ' + titulo);
const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const toMs = v => (typeof v === 'number' ? v : (v && typeof v.toMillis === 'function' ? v.toMillis() : (Date.parse(v) || 0)));
function inicioDia(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
function cuando(fecha, ahora) {
  const t = toMs(fecha);
  if (!t) return 'hace poco';
  const dias = Math.floor((inicioDia(ahora) - inicioDia(t)) / 86400000);
  if (dias <= 0) return 'hoy';
  if (dias === 1) return 'ayer';
  if (dias < 7) return `hace ${dias} días`;
  const f = new Date(t);
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  return `el ${f.getDate()} de ${meses[f.getMonth()]}`;
}
function unir(items) {
  if (items.length <= 1) return items.join('');
  return items.slice(0, -1).join(', ') + ' y ' + items[items.length - 1];
}
function limpiar(texto) { return String(texto).replace(/\*\*/g, '').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim(); }
const ES_ITEM = /^(\d+[.)]|[-•✓✗→])\s*/;
/** Versión corta: la idea principal y hasta 3 pasos. */
export function versionCorta(texto) {
  const lineas = String(texto).split('\n').map(l => l.trim()).filter(Boolean);
  const items = lineas.filter(l => ES_ITEM.test(l)).slice(0, 3);
  const intro = lineas.find(l => !ES_ITEM.test(l)) || '';
  const primeraFrase = intro.split(/(?<=[.!?:])\s/)[0];
  if (items.length) return (primeraFrase ? primeraFrase + '\n' : '') + items.join('\n');
  const frases = String(texto).replace(/\n+/g, ' ').split(/(?<=[.!?])\s/);
  return frases.slice(0, 2).join(' ');
}
const terminaEnPregunta = t => /\?\s*(💙|😊)?\s*$/.test(String(t).trim());
const tienePasos = t => /\n1[.)]\s/.test(String(t));

/** Número del 0 al 10 en una respuesta corta («un 7», «8/10», «como seis»). */
export function numeroEscala(q) {
  const m = String(q).match(/\b(10|[0-9])\b/);
  if (m) return Number(m[1]);
  const w = String(q).split(' ').find(t => t in NUMEROS);
  return w ? NUMEROS[w] : null;
}

// ── registrar situaciones desde el chat y preguntar por los patrones ──
// Respuestas cortas neutras («estoy bien», «aquí nomás») y ganas de platicar
const NEUTRO = /^(estoy bien|bien|todo bien|normal|(pues )?(aqui|aca|ahi) (nomas|nada mas)|ahi la llevo|ahi vamos|aqui andamos|ahi andamos|nada|nada nuevo|pues nada|tranqui|tranquilo|tranquila|mas o menos|regular|meh|ni bien ni mal)( la verdad)?( gracias)?$/;
const PLATICAR = /\b(solo quer(ia|o) platicar|quiero platicar|platicame|cuentame algo|platiquemos|quiero hablar con alguien|charlar|hazme platica|dime algo)\b/;
const CURIOSIDADES = [
  '¿Sabías que exhalar más largo de lo que inhalas activa la parte del sistema nervioso que calma el cuerpo? Por eso un suspiro se siente tan bien.',
  'Un dato curioso: después de un susto o un enojo fuerte, el cuerpo puede tardar unos 20 minutos en bajar del todo. Por eso a veces una pausa corta no basta, y está bien.',
  '¿Sabías que la presión profunda, como un abrazo firme o una cobija pesada, ayuda a muchas personas a calmarse? Al cuerpo le da una señal clara y predecible.',
  'Dato curioso: tararear o cantar hace vibrar la garganta y ayuda a regular la respiración. Por eso cantar en la regadera relaja.',
  '¿Sabías que mirar algo lejano, como el cielo o un árbol por la ventana, descansa los ojos y también la mente después de mucho rato de pantalla?',
  'Un dato: los intereses especiales no son una distracción; para muchas personas neurodivergentes son la forma más eficiente de recargar energía.',
];
// Frases que pueden ser riesgo o solo desánimo: se pregunta directo, con cuidado
const RIESGO_AMBIGUO = /\b(ya no quiero nada|no quiero nada|para que sigo|ya no le veo sentido|no le veo sentido a nada|nada tiene sentido|ya me canse de todo|ya no aguanto mi vida|estoy harto de vivir|estoy harta de vivir|no quiero estar aqui)\b/;
// «Ya intenté con audífonos»: no volver a sugerir eso
const YA_INTENTE = /\bya (?:lo )?(?:intente|probe|use|hice|uso|tengo|me puse)(?: (?:con|lo|de|los|las|el|la|unos|unas|un|una|mi|mis|eso|esto))* (?<cosa>[a-z]{4,})/;
// «No sé cómo decirle…»: pide ayuda para expresarlo
const COMO_DECIRLO = /\bno se como (decirle|decirlo|decirselo|explicarle|explicarlo|hablarle|pedirle|pedirselo|expresarlo|platicarle)\b/;

// «Dime cómo me podrías ayudar», «dame la respuesta», «¿qué me recomiendas?»
const PIDE_AYUDA = /\b(dime (como|que)|dame (la respuesta|una idea|ideas|algo|un consejo|consejos|opciones)|ayudame|ayudarme|me (puedes|podrias) ayudar|como me (puedes|podrias) ayudar|que (me )?(sugieres|recomiendas|aconsejas)|recomiendame|recomendarme|aconsejame|que (hago|puedo hacer|harias)|alguna (idea|tecnica|estrategia|recomendacion)|como le hago|algo (que me ayude|para aliviar|para sentirme)|la respuesta|que me ayude|no se (que|como) hacer|no se que onda|que onda con esto|y ahora que)\b/;
const REGISTRAR = /\b(anota|anotalo|apunta|apuntalo|registra|registralo|guarda en mi registro|agrega a mi registro|quiero registrar|quiero anotar|lleva registro)\b/;
const MIS_PATRONES = /\b(mis patrones|que patrones|patrones (ves|tengo|hay)|mis registros|resume(n|me)? (de )?mis registros|que detonantes|mis detonantes|que me afecta mas|cuando me pasa mas|donde me pasa mas|a que hora me pasa|mi dashboard|como voy con mis registros)\b/;
const TEMA_DE_DETONANTE = { ruido: 'ruido_oficina', luz: 'luz_fluorescente', multitud: 'multitudes_eventos', olor: 'olores', textura: 'texturas_sensibles',
  contacto: 'contacto_fisico', temperatura: 'temperatura', cambio: 'cambios_rutina', social: 'ansiedad_social', exigencia: 'estres', espera: 'ansiedad_general',
  pantallas: 'pantallas_digital', cansancio: 'descanso_sensorial' };
const TEMA_DE_LUGAR = { transporte: 'transporte_publico', escuela: 'escuela', trabajo: 'trabajo_acomodaciones', evento: 'multitudes_eventos', publico: 'multitudes_eventos' };

// ═══════════════════════════════════════════════════════════
export class MotorInteligente {
  constructor(baseConocimiento) {
    this.cargar(baseConocimiento);
  }

  cargar(datos) {
    const lista = (datos && datos.knowledge_base) || [];
    this.version = (datos && datos.version) || 1;
    this.kb = lista
      .filter(i => i && i.id && Array.isArray(i.respuestas) && i.respuestas.length)
      .map(i => ({
        ...i,
        titulo: i.titulo || i.id.replace(/_/g, ' '),
        resumenes: i.resumenes || [],
        seguimiento: i.seguimiento || [],
        preguntas: i.preguntas || [],
        tipos: i.tipos || [],
        tipos_seguimiento: i.tipos_seguimiento || [],
        relacionados: i.relacionados || [],
        // Prefijos: '=' solo coincidencia exacta; '~' pista débil (lugares o frases genéricas, cuenta la mitad).
        _kw: (i.keywords || []).map(k => {
          const s = String(k);
          const exacta = s.startsWith('=');
          const debil = s.startsWith('~');
          const frase = expandir(exacta || debil ? s.slice(1) : s);
          if (!frase) return null;
          const ts = tokens(frase);
          const base = ts.length ? ts : frase.split(' ');
          const conNo = /(^| )(no|ni|nunca|nada)( |$)/.test(frase);
          return { frase, exacta, debil, tokens: base, raices: base.map(raiz), n: frase.split(' ').length, contenido: ts.length, conNo,
                   // «soy inútil», «me siento vacía», «estoy saturado»: la palabra del estado también vale sola
                   estado: !exacta && !conNo && ts.length === 1 && raiz(ts[0]).length >= 4 && /^(soy|me siento|estoy|ando|me pongo|me siento muy|estoy muy|soy muy) /.test(frase) };
        }).filter(Boolean),
      }));
    this._porId = new Map(this.kb.map(i => [i.id, i]));
    // Raíces de cada respuesta y consejo, para preferir la que más se parece a lo que escribió la persona.
    for (const i of this.kb) {
      i._rRaices = i.respuestas.map(t => new Set(tokens(expandir(t)).filter(w => w.length >= 4).map(raiz)));
      i._sRaices = i.seguimiento.map(t => new Set(tokens(expandir(t)).filter(w => w.length >= 4).map(raiz)));
      i._rLugar = i.respuestas.map(t => (MotorInteligente.lugar(expandir(String(t).split(/[.:\n]/)[0])) || {}).id || null);
      i._rAntes = i.respuestas.map(t => /\b(antes de|antes|prepar|anticip)/.test(expandir(t)));
      i._rDespues = i.respuestas.map(t => /\b(despues|recuper|cuando ya paso)/.test(expandir(t)));
    }
    // Peso por especificidad: una palabra clave suelta que aparece en muchos temas pesa menos.
    // (Solo cuentan las palabras sueltas; las frases ya son específicas por sí mismas.)
    const df = new Map();
    for (const item of this.kb) {
      const vistas = new Set(item._kw.filter(k => k.n === 1).flatMap(k => k.raices));
      for (const r of vistas) df.set(r, (df.get(r) || 0) + 1);
    }
    this._df = df;
    // Palabras que ya son clave de algún tema (no hace falta «aprenderlas»).
    this._conocidas = new Set(this.kb.flatMap(i => i._kw.flatMap(k => [...k.tokens, ...k.raices])));
    for (const item of this.kb) for (const k of item._kw) {
      // En una frase cuenta su palabra más específica.
      k.peso = 1 / Math.sqrt(Math.min(...k.raices.map(r => df.get(r) || 1)));
      // Una frase larga y exacta («no me siento bien») es muy específica aunque sus palabras sean comunes.
      if (k.n >= 3) k.peso = Math.max(k.peso, 0.85);
      else if (k.n === 2) k.peso = Math.max(k.peso, 0.6);
    }
    return this.kb.length;
  }

  item(id) { return (id && this._porId.get(id)) || null; }
  esCrisis(q) { return CRISIS.some(p => p.test(q)); }
  esPeligro(q) { return PELIGRO.some(p => p.test(q)); }

  /** Puntaje de un tema para un texto (frases, palabras exactas, raíces y errores de dedo). */
  puntaje(item, q, qTokens, qRaices, qRaicesLista = qTokens.map(raiz)) {
    let total = 0;
    const conEspacios = ` ${q} `;
    const mejores = new Map();
    for (const k of item._kw) {
      // «no me siento bien» no es una emoción positiva
      if (item.negable && new RegExp(`\\b(no|ni|nada|nunca|tampoco) (me |siento |estoy |muy |tan |soy |ando |fue |fui |salio |me fue )*${k.tokens[0]}`).test(q)) continue;
      let s = 0;
      let porEstado = false;
      const contenido = Math.max(1, k.contenido);   // palabras con significado (sin «me», «de», «muy»…)
      if (k.n > 1) {
        if (conEspacios.includes(` ${k.frase} `)) s = contenido >= 2 ? 3 + 0.5 * (contenido - 1) : 2.2;
        // Frase con una sola palabra de contenido («soy inútil», «me estresa»): esa palabra sola también cuenta, un poco menos.
        else if (k.estado && qRaices.has(k.raices[0])) { s = 1.0; porEstado = true; }
        // Coincidencia flexible: todas las raíces, en el mismo orden; nunca para frases con negación.
        else if (!k.exacta && !k.conNo && k.contenido > 1 && enOrden(k.raices, qRaicesLista)) s = 2.2;
      } else {
        const r = k.raices[0];
        if (qTokens.includes(k.frase) || (k.exacta && conEspacios.includes(` ${k.frase} `))) s = 2;
        else if (!k.exacta && r.length >= 4 && qRaices.has(r)) s = 1.6;
        // Error de dedo: solo si la palabra escrita no es, a su vez, una palabra que el motor ya conoce.
        else if (!k.exacta && k.frase.length >= 5 && qTokens.some(t => t.length >= 5 && t[0] === k.frase[0]
          && Math.abs(t.length - k.frase.length) <= (Math.min(t.length, k.frase.length) >= 8 ? 2 : 1)
          && !this._conocidas.has(t) && !this._conocidas.has(raiz(t)) && ratioSecuencia(t, k.frase) >= 0.86)) s = 1.3;
      }
      if (!s) continue;
      const clave = k.contenido >= 1 ? k.raices.join(' ') : k.frase;
      const v = s * k.peso * (k.debil ? 0.5 : 1);
      if (v > ((mejores.get(clave) || {}).v || 0)) mejores.set(clave, { v, debil: k.debil || porEstado, usa: k.contenido >= 1 ? k.raices : [k.frase] });
    }
    // Cada palabra de la persona cuenta una sola vez por tema: primero las coincidencias más fuertes;
    // una coincidencia que repite palabras ya contadas solo suma por las palabras nuevas que aporta.
    const usadas = new Set();
    let fuerte = false;
    for (const { v, usa, debil } of [...mejores.values()].sort((x, y) => y.v - x.v)) {
      const nuevas = usa.filter(r => !usadas.has(r)).length;
      if (!nuevas) continue;
      total += v * (nuevas / usa.length);
      if (!debil) fuerte = true;
      usa.forEach(r => usadas.add(r));
    }
    // Solo pistas débiles (un lugar, una frase genérica): no alcanza para decidir el tema, pero sí para preguntar.
    return fuerte ? total : total * 0.75;
  }

  /** Vocabulario aprendido: { raiz: { tema: peso } } a partir de la memoria personal y el vocabulario global. */
  vocabulario(ctx = {}) {
    const v = {};
    const sumar = (palabra, tema, peso) => {
      if (!this.item(tema)) return;
      const r = raiz(normalizar(palabra));
      if (!r) return;
      v[r] = v[r] || {};
      v[r][tema] = Math.max(v[r][tema] || 0, peso);
    };
    const personal = (ctx.memoria && ctx.memoria.aprendidas) || {};
    for (const [palabra, tema] of Object.entries(personal)) sumar(palabra, tema, 1.6);
    const global = ctx.vocabulario || {};
    for (const [palabra, temas] of Object.entries(global)) {
      for (const [tema, n] of Object.entries(temas || {})) if (Number(n) >= MIN_VOCAB_GLOBAL) sumar(palabra, tema, Math.min(1.6, 1.2 + Number(n) * 0.05));
    }
    return v;
  }

  /** «solito» → «solo», «abuelita» → «abuela», «tristecito» → «triste»: solo si la palabra base ya es conocida. */
  sinDiminutivo(t) {
    if (t.length < 6 || this._conocidas.has(t)) return t;
    const m = t.match(/^([a-z]{3,}?)(ecit|cit|it)([oa])(s?)$/);
    if (!m) return t;
    for (const c of [m[1] + (m[2] === 'ecit' ? 'e' : m[3]) + m[4], m[1] + m[3] + m[4], m[1] + 'e' + m[4]]) if (this._conocidas.has(c)) return c;
    return t;
  }

  /** Temas ordenados por relevancia: [{ item, puntaje }]. */
  clasificar(q, vocab = null) {
    q = q.split(' ').map(t => this.sinDiminutivo(t)).join(' ');
    const qTokens = tokens(q);
    const qRaices = new Set(qTokens.map(raiz));
    const extra = {};
    if (vocab) for (const r of qRaices) for (const [tema, peso] of Object.entries(vocab[r] || {})) extra[tema] = (extra[tema] || 0) + peso;
    const qRaicesLista = qTokens.map(raiz);
    let res = this.kb.map(item => ({ item, puntaje: this.puntaje(item, q, qTokens, qRaices, qRaicesLista) + (extra[item.id] || 0) }))
      .filter(x => x.puntaje >= 0.5);
    // Los temas de lugar (escuela, trabajo, familia) ceden ante un tema sensorial o emocional concreto.
    const hayConcreto = res.some(x => !TEMAS_CONTEXTO.has(x.item.id) && !TEMAS_SIN_MEMORIA.has(x.item.id) && x.puntaje >= 1);
    if (hayConcreto) res = res.map(x => (TEMAS_CONTEXTO.has(x.item.id) ? { ...x, puntaje: x.puntaje * 0.55 } : x));
    const hayEspecifico = res.some(x => !TEMAS_GENERALES.has(x.item.id) && !TEMAS_CONTEXTO.has(x.item.id) && !TEMAS_SIN_MEMORIA.has(x.item.id) && x.puntaje >= 1.2);
    if (hayEspecifico) res = res.map(x => (TEMAS_GENERALES.has(x.item.id) ? { ...x, puntaje: x.puntaje * (x.item.id === 'validacion_emocional' ? 0.55 : 0.7) } : x));
    // «Cómo te sientes» es lo más general: cede ante cualquier otro tema claro.
    else if (res.some(x => x.item.id !== 'validacion_emocional' && !TEMAS_SIN_MEMORIA.has(x.item.id) && x.puntaje >= 1.2)) {
      res = res.map(x => (x.item.id === 'validacion_emocional' ? { ...x, puntaje: x.puntaje * 0.6 } : x));
    }
    const puntos = id => (res.find(x => x.item.id === id) || { puntaje: 0 }).puntaje;
    // Síntomas de nervios en un examen o exposición → nervios de rendimiento (salvo que diga «ataque de pánico»)
    if (puntos('ansiedad_rendimiento') >= 1.2 && !/\bpanico\b/.test(q)) res = res.map(x => (x.item.id === 'panico' ? { ...x, puntaje: x.puntaje * 0.6 } : x));
    // Pelear con mamá, papá o hermanos → familia antes que pareja
    if (puntos('conflictos_familia') >= 0.9) res = res.map(x => (x.item.id === 'relaciones' ? { ...x, puntaje: x.puntaje * 0.6 } : x));
    const haySensorial = res.some(x => TEMAS_SENSORIALES.has(x.item.id) && x.puntaje >= 1.2);
    if (haySensorial) res = res.map(x => (TEMAS_REACTIVOS.has(x.item.id) ? { ...x, puntaje: x.puntaje * 0.8 } : x));
    return res.sort((a, b) => b.puntaje - a.puntaje);
  }

  // compatibilidad con la versión anterior
  mejorTopico(q) { const [x] = this.clasificar(expandir(q)); return x ? [x.item, x.puntaje] : [null, 0]; }

  /**
   * Puntaje de una opción (respuesta i o consejo de seguimiento i) para elegir la siguiente:
   * promedio bayesiano global + lo que esta persona dijo + su perfil de estrategias + exploración + un poco de azar.
   */
  static valorOpcion({ i, clave, aprendizaje, util, noUtil, vistos, tipo, estrategias, azar, largo = 0, breve = false, extra = 0 }) {
    const t = aprendizaje ? Number(aprendizaje['t' + clave + i] || 0) : 0;
    const s = aprendizaje ? Number(aprendizaje['s' + clave + i] || 0) : 0;
    const bayes = (s + PRIOR_SIN_VALORAR * PESO_PRIOR) / (t + PESO_PRIOR);
    const exploracion = 0.6 / Math.sqrt(t + 1);
    // Lo personal pesa más que lo global: hasta ±3 puntos según lo que a esta persona le ha funcionado.
    const pref = estrategias && tipo ? Math.max(-5, Math.min(5, Number(estrategias[tipo] || 0))) * 0.6 : 0;
    const visto = vistos && vistos.length ? (vistos[vistos.length - 1] === i ? -1.2 : vistos.includes(i) ? -0.5 : 0) : 0;
    const brevedad = breve && largo ? -Math.max(0, largo - 180) / 150 : 0;   // con estilo «corto», las respuestas breves primero
    // Azar: un poco siempre (variedad) y más cuando hay pocas valoraciones (para seguir probando respuestas poco vistas).
    const incertidumbre = 1 / Math.sqrt(t + PESO_PRIOR);
    const ruido = azar ? azar() * 0.4 + (azar() - 0.5) * 2.2 * incertidumbre : 0;
    return bayes + exploracion + pref + visto + brevedad + extra + (util.has(i) ? 2 : 0) - (noUtil.has(i) ? 8 : 0) + ruido;
  }

  /** Elige la mejor respuesta no usada. `personal` = { r: [útiles], nr: [no útiles], vistos: [], estrategias: {} }. */
  static elegirRespuesta(item, aprendizaje, azar = Math.random, usados = new Set(), personal = null, filtro = null, contexto = null) {
    let candidatos = item.respuestas.map((_, i) => i).filter(i => !usados.has(i));
    if (filtro) { const f = candidatos.filter(i => filtro(i)); if (f.length) candidatos = f; }
    if (!candidatos.length) return null;
    const util = new Set((personal && personal.r) || []);
    const noUtil = new Set((personal && personal.nr) || []);
    const vistos = (personal && personal.vistos) || [];
    const estrategias = personal && personal.estrategias;
    let mejor = null, mejorValor = -Infinity;
    for (const i of candidatos) {
      const v = MotorInteligente.valorOpcion({ i, clave: '', aprendizaje, util, noUtil, vistos, tipo: (item.tipos || [])[i], estrategias, azar,
        largo: item.respuestas[i].length, breve: !!(personal && personal.breve), extra: contexto ? contexto(i) : 0 });
      if (v > mejorValor) { mejor = i; mejorValor = v; }
    }
    return mejor;
  }

  /** Elige el mejor consejo de seguimiento no usado (mismo criterio; claves ss{i}/ts{i}). */
  static elegirSeguimiento(item, aprendizaje, azar = Math.random, usados = new Set(), personal = null, filtro = null) {
    let candidatos = item.seguimiento.map((_, i) => i).filter(i => !usados.has(i));
    if (filtro) { const f = candidatos.filter(i => filtro(i)); if (f.length) candidatos = f; }
    if (!candidatos.length) return null;
    const util = new Set((personal && personal.s) || []);
    const noUtil = new Set((personal && personal.ns) || []);
    const vistos = (personal && personal.svistos) || [];
    const estrategias = personal && personal.estrategias;
    let mejor = null, mejorValor = -Infinity;
    for (const i of candidatos) {
      // Lo que ya le sirvió va un poco después de lo nuevo (para que siga descubriendo).
      const v = MotorInteligente.valorOpcion({ i, clave: 's', aprendizaje, util: new Set(), noUtil, vistos, tipo: (item.tipos_seguimiento || [])[i], estrategias, azar })
        - (util.has(i) ? 1.5 : 0);
      if (v > mejorValor) { mejor = i; mejorValor = v; }
    }
    return mejor;
  }

  /**
   * Suma el perfil sensorial y lo que muestran los registros al perfil de estrategias de la memoria:
   * lo que dijo que le calma sube, lo que prefiere evitar baja, y lo que en sus registros le bajó la intensidad sube.
   * No cambia la memoria guardada; solo la vista que usa el motor para elegir.
   */
  static conPerfil(memoria, sensorial, patrones) {
    const calman = (sensorial && sensorial.calman) || [], evitar = (sensorial && sensorial.evitar) || [];
    const efectivas = ((patrones && patrones.estrategias) || []).filter(e => e.conResultado >= 2 && e.baja !== null);
    if (!calman.length && !evitar.length && !efectivas.length) return memoria;
    const e = { ...((memoria && memoria.estrategias) || {}) };
    const sumar = (t, v) => { e[t] = Math.max(-5, Math.min(5, (Number(e[t]) || 0) + v)); };
    calman.forEach(t => sumar(t, 2));
    evitar.forEach(t => sumar(t, -4));
    efectivas.forEach(x => sumar(x.id, Math.max(-2, Math.min(3, x.baja - 1.5))));
    return { ...(memoria || {}), estrategias: e };
  }

  /** Lo que la memoria sabe de esta persona para un tema. */
  static personalDe(memoria, temaId) {
    if (!memoria) return null;
    const u = (memoria.utiles || {})[temaId] || {};
    const n = (memoria.no_utiles || {})[temaId] || {};
    const t = (memoria.temas || {})[temaId] || {};
    return { r: u.r || [], s: u.s || [], nr: n.r || [], ns: n.s || [], vistos: t.vistos || (Number.isInteger(t.idx) ? [t.idx] : []),
             svistos: t.svistos || [], estrategias: memoria.estrategias || null, breve: !!(memoria.perfil && memoria.perfil.estilo === 'corto') };
  }

  // ── contexto ─────────────────────────────────────────────
  static ultimoBot(historial) {
    for (let i = (historial || []).length - 1; i >= 0; i--) if (historial[i].rol === 'asistente') return historial[i];
    return null;
  }
  static usuarioAnterior(historial) {
    // El mensaje de la persona antes de la última respuesta del asistente.
    let vioBot = false;
    for (let i = (historial || []).length - 1; i >= 0; i--) {
      if (historial[i].rol === 'asistente') vioBot = true;
      else if (vioBot && historial[i].rol === 'usuario') return historial[i];
    }
    return null;
  }
  static ultimoTema(historial) {
    for (let i = (historial || []).length - 1; i >= 0; i--) {
      const m = historial[i];
      if (m.rol === 'asistente' && m.item_id && !TEMAS_SIN_MEMORIA.has(m.item_id)) return m.item_id;
    }
    return null;
  }
  static ultimoConContenido(historial, itemId) {
    for (let i = (historial || []).length - 1; i >= 0; i--) {
      const m = historial[i];
      if (m.rol === 'asistente' && m.item_id === itemId && (Number.isInteger(m.respuesta_idx) || Number.isInteger(m.seguimiento_idx))) return m;
    }
    return null;
  }
  static usadosDe(historial, itemId) {
    const r = new Set(), s = new Set();
    for (const m of historial || []) {
      if (m.rol !== 'asistente' || m.item_id !== itemId) continue;
      if (Number.isInteger(m.respuesta_idx)) r.add(m.respuesta_idx);
      if (Number.isInteger(m.seguimiento_idx)) s.add(m.seguimiento_idx);
    }
    return { r, s };
  }
  static intensidad(original, q) {
    let n = 0;
    if (INTENSO.test(q)) n += 1;
    if (/!{2,}/.test(original)) n += 1;
    const letras = String(original).replace(/[^A-Za-zÁÉÍÓÚÑ]/g, '');
    if (letras.length >= 8 && letras === letras.toUpperCase()) n += 1;
    if ((q.match(/\b(muy|demasiado|mucho|horrible|no aguanto|ya no puedo|insoportable)\b/g) || []).length >= 2) n += 1;
    if (/([a-z])\1{2,}/i.test(normalizar(original))) n += 0.5;
    return n >= 2 ? 'alta' : n >= 1 ? 'media' : 'baja';
  }
  static emocion(q) { const e = EMOCIONES.find(([, re]) => re.test(q)); return e ? e[0] : null; }
  static lugar(q) { const l = LUGARES.find(([, , re]) => re.test(q)); return l ? { id: l[0], nombre: l[1] } : null; }

  /** Tipo de estrategia de una respuesta o consejo. */
  tipoDe(itemId, r, s) {
    const item = this.item(itemId);
    if (!item) return null;
    if (Number.isInteger(r)) return item.tipos[r] || null;
    if (Number.isInteger(s)) return item.tipos_seguimiento[s] || null;
    return null;
  }

  /**
   * Retroalimentación sobre un mensaje del asistente. Si el mensaje traía respuesta principal y además
   * un consejo personalizado: lo positivo cuenta para el consejo personalizado (y su tipo), lo negativo solo para la principal.
   */
  feedbackDeMensaje(msg, valor, peso = 'fuerte', conv = null) {
    const r = Number.isInteger(msg.respuesta_idx) ? msg.respuesta_idx : null;
    let s = Number.isInteger(msg.seguimiento_idx) ? msg.seguimiento_idx : null;
    if (r === null && s === null) return null;
    let tipo = this.tipoDe(msg.item_id, r, null) || this.tipoDe(msg.item_id, null, s);
    if (r !== null && s !== null) {
      if (valor > 0) tipo = this.tipoDe(msg.item_id, null, s) || tipo;
      else s = null;
    }
    return { item: msg.item_id, r, s, valor, peso, mensaje_id: msg.id || null, conv, tipo };
  }

  /**
   * Lo que entendió del mensaje, en palabras de la persona: «es algo más mental que físico, se te han ido juntando
   * muchas cosas y sientes que ya estás al límite». Devuelve los fragmentos (sin «Entiendo»).
   */
  fragmentosReflejo(q, lugar = null) {
    const f = [];
    const cansancio = /\b(cansad[oa]s?|cansancio|agotad[oa]s?|agotamiento|fundid[oa]|reventad[oa])\b/.test(q);
    const mental = /\b(mental|mentalmente|mi mente)\b/.test(q) || (/\bla cabeza\b/.test(q) && !/\b(duele|dolor|me pega|punzada|migrana)\b/.test(q)), fisico = /\b(fisico|fisica|fisicamente|el cuerpo|mi cuerpo)\b/.test(q);
    if (mental && fisico) f.push(cansancio ? 'es un cansancio del cuerpo y también de la mente' : 'lo sientes en el cuerpo y en la cabeza');
    else if (mental) f.push(cansancio ? 'es un cansancio más mental que físico' : 'te está pesando más en la cabeza');
    else if (cansancio && fisico) f.push('es un cansancio que sientes en el cuerpo');
    if (/(acumulad|acumulando|se me (juntan|junto|junta)|todo junto|muchos problemas|muchas cosas|un monton de cosas|todo a la vez|demasiadas cosas|mil cosas)/.test(q)) f.push('se te han ido juntando muchas cosas');
    if (/(a punto de (explotar|estallar|reventar)|ya no aguanto|al limite|no puedo mas|estoy que exploto|ya no puedo)/.test(q)) f.push('sientes que ya estás al límite');
    if (/(desde hace|hace (meses|semanas|anos|dias|rato|tiempo)|llevo (meses|semanas|dias|tiempo|anos)|todo el tiempo|siempre me pasa|cada vez mas|ultimamente)/.test(q)) f.push('no es de hoy, llevas un tiempo así');
    const persona = PERSONAS.find(([re]) => re.test(q));
    if (persona) f.push(`tiene que ver con ${persona[1]}`);
    else if (lugar && f.length) f.push(`pasa sobre todo en ${lugar.nombre}`);
    return f;
  }
  reflejo(q, lugar = null) {
    const f = this.fragmentosReflejo(q, lugar);
    return f.length ? `Entiendo: ${unir(f)}.` : '';
  }
  /** El tema que mejor describe lo que la persona ha contado en los últimos mensajes (para no responder fuera de contexto). */
  temaDeLaPlatica(historial, q = '', ctx = {}) {
    const textos = (historial || []).filter(m => m.rol === 'usuario').slice(-4).map(m => normalizar(m.contenido));
    const junto = expandir([...textos, q].join(' '));
    const r = this.clasificar(junto, this.vocabulario(ctx)).filter(x => !TEMAS_SIN_MEMORIA.has(x.item.id) && !TEMAS_CONTEXTO.has(x.item.id));
    return r[0] && r[0].puntaje >= 1 ? r[0].item : null;
  }

  /** Resumen corto de lo que la persona ha contado en esta conversación (para disculparse o armar un plan con sentido). */
  resumenConversacion(historial, soloFragmentos = false) {
    const usuario = (historial || []).filter(m => m.rol === 'usuario').map(m => expandir(m.contenido || ''))
      .filter(q => !P.quejaFuerte.test(q) && !P.correccion.test(q) && !P.queja.test(q));
    const frags = [...new Set(usuario.slice(-4).flatMap(q => this.fragmentosReflejo(q, MotorInteligente.lugar(q))))].slice(0, 3);
    const temas = [...new Set((historial || []).filter(m => m.rol === 'asistente' && m.item_id && !TEMAS_SIN_MEMORIA.has(m.item_id)).map(m => m.item_id))];
    const t = temas.length ? this.item(temas[temas.length - 1]) : null;
    if (soloFragmentos) return unir(frags);
    if (frags.length) return (t ? `hablamos ${de(t.titulo)}: ` : '') + unir(frags);
    return t ? `hablábamos ${de(t.titulo)}` : '';
  }

  /** Palabras del mensaje que el motor no conoce (candidatas a aprender). */
  palabrasNuevas(texto) {
    const q = expandir(texto);
    return [...new Set(tokens(q))].filter(t => /^[a-z]{4,20}$/.test(t) && !this._conocidas.has(t) && !this._conocidas.has(raiz(t))
      && !FUERA_DE_TEMA.includes(t)).slice(0, 3);
  }

  // ═════════════════════════════════════════════════════════
  /** Paso 1: entender el mensaje. */
  analizar(pregunta, ctx = {}) {
    const q = expandir(pregunta);
    const q0 = normalizar(pregunta);
    const historial = ctx.historial || [];
    const memoria = ctx.memoria || null;
    const ultimo = MotorInteligente.ultimoBot(historial);
    const temaAnterior = MotorInteligente.ultimoTema(historial);
    const palabras = nPalabras(q);
    const base = {
      q, intensidad: MotorInteligente.intensidad(pregunta, q), emocion: MotorInteligente.emocion(q),
      lugar: MotorInteligente.lugar(q), saluda: P.saludo.test(q),
      pregunta: (TIPO_PREGUNTA.find(([, re]) => re.test(q)) || [null])[0] || (PIDE_AYUDA.test(q) ? 'como' : null),
      tiempo: FUTURO.test(q) ? 'futuro' : PASADO.test(q) ? 'pasado' : 'presente',
    };
    const A = (tipo, extra = {}) => ({ ...base, tipo, ...extra });

    if (q.length < 2 && !/^\d$/.test(q)) return A('vacia');
    if (this.esCrisis(q) || this.esCrisis(q0)) return A('crisis');
    if (this.esPeligro(q) || this.esPeligro(q0)) return A('peligro');
    if (ultimo && ultimo.pendiente === '__riesgo') {
      if (P.afirmacion.test(q) && palabras <= 6) return A('crisis');
      if (P.negacion.test(q) || /\b(no es eso|solo|nada mas|nomas)\b/.test(q)) return A('riesgo_no');
    }
    if (RIESGO_AMBIGUO.test(q)) return A('riesgo_check');

    // Respuesta a «del 1 al 10, ¿qué tan fuerte…?»
    if (ultimo && ultimo.pide_escala && palabras <= 10) {
      const n = numeroEscala(q);
      if (n !== null) return A('escala', { valor: n, fase: ultimo.pide_escala, temaId: ultimo.item_id });
    }
    // Confirmación para borrar la memoria
    if (ultimo && ultimo.pendiente === '__olvidar') {
      if (P.afirmacion.test(q) && palabras <= 6) return A('olvidar');
      if (P.negacion.test(q) && palabras <= 6) return A('olvidar_no');
    }
    if (P.olvidar.test(q)) return A('olvidar_confirmar');

    // Registro de situaciones: «anota que me abrumé en el metro por el ruido, un 8»
    if (ultimo && String(ultimo.pendiente || '').startsWith('__registro:') && palabras <= 10) {
      const n = numeroEscala(q);
      if (n !== null && n >= 1) { let previo = {}; try { previo = JSON.parse(ultimo.pendiente.slice(11)); } catch (e) { /* vacío */ } return A('registrar', { ...previo, intensidad: n, completa: true }); }
      if (P.negacion.test(q)) return A('registrar_no');
    }
    if (REGISTRAR.test(q) && !P.olvidar.test(q)) {
      const n = numeroEscala(q.replace(/\b(a las|de las|desde las|el dia|hace)\s+\d+/g, ''));
      return A('registrar', { l: detectarLugar(q) || null, d: detectarDetonantes(q), intensidad: n !== null && n >= 1 ? n : null });
    }
    if (MIS_PATRONES.test(q)) return A('mis_patrones');

    // «cuando digo X me refiero a Y»
    const ens = q.match(P.ensenar);
    if (ens) {
      const destino = this.clasificar(ens[5])[0];
      const palabrasEns = this.palabrasNuevas(ens[2]).length ? this.palabrasNuevas(ens[2])
        : [...new Set(tokens(ens[2]))].filter(t => /^[a-z]{4,20}$/.test(t)).slice(0, 3);
      if (destino && destino.puntaje >= 0.8 && palabrasEns.length) return A('ensenar', { item: destino.item, palabras: palabrasEns });
    }

    const ranking = this.clasificar(q, this.vocabulario(ctx));
    const top = ranking[0] || null;
    const reales = ranking.filter(x => !TEMAS_SIN_MEMORIA.has(x.item.id));
    const minimo = palabras <= 2 ? 1.2 : palabras <= 4 ? 1.1 : 1;
    let temaReal = reales[0] && reales[0].puntaje >= minimo ? reales[0] : null;
    if (temaReal && TEMA_LIGERO[temaReal.item.id] && LEVE.test(q) && !INTENSO.test(q) && temaAnterior !== temaReal.item.id) {
      temaReal = { item: this.item(TEMA_LIGERO[temaReal.item.id]), puntaje: temaReal.puntaje };
    }
    if (temaReal && temaReal.item.id === 'relaciones' && /\\b(mi herman[oa]|mis hermanos|mi mama|mi papa|mis papas|mis padres|mi familia|mi (primo|prima|tio|tia|abuel[oa])|en mi casa|en la casa|con todos en mi casa)\\b/.test(q) && !/\b(mi (pareja|novio|novia|esposo|esposa)|mi ex)\b/.test(q) && this.item('conflictos_familia')) {
      temaReal = { item: this.item('conflictos_familia'), puntaje: temaReal.puntaje };
    }
    if (temaReal && base.lugar && LUGAR_TEMA[base.lugar.id] && LUGAR_TEMA[base.lugar.id] !== temaReal.item.id && !TEMAS_CONTEXTO.has(LUGAR_TEMA[base.lugar.id])) {
      const delLugar = reales.find(x => x.item.id === LUGAR_TEMA[base.lugar.id]);
      if (delLugar && delLugar.puntaje >= temaReal.puntaje * 0.6 && ['multitudes_eventos', 'sobrecarga_sensorial', 'ansiedad_general'].includes(temaReal.item.id)) {
        temaReal = { item: delLugar.item, puntaje: temaReal.puntaje };
      }
    }
    if (temaReal && temaReal.item.id === 'trabajo_acomodaciones' && /\b(escolar|escolares|tarea|tareas|escuela|clase|clases|universidad|uni|prepa|facultad|examen|examenes|maestr[oa]|profe)\b/.test(q)
      && !/\b(mi trabajo|el trabajo|oficina|jefe|jefa|chamba)\b/.test(q)) {
      const esc = this.item('escuela');
      if (esc) temaReal = { item: esc, puntaje: temaReal.puntaje };
    }
    if (temaReal && TEMAS_CONTEXTO.has(temaReal.item.id) && temaAnterior && temaAnterior !== temaReal.item.id && !TEMAS_CONTEXTO.has(temaAnterior)
      && !TEMAS_SIN_MEMORIA.has(temaAnterior) && palabras <= 5 && temaReal.puntaje < 2.5 && this.item(temaAnterior)) {
      temaReal = { item: this.item(temaAnterior), puntaje: Math.max(1.2, temaReal.puntaje) };
    }
    let causa = null;
    const mc = q.match(CAUSA);
    if (temaReal && mc && TEMAS_EFECTO.has(temaReal.item.id)) {
      const c = this.clasificar(mc[2], this.vocabulario(ctx)).filter(x => !TEMAS_SIN_MEMORIA.has(x.item.id) && !TEMAS_EFECTO.has(x.item.id))[0];
      if (c && c.puntaje >= 1.2) { causa = { efecto: temaReal.item.id, frase: mc[2] }; temaReal = { item: c.item, puntaje: Math.max(c.puntaje, temaReal.puntaje) }; }
    }
    base.candidatos = reales.slice(0, 3).map(x => `${x.item.id} ${x.puntaje.toFixed(1)}`);
    const segundo = !causa && temaReal && reales.find(x => x.item.id !== temaReal.item.id
      && x.puntaje >= Math.max(1.1, temaReal.puntaje * 0.4) && !(temaReal.item.relacionados || []).includes(x.item.id) && !TEMAS_CONTEXTO.has(x.item.id));

    // Aprender palabras: la vez pasada no entendí (o pregunté) y ahora sí quedó claro el tema.
    let aprende = null;
    if (temaReal && ultimo && ['sin_topico', 'aclarar'].includes(ultimo.intencion)) {
      const previo = MotorInteligente.usuarioAnterior(historial);
      const nuevas = previo ? this.palabrasNuevas(previo.contenido) : [];
      if (nuevas.length) aprende = { palabras: nuevas, tema: temaReal.item.id };
    }

    // ¿Qué quiere hacer después de que le pregunté «escucharte, ideas o un plan»?
    if (ultimo && ultimo.pendiente === '__modo' && temaAnterior && palabras <= 10) {
      if (/\b(escucha|escuches|escuchame|desahog|contar|contarte|platicar|hablar)/.test(q)) return A('escucha', { temaId: temaAnterior });
      if (/\b(plan|pasos|paso a paso|ordenar)/.test(q)) return A('pasos', { temaId: temaAnterior });
      if (/\b(ideas|idea|concret|consejo|algo para hoy|tips)/.test(q)) return A('seguimiento', { temaId: temaAnterior, motivo: 'ideas' });
    }
    // Modo escucha: mientras cuenta, reflejar y preguntar (sin llenar de consejos) hasta que pida ideas.
    // «Sí quiero hablar de eso» → escuchar, no soltar un consejo
    if (P.afirmacion.test(q) && /\b(hablar|platicar|contar|contarte|desahog)/.test(q) && palabras <= 8) return A('escucha', { temaId: temaAnterior });
    // «Estoy bien», «aquí nomás», «más o menos»
    if (NEUTRO.test(q.trim()) && !(ultimo && ultimo.pide_escala)) return A('neutro', { temaId: temaAnterior });
    if (PLATICAR.test(q) && !(temaReal && temaReal.puntaje >= 1.5)) return A('charla');
    if (ultimo && ultimo.pendiente === '__charla' && P.afirmacion.test(q) && palabras <= 4) return A('charla');
    // «No sé cómo decirle que me dolió» → ayudar a expresarlo, sobre el tema que se viene hablando
    if (COMO_DECIRLO.test(q)) {
      const t = (temaReal && temaReal.puntaje >= 1.2 && temaReal.item) || this.item(temaAnterior) || this.temaDeLaPlatica(historial, q, ctx);
      if (t && !TEMAS_SIN_MEMORIA.has(t.id)) return A('topico', { item: t, puntaje: 2, continua: t.id === temaAnterior, preferTipo: 'expresion', trasEscuchar: true });
    }
    // «No puedo cambiarme de lugar», «no me dejan» → alternativa dentro del mismo tema
    if (temaAnterior && !temaReal && /^(pero )?(no puedo|no me dejan|no se puede|no tengo (como|donde|tiempo|dinero)|no hay (como|donde|manera))\b/.test(q) && palabras <= 9
      && this.item(temaAnterior) && !TEMAS_SIN_MEMORIA.has(temaAnterior)) {
      return A('obstaculo', { temaId: temaAnterior });
    }
    // «Ya intenté con audífonos» → otra cosa que no sea eso
    const yaIntente = q.match(YA_INTENTE);
    if (yaIntente && temaAnterior && !TEMAS_SIN_MEMORIA.has(temaAnterior) && (!temaReal || temaReal.item.id === temaAnterior || palabras <= 8) && !P.funciono.test(q)) {
      return A('no_funciono', { temaId: temaAnterior, evitarPalabra: raiz(yaIntente.groups.cosa) });
    }
    // Si la persona pidió que la escuchara («escucha»), se queda escuchando; si el modo escucha salió solo,
    // como mucho dos reflejos seguidos y luego se ofrece algo concreto.
    let escuchas = 0, pidioEscucha = false;
    for (let i = historial.length - 1; i >= 0; i--) {
      const m = historial[i];
      if (m.rol !== 'asistente') continue;
      if (m.intencion === 'escucha_sigue') { escuchas++; continue; }
      if (m.intencion === 'escucha') { pidioEscucha = true; escuchas++; continue; }
      break;
    }
    const escuchando = escuchas > 0 && (pidioEscucha || escuchas < 2);
    const pideAlgo = PIDE_AYUDA.test(q) || P.pasos.test(q) || P.mas.test(q) || P.plan.test(q);
    if (escuchando && !pideAlgo && !P.afirmacion.test(q) && !P.negacion.test(q) && !P.gracias.test(q) && !P.quejaFuerte.test(q) && palabras >= 2) {
      const pista = temaReal && !TEMAS_CONTEXTO.has(temaReal.item.id) && temaReal.puntaje >= 1.2 ? temaReal.item : null;
      return A('escucha_sigue', { temaId: temaAnterior, item: pista, pidioEscucha });
    }
    // Después de escuchar: «dime cómo me podrías ayudar», «dame la respuesta», «sí» → algo concreto sobre lo que contó
    if (escuchas > 0 && (pideAlgo || (P.afirmacion.test(q) && palabras <= 4) || (!escuchando && palabras >= 2 && !P.negacion.test(q) && !P.quejaFuerte.test(q)))) {
      const t = (temaReal && temaReal.puntaje >= 1.2 && !TEMAS_CONTEXTO.has(temaReal.item.id) && temaReal.item)
        || this.item(ultimo && ultimo.pendiente && !String(ultimo.pendiente).startsWith('__') ? ultimo.pendiente : null)
        || this.temaDeLaPlatica(historial, q, ctx) || this.item(temaAnterior);
      if (t && !TEMAS_SIN_MEMORIA.has(t.id)) return A('topico', { item: t, puntaje: 2, continua: t.id === temaAnterior, trasEscuchar: true });
    }
    // Fuera del modo escucha, una petición de ayuda sin tema claro se responde sobre lo que se venía hablando
    if (PIDE_AYUDA.test(q) && !P.gracias.test(q) && !temaReal && temaAnterior && !P.pasos.test(q) && !P.plan.test(q) && this.item(temaAnterior)
      && !TEMAS_SIN_MEMORIA.has(temaAnterior)) {
      const t = this.temaDeLaPlatica(historial, q, ctx) || this.item(temaAnterior);
      return A('topico', { item: t, puntaje: 2, continua: t.id === temaAnterior, trasEscuchar: true });
    }
    // «Ya no me molesta tanto el ruido»: es un avance, no un problema nuevo.
    if (PROGRESO.test(q) && !P.noFunciono.test(q)) {
      const t = (temaReal && temaReal.item) || this.item(temaAnterior);
      if (t && !TEMAS_SIN_MEMORIA.has(t.id)) return A('progreso', { item: t });
    }
    // «Explícame el paso 2»: buscar ese paso en la respuesta anterior
    if (ultimo && temaAnterior && VERBO_REF.test(q) && REF_PASO.test(q)) {
      const lineas = String(ultimo.contenido || '').split('\n').map(l => l.trim()).filter(l => ES_ITEM.test(l));
      const m = q.match(REF_PASO);
      const n = /^ultim/.test(m[1]) ? lineas.length : ORDINAL[m[1]];
      if (lineas.length && n && n <= lineas.length) return A('detalle_paso', { temaId: temaAnterior, linea: lineas[n - 1].replace(ES_ITEM, ''), numero: n });
      // Lo anterior no traía pasos: se los arma paso a paso en vez de decir que no entendió
      return A('pasos', { temaId: temaAnterior });
    }
    // Varios intentos sin que nada funcione: cambiar de estrategia en vez de seguir dando ideas al azar
    const intentosFallidos = historial.filter(m => m.rol === 'asistente' && ['no_funciono', 'negacion', 'queja', 'correccion', 'repetido'].includes(m.intencion)).length;
    if (temaAnterior && intentosFallidos >= 2 && (P.noFunciono.test(q) || (P.negacion.test(q) && palabras <= 4))) return A('atascado', { temaId: temaAnterior });
    // Hablar de la conversación misma (correcciones, quejas, «¿sabes quién soy?», cierres) va antes que los temas.
    if (P.quienSoy.test(q)) return A('quien_soy', { correccion: P.correccion.test(q) });
    if (P.correccion.test(q)) {
      const resto = q.replace(P.correccion, ' ').replace(/^\s*(pero|no|oye|es que|y|sino)\s+/, '').trim();
      const otro = resto && nPalabras(resto) >= 2
        ? this.clasificar(resto, this.vocabulario(ctx)).filter(x => x.item.id !== temaAnterior && !TEMAS_SIN_MEMORIA.has(x.item.id))[0] : null;
      if (otro && otro.puntaje >= 1) return A('topico', { item: otro.item, puntaje: otro.puntaje, correccion: true, descartado: temaAnterior });
      return A('correccion', { temaId: temaAnterior });
    }
    if (P.quejaFuerte.test(q) || (P.queja.test(q) && !temaReal)) return A('queja', { temaId: temaAnterior });
    if (P.cierre.test(q) && palabras <= 9) return A('cierre', { temaId: temaAnterior });
    if (P.pasos.test(q) && temaAnterior && (!temaReal || temaReal.item.id === temaAnterior || /\b(esto|eso)\b/.test(q))) return A('pasos', { temaId: temaAnterior });

    // Preferencias que se pueden decir en cualquier momento
    const m = String(pregunta).match(P.apodo);
    const apodo = m && !NO_APODO.has(normalizar(m[1])) ? cap(normalizar(m[1])) : null;
    if (apodo && palabras <= 8 && !temaReal) return A('apodo', { apodo });

    const corta = palabras <= 5;
    if (P.corto.test(q) && (!temaReal || corta)) return A('estilo', { estilo: 'corto', temaId: temaAnterior });
    if (P.detallado.test(q) && (!temaReal || corta) && temaAnterior) return A('estilo', { estilo: 'detallado', temaId: temaAnterior });
    // Me sirvió / no me sirvió: en esta conversación, o lo último de la conversación anterior
    const ref = !temaAnterior && memoria && memoria.ultimo && this.item(memoria.ultimo.item_id) ? memoria.ultimo : null;
    if (P.noFunciono.test(q) && !temaReal && (temaAnterior || ref)) return A('no_funciono', { temaId: temaAnterior || ref.item_id, ref: temaAnterior ? null : ref });
    if (P.funciono.test(q) && !temaReal && (temaAnterior || ref)) return A('funciono', { temaId: temaAnterior || ref.item_id, ref: temaAnterior ? null : ref });
    if (P.plan.test(q)) return A('plan', { item: (temaReal && temaReal.item) || this.item(temaAnterior) });
    if (P.queFunciona.test(q)) return A('que_funciona');
    if (P.recordar.test(q)) return A('recordar', { item: temaReal && temaReal.item });
    if (P.despedida.test(q) && palabras <= 7 && !temaReal) return A('despedida');
    if (P.repetido.test(q) && temaAnterior && !temaReal) return A('repetido', { temaId: temaAnterior });
    if (P.noEntendi.test(q) && temaAnterior && !temaReal) return A('no_entendi', { temaId: temaAnterior });
    if (P.porque.test(q) && temaAnterior) return A('explicar', { temaId: temaAnterior });
    if (P.gracias.test(q) && palabras <= 8 && !temaReal) return A('gracias', { temaId: temaAnterior });
    if (P.saludo.test(q) && !temaReal && palabras <= 5) return A('saludo');
    if (P.capacidades.test(q) && !temaReal) return A('capacidades');
    if (P.quienEres.test(q) && !temaReal) return A('quien_eres');
    if (P.comoEstas.test(q) && !temaReal && this.item('como_estas')) return A('topico', { item: this.item('como_estas'), puntaje: 1 });

    // Respuestas cortas a la pregunta anterior del asistente
    if (!temaReal) {
      const pend = ultimo && ultimo.pendiente;
      if (P.mas.test(q) && pend && !ultimo.item_id && this.item(pend)) return A('topico', { item: this.item(pend), puntaje: 2, desdePendiente: true });
      if (P.mas.test(q) && temaAnterior) return A('seguimiento', { temaId: temaAnterior, motivo: 'mas' });
      if (P.negacion.test(q) && palabras <= 4) {
        if (ultimo && ultimo.intencion === 'aclarar') return A('aclarar_no');
        return A('negacion', { temaId: temaAnterior });
      }
      if (P.afirmacion.test(q) && palabras <= 6) {
        if (pend === '__plan' && temaAnterior) return A('plan', { item: this.item(temaAnterior) });
        if (pend && this.item(pend)) {
          const aprendeAcl = ultimo.intencion === 'aclarar' ? (() => {
            const previo = MotorInteligente.usuarioAnterior(historial);
            const nuevas = previo ? this.palabrasNuevas(previo.contenido) : [];
            return nuevas.length ? { palabras: nuevas, tema: pend } : null;
          })() : null;
          return A('topico', { item: this.item(pend), puntaje: 2, desdePendiente: true, aprende: aprendeAcl });
        }
        if (ultimo && ultimo.ofrece_completa && temaAnterior) return A('completa', { temaId: temaAnterior });
        return A('afirmacion', { temaId: temaAnterior });
      }
    }

    if (!temaReal && !(temaAnterior && palabras <= 6) && FUERA_DE_TEMA.some(p => new RegExp(`(^|\\s)${p}s?($|\\s)`).test(q))) return A('fuera');

    if (temaReal && temaAnterior && temaReal.item.id !== temaAnterior && P.continuacion.test(q) && temaReal.puntaje < 2 && palabras <= 8) {
      return A('seguimiento', { temaId: temaAnterior, motivo: 'continuacion' });
    }
    if (temaReal) {
      return A('topico', { item: temaReal.item, puntaje: temaReal.puntaje, continua: temaReal.item.id === temaAnterior, causa,
        segundo: segundo ? segundo.item : null, aprende });
    }
    if (top && TEMAS_SIN_MEMORIA.has(top.item.id) && top.puntaje >= 1) return A('topico', { item: top.item, puntaje: top.puntaje });
    // «¿Por qué me siento así?» / «¿es normal?» sin tema nuevo: se refiere a lo que veníamos hablando
    if (temaAnterior && base.pregunta && base.pregunta !== 'como' && this.item(temaAnterior)) return A('topico', { item: this.item(temaAnterior), puntaje: 1.5, continua: true, sobreAnterior: true });
    if (temaAnterior && (palabras <= 3 || P.continuacion.test(q))) return A('seguimiento', { temaId: temaAnterior, motivo: 'continuacion' });
    if (temaAnterior && palabras >= 4 && !/\?/.test(String(pregunta))) {
      const pista = reales[0] && reales[0].puntaje >= 1.2 && reales[0].item.id !== temaAnterior && !TEMAS_CONTEXTO.has(reales[0].item.id) ? reales[0].item : null;
      return A('escucha_sigue', { temaId: temaAnterior, item: pista });
    }
    // Hay una pista, pero no alcanza: mejor preguntar que adivinar.
    if (reales[0] && reales[0].puntaje >= 0.6) {
      const otro = reales[1] && reales[1].puntaje >= reales[0].puntaje * 0.75 ? reales[1].item : null;
      return A('aclarar', { item: reales[0].item, otro });
    }
    // Emoción sin tema claro → acompañar
    if (base.emocion && this.item('validacion_emocional')) return A('topico', { item: this.item('validacion_emocional'), puntaje: 1 });
    return A('sin_topico', { ambiguo: palabras < 3 });
  }

  // ═════════════════════════════════════════════════════════
  /** Paso 2: responder. */
  responder(pregunta, analisis, aprendizaje = null, ctx = {}) {
    const azar = ctx.azar || Math.random;
    const memoria = MotorInteligente.conPerfil(ctx.memoria || null, ctx.perfilSensorial, ctx.patrones);
    const perfil = (memoria && memoria.perfil) || {};
    const nombre = perfil.apodo || primerNombre(ctx.nombre);
    const historial = ctx.historial || [];
    const ahora = ctx.ahora || Date.now();
    const turnosBot = historial.filter(m => m.rol === 'asistente').length;
    const ultimo = MotorInteligente.ultimoBot(historial);
    // Últimas respuestas del asistente: para no repetir entradas, cierres ni preguntas (v5.6: antes solo la última).
    const anterior = historial.filter(m => m.rol === 'asistente').slice(-4).map(m => String(m.contenido || '')).join('\n§\n');
    const base = { item_id: null, respuesta_idx: null, seguimiento_idx: null, dentro_tema: true, es_crisis: false,
      intencion: analisis.tipo, pendiente: null, ofrece_completa: false, pide_escala: null, escala: null, memoria: {} };
    if (analisis.lugar) base.memoria.lugar = analisis.lugar.id;
    const r = (respuesta, extra = {}) => ({ ...base, confianza: 0.8, ...extra,
      memoria: { ...base.memoria, ...(extra.memoria || {}) }, respuesta: limpiar(respuesta) });
    const conMem = (res, mem) => ({ ...res, memoria: { ...base.memoria, ...(res.memoria || {}), ...mem } });
    const seg = (temaId, entrada, opciones = {}) => this.seguimiento(temaId, historial, aprendizaje, azar, entrada, nombre, memoria, opciones);
    // Retroalimentación sobre el último mensaje con contenido del tema (o el de la conversación anterior).
    const feedbackDe = (temaId, valor, peso = 'fuerte', refMem = null) => {
      if (refMem) return this.feedbackDeMensaje({ item_id: temaId, respuesta_idx: refMem.r, seguimiento_idx: refMem.s, id: refMem.msg }, valor, peso, refMem.conv || null);
      const ult = MotorInteligente.ultimoConContenido(historial, temaId);
      return ult ? this.feedbackDeMensaje(ult, valor, peso, null) : null;
    };

    switch (analisis.tipo) {
      case 'vacia': return r('¿Me cuentas qué pasa? Estoy aquí para escucharte 💙', { confianza: 0 });
      case 'crisis': return r(RESPUESTA_CRISIS, { confianza: 1, es_crisis: true });
      case 'peligro': return r(RESPUESTA_PELIGRO, { confianza: 1, es_crisis: true });

      case 'apodo':
        return r(elegir([`¡Listo! A partir de ahora te digo ${analisis.apodo}. 💙 ¿En qué te puedo acompañar?`,
          `Perfecto, ${analisis.apodo}. Lo recordaré. ¿De qué te gustaría hablar?`], azar), { memoria: { perfil: { apodo: analisis.apodo } } });

      case 'saludo': {
        const [texto, extra] = this.saludo(nombre, memoria, turnosBot, ahora, azar);
        return r(texto, extra || {});
      }

      case 'despedida':
        return r(elegir([
          `Cuídate mucho${conNombre(nombre)}. Recuerda que respirar lento siempre está a tu alcance. Aquí estaré cuando quieras volver 💙`,
          `Gracias por platicar conmigo${conNombre(nombre)}. Ve a tu ritmo. Cuando regreses, retomamos donde nos quedamos.`,
          'Hasta pronto 💙 Hiciste algo bueno por ti al detenerte un momento hoy.',
        ], azar));

      case 'gracias': {
        const t = analisis.temaId && this.item(analisis.temaId);
        // «Gracias» justo después de un consejo es una señal suave de que sirvió.
        const fb = t && ultimo && ultimo.item_id === t.id && (Number.isInteger(ultimo.respuesta_idx) || Number.isInteger(ultimo.seguimiento_idx))
          ? feedbackDe(t.id, 1, 'debil') : null;
        return r(elegirDistinto([
          `¡De nada${conNombre(nombre)}! 💙 ¿Te sirvió lo que platicamos, o hay algo más en lo que te pueda acompañar?`,
          'Me da mucho gusto acompañarte. Si algo de esto te funciona, dime «me sirvió» y lo recordaré para la próxima.',
          t ? `Para eso estoy. ¿Quieres seguir con ${t.titulo} o hablamos de otra cosa?` : 'Para eso estoy. ¿Quieres hablar de algo más?',
        ], azar, anterior), { item_id: t ? t.id : null, memoria: { feedback: fb } });
      }

      case 'funciono': {
        const t = this.item(analisis.temaId);
        const feedback = feedbackDe(t.id, 1, 'fuerte', analisis.ref);
        const otraVez = analisis.ref ? ` Me refiero a lo que hablamos ${cuando(analisis.ref.fecha, ahora)} sobre ${t.titulo}.` : '';
        const tipoTxt = feedback && feedback.tipo && NOMBRE_TIPO[feedback.tipo] ? ` Voy a darle prioridad a las ideas de ${NOMBRE_TIPO[feedback.tipo]}.` : '';
        return r(elegirDistinto([
          `¡Qué bueno${conNombre(nombre)}! 💙 Lo guardo como algo que te funciona, para recordártelo cuando lo necesites.`,
          'Me alegra mucho. Anoté que eso te ayuda; así puedo sugerírtelo primero la próxima vez.',
        ], azar, anterior) + otraVez + tipoTxt + ' ¿Quieres seguir con otra idea o lo dejamos aquí por ahora?', { item_id: t.id, memoria: { feedback } });
      }

      case 'no_funciono': {
        const feedback = feedbackDe(analisis.temaId, -1, 'fuerte', analisis.ref);
        const tipoMalo = feedback && feedback.tipo;
        const res = seg(analisis.temaId,
          elegirDistinto(['Gracias por intentarlo; que algo no funcione también nos da información. Probemos distinto:',
                          'Está bien que no haya funcionado: cada persona es diferente. Veamos otra opción:',
                          'Lo anoto para no volver a sugerírtelo primero. Probemos con algo distinto:'], azar, anterior),
          { evitarTipo: tipoMalo, evitarPalabra: analisis.evitarPalabra || null });
        return conMem({ ...res, intencion: 'no_funciono' }, { feedback });
      }

      case 'escala': return this.respuestaEscala(analisis, { historial, aprendizaje, azar, nombre, memoria, base, r, conMem, seg, anterior });

      case 'repetido': {
        const ult = MotorInteligente.ultimoConContenido(historial, analisis.temaId);
        const res = seg(analisis.temaId, elegir(['Tienes razón, eso ya te lo había dicho. Va algo distinto:', 'Perdón por repetirme. Te propongo otra cosa:'], azar),
          { evitarTipo: ult ? this.tipoDe(analisis.temaId, ult.respuesta_idx, ult.seguimiento_idx) : null });
        return conMem({ ...res, intencion: 'repetido' }, {});
      }

      case 'queja': {
        const t = analisis.temaId && this.item(analisis.temaId);
        const entendi = this.resumenConversacion(historial);
        const fb = t && ultimo && ultimo.item_id === t.id ? feedbackDe(t.id, -1, 'debil') : null;
        if (ultimo && ['queja', 'correccion'].includes(ultimo.intencion)) {
          return r(`Perdón otra vez${conNombre(nombre)}. Para no seguir adivinando: escríbeme en una frase qué pasó o qué necesitas de mí ahorita, ` +
            'y yo parto de ahí. Si prefieres, también puedo solo escucharte.', { item_id: t ? t.id : null, confianza: 0.3, pendiente: t ? '__modo' : null, intencion: 'queja', memoria: { sinRespuesta: true } });
        }
        return r(`Tienes razón, perdón${conNombre(nombre)}: me fui por otro lado y no te estaba siguiendo bien. ` +
          (entendi ? `Lo que entendí hasta ahora es que ${entendi}. ` : '') +
          '¿Qué te ayudaría más en este momento: que te escuche mientras me cuentas qué pasó, unas ideas concretas para hoy, o un plan paso a paso?',
        { item_id: t ? t.id : null, confianza: 0.4, pendiente: t ? '__modo' : null, intencion: 'queja', memoria: { sinRespuesta: true, feedback: fb } });
      }

      case 'correccion': {
        const t = analisis.temaId && this.item(analisis.temaId);
        const fb = t && ultimo && ultimo.item_id === t.id ? feedbackDe(t.id, -1, 'debil') : null;
        return r(`Perdón${conNombre(nombre)}, te entendí mal` + (t ? `: pensé que hablabas de ${t.titulo}` : '') + '. ' +
          '¿Me explicas un poco más a qué te refieres? Con tus palabras está bien; también me ayuda saber si prefieres que te escuche, que te dé ideas o que te ayude a ordenar lo que sientes.',
        { confianza: 0.3, intencion: 'correccion', memoria: { sinRespuesta: true, feedback: fb } });
      }

      case 'quien_soy': {
        const temas = Object.entries((memoria && memoria.temas) || {}).filter(([id]) => this.item(id) && !TEMAS_SIN_MEMORIA.has(id))
          .sort((x, y) => toMs(y[1].ultima) - toMs(x[1].ultima)).slice(0, 3).map(([id]) => this.item(id).titulo);
        const enConv = [...new Set(historial.filter(m => m.rol === 'asistente' && m.item_id && !TEMAS_SIN_MEMORIA.has(m.item_id)).map(m => this.item(m.item_id)).filter(Boolean).map(x => x.titulo))];
        const titulos = [...new Set([...enConv, ...temas])].slice(0, 3);
        const utiles = Object.entries((memoria && memoria.utiles) || {}).map(([id, u]) => {
          const it = this.item(id); const i = it && (u.r || []).slice(-1)[0];
          return it && Number.isInteger(i) ? it.resumenes[i] : null;
        }).filter(Boolean);
        const prefs = Object.entries((memoria && memoria.estrategias) || {}).filter(([t, v]) => NOMBRE_TIPO[t] && v > 0).sort((x, y) => y[1] - x[1]).map(([t]) => NOMBRE_TIPO[t]);
        let texto = analisis.correccion ? 'Ah, perdón, ya entendí lo que me preguntas. ' : '';
        texto += nombre ? `Sí, eres ${nombre} 💙.` : 'Todavía no sé cómo te llamas; si quieres, dime por ejemplo «dime Ana» y lo recuerdo.';
        if (titulos.length) texto += ` Hemos platicado ${unir(titulos.map(de))}.`;
        else texto += ' Apenas estamos empezando a conocernos.';
        if (utiles.length) texto += ` Me dijiste que te sirve ${utiles[utiles.length - 1]}.`;
        if (prefs.length) texto += ` Y he notado que te funcionan las ideas de ${unir(prefs.slice(0, 2))}.`;
        texto += ' No te conozco como una persona te conocería, pero voy recordando lo que me cuentas para acompañarte mejor. ¿En qué te acompaño ahora?';
        return r(texto, { intencion: 'quien_soy' });
      }

      case 'cierre': {
        const t = analisis.temaId && this.item(analisis.temaId);
        const fb = t && ultimo && ultimo.item_id === t.id && (Number.isInteger(ultimo.respuesta_idx) || Number.isInteger(ultimo.seguimiento_idx)) ? feedbackDe(t.id, 1, 'debil') : null;
        return r(elegir([`¡Qué bueno${conNombre(nombre)}! 💙 Me alegra que ya tengas más claro qué hacer. Ve a tu ritmo; si algo se complica, aquí estoy.`,
          `Me da gusto${conNombre(nombre)}. Confía en lo que decidiste y date chance de ir paso a paso. Cuando quieras volver, aquí sigo.`], azar),
        { item_id: t ? t.id : null, intencion: 'cierre', memoria: { feedback: fb } });
      }

      case 'registrar': {
        const lugar = analisis.l || null, dets = analisis.d || [];
        if (!analisis.intensidad) {
          const pend = '__registro:' + JSON.stringify({ l: lugar, d: dets.slice(0, 4) });
          return r(`Va, lo anoto${dets.length || lugar ? ` (${[dets.map(x => minus(nombreDe(x))).join(' y '), lugar ? enLugarDe(lugar) : ''].filter(Boolean).join(' ')})` : ''}. ` +
            '¿Qué tan intenso fue, del 1 al 10?', { pendiente: pend.slice(0, 100), intencion: 'registrar' });
        }
        const registro = { fecha: new Date(ahora), lugar: lugar || 'otro', detonantes: dets.length ? dets : ['otro'], intensidad: analisis.intensidad, origen: 'chat' };
        const tema = TEMA_DE_DETONANTE[dets[0]] || TEMA_DE_LUGAR[lugar] || 'sobrecarga_sensorial';
        const que = [dets.length ? dets.map(x => minus(nombreDe(x))).join(' y ') : 'una situación difícil', lugar ? enLugarDe(lugar) : ''].filter(Boolean).join(' ');
        const fuerte = analisis.intensidad >= 7;
        return r(`Listo${conNombre(nombre)}, quedó en tu registro: ${que}, intensidad ${analisis.intensidad} de 10. ` +
          (fuerte ? 'Fue fuerte; si todavía lo sientes, ¿quieres que te dé algo para bajarlo ahorita?' : '¿Quieres una idea para la próxima vez que pase?') +
          ' Tus patrones los puedes ver en «Mi espacio sensorial».', { registro, pendiente: tema, item_id: null, intencion: 'registrar' });
      }

      case 'registrar_no':
        return r('Está bien, no lo anoto. Si quieres, cuéntame cómo te sientes ahorita.', { intencion: 'registrar_no' });

      case 'mis_patrones': {
        const a = ctx.patrones;
        if (!a || !a.total) return r('Todavía no tienes registros. Puedes decirme «anota que me abrumé en el metro por el ruido, un 8», o registrarlo en «Mi espacio sensorial». ' +
          'Con unos cuantos registros te puedo decir qué te afecta más, dónde y a qué hora, y qué te funciona.', { intencion: 'mis_patrones' });
        const top = a.detonantes.find(x => x.id !== 'otro');
        const tema = top ? TEMA_DE_DETONANTE[top.id] : null;
        return r(`Esto es lo que veo en tus ${a.total} registros: ${resumirRegistros(a, { breve: true })}` +
          (tema ? ` ¿Quieres que veamos ideas para ${minus(nombreDe(top.id))}?` : ''), { intencion: 'mis_patrones', pendiente: tema || null });
      }

      case 'progreso': {
        const t = analisis.item;
        const u = ((memoria && memoria.utiles) || {})[t.id];
        const ri = u && (u.r || []).slice(-1)[0];
        const ayudo = Number.isInteger(ri) && t.resumenes[ri] ? ` Tal vez ayudó ${t.resumenes[ri]}, que me dijiste que te sirvió.` : '';
        const ref = memoria && memoria.ultimo && memoria.ultimo.item_id === t.id ? memoria.ultimo : null;
        const fb = ref ? feedbackDe(t.id, 1, 'debil', ref) : (ultimo && ultimo.item_id === t.id ? feedbackDe(t.id, 1, 'debil') : null);
        return r(`¡Qué buena noticia${conNombre(nombre)}! 💙 Que ${t.titulo} ya no te pese tanto es un avance real, y vale la pena reconocerlo.${ayudo} ` +
          '¿Qué crees que te ayudó más? Así lo tengo presente para la próxima.', { item_id: t.id, intencion: 'progreso', memoria: { feedback: fb } });
      }

      case 'detalle_paso': {
        const t = this.item(analisis.temaId);
        const lr = new Set(tokens(expandir(analisis.linea)).filter(w => w.length >= 4).map(raiz));
        const usadoTexto = String(ultimo && ultimo.contenido || '');
        let mejor = null, mejorN = 1;
        t.seguimiento.forEach((txt, i) => {
          if (usadoTexto.includes(txt.slice(0, 40))) return;
          let n = 0; for (const x of lr) if (t._sRaices[i].has(x)) n++;
          if (n > mejorN) { mejor = { s: i, txt }; mejorN = n; }
        });
        t.respuestas.forEach((txt, i) => {
          if (usadoTexto.includes(txt.slice(0, 40))) return;
          let n = 0; for (const x of lr) if (t._rRaices[i].has(x)) n++;
          if (n > mejorN) { mejor = { r: i, txt }; mejorN = n; }
        });
        if (mejor) return r(`Sobre el paso ${analisis.numero}, «${analisis.linea}»: ${mejor.txt}`,
          { item_id: t.id, respuesta_idx: mejor.r ?? null, seguimiento_idx: mejor.s ?? null, intencion: 'detalle_paso' });
        return r(`Sobre el paso ${analisis.numero}, «${analisis.linea}»: hazlo en pequeño y concreto. Elige un momento de hoy para intentarlo, ponlo como recordatorio en tu celular ` +
          'y empieza con unos 5 minutos. Si no sale perfecto, está bien: lo importante es probar y ver cómo te sientes. ¿Quieres que lo adaptemos a tu día?',
        { item_id: t.id, intencion: 'detalle_paso' });
      }

      case 'atascado': {
        const t = this.item(analisis.temaId);
        const feedback = feedbackDe(t.id, -1, 'fuerte');
        const utiles = Object.entries((memoria && memoria.utiles) || {}).map(([id, u]) => {
          const it = this.item(id); const i = it && (u.r || []).slice(-1)[0];
          return it && Number.isInteger(i) ? it.resumenes[i] : null;
        }).filter(Boolean);
        return r(`Llevamos varios intentos con ${t.titulo} y nada ha terminado de funcionar${conNombre(nombre)}; eso también me dice algo, y no es tu culpa. ` +
          'En vez de seguir dándote ideas al azar, te pregunto: ¿qué te ha ayudado antes en un momento parecido, aunque sea un poquito?' +
          (utiles.length ? ` Por ejemplo, otra vez te sirvió ${utiles[utiles.length - 1]}.` : '') +
          (TEMAS_PESADOS.has(t.id) ? ' Y si esto se está sosteniendo por semanas, hablarlo con un profesional puede ayudar mucho; si quieres, te digo dónde buscar.' : ''),
        { item_id: t.id, intencion: 'atascado', pendiente: '__modo', memoria: { feedback } });
      }

      case 'obstaculo': {
        const ult = MotorInteligente.ultimoConContenido(historial, analisis.temaId);
        const res = seg(analisis.temaId, elegirDistinto(['Entiendo, si eso no se puede, vamos con algo que sí dependa de ti:',
          'Va, entonces descartemos eso. Otra opción que puedes hacer tú:', 'Tiene sentido; no todo está en tus manos. Lo que sí puedes intentar:'], azar, anterior),
        { evitarTipo: ult ? this.tipoDe(analisis.temaId, ult.respuesta_idx, ult.seguimiento_idx) : null });
        return conMem({ ...res, intencion: 'obstaculo' }, {});
      }

      case 'riesgo_check':
        return r(`Gracias por decírmelo${conNombre(nombre)}. 💙 Te pregunto directo porque me importa: ¿estás pensando en hacerte daño o en no seguir viviendo?\n\n` +
          'Si es así, por favor habla ahora con alguien: Línea de la Vida 800 911 2000 (gratis, 24 h) o el 911. ' +
          'Si es más bien que no tienes ganas de nada, también cuenta y aquí estoy: cuéntame qué está pasando.',
        { pendiente: '__riesgo', intencion: 'riesgo_check', confianza: 0.9 });

      case 'riesgo_no': {
        const t = this.item('tristeza');
        return conMem({ ...seg('tristeza', 'Gracias por aclarármelo. Sentirte sin ganas de nada pesa mucho, y vale la pena atenderlo. Algo pequeño para empezar:'), intencion: 'riesgo_no' }, {})
          || r('Gracias por aclarármelo. ¿Me cuentas qué está pasando?', { item_id: t ? t.id : null });
      }

      case 'neutro': {
        if (/mas o menos|regular|ni bien ni mal|meh/.test(analisis.q)) {
          return r(elegir([`Más o menos también cuenta${conNombre(nombre)}. ¿Qué es lo que no está del todo bien?`,
            'Va. A veces «regular» esconde algo que pesa un poquito. ¿Hay algo que te esté molestando, aunque sea pequeño?'], azar),
          { item_id: 'validacion_emocional', intencion: 'neutro' });
        }
        return r(elegirDistinto([`Qué bueno${conNombre(nombre)}. 💙 ¿Hay algo en lo que te pueda acompañar, o quieres que platiquemos un rato?`,
          'Va, me da gusto. Si quieres, podemos platicar de cualquier cosa, o puedo darte una idea para relajarte. ¿Qué se te antoja?',
          'Bien. Aquí estoy por si algo se complica más tarde. ¿Quieres platicar un rato?'], azar, anterior),
        { pendiente: '__charla', intencion: 'neutro' });
      }

      case 'charla': {
        const usadas = new Set(historial.filter(m => m.rol === 'asistente').map(m => m.contenido));
        const libres = CURIOSIDADES.filter(c => ![...usadas].some(u => String(u).includes(c.slice(0, 40))));
        const dato = elegir(libres.length ? libres : CURIOSIDADES, azar);
        return r(`¡Claro, platiquemos! ${dato} ` + elegir(['¿Y a ti qué te ayuda a relajarte?', '¿Cómo estuvo tu día?', '¿Qué es lo que más disfrutas hacer cuando tienes tiempo libre?'], azar),
          { pendiente: '__charla', intencion: 'charla' });
      }

      case 'escucha_sigue': {
        const t = analisis.item && analisis.item.id !== analisis.temaId ? analisis.item : null;
        const SENTIR = { triste: 'te sientes triste', ansiedad: 'traes mucha preocupación', enojo: 'estás muy enojado/a', cansancio: 'estás muy cansado/a',
          saturacion: 'estás saturado/a', estres: 'traes mucha presión encima', soledad: 'te sientes solo/a' };
        const frags = this.fragmentosReflejo(analisis.q, analisis.lugar);
        if (analisis.emocion && SENTIR[analisis.emocion]) frags.unshift(SENTIR[analisis.emocion]);
        const espejo = frags.length ? ` Por lo que me dices, ${unir(frags.slice(0, 3))}.` : '';
        const actual = this.item(analisis.temaId);
        const hechas = historial.filter(m => m.rol === 'asistente').map(m => String(m.contenido || ''));
        const preguntaTema = actual && !t ? (actual.preguntas || []).find(pq => !hechas.some(h => h.includes(pq))) : null;
        const cierre = t ? ` Eso tiene que ver con ${t.titulo}. ¿Quieres que te comparta algo que podría ayudarte con eso, o prefieres seguir contándome?`
          : preguntaTema ? ` ${preguntaTema} Y si prefieres que te dé una idea concreta, dime.`
          : elegirDistinto([' ¿Qué más pasó? Te sigo escuchando.', ' ¿Y eso cómo te afecta? Aquí sigo.', ' Cuéntame más, sin prisa.',
            ' ¿Qué fue lo más difícil de eso?', ' ¿Cómo te dejó eso en el cuerpo o en el ánimo?', ' Sigue, te leo con atención.'], azar, anterior);
        return r(elegirDistinto(['Te entiendo.', 'Gracias por contármelo.', 'Tiene sentido que te sientas así.', 'Eso suena pesado.',
          'Ya veo.', 'Qué bueno que lo cuentas.', 'Eso no es poca cosa.'], azar, anterior) + espejo + cierre,
          { item_id: analisis.temaId || null, pendiente: t ? t.id : null, intencion: 'escucha_sigue',
            // sin ninguna pista de lo que dijo: buen momento para que responda la IA en línea (si está activa)
            ia_sugerida: !t && !frags.length && !analisis.emocion && !analisis.pidioEscucha });
      }

      case 'escucha': {
        const t = this.item(analisis.temaId);
        return r(elegir(['Va, te escucho 💙 Cuéntame qué pasó, a tu ritmo y sin orden; no tiene que estar bien explicado. Yo te sigo.',
          'Aquí estoy. Cuéntame lo que necesites sacar; no voy a llenarte de consejos, primero quiero entenderte.'], azar),
        { item_id: t ? t.id : null, intencion: 'escucha' });
      }

      case 'estilo': {
        const t = analisis.temaId && this.item(analisis.temaId);
        const ult = t ? MotorInteligente.ultimoConContenido(historial, t.id) : null;
        const texto = ult ? this.textoDe(t, ult) : '';
        if (analisis.estilo === 'corto') {
          const corto = texto ? versionCorta(texto) : '';
          return r((corto ? 'Va, más corto:\n' + corto + '\n\n' : '') + 'A partir de ahora te respondo breve. Si quieres el detalle, pídeme «más detalle».',
            { item_id: t ? t.id : null, memoria: { perfil: { estilo: 'corto' } } });
        }
        return r((texto ? texto + '\n\n' : '') + 'Listo, te daré respuestas completas. Si en algún momento prefieres algo breve, dime «más corto».',
          { item_id: t ? t.id : null, memoria: { perfil: { estilo: 'detallado' } } });
      }

      case 'completa': {
        const t = this.item(analisis.temaId);
        if (ultimo && ultimo.item_id === t.id && Number.isInteger(ultimo.respuesta_idx)) {
          return r('Aquí va completa:\n\n' + t.respuestas[ultimo.respuesta_idx], { item_id: t.id });
        }
        return conMem(seg(t.id, 'Aquí va más:'), {});
      }

      case 'explicar': {
        const t = this.item(analisis.temaId);
        const usados = MotorInteligente.usadosDe(historial, t.id);
        const idx = t.respuestas.findIndex((_, i) => t.tipos[i] === 'info' && !usados.r.has(i));
        if (idx >= 0) return r(elegir(['Buena pregunta. ', 'Te explico. '], azar) + t.respuestas[idx], { item_id: t.id, respuesta_idx: idx, intencion: 'explicar' });
        const ult = MotorInteligente.ultimoConContenido(historial, t.id);
        const tipo = ult ? this.tipoDe(t.id, ult.respuesta_idx, ult.seguimiento_idx) : null;
        const porque = {
          respiracion: 'exhalar lento le avisa al cuerpo que no hay peligro, y así baja el ritmo del corazón y la tensión',
          presion: 'la presión firme le da al sistema nervioso una señal clara y predecible, que suele calmar más que el roce ligero',
          sensorial: 'quitar o cambiar un estímulo le deja más energía a tu cerebro para regularse',
          movimiento: 'moverte quema la energía que la alarma del cuerpo acumuló, y la mente suele seguir al cuerpo',
          presente: 'enfocar los sentidos en lo que pasa ahorita le quita espacio a la preocupación y a la alarma',
          pensamiento: 'ordenar lo que piensas lo saca del ciclo y lo pone en su tamaño real',
          expresion: 'sacar lo que sientes en palabras o en papel baja su intensidad',
          planeacion: 'tener un plan reduce la incertidumbre, que es una de las cosas que más cansan al cerebro',
          descanso: 'tu sistema nervioso necesita ratos con poca información para recargar',
          social: 'decir lo que necesitas ayuda a que otros te puedan apoyar, y compartir algo lo hace más ligero',
          autocompasion: 'regañarte suma tensión; tratarte con amabilidad la baja y te deja pensar con más claridad',
        }[tipo];
        return conMem(seg(t.id, porque ? `Funciona porque ${porque}. Otra idea en esa línea:` : 'Te lo explico con otra idea:'), {});
      }

      case 'pasos': {
        const t = this.item(analisis.temaId);
        const usados = MotorInteligente.usadosDe(historial, t.id);
        const personal = MotorInteligente.personalDe(memoria, t.id);
        const entendi = this.resumenConversacion(historial, true);
        const pre = entendi ? `Va. Si ${entendi}, te propongo esto paso a paso:` : 'Va, paso a paso:';
        const idx = MotorInteligente.elegirRespuesta(t, aprendizaje, azar, usados.r, personal, i => tienePasos(t.respuestas[i]));
        if (idx !== null && tienePasos(t.respuestas[idx])) {
          return r(pre + '\n\n' + t.respuestas[idx] + '\n\n¿Por cuál paso te gustaría empezar?', { item_id: t.id, respuesta_idx: idx, intencion: 'pasos' });
        }
        // Sin respuesta con pasos: armar un plan corto con ideas de distintos tipos que aún no se han dado.
        const pasos = [];
        const tipos = new Set();
        const orden = t.respuestas.map((_, i) => i).filter(i => !usados.r.has(i) && !['info', 'profesional'].includes(t.tipos[i]));
        for (const i of orden) if (pasos.length < 3 && !tipos.has(t.tipos[i])) { pasos.push(cap(t.resumenes[i])); tipos.add(t.tipos[i]); }
        if (pasos.length >= 2) return r(pre + '\n' + pasos.map((x, k) => `${k + 1}. ${x}`).join('\n') + '\n\n¿Quieres que te explique alguno con más detalle?', { item_id: t.id, intencion: 'pasos' });
        return conMem(seg(t.id, 'Va, empecemos por un solo paso:'), {});
      }

      case 'quien_eres':
        return r('Soy NeuroCalma, un asistente para la regulación sensorial y el bienestar. No soy una persona ni un profesional de la salud: ' +
          'te comparto estrategias prácticas, recuerdo lo que hemos hablado y aprendo qué te funciona para sugerírtelo primero. ¿Por dónde quieres empezar?');

      case 'capacidades':
        return r(`Puedo acompañarte con ${MENU}. También recuerdo nuestras conversaciones, aprendo qué te funciona (dime «me sirvió» o «no me sirvió»), ` +
          'puedo armarte un plan personal (dime «mi plan») y responderte más corto o más detallado. ¿Con qué empezamos?');

      case 'recordar': {
        const recordado = analisis.item && memoria && memoria.temas && memoria.temas[analisis.item.id] ? analisis.item.id : null;
        return r(this.recordar(analisis.item, memoria, ahora, nombre), { item_id: recordado });
      }

      case 'que_funciona': return r(this.queFunciona(memoria, nombre));

      case 'plan': {
        const [texto, extra] = this.plan(analisis.item, memoria, aprendizaje, nombre, azar);
        return r(texto, extra);
      }

      case 'olvidar_confirmar':
        return r('Puedo olvidar lo que he aprendido de ti: tus temas, lo que te funciona, tu apodo y tus preferencias. Tus conversaciones se quedan (esas las borras desde el historial). ¿Seguro que quieres que lo olvide?',
          { pendiente: '__olvidar' });
      case 'olvidar':
        return r('Listo, olvidé lo que había aprendido de ti. Empezamos de cero 💙 ¿En qué te puedo acompañar?', { memoria: { olvidar: true } });
      case 'olvidar_no':
        return r('Va, no borro nada. ¿Seguimos platicando?');

      case 'ensenar':
        return r(`¡Gracias por enseñarme! Desde ahora, cuando digas «${unir(analisis.palabras)}», voy a entender que hablas de ${analisis.item.titulo}. ¿Quieres que lo veamos ahora?`,
          { pendiente: analisis.item.id, memoria: { aprende: analisis.palabras.map(p => ({ palabra: p, tema: analisis.item.id, fuente: 'explicita' })) } });

      case 'aclarar': {
        const t = analisis.item;
        const texto = analisis.otro
          ? `Quiero asegurarme de entenderte bien: ¿hablas de ${t.titulo} o de ${analisis.otro.titulo}?`
          : `Quiero asegurarme de entenderte bien: ¿te refieres a ${t.titulo}?`;
        return r(texto, { pendiente: t.id, confianza: 0.4, intencion: 'aclarar', memoria: { sinRespuesta: true } });
      }
      case 'aclarar_no':
        return r(`Va, gracias por decirme${conNombre(nombre)}. ¿Me lo cuentas con otras palabras? Por ejemplo: dónde estabas, qué sentiste o qué te gustaría lograr.`,
          { confianza: 0.3, intencion: 'sin_topico', memoria: { sinRespuesta: true } });

      case 'afirmacion':
        if (!analisis.temaId) {
          return r(elegir([`¡Va! ¿Sobre qué te gustaría hablar? Puedo ayudarte con ${MENU}.`,
            'Perfecto. Cuéntame qué está pasando, con tus palabras; yo te sigo.'], azar));
        }
        return conMem(seg(analisis.temaId, elegirDistinto(['Perfecto.', 'Va.', 'Muy bien.', 'Claro.'], azar, anterior)), {});

      case 'negacion': {
        if (!analisis.temaId) return r('Está bien, no hay prisa 💙 ¿Quieres contarme qué está pasando, o prefieres que te proponga una técnica para calmarte?');
        const t = this.item(analisis.temaId);
        // «¿Quieres que lo veamos después?» / «¿Quieres la versión completa?» → no: sin sermón, seguimos donde estamos
        if (ultimo && ((ultimo.pendiente && this.item(ultimo.pendiente)) || ultimo.ofrece_completa)) {
          return r(elegir([`Va, nos quedamos con ${t.titulo}. ¿Qué parte te está pesando más ahorita?`, `Está bien. Seguimos con ${t.titulo}; cuéntame qué es lo que más te cuesta.`], azar),
            { item_id: t.id, intencion: 'negacion' });
        }
        // Respondió «no» a una pregunta abierta («¿hay algo que puedas soltar?»): validar y proponer algo que no dependa de eso
        const preguntaAbierta = ultimo && t.preguntas.some(pq => String(ultimo.contenido || '').includes(pq));
        if (preguntaAbierta) {
          const ult = MotorInteligente.ultimoConContenido(historial, t.id);
          return conMem(seg(t.id, elegir(['Está bien, a veces la respuesta es «no», y también cuenta. Entonces vamos con algo que no dependa de eso:',
            'Entiendo. Si por ahora no se puede, no pasa nada. Probemos por otro lado:'], azar),
          { evitarTipo: ult ? this.tipoDe(t.id, ult.respuesta_idx, ult.seguimiento_idx) : null }), {});
        }
        return conMem({ ...seg(analisis.temaId,
          elegirDistinto(['Está bien, no pasa nada. Probemos algo diferente:', 'Entendido. Te propongo otra cosa:', 'Va, cambiemos de enfoque:'], azar, anterior)), intencion: 'negacion' }, {});
      }

      case 'no_entendi': {
        const t = this.item(analisis.temaId);
        const idx = ultimo && ultimo.item_id === t.id && Number.isInteger(ultimo.respuesta_idx) ? ultimo.respuesta_idx : 0;
        const resumen = t.resumenes[idx] || t.resumenes[0] || 'ir paso a paso';
        // Si no se entendió, esa respuesta pierde un poquito de puntos (sin marcarla como «no me sirvió»).
        const fb = ultimo && ultimo.item_id === t.id ? feedbackDe(t.id, -1, 'debil') : null;
        return r(`Te lo digo más corto y sencillo: lo principal es ${resumen}. ¿Quieres que lo hagamos paso a paso, empezando por lo más fácil?`,
          { item_id: t.id, memoria: { feedback: fb } });
      }

      case 'seguimiento': {
        let entrada = '';
        if (analisis.motivo === 'mas') entrada = elegirDistinto(['Claro, aquí va otra idea:', 'Va, otra opción:', 'Te comparto una más:'], azar, anterior);
        else if (analisis.motivo === 'ideas') entrada = 'Va, algo concreto que puedes hacer hoy:';
        else if (analisis.lugar) entrada = `En ${analisis.lugar.nombre}, prueba esto:`;
        return conMem(seg(analisis.temaId, entrada), {});
      }

      case 'fuera':
        return r(`Eso se sale de lo que sé hacer${conNombre(nombre)}: me especializo en regulación sensorial y bienestar. Puedo ayudarte con ${MENU}. ¿Hay algo de eso que te sirva?`,
          { dentro_tema: false, confianza: 0.9 });

      case 'sin_topico': {
        const frecuente = memoria && memoria.temas && Object.entries(memoria.temas)
          .filter(([id]) => this.item(id) && !TEMAS_SIN_MEMORIA.has(id))
          .sort((a, b) => (b[1].veces || 0) - (a[1].veces || 0))[0];
        const sugerido = frecuente && this.item(frecuente[0]);
        const extra = sugerido ? ` La otra vez hablamos ${de(sugerido.titulo)}; si quieres, lo retomamos.` : '';
        return r((analisis.ambiguo
          ? elegirDistinto(['Cuéntame un poco más 💙 ¿Tiene que ver con algo de tu entorno (ruido, luz, olores, gente), con cómo te sientes, con la escuela o el trabajo, o con dormir?',
            'A veces cuesta ponerle nombre a lo que pasa, y está bien. ¿Es algo que sientes en el cuerpo, algo que no deja de darte vueltas en la cabeza, o algo que pasó con alguien?',
            'Vamos despacio 💙 Si tuvieras que elegir, ¿se parece más a cansancio, a nervios, a tristeza, a enojo o a saturación?',
            'No tiene que estar bien explicado. ¿Empezó por algo de afuera (un lugar, un ruido, una persona) o lo sientes más por dentro?'], azar, anterior)
          : elegirDistinto(['Quiero entenderte bien y no estoy segura de haberlo captado. ¿Me lo cuentas con otras palabras? Por ejemplo: dónde estabas, qué sentiste o qué te gustaría lograr.',
            'Creo que no lo capté del todo, perdón. ¿Me cuentas qué pasó, dónde estabas o qué te gustaría que cambiara?',
            'Prefiero preguntarte antes que adivinar: ¿eso que me cuentas te hace sentir mal, te preocupa o te está cansando?',
            'Quiero ayudarte bien con esto. ¿Me das un poco más de contexto? Por ejemplo, cuándo pasó y cómo te dejó.'], azar, anterior)) + extra,
          { confianza: 0.3, pendiente: sugerido ? sugerido.id : null, memoria: { sinRespuesta: !analisis.ambiguo } });
      }

      default: return this.respuestaTema(analisis, aprendizaje, { azar, nombre, historial, memoria, perfil, turnosBot, base, anterior });
    }
  }

  /** «Del 1 al 10»: primero se anota cómo llega; después se compara y se aprende. */
  respuestaEscala(analisis, { historial, azar, nombre, base, r, seg, conMem, anterior }) {
    const n = analisis.valor;
    const t = this.item(analisis.temaId);
    const ultimo = MotorInteligente.ultimoBot(historial);
    if (!t) return r('Gracias por decirme 💙 ¿Me cuentas un poco más de lo que sientes?');
    const ref = MotorInteligente.ultimoConContenido(historial, t.id);
    const conRef = ref ? { item_id: t.id, respuesta_idx: ref.respuesta_idx ?? null, seguimiento_idx: ref.seguimiento_idx ?? null } : { item_id: t.id };
    if (analisis.fase === 'antes') {
      const nivel = n >= 8 ? `Un ${n} es fuerte, así que vamos con lo más simple.` : n >= 5 ? `Un ${n} es bastante; vamos a bajarlo un poco.` : `Qué bueno que no está tan alto (${n}).`;
      const primerPaso = ref ? (this.textoDe(t, ref).split('\n').map(l => l.trim()).find(l => ES_ITEM.test(l)) || '') : '';
      const breve = n >= 8 && primerPaso ? `\n\nEmpieza solo con el primer paso: ${primerPaso.replace(ES_ITEM, '')}` : '';
      return r(`Gracias por decirme${conNombre(nombre)}. ${nivel}${breve}\n\nPrueba lo que te propuse con calma, a tu ritmo, y cuando termines dime otra vez del 1 al 10 cómo vas.`,
        { ...conRef, pide_escala: 'despues', escala: n, intencion: 'escala' });
    }
    const antes = ultimo && Number.isInteger(ultimo.escala) ? ultimo.escala : null;
    if (antes === null) return r(`Gracias, lo anoto: ${n} de 10. ¿Quieres otra idea o así está bien por ahora?`, { item_id: t.id, escala: n, intencion: 'escala' });
    const fbPos = ultimo ? this.feedbackDeMensaje({ ...ultimo, item_id: t.id }, 1, 'fuerte') : null;
    const fbNeg = ultimo ? this.feedbackDeMensaje({ ...ultimo, item_id: t.id }, -1, 'debil') : null;
    const fbBase = fbPos;
    const baja = antes - n;
    if (baja >= 2 || (n <= 3 && antes > n)) {
      const tipoTxt = fbBase && fbBase.tipo && NOMBRE_TIPO[fbBase.tipo] ? ` Anoto que te funcionan las ideas de ${NOMBRE_TIPO[fbBase.tipo]}.` : ' Lo anoto como algo que te funciona.';
      return r(`¡Bajó de ${antes} a ${n}! 💙 Eso quiere decir que te ayudó.${tipoTxt} ¿Quieres seguir con algo más o lo dejamos aquí por ahora?`,
        { item_id: t.id, escala: n, intencion: 'escala', memoria: { feedback: fbPos } });
    }
    if (baja === 1) {
      return conMem({ ...seg(t.id, `Bajó un poquito (de ${antes} a ${n}). A veces el cuerpo tarda en responder. Puedes repetirlo, o probar esto también:`), escala: n, intencion: 'escala' }, {});
    }
    const res = seg(t.id, `Sigue en ${n} (antes ${antes}). Está bien; no todo funciona igual para todos. Probemos algo distinto:`,
      { evitarTipo: fbNeg && fbNeg.tipo });
    return conMem({ ...res, escala: n, intencion: 'escala' }, { feedback: fbNeg });
  }

  saludo(nombre, memoria, turnosBot, ahora, azar) {
    const hora = new Date(ahora).getHours();
    if (turnosBot > 0) return [elegir([`¡Hola otra vez${conNombre(nombre)}! Aquí sigo. ¿En qué más te acompaño?`, 'Aquí sigo contigo 💙 ¿Qué necesitas ahora?'], azar)];
    const ult = memoria && memoria.ultimo && this.item(memoria.ultimo.item_id);
    const utiles = memoria && memoria.utiles && ult && memoria.utiles[ult.id];
    const desvelo = hora >= 23 || hora < 5 ? ' Ya es tarde; si te está costando dormir, también podemos ver eso.' : '';
    if (ult && !TEMAS_SIN_MEMORIA.has(ult.id)) {
      const hace = cuando(memoria.ultimo.fecha, ahora);
      const sirvio = utiles && ((utiles.r && utiles.r.length) || (utiles.s && utiles.s.length)) ? ' y me dijiste que algo te sirvió' : '';
      return [elegir([
        hace === 'hoy' ? `¡Hola de nuevo${conNombre(nombre)}! 💙 Hace rato hablamos ${de(ult.titulo)}${sirvio}. ¿Seguimos con eso o hay algo nuevo?`
          : `¡Hola de nuevo${conNombre(nombre)}! 💙 La última vez (${hace}) hablamos ${de(ult.titulo)}${sirvio}. ¿Cómo te fue con eso, o hay algo nuevo hoy?`,
        `¡Qué gusto verte${conNombre(nombre)}! ${hace === 'hoy' ? 'Hace rato' : cap(hace)} platicamos ${de(ult.titulo)}${sirvio}. ¿Quieres retomarlo o prefieres hablar de otra cosa?`,
      ], azar) + desvelo, { item_id: 'saludo_inicial', pendiente: ult.id }];
    }
    const s = this.item('saludo_inicial');
    if (!s) return [`¡Hola${conNombre(nombre)}! ¿En qué te puedo acompañar?` + desvelo];
    const idx = Math.floor(azar() * s.respuestas.length) % s.respuestas.length;
    let texto = s.respuestas[idx];
    if (nombre) {
      const antes = texto;
      texto = texto.replace(/^¡(Hola|Hey)!/, `¡$1, ${nombre}!`).replace(/^¡Bienvenido\/a!/, `¡Bienvenido/a, ${nombre}!`);
      if (texto === antes) texto = `¡Hola, ${nombre}! ` + texto;
    }
    return [texto + desvelo, { item_id: 'saludo_inicial', respuesta_idx: idx }];
  }

  textoDe(item, msg) {
    if (Number.isInteger(msg.respuesta_idx)) return item.respuestas[msg.respuesta_idx];
    if (Number.isInteger(msg.seguimiento_idx)) return item.seguimiento[msg.seguimiento_idx];
    return msg.contenido || '';
  }

  respuestaTema(analisis, aprendizaje, { azar, nombre, historial, memoria, perfil, turnosBot, base, anterior }) {
    const { item, puntaje, q } = analisis;
    if (!item) return { ...base, respuesta: '¿Me cuentas un poco más?', confianza: 0.3 };
    const personal = MotorInteligente.personalDe(memoria, item.id);
    const usados = MotorInteligente.usadosDe(historial, item.id);
    const calma = analisis.intensidad === 'alta' && TEMAS_CALMA.has(item.id);
    // En modo calma: lo más directo para el cuerpo (respiración, ajuste sensorial, presión, presente).
    const filtroCalma = calma ? (i => (Number.isInteger(item.calma) ? i === item.calma : TIPOS_CALMA.has(item.tipos[i]))) : null;
    // La primera respuesta de un tema es práctica: «busca ayuda profesional» no va primero (salvo en esos temas).
    const primera = !usados.r.size && !usados.s.size && !['buscar_ayuda', 'neurodiversidad'].includes(item.id);
    const filtro = filtroCalma || (primera ? (i => item.tipos[i] !== 'profesional') : null);
    const qR = new Set(tokens(q || '').filter(w => w.length >= 4).map(raiz));
    const previos = new Set((historial || []).filter(m => m.rol === 'usuario').slice(-3)
      .flatMap(m => tokens(expandir(normalizar(m.contenido))).filter(w => w.length >= 4).map(raiz)).filter(w => !qR.has(w)));
    const lugarId = analisis.lugar && analisis.lugar.id;
    const contexto = i => {
      let b = 0;
      // Se parece a lo que escribió (p. ej. «decir que no» → la respuesta que habla de decir que no)
      if (item._rRaices && qR.size) { let n = 0; for (const r of qR) if (item._rRaices[i].has(r)) n++; b += Math.min(2.4, 0.8 * n); }
      // …y a lo que venía contando (examen, matemáticas → no la respuesta de la entrevista de trabajo)
      if (item._rRaices && previos.size) { let n = 0; for (const r of previos) if (item._rRaices[i].has(r)) n++; b += Math.min(1.2, 0.4 * n); }
      const hablaDe = t => { const rt = raiz(t); return (q || '').includes(t) || [...previos].some(w => w === rt || (w.length >= 4 && (w.startsWith(rt) || rt.startsWith(w)))); };
      if (/\b(manejar|manejas|en coche|en carro)\b/.test(item.respuestas[i]) && /\b(camion|metro|combi|autobus|calafia|metrobus|tren)\b/.test([q || '', ...previos].join(' '))) b -= 2.5;
      if (/\bruptura/.test(item.respuestas[i]) && !/\b(terminamos|termine|cortamos|me corto|me dejo|ruptura|mi ex|nos dejamos|separamos|divorcio)\b/.test(q || '')) b -= 3;
      if (/entrevista/.test(item.respuestas[i]) && !hablaDe('entrevista') && (hablaDe('examen') || hablaDe('estudi'))) b -= 2;
      if (/\bexamen/.test(item.respuestas[i]) && hablaDe('entrevista') && !hablaDe('examen')) b -= 2;
      // Mismo lugar: «ruido en el camión» no recibe el consejo pensado para la casa
      const lr = item._rLugar && item._rLugar[i];
      if (lr && lugarId) b += lr === lugarId ? 0.6 : -2;
      else if (lr && !lugarId) b -= 0.3;
      // En temas emocionales, la primera respuesta acompaña antes de aconsejar
      if (primera && TEMAS_EMOCIONALES.has(item.id) && item.tipos[i] === 'autocompasion') b += 1.5;
      // Para empezar, algo que acompañe o que se pueda hacer ya (no «pide ajustes en el trabajo»)
      if (primera && ['autocompasion', 'info', 'descanso', 'respiracion', 'sensorial', 'presente'].includes(item.tipos[i])) b += 0.8;
      // Tipo de pregunta: «¿es normal…?» / «¿qué es…?» / «¿por qué…?» → explicar; «¿cómo…?» → pasos
      const tipo = item.tipos[i];
      if (analisis.preferTipo && tipo === analisis.preferTipo) b += 3;
      if (['que_es', 'es_normal', 'por_que'].includes(analisis.pregunta) && ['info', 'autocompasion'].includes(tipo)) b += 2;
      if (analisis.pregunta === 'como') { if (tienePasos(item.respuestas[i])) b += 1.2; if (tipo === 'info') b -= 1; }
      // Cuándo pasa: algo que viene → prepararse; algo que ya pasó → recuperarse
      if (analisis.tiempo === 'futuro') b += (tipo === 'planeacion' ? 1.2 : 0) + (item._rAntes && item._rAntes[i] ? 0.6 : 0) - (item._rDespues && item._rDespues[i] ? 1.5 : 0);
      if (analisis.tiempo === 'pasado') b += (['descanso', 'autocompasion', 'pensamiento'].includes(tipo) ? 1 : 0) + (item._rDespues && item._rDespues[i] ? 0.8 : 0);
      return b;
    };
    const idx = MotorInteligente.elegirRespuesta(item, aprendizaje, azar, usados.r, personal, filtro, contexto);
    if (idx === null) {
      const res = this.seguimiento(item.id, historial, aprendizaje, azar, 'Sigamos con esto:', nombre, memoria);
      return { ...res, memoria: { ...base.memoria, ...res.memoria, ...(analisis.aprende ? { aprende: analisis.aprende.palabras.map(p => ({ palabra: p, tema: analisis.aprende.tema })) } : {}) } };
    }

    const temaAnterior = MotorInteligente.ultimoTema(historial);
    const esCharla = TEMAS_SIN_MEMORIA.has(item.id);
    const corto = !esCharla && (calma || perfil.estilo === 'corto');
    let cuerpo = item.respuestas[idx];
    let ofreceCompleta = false;
    if (corto) {
      const breve = versionCorta(cuerpo);
      if (breve.length < cuerpo.length - 40) { cuerpo = breve; ofreceCompleta = true; }
    }

    // Entrada: una sola, la más relevante
    let entrada = '';
    const lugarNuevo = analisis.lugar && !historial.some(m => m.rol === 'usuario'
      && (MotorInteligente.lugar(expandir(m.contenido || '')) || {}).id === analisis.lugar.id);
    const reflejo = nPalabras(q || '') >= 4 ? this.reflejo(q, analisis.lugar) : '';
    if (calma) entrada = (reflejo ? reflejo + ' ' : 'Estoy aquí contigo. ') + 'Primero lo urgente:\n';
    else if (analisis.trasEscuchar) {
      const cont = this.resumenConversacion(historial, true);
      entrada = cont ? `Va. Con lo que me contaste (${cont}), te propongo esto: ` : elegir(['Va, te propongo algo concreto: ', 'Claro, aquí va algo que te puede ayudar: '], azar);
    }
    else if (analisis.correccion) entrada = `Perdón, te había entendido mal. ${reflejo ? reflejo + ' ' : `Hablemos ${de(item.titulo)}. `}`;
    else if (analisis.causa) entrada = `Tiene sentido que te sientas ${SENTIR_TEMA[analisis.causa.efecto] || 'así'} por eso. ` + (reflejo ? reflejo + ' ' : '');
    else if (analisis.pregunta === 'es_normal') entrada = 'Sí, es más común de lo que crees, y no es exagerar. ';
    else if (analisis.pregunta === 'por_que' && analisis.sobreAnterior && this.resumenConversacion(historial, true)) entrada = `Puede tener que ver con lo que me contaste: ${this.resumenConversacion(historial, true)}. `;
    else if (analisis.pregunta === 'por_que') entrada = 'Buena pregunta; entender de dónde viene ayuda a manejarlo. ';
    else if (reflejo) entrada = reflejo + ' ';
    else if (analisis.intensidad !== 'baja' && /\b(ayuda|ayudame|no puedo|ya no aguanto)\b/.test(q)) entrada = 'Te escucho. Vamos paso a paso. ';
    else if (analisis.emocion && EMPATIA[analisis.emocion] && !TEMAS_EMOCIONALES.has(item.id)) entrada = elegirDistinto(EMPATIA[analisis.emocion], azar, anterior);
    else if (analisis.desdePendiente) entrada = elegirDistinto([`Va, hablemos ${de(item.titulo)}. `, `Claro, vamos con ${item.titulo}. `], azar, anterior);
    else if (temaAnterior && temaAnterior !== item.id && !esCharla) entrada = elegirDistinto([`Va, hablemos ${de(item.titulo)}. `, `Claro, pasemos ${a(item.titulo)}. `, `Bien, vamos con ${item.titulo}. `, `Cambiemos ${a(item.titulo)}. `,
      `Entendido, ahora ${item.titulo}. `, `Muy bien, enfoquémonos en ${item.titulo}. `], azar, anterior);
    else if (analisis.continua && usados.r.size > 0) entrada = elegirDistinto(['Te comparto otro enfoque. ', 'Veámoslo por otro lado. ', 'Aquí va otra forma de abordarlo. ',
      'Va otra idea, distinta a la anterior. ', 'Probemos desde otro ángulo. ', 'Si lo anterior no encajó del todo, mira esta opción. '], azar, anterior);
    else if (lugarNuevo && !TEMAS_CONTEXTO.has(item.id) && !TEMAS_EMOCIONALES.has(item.id) && !esCharla
      && !(analisis.segundo && LUGAR_TEMA[analisis.lugar.id] === analisis.segundo.id)) entrada = elegir([`En ${analisis.lugar.nombre} esto pasa mucho. `, `Entiendo, ${analisis.lugar.nombre} puede ser muy demandante. `,
        `Tiene sentido; en ${analisis.lugar.nombre} hay poco control sobre el ambiente. `], azar);
    else if (turnosBot === 0 && nombre && !esCharla) entrada = `${nombre}, `;
    if (analisis.saluda && turnosBot === 0 && !esCharla && !entrada.startsWith(nombre || '\u0000')) entrada = `¡Hola${conNombre(nombre)}! ` + entrada;
    else if (analisis.saluda && turnosBot === 0 && !esCharla) entrada = `¡Hola, ${nombre}! `;
    if (entrada.endsWith(', ')) {
      const m = cuerpo.match(/^¡([^!]{2,40})!/);
      if (m && nombre) { entrada = entrada.slice(0, -(nombre.length + 2)); cuerpo = cuerpo.replace(/^¡([^!]{2,40})!/, `¡$1, ${nombre}!`); }
      else if (/^[¡¿]/.test(cuerpo)) entrada = entrada.slice(0, -(nombre.length + 2));
      else cuerpo = cuerpo.charAt(0).toLowerCase() + cuerpo.slice(1);
    }

    // Recordatorio personal: si antes algo de este tema le sirvió (y no estamos ya en él)
    let recuerdo = '';
    let recuerdoSeg = null;
    const utiles = memoria && memoria.utiles && memoria.utiles[item.id];
    if (utiles && !usados.r.size && !usados.s.size && !calma) {
      const ri = utiles.r && utiles.r.length ? utiles.r[utiles.r.length - 1] : null;
      const si = utiles.s && utiles.s.length ? utiles.s[utiles.s.length - 1] : null;
      if (ri !== null && ri !== idx && item.resumenes[ri]) recuerdo = `\n\nPor cierto, la otra vez te sirvió ${item.resumenes[ri]}. Puedes combinarlo con esto.`;
      else if (si !== null && item.seguimiento[si]) { recuerdo = `\n\nPor cierto, la otra vez te funcionó esto: ${versionCorta(item.seguimiento[si])}`; recuerdoSeg = si; }
    }

    // Personal: si ya sabemos qué tipo de ayuda le funciona y esta respuesta es de otro tipo, sumar un consejo corto de ese tipo.
    let extraSeg = recuerdoSeg;
    const prefs = (memoria && memoria.estrategias) || {};
    const [tipoFav, fuerza] = Object.entries(prefs).filter(([t]) => t !== 'info' && t !== 'profesional').sort((x, y) => y[1] - x[1])[0] || [];
    if (!recuerdo && !calma && perfil.estilo !== 'corto' && !esCharla && fuerza >= 2 && item.tipos[idx] !== tipoFav) {
      const noS = new Set(personal ? personal.ns : []);
      const k = item.seguimiento.findIndex((_, j) => item.tipos_seguimiento[j] === tipoFav && !usados.s.has(j) && !noS.has(j));
      if (k >= 0) { extraSeg = k; recuerdo = `\n\nComo a ti te suelen funcionar las ideas de ${NOMBRE_TIPO[tipoFav]}: ${item.seguimiento[k]}`; }
    }

    // Cierre: ofrecer el segundo tema, medir del 1 al 10, versión completa o una pregunta
    let cierre = '';
    let pendiente = null;
    let pideEscala = null;
    const yaMidio = historial.some(m => m.rol === 'asistente' && m.pide_escala);
    if (analisis.segundo && analisis.segundo.id !== item.id) {
      pendiente = analisis.segundo.id;
      cierre = `\n\nTambién mencionaste ${analisis.segundo.titulo}. ¿Quieres que lo veamos después?`;
    } else if (TEMAS_ESCALA.has(item.id) && analisis.intensidad !== 'baja' && !yaMidio && !esCharla) {
      pideEscala = 'antes';
      cierre = calma ? '\n\nCuando puedas, dime del 1 al 10 qué tan fuerte lo sientes ahorita.'
        : '\n\nPara saber si esto te ayuda: del 1 al 10, ¿qué tan fuerte lo sientes ahorita?';
    } else if (calma) cierre = '\n\nCuando te sientas un poco mejor, te comparto más ideas. ¿Cómo vas?';
    else if (ofreceCompleta) cierre = '\n\n¿Quieres la versión completa?';
    else if (!/\?/.test(cuerpo) && item.preguntas.length && !esCharla) {
      const opciones = item.preguntas.filter(p => !String(anterior || '').includes(p));
      const pregunta = elegir(opciones.length ? opciones : item.preguntas, azar);
      cierre = '\n\n' + pregunta;
      if (/plan/.test(pregunta)) pendiente = '__plan';
    }

    return {
      ...base, intencion: 'topico', item_id: item.id, respuesta_idx: idx, seguimiento_idx: extraSeg, pendiente, ofrece_completa: ofreceCompleta && !pendiente && !calma && !pideEscala,
      pide_escala: pideEscala, cierre: cierre.trim() || null,
      respuesta: limpiar(entrada + cuerpo + recuerdo + cierre),
      confianza: Math.round(Math.min(0.95, 0.5 + (puntaje || 0) / 6) * 100) / 100,
      memoria: { ...base.memoria, ...(analisis.aprende ? { aprende: analisis.aprende.palabras.map(p => ({ palabra: p, tema: analisis.aprende.tema })) } : {}) },
    };
  }

  /** Siguiente paso dentro del mismo tema: consejo de seguimiento → variante no usada → tema relacionado. */
  seguimiento(temaId, historial, aprendizaje, azar, entrada = '', nombre = '', memoria = null, opciones = {}) {
    const item = this.item(temaId);
    const base = { item_id: temaId, respuesta_idx: null, seguimiento_idx: null, dentro_tema: true, es_crisis: false,
      intencion: 'seguimiento', confianza: 0.75, pendiente: null, ofrece_completa: false, pide_escala: null, escala: null, memoria: {} };
    if (!item) return { ...base, item_id: null, respuesta: '¿Me cuentas un poco más?' };
    const usados = MotorInteligente.usadosDe(historial, temaId);
    const personal = MotorInteligente.personalDe(memoria, temaId);
    const evitar = opciones.evitarTipo || null;
    const palabra = opciones.evitarPalabra || null;
    const sinPalabra = t => !palabra || !tokens(expandir(t)).some(w => raiz(w) === palabra);
    const pre = entrada ? entrada + ' ' : '';
    const i = MotorInteligente.elegirSeguimiento(item, aprendizaje, azar, usados.s, personal,
      (evitar || palabra) ? (k => item.tipos_seguimiento[k] !== evitar && sinPalabra(item.seguimiento[k])) : null);
    if (i !== null) return { ...base, seguimiento_idx: i, respuesta: limpiar(pre + item.seguimiento[i]) };
    const idx = MotorInteligente.elegirRespuesta(item, aprendizaje, azar, usados.r, personal,
      (evitar || palabra) ? (k => item.tipos[k] !== evitar && sinPalabra(item.respuestas[k])) : null);
    if (idx !== null) return { ...base, respuesta_idx: idx, respuesta: limpiar(pre + item.respuestas[idx]) };
    // Ya se usó todo: sugerir un tema relacionado que no se haya tocado en esta conversación.
    const hablados = new Set((historial || []).filter(m => m.rol === 'asistente' && m.item_id).map(m => m.item_id));
    const alt = (item.relacionados || []).map(id => this.item(id)).find(x => x && !hablados.has(x.id))
      || this.item(temaId === 'tecnicas_respiracion' ? 'descanso_sensorial' : 'tecnicas_respiracion');
    return {
      ...base, item_id: null, pendiente: alt ? alt.id : null,
      respuesta: limpiar(`Ya te compartí todo lo que tengo sobre ${item.titulo}${conNombre(nombre)}. ` +
        `¿Quieres que veamos ${alt ? alt.titulo : 'una técnica de respiración'}? A veces abordarlo desde otro lado ayuda.`),
    };
  }

  /** Plan personal: lo que le ha servido + lo mejor valorado, combinando distintos tipos de estrategia. */
  plan(item, memoria, aprendizaje, nombre, azar) {
    const pasos = [];
    const tipos = new Set();
    const agregar = (texto, tipo) => {
      const t = cap(String(texto).trim().replace(/\.$/, ''));
      if (!t || pasos.some(p => p.toLowerCase() === t.toLowerCase())) return;
      pasos.push(t);
      if (tipo) tipos.add(tipo);
    };
    const prefs = (memoria && memoria.estrategias) || {};
    const temas = item ? [item] : Object.keys((memoria && memoria.utiles) || {}).map(id => this.item(id)).filter(Boolean);
    for (const t of temas) {
      const u = ((memoria && memoria.utiles) || {})[t.id] || {};
      for (const i of (u.r || [])) if (t.resumenes[i]) agregar(t.resumenes[i], t.tipos[i]);
      for (const i of (u.s || [])) if (t.seguimiento[i]) agregar(versionCorta(t.seguimiento[i]).split('\n')[0], t.tipos_seguimiento[i]);
    }
    if (item) {
      const personal = MotorInteligente.personalDe(memoria, item.id);
      const noUtil = new Set(personal ? personal.nr : []);
      const orden = item.respuestas.map((_, i) => i).filter(i => !noUtil.has(i) && item.tipos[i] !== 'info' && item.tipos[i] !== 'profesional')
        .sort((x, y) => MotorInteligente.valorOpcion({ i: y, clave: '', aprendizaje, util: new Set(), noUtil, vistos: [], tipo: item.tipos[y], estrategias: prefs })
          - MotorInteligente.valorOpcion({ i: x, clave: '', aprendizaje, util: new Set(), noUtil, vistos: [], tipo: item.tipos[x], estrategias: prefs }));
      // Primero un tipo distinto en cada paso; luego lo que falte.
      for (const i of orden) if (pasos.length < 4 && !tipos.has(item.tipos[i])) agregar(item.resumenes[i], item.tipos[i]);
      for (const i of orden) if (pasos.length < 4) agregar(item.resumenes[i], item.tipos[i]);
    }
    if (!pasos.length) {
      return [`Todavía no tengo suficiente para armarte un plan${conNombre(nombre)}. Cuéntame qué situación te gustaría preparar (por ejemplo: «plan para la ansiedad» o «plan para el ruido») y lo armamos.`, {}];
    }
    const titulo = item ? `Tu plan para ${item.titulo}` : 'Tu plan personal';
    const texto = `${titulo}:\n` + pasos.slice(0, 5).map((p, i) => `${i + 1}. ${p}`).join('\n') +
      '\n\nGuárdalo en tu celular o tómale captura para tenerlo a la mano. Cuando lo uses, dime «me sirvió» o «no me sirvió» y lo voy afinando.';
    return [texto, { item_id: item ? item.id : null, intencion: 'plan' }];
  }

  recordar(item, memoria, ahora, nombre) {
    const temas = (memoria && memoria.temas) || {};
    const entradas = Object.entries(temas).filter(([id]) => this.item(id) && !TEMAS_SIN_MEMORIA.has(id));
    if (!entradas.length) {
      return `Todavía no tengo conversaciones anteriores contigo${conNombre(nombre)}. Conforme platiquemos, iré recordando los temas para retomarlos.`;
    }
    if (item) {
      const t = temas[item.id];
      if (!t) return `No hemos hablado ${de(item.titulo)} antes. ¿Quieres que empecemos ahora?`;
      const resumen = (Number.isInteger(t.idx) && item.resumenes[t.idx]) || item.resumenes[0];
      const veces = t.veces > 1 ? ` Lo hemos tocado ${t.veces} veces.` : '';
      return `Sí me acuerdo. Sobre ${item.titulo}, la última vez (${cuando(t.ultima, ahora)}) te sugerí ${resumen}.${veces} ¿Te funcionó, o probamos algo nuevo?`;
    }
    const recientes = entradas.sort((a, b) => toMs(b[1].ultima) - toMs(a[1].ultima)).slice(0, 4)
      .map(([id, t]) => `${de(this.item(id).titulo)} (${cuando(t.ultima, ahora)})`);
    return `Esto es lo que recuerdo de nuestras conversaciones: hablamos ${unir(recientes)}. ¿Quieres retomar alguno?`;
  }

  queFunciona(memoria, nombre) {
    const utiles = (memoria && memoria.utiles) || {};
    const lista = [];
    for (const [id, u] of Object.entries(utiles)) {
      const item = this.item(id);
      if (!item) continue;
      for (const i of (u.r || [])) if (item.resumenes[i]) lista.push(`${cap(item.resumenes[i])} (${item.titulo})`);
      for (const i of (u.s || [])) if (item.seguimiento[i]) lista.push(`${versionCorta(item.seguimiento[i]).split('\n')[0]} (${item.titulo})`);
    }
    const prefs = Object.entries((memoria && memoria.estrategias) || {}).filter(([t, v]) => NOMBRE_TIPO[t] && v > 0)
      .sort((x, y) => y[1] - x[1]).slice(0, 2).map(([t]) => NOMBRE_TIPO[t]);
    const perfilTxt = prefs.length ? `\n\nPor lo que me has dicho, lo que mejor te funciona son las estrategias de ${unir(prefs)}.` : '';
    if (!lista.length) {
      return `Todavía no tengo anotado algo que te haya funcionado${conNombre(nombre)}. Cuando una idea te sirva, dime «me sirvió» (o usa el botón) y la guardo.` + perfilTxt;
    }
    return 'Esto es lo que me has dicho que te funciona:\n• ' + lista.slice(-6).join('\n• ') + perfilTxt + '\n\n¿Quieres usar alguno ahora, o que te arme un plan con esto?';
  }

  procesar(pregunta, aprendizaje = null, ctx = {}) {
    return this.responder(pregunta, this.analizar(pregunta, ctx), aprendizaje, ctx);
  }

  /** Por qué respondió así (para depurar, para el panel y para documentar el sistema). */
  explicar(analisis, r) {
    const partes = [`intención: ${analisis.tipo}`];
    if (r.item_id) partes.push(`tema: ${r.item_id}`);
    if (analisis.candidatos && analisis.candidatos.length) partes.push(`candidatos: ${analisis.candidatos.join(', ')}`);
    if (analisis.causa) partes.push(`causa detectada: «${analisis.causa.frase}» (efecto: ${analisis.causa.efecto})`);
    if (analisis.pregunta) partes.push(`tipo de pregunta: ${analisis.pregunta}`);
    if (analisis.tiempo && analisis.tiempo !== 'presente') partes.push(`tiempo: ${analisis.tiempo}`);
    if (analisis.intensidad !== 'baja') partes.push(`intensidad: ${analisis.intensidad}`);
    if (analisis.emocion) partes.push(`emoción: ${analisis.emocion}`);
    if (analisis.lugar) partes.push(`lugar: ${analisis.lugar.id}`);
    const frags = analisis.q ? this.fragmentosReflejo(analisis.q, analisis.lugar) : [];
    if (frags.length) partes.push(`entendí: ${frags.join('; ')}`);
    const tipo = this.tipoDe(r.item_id, r.respuesta_idx, r.seguimiento_idx);
    if (tipo) partes.push(`estrategia: ${tipo}` + (Number.isInteger(r.respuesta_idx) ? ` (respuesta ${r.respuesta_idx})` : '') + (Number.isInteger(r.seguimiento_idx) ? ` (consejo ${r.seguimiento_idx})` : ''));
    if (r.pide_escala) partes.push(`pide escala: ${r.pide_escala}`);
    return partes;
  }
}
