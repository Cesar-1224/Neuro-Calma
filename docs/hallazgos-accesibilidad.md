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

