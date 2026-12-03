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
