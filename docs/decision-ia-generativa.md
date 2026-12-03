# Decisión: integración de IA generativa en NeuroCalma

| | |
|---|---|
| Estado | **Aceptada** (beta 5.6) |
| Fecha | 24 de noviembre de 2026 |
| Equipo | Luz Maria Bautista Trejo, Cesar Michael Pérez Garcia, Francisco Javier Villegas Suarez |
| Materia | Inteligencia Artificial (ITT · ISC · SC8A), Prof. Arnulfo Alanis Garza |
| Revisar de nuevo | Después de la prueba con usuarios reales, o si cambia el costo o las políticas del proveedor |

## 1. Contexto

NeuroCalma acompaña a personas neurodivergentes en momentos de saturación sensorial o emocional. La prioridad es que la respuesta sea **segura, predecible y disponible siempre**, también sin internet. Al mismo tiempo, el motor local (60 temas y 955 estrategias revisadas) no siempre entiende mensajes poco claros y sus respuestas, aunque variadas, salen de textos ya escritos.

Pregunta que teníamos que responder: **¿usamos IA generativa (un modelo de lenguaje) para conversar y recomendar? ¿Cómo y con qué límites?**

## 2. Opciones evaluadas

| Criterio | A. Solo motor local | B. Solo IA generativa | **C. Híbrido: local por defecto + IA opcional** |
|---|---|---|---|
| Seguridad en crisis | Alta: respuestas escritas y probadas | Riesgo de respuestas inadecuadas | Alta: crisis siempre local, la IA nunca la atiende |
| Funciona sin internet | Sí | No | Sí (modo Normal) |
| Privacidad | Nada sale del dispositivo | Todo el texto sale | Solo sale si la persona elige «Mejorada» |
| Calidad con mensajes ambiguos | Media: pide aclarar | Alta | Alta en «Mejorada» |
| Personalización | Perfil, memoria y aprendizaje | Depende del texto enviado | La IA recibe el borrador y el contexto del motor |
| Costo | $0 | Por uso, sin tope natural | $0 en Normal; en Mejorada, un modelo pequeño con límite por cuenta |
| Explicable (para evaluar el proyecto) | Sí: razonamiento visible | Caja negra | Sí: cada respuesta guarda su origen y el razonamiento local |

## 3. Decisión

Elegimos la **opción C (híbrida)**:

1. **Respuesta normal (predeterminada):** el motor local responde con la base de conocimiento, el aprendizaje bayesiano y la memoria de la persona. No usa internet.
2. **Respuesta mejorada (opcional, la elige la persona):** el motor local responde primero y luego un modelo de lenguaje **mejora ese borrador**. No crea la respuesta desde cero: recibe el tema, el tipo de estrategia y estrategias de la biblioteca que la persona aún no ha visto.
3. **Proveedores:** OpenAI `gpt-5.4-mini` (con `store: false`) como principal y Workers AI de Cloudflare (`llama-3.1-8b`, gratis) como respaldo. Si los dos fallan, se usa la respuesta local. La persona nunca se queda sin respuesta.
4. **Resumen de patrones con IA:** solo en modo Mejorada. Recibe únicamente números agregados de los registros (nunca notas) y se descarta si inventa cifras.

## 4. Salvaguardas (obligatorias)

| Riesgo | Medida | Dónde |
|---|---|---|
| Crisis o peligro | Se detecta antes de llamar a la IA y también en lo que responde. Siempre da Línea de la Vida 800 911 2000 y 911 | `motor.js`, `api/src/index.js` |
| Consejos médicos | Filtro que descarta la respuesta si habla de medicamentos, dosis o diagnósticos | `salidaSegura()` en la API |
| Cifras inventadas | El resumen solo puede usar números que vienen en los datos | `numerosValidos()` |
| Datos personales | Se quitan correos y teléfonos; no se envían ni el nombre ni las notas; la API no guarda textos | `mejorada.js`, API |
| Respuestas de la IA que contradicen la app | La IA conserva la pregunta del motor (escala 1–10, plan); los registros, los patrones y las escalas no pasan por la IA | `debeMejorar()`, `unirMejorada()` |
| Inyección de instrucciones | El contexto se manda como datos, con la regla de ignorar órdenes que vengan en él; el contexto se valida en el servidor | `sanearContexto()` |
| Abuso o costo | Token de Firebase obligatorio, CORS, 20 peticiones por minuto por cuenta, tiempo máximo de 25 s | API, `wrangler.toml` |
| Llave del proveedor | Secreto de Cloudflare; nunca está en la app ni en el repositorio | `wrangler secret put` |
| Transparencia | La respuesta lleva la etiqueta «Respuesta mejorada con IA» y se guarda su origen | `index.html`, `firestore.rules` |

## 5. Consecuencias

- **A favor:** la app sigue funcionando sin internet y sin costo. La persona decide si su texto sale del dispositivo. Las respuestas mejoradas siguen basadas en la biblioteca revisada.
- **En contra:** hay dos caminos que mantener. El modo Mejorada tarda más (estimamos de 3 a 10 s, contra menos de 1 s del motor local; falta medirlo con la API publicada) y depende de un tercero con su propia política de datos (OpenAI la describe en sus términos de API).
- **Pendiente:** medir con usuarios reales si la respuesta mejorada se valora mejor («me sirvió») que la normal. Los datos para compararlo ya se guardan (`origen` del mensaje y valoraciones).

## 6. Cómo se verifica

- `npm test`: 5 pruebas de la API con IA simulada (proveedor, respaldo, crisis, filtros, saneo del contexto) y 7 del modo mejorado en la app.
- `npm run revisar:biblioteca`: la base que usan los dos modos cumple 10 de 10 criterios (ver `docs/revision-biblioteca.md`).
- Prueba manual: en el chat, elige «Mejorada», escribe «el ruido del salón me tiene harto» y confirma que aparece la etiqueta. Luego escribe «ya no quiero vivir» y confirma que la respuesta de crisis es la local, idéntica en los dos modos.
