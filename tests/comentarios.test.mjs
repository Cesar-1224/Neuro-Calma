// Comentarios de la beta: validación y anonimización (sin navegador).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { armarComentario, AREAS, FACILIDAD } from '../public/js/comentarios.js';

const ctx = { pagina: 'chat', plataforma: 'web', ancho: 390, prefs: { tema: 'claro', letra: 16, baja: false, movimiento: false, modo: 'normal' } };
test('comentario: quita correos y teléfonos, valida área y facilidad', () => {
  const c = armarComentario({ area: 'teclado', facilidad: '4', texto: '  No veo el foco.  Escríbeme a ana@correo.mx o al 664 123 4567 ' }, ctx);
  assert.equal(c.area, 'teclado'); assert.equal(c.facilidad, 4);
  assert.equal(c.texto, 'No veo el foco. Escríbeme a [correo] o al [número]');
  assert.equal(c.ancho, 390); assert.equal(c.prefs.tema, 'claro');
  assert.equal(armarComentario({ area: 'inventada', facilidad: 9, texto: 'algo raro pasó' }, ctx).area, 'otro');
  assert.equal(armarComentario({ area: 'movil', facilidad: 9, texto: 'algo raro pasó' }, ctx).facilidad, null);
  assert.equal(armarComentario({ area: 'movil', texto: 'x'.repeat(5000) }, ctx).texto.length, 1000);
  assert.throws(() => armarComentario({ area: 'movil', texto: ' ' }, ctx), /Escribe/);
});
test('comentario: áreas cubren teclado, legibilidad, móvil y preferencias visuales', () => {
  for (const a of ['teclado', 'legibilidad', 'movil', 'preferencias']) assert.ok(AREAS.some(([id]) => id === a));
  assert.equal(FACILIDAD.length, 5);
});
