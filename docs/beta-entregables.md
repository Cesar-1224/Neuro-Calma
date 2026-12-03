# NeuroCalma — Beta multiplataforma 5.6: entregables y evidencias

Equipo: Luz Maria Bautista Trejo, Cesar Michael Pérez Garcia, Francisco Javier Villegas Suarez · Inteligencia Artificial (ITT · ISC · SC8A), Prof. Arnulfo Alanis Garza · 24/11/2026

## 1. Beta multiplataforma

Una sola base de código (HTML, CSS y JavaScript) se publica como web (Firebase Hosting y PWA instalable) y como app de Android e iOS con Capacitor 8. Los datos se sincronizan entre dispositivos con Firebase Authentication y Firestore.

| Módulo | Dónde está | Web | Android | iOS | Evidencia |
|---|---|---|---|---|---|
| **Perfil sensorial** | Mi espacio → «Perfil sensorial» (`mi-espacio.html`, `js/mi-espacio.js`) | ✔ | ✔ | ✔* | 8 sentidos (0–4), qué calma, qué evitar, notas y baja estimulación; reglas de Firestore validadas |
| **Registro de situaciones y detonantes** | Mi espacio → «Registrar» y «Mis registros»; también desde el chat («anota que…») y desde Calma rápida | ✔ | ✔ | ✔* | Fecha, lugar, 14 detonantes (13 + «otro»), intensidad antes y después, estrategia, notas; exportar a CSV |
| **Biblioteca de estrategias** | Mi espacio → «Estrategias» | ✔ | ✔ | ✔* | 955 estrategias en 58 temas y 13 tipos, revisadas con 10 criterios (`docs/revision-biblioteca.md`) |
| **IA de recomendaciones personalizadas** | «Recomendado para ti», «Generar un plan» y el chat | ✔ | ✔ | ✔* | Motor local (perfil, registros, aprendizaje bayesiano y memoria) y respuesta mejorada opcional con IA generativa (`docs/decision-ia-generativa.md`) |
| **Dashboard con análisis de patrones** | Mi espacio → «Mis patrones» | ✔ | ✔ | ✔* | Indicadores, vista inicial horario × lugar × estímulo, detonantes, lugares, horarios, estrategias que funcionan y tendencia de 8 semanas |

\* iOS: el proyecto se genera con `npm run ios` o en la nube con `codemagic.yaml`; falta la cuenta de Apple Developer para instalarlo en un iPhone.

## 2. Actividades del avance

| Actividad | Entregable esperado | Qué se hizo | Evidencia |
|---|---|---|---|
| **Consolidar estrategias y asistencia** | Biblioteca revisada y decisión documentada sobre integración de IA generativa | Revisión automática y humana de las 955 estrategias con 10 criterios: seguridad clínica, marcas, lenguaje sin culpa, cobertura, calma inmediata, ruta profesional, conexión con detonantes, repetidos, legibilidad Fernández-Huerta y longitud. Resultado: 10 de 10, con 5 coincidencias revisadas a mano. Se agregaron 62 respuestas y 56 consejos. La app muestra el sello de revisión en «Estrategias». Decisión: modelo híbrido, motor local por defecto y respuesta mejorada opcional con OpenAI y respaldos | `docs/revision-biblioteca.md` · `npm run revisar:biblioteca` · `tests/biblioteca.test.mjs` · `docs/decision-ia-generativa.md` |
| **Iniciar el análisis de patrones** | Vista inicial por horario, lugar y estímulo, usando datos de prueba identificados | Nueva sección «Vista inicial: horario, lugar y estímulo» con 3 tablas de cruce (horario × lugar, horario × estímulo, lugar × estímulo), situaciones típicas y hallazgos en frases. Tres conjuntos de prueba identificados (PRUEBA-A, B y C; 48 registros cada uno; ids `PRUEBA-X-001…`; semilla fija; nunca se guardan). Aviso amarillo en la app. El análisis encontró 12 de 12 patrones esperados | `docs/analisis-patrones-inicial.md` · `npm run patrones:prueba` · `tests/patrones.test.mjs` · `public/js/datos-prueba.js` |
| **Probar usabilidad y accesibilidad** | Casos de teclado, legibilidad, móvil y preferencias visuales; comentarios registrados | 69 verificaciones automáticas en Chromium con WCAG 2.2 AA (teclado 15, legibilidad 20, móvil 24, preferencias visuales 10). La primera corrida dio 62 de 69; se corrigieron contraste, tamaños, objetivos táctiles y pestañas, y la segunda dio 69 de 69. Formulario «Comentarios de la beta» que guarda área, facilidad (1–5), comentario y contexto (pantalla, dispositivo y preferencias activas, sin datos personales), con un panel para revisar y exportar a CSV. Protocolo de sesiones con 8 tareas y tabla de registro | `docs/pruebas-usabilidad-accesibilidad.md` · `npm run probar:accesibilidad` · `docs/evidencias/a11y-*.png` · `panel.html` → «Comentarios beta» |

## 3. Cómo reproducir todo

```
npm test                       # 159 pruebas automáticas (motor, memoria, API, biblioteca, patrones, comentarios…)
npm run revisar:biblioteca     # revisión de la biblioteca → docs/revision-biblioteca.md
npm run patrones:prueba        # vista inicial con datos de prueba → docs/analisis-patrones-inicial.md
npx playwright install chromium
npm run probar:accesibilidad   # 69 verificaciones → docs/pruebas-usabilidad-accesibilidad.md
npm run test:reglas            # reglas de Firestore en el emulador (incluye comentarios_beta)
```

## 4. Siguiente paso

Hacer las sesiones con usuarios reales siguiendo el protocolo de `docs/pruebas-usabilidad-accesibilidad.md`, pasar sus comentarios a la tabla de registro y comparar si la respuesta normal o la mejorada recibe mejores valoraciones.
