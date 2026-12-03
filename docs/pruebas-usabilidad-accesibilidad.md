# Pruebas de usabilidad y accesibilidad — NeuroCalma beta 5.6

Fecha: 2026-11-25 · Generado con `npm run probar:accesibilidad` (scripts/probar-accesibilidad.mjs) · Chromium sin internet, con sesión y datos de prueba (PRUEBA-A).
Referencia: WCAG 2.2 nivel AA. Las pruebas automáticas no sustituyen a las sesiones con usuarios (sección «Comentarios registrados»).

## Resultado

**69 pasan · 0 avisos · 0 fallas** de 69 verificaciones.

| Área | Pasan | Avisos | Fallas |
|---|---|---|---|
| Teclado | 15 | 0 | 0 |
| Legibilidad | 20 | 0 | 0 |
| Móvil | 24 | 0 | 0 |
| Preferencias visuales | 10 | 0 | 0 |

## Teclado

| Caso | Pantalla | Verificación | Resultado | Detalle |
|---|---|---|---|---|
| T1 | chat | Todos los controles visibles se alcanzan con Tab | ✔ Pasa | 18 controles en orden de tabulación |
| T2 | chat | El foco siempre se ve (2.4.7) | ✔ Pasa | indicador visible en todos |
| T3 | chat | Sin trampas de teclado (2.1.2) | ✔ Pasa | el foco recorre la página y sale |
| T1 | mi-espacio | Todos los controles visibles se alcanzan con Tab | ✔ Pasa | 25 controles en orden de tabulación |
| T2 | mi-espacio | El foco siempre se ve (2.4.7) | ✔ Pasa | indicador visible en todos |
| T3 | mi-espacio | Sin trampas de teclado (2.1.2) | ✔ Pasa | el foco recorre la página y sale |
| T1 | calma | Todos los controles visibles se alcanzan con Tab | ✔ Pasa | 14 controles en orden de tabulación |
| T2 | calma | El foco siempre se ve (2.4.7) | ✔ Pasa | indicador visible en todos |
| T3 | calma | Sin trampas de teclado (2.1.2) | ✔ Pasa | el foco recorre la página y sale |
| T4 | chat | Escribir y enviar un mensaje solo con teclado (Enter) | ✔ Pasa | la respuesta aparece y el foco vuelve al cuadro de texto |
| T5 | chat | Selector Normal/Mejorada con flechas | ✔ Pasa | modo después de → : mejorada |
| T6 | chat | Comentarios: abre con Enter, el foco entra al formulario, Escape cierra y regresa el foco | ✔ Pasa | abre con foco: true; cierra y regresa: true |
| T7 | mi-espacio | Pestañas de Mi espacio con flechas (patrón ARIA tabs) | ✔ Pasa | pestaña activa: tabHistorial |
| T8 | mi-espacio | Vista inicial de patrones: cambiar de cruce con flechas | ✔ Pasa | cruce activo: horario_estimulo |
| T9 | calma | Calma rápida: saltar y empezar una técnica con Enter | ✔ Pasa | la técnica empieza sin mouse |

## Legibilidad

| Caso | Pantalla | Verificación | Resultado | Detalle |
|---|---|---|---|---|
| L1 | chat | Contraste del texto ≥ 4.5:1 (3:1 en texto grande) — tema claro | ✔ Pasa | 38 textos revisados |
| L2 | chat | Ningún texto menor a 12 px | ✔ Pasa | mínimo 12px |
| L3 | chat | Interlineado ≥ 1.4 en párrafos | ✔ Pasa | cumple |
| L4 | chat | Idioma de la página declarado (3.1.1) | ✔ Pasa | lang="es" |
| L5 | chat | Controles e imágenes con nombre o texto alternativo (1.1.1, 4.1.2) | ✔ Pasa | todos tienen nombre |
| L1 | mi-espacio | Contraste del texto ≥ 4.5:1 (3:1 en texto grande) — tema claro | ✔ Pasa | 156 textos revisados |
| L2 | mi-espacio | Ningún texto menor a 12 px | ✔ Pasa | mínimo 12px |
| L3 | mi-espacio | Interlineado ≥ 1.4 en párrafos | ✔ Pasa | cumple |
| L4 | mi-espacio | Idioma de la página declarado (3.1.1) | ✔ Pasa | lang="es" |
| L5 | mi-espacio | Controles e imágenes con nombre o texto alternativo (1.1.1, 4.1.2) | ✔ Pasa | todos tienen nombre |
| L1 | calma | Contraste del texto ≥ 4.5:1 (3:1 en texto grande) — tema claro | ✔ Pasa | 9 textos revisados |
| L2 | calma | Ningún texto menor a 12 px | ✔ Pasa | mínimo 13.6px |
| L3 | calma | Interlineado ≥ 1.4 en párrafos | ✔ Pasa | cumple |
| L4 | calma | Idioma de la página declarado (3.1.1) | ✔ Pasa | lang="es" |
| L5 | calma | Controles e imágenes con nombre o texto alternativo (1.1.1, 4.1.2) | ✔ Pasa | todos tienen nombre |
| L1 | privacidad | Contraste del texto ≥ 4.5:1 (3:1 en texto grande) — tema claro | ✔ Pasa | 71 textos revisados |
| L2 | privacidad | Ningún texto menor a 12 px | ✔ Pasa | mínimo 14.4px |
| L3 | privacidad | Interlineado ≥ 1.4 en párrafos | ✔ Pasa | cumple |
| L4 | privacidad | Idioma de la página declarado (3.1.1) | ✔ Pasa | lang="es" |
| L5 | privacidad | Controles e imágenes con nombre o texto alternativo (1.1.1, 4.1.2) | ✔ Pasa | todos tienen nombre |

## Móvil

| Caso | Pantalla | Verificación | Resultado | Detalle |
|---|---|---|---|---|
| M1 | chat | Sin desplazamiento horizontal a 320 px (1.4.10) | ✔ Pasa | cabe en la pantalla |
| M1 | chat | Sin desplazamiento horizontal a 390 px (1.4.10) | ✔ Pasa | cabe en la pantalla |
| M2 | chat | Objetivos táctiles de al menos 24×24 px (2.5.8) | ✔ Pasa | ok; 5 entre 24 y 44 px (recomendado 44) |
| M3 | chat | Se permite hacer zoom (sin user-scalable=no) | ✔ Pasa | viewport: width=device-width, initial-scale=1.0, viewport-fit=cover |
| M4 | chat | Campos de texto de 16 px o más (el iPhone no hace zoom solo) | ✔ Pasa | cumple |
| M5 | chat | Celular en horizontal (740×360) sin desbordes (1.3.4) | ✔ Pasa | cabe |
| M1 | mi-espacio | Sin desplazamiento horizontal a 320 px (1.4.10) | ✔ Pasa | cabe en la pantalla |
| M1 | mi-espacio | Sin desplazamiento horizontal a 390 px (1.4.10) | ✔ Pasa | cabe en la pantalla |
| M2 | mi-espacio | Objetivos táctiles de al menos 24×24 px (2.5.8) | ✔ Pasa | ok; 34 entre 24 y 44 px (recomendado 44) |
| M3 | mi-espacio | Se permite hacer zoom (sin user-scalable=no) | ✔ Pasa | viewport: width=device-width, initial-scale=1, viewport-fit=cover |
| M4 | mi-espacio | Campos de texto de 16 px o más (el iPhone no hace zoom solo) | ✔ Pasa | cumple |
| M5 | mi-espacio | Celular en horizontal (740×360) sin desbordes (1.3.4) | ✔ Pasa | cabe |
| M1 | calma | Sin desplazamiento horizontal a 320 px (1.4.10) | ✔ Pasa | cabe en la pantalla |
| M1 | calma | Sin desplazamiento horizontal a 390 px (1.4.10) | ✔ Pasa | cabe en la pantalla |
| M2 | calma | Objetivos táctiles de al menos 24×24 px (2.5.8) | ✔ Pasa | ok; 1 entre 24 y 44 px (recomendado 44) |
| M3 | calma | Se permite hacer zoom (sin user-scalable=no) | ✔ Pasa | viewport: width=device-width, initial-scale=1, viewport-fit=cover |
| M4 | calma | Campos de texto de 16 px o más (el iPhone no hace zoom solo) | ✔ Pasa | cumple |
| M5 | calma | Celular en horizontal (740×360) sin desbordes (1.3.4) | ✔ Pasa | cabe |
| M1 | privacidad | Sin desplazamiento horizontal a 320 px (1.4.10) | ✔ Pasa | cabe en la pantalla |
| M1 | privacidad | Sin desplazamiento horizontal a 390 px (1.4.10) | ✔ Pasa | cabe en la pantalla |
| M2 | privacidad | Objetivos táctiles de al menos 24×24 px (2.5.8) | ✔ Pasa | ok; 1 entre 24 y 44 px (recomendado 44) |
| M3 | privacidad | Se permite hacer zoom (sin user-scalable=no) | ✔ Pasa | viewport: width=device-width, initial-scale=1.0 |
| M4 | privacidad | Campos de texto de 16 px o más (el iPhone no hace zoom solo) | ✔ Pasa | cumple |
| M5 | privacidad | Celular en horizontal (740×360) sin desbordes (1.3.4) | ✔ Pasa | cabe |

## Preferencias visuales

| Caso | Pantalla | Verificación | Resultado | Detalle |
|---|---|---|---|---|
| P1 | chat | Tema oscuro: se aplica y conserva contraste ≥ 4.5:1 | ✔ Pasa | 35 textos revisados |
| P1 | mi-espacio | Tema oscuro: se aplica y conserva contraste ≥ 4.5:1 | ✔ Pasa | 156 textos revisados |
| P1 | calma | Tema oscuro: se aplica y conserva contraste ≥ 4.5:1 | ✔ Pasa | 9 textos revisados |
| P2 | chat | Baja estimulación: se activa, se recuerda y no hay animaciones | ✔ Pasa | data-baja=1, animaciones activas: 0 |
| P2 | mi-espacio | Baja estimulación: se activa, se recuerda y no hay animaciones | ✔ Pasa | data-baja=1, animaciones activas: 0 |
| P2 | calma | Baja estimulación: se activa, se recuerda y no hay animaciones | ✔ Pasa | data-baja=1, animaciones activas: 0 |
| P3 | chat | Respeta «reducir movimiento» del sistema (2.3.3) | ✔ Pasa | animaciones en curso: 0 |
| P3 | calma | Respeta «reducir movimiento» del sistema (2.3.3) | ✔ Pasa | animaciones en curso: 0 |
| P4 | chat | Texto «Muy grande» (20 px) en celular sin cortes ni desbordes (1.4.4) | ✔ Pasa | raíz 20px, ancho 390/390 |
| P5 | mi-espacio | Los comentarios registran pantalla, ancho y preferencias activas, sin datos personales | ✔ Pasa | área legibilidad, facilidad 4, mi-espacio 390px, tema oscuro, baja true; texto: «En tema oscuro el texto de ayuda se lee bien; mi correo es [correo]» |

## Evidencias

- `docs/evidencias/a11y-movil-chat.png`, `a11y-movil-mi-espacio.png`, `a11y-movil-calma.png` (390 px)
- `docs/evidencias/a11y-oscuro-mi-espacio.png` (tema oscuro, vista inicial con PRUEBA-A)
- `docs/evidencias/a11y-texto-grande-chat.png` (texto «Muy grande» en celular)

## Hallazgos de la primera corrida y correcciones (24/11/2026)

La primera corrida dio 62 de 69 verificaciones sin fallas. Se corrigió lo siguiente y la segunda corrida quedó en 69 de 69:

| Caso | Pantalla | Hallazgo | Corrección |
|---|---|---|---|
| L1 | Chat | El texto gris de ayuda de la barra lateral tenía contraste de 4.23:1 (mínimo 4.5:1) | `--muted` pasó de #65748a a #56657b (5.3:1 sobre el fondo de la barra) |
| L2 | Chat | Textos de 11.3 px (descripción de las opciones, fecha del historial, ayuda de Enter) | Mínimo de 0.75rem (12 px) |
| L2 | Mi espacio | La intensidad de las celdas de la vista inicial y los números de la gráfica de tendencia medían 11 px | 12 px en las celdas y 13 px en la gráfica |
| M2 | Mi espacio | La casilla «Baja estimulación» del encabezado medía 20 px de alto | Etiqueta de 32 px de alto y casilla de 20×20 |
| M2 | Privacidad y eliminar cuenta | El enlace «Volver» medía 20 px de alto | 8 px de relleno arriba y abajo (≥ 24 px) |
| M4 | Chat | El cuadro de mensaje (15.2 px) y el selector de tamaño (13.6 px) hacían que el iPhone acercara la pantalla al tocarlos | 16 px |
| T7 | Mi espacio | Las pestañas no respondían a las flechas | Patrón ARIA de pestañas: flechas, Inicio y Fin, foco itinerante y `role="tabpanel"` |
| T1 y T3 | Mi espacio | Falsa alarma de la prueba: confundía casillas o botones con el mismo texto | La prueba identifica cada elemento por separado |


## Sesiones con usuarios y comentarios registrados

Las pruebas automáticas revisan reglas técnicas. La usabilidad real se mide con personas. Así registramos sus comentarios:

1. **En la app.** El botón **«Comentarios de la beta»** está en la barra lateral del chat y en el encabezado de Mi espacio. Pide el área (teclado, legibilidad, celular, preferencias visuales, chat, Mi espacio, Calma rápida u otro), qué tan fácil fue (1 a 5) y el comentario.
   - Se guarda en Firestore (`comentarios_beta`) sin nombre ni correo, junto con la pantalla, el tipo de dispositivo, el ancho de pantalla y las preferencias activas (tema, tamaño de letra, baja estimulación, movimiento reducido y modo de respuesta).
   - Si alguien escribe un correo o un teléfono, se reemplaza por «[correo]» o «[número]».
2. **En el panel.** `panel.html` → pestaña **«Comentarios beta»**: resumen por área con la facilidad promedio, filtro y **Descargar CSV** (listo para Excel).
3. **En este documento.** Al terminar cada ronda, pasa a la tabla de abajo los comentarios importantes y la acción que se tomó.

### Protocolo de cada sesión (15 a 20 minutos por persona)

| # | Tarea para la persona | Qué observa el equipo | Área |
|---|---|---|---|
| 1 | Entrar y escribir en el chat qué le molestó hoy, **solo con teclado** | ¿Encuentra el cuadro de texto? ¿Ve dónde está el foco? | Teclado |
| 2 | Cambiar la respuesta a «Mejorada» y volver a «Normal» | ¿Entiende la diferencia? ¿Encuentra el selector? | Preferencias / Chat |
| 3 | Activar el modo oscuro, la baja estimulación y el texto «Muy grande» | ¿Sigue leyendo cómodo? ¿Se corta algo? | Preferencias visuales / Legibilidad |
| 4 | En el celular: registrar una situación (lugar, detonantes, intensidad) | ¿Los botones se tocan fácil? ¿Se entiende cada paso? | Móvil |
| 5 | En «Mis patrones», elegir «Prueba A» y decir qué situación se repite más | ¿Lee bien la tabla horario × lugar? ¿Ve el aviso de datos de prueba? | Legibilidad / Mi espacio |
| 6 | Buscar en «Estrategias» algo para el ruido | ¿Encuentra una estrategia útil en menos de un minuto? | Mi espacio |
| 7 | Abrir Calma rápida y hacer la respiración de 1 minuto | ¿Se siente calmada la pantalla? ¿Sabe cómo terminar? | Calma |
| 8 | Dejar un comentario con «Comentarios de la beta» | ¿Lo encuentra solo? | Todas |

Al final se pregunta: «Del 1 al 5, ¿qué tan fácil fue usar NeuroCalma?» y «¿Qué cambiarías primero?».

### Registro de comentarios (llenar por ronda)

| Fecha | Persona (código) | Dispositivo y preferencias | Tarea | Comentario u observación | Severidad (alta/media/baja) | Acción tomada |
|---|---|---|---|---|---|---|
| | P01 | | | | | |
| | P02 | | | | | |
| | P03 | | | | | |

*Usa códigos (P01, P02…), nunca nombres. Severidad alta = impide terminar la tarea; media = la termina con esfuerzo; baja = detalle.*

