// Pruebas de la validación de formularios.   Ejecutar:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validarNombre, validarEmail, validarPasswordNueva, validarPasswordActual, validarConfirmacion, sugerirCorreo, reglasPassword,
} from '../public/js/validacion.js';

test('nombre', () => {
  assert.equal(validarNombre('  Ana   López ').valor, 'Ana López');
  assert.equal(validarNombre('Ana').ok, true);
  assert.equal(validarNombre('Zoë').ok, true);
  assert.equal(validarNombre('').ok, false);
  assert.equal(validarNombre('A').ok, false);
  assert.equal(validarNombre('1234').ok, false);
  assert.equal(validarNombre('<script>').ok, false);
  assert.equal(validarNombre('a'.repeat(81)).ok, false);
});

test('correo', () => {
  assert.equal(validarEmail(' Ana@Correo.MX ').valor, 'ana@correo.mx');
  for (const ok of ['a@b.mx', 'nombre.apellido+tag@dominio.com.mx', 'x_y@sub.dominio.org']) assert.equal(validarEmail(ok).ok, true, ok);
  for (const malo of ['', 'ana', 'ana@', '@correo.com', 'ana@correo', 'ana @correo.com', 'ana@correo..com', 'ana@@correo.com'])
    assert.equal(validarEmail(malo).ok, false, malo);
});

test('sugerencias de dominio', () => {
  assert.equal(sugerirCorreo('ana@gmial.com'), 'ana@gmail.com');
  assert.equal(sugerirCorreo('ana@hotmal.com'), 'ana@hotmail.com');
  assert.equal(sugerirCorreo('ana@outlok.com'), 'ana@outlook.com');
  assert.equal(sugerirCorreo('ana@gmail.com'), null);
  assert.equal(sugerirCorreo('ana@miempresa.com'), null);
  assert.equal(validarEmail('ana@gmail.con').sugerencia, 'ana@gmail.com');
});

test('contraseña nueva', () => {
  assert.equal(validarPasswordNueva('calma2026', 'ana@correo.mx').ok, true);
  assert.equal(validarPasswordNueva('corta1', '').ok, false);
  assert.equal(validarPasswordNueva('solamenteletras', '').ok, false);
  assert.equal(validarPasswordNueva('1234567890', '').ok, false);
  assert.equal(validarPasswordNueva('anaperez2026', 'anaperez@correo.mx').ok, false);
  assert.equal(validarPasswordNueva(' calma2026', '').ok, false);
  assert.equal(validarPasswordNueva('a1' + 'x'.repeat(127), '').ok, false);
  assert.deepEqual(reglasPassword('abc', '').map(r => r.ok), [false, true, false, true]);
});

test('contraseña actual y confirmación', () => {
  assert.equal(validarPasswordActual('').ok, false);
  assert.equal(validarPasswordActual('cualquiera').ok, true);
  assert.equal(validarConfirmacion('calma2026', 'calma2026').ok, true);
  assert.equal(validarConfirmacion('calma2026', 'calma2027').ok, false);
  assert.equal(validarConfirmacion('calma2026', '').ok, false);
});
