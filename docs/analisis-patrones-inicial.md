# Análisis de patrones — vista inicial con datos de prueba

Corte: 2026-11-24 · 8 semanas · Generado con `npm run patrones:prueba` (scripts/vista-inicial.mjs)

Los datos son de **personas ficticias** y están identificados: cada registro lleva `prueba: "PRUEBA-X"` y un id `PRUEBA-X-001…`.
Se generan con semilla fija (`public/js/datos-prueba.js`), nunca se guardan en Firestore y en la app solo aparecen al elegir el conjunto en «Mis patrones», con un aviso amarillo.
Cada conjunto lleva un patrón metido a propósito; la tabla de validación muestra si el análisis lo encuentra.

## Resultado

El análisis encontró **12 de 12** patrones esperados.

| Conjunto | Registros | Ids | Patrones encontrados |
|---|---|---|---|
| PRUEBA-A | 48 | PRUEBA-A-001 … PRUEBA-A-048 | 4/4 |
| PRUEBA-B | 48 | PRUEBA-B-001 … PRUEBA-B-048 | 4/4 |
| PRUEBA-C | 48 | PRUEBA-C-001 … PRUEBA-C-048 | 4/4 |

## Prueba A · estudiante con sensibilidad auditiva

Universidad. El ruido y la gente en la escuela por la tarde son lo más difícil; el transporte de la mañana también pesa.

Registros: 48 · intensidad promedio 6.5 · baja promedio con estrategia 2.7 puntos

**Hallazgos de la vista inicial**

- Horario con más situaciones: tarde (12–19 h) — 23 de 48 (48 %), intensidad 7.7.
- Lugar con más situaciones: escuela — 23 de 48 (48 %), intensidad 7.7.
- Estímulo más frecuente: ruido — en 33 de 48 registros, intensidad 7.2.
- Situación que más se repite: ruido en la escuela, en la tarde (23 veces, intensidad 7.7).
- Lo más intenso pasa en: evento o fiesta (8.3 contra 6.5 en general).

**Resumen que ve la persona**

> El detonante más frecuente es ruido (33 de 48 registros, intensidad promedio 7.2), seguido de mucha gente (20). Donde más pasa es en la escuela (23 veces). El horario con más registros es la tarde. Las situaciones más intensas suelen ser en eventos o fiestas (8.3 contra 6.5 en general). La situación que más se repite: ruido en la escuela. Lo que más te ha bajado la intensidad es ajuste sensorial (en promedio 4.1 puntos, 100% de las veces bajó 2 o más). Buena señal: en las últimas semanas la intensidad promedio bajó 1.5 puntos.

**Horario × lugar** (veces · intensidad promedio)

| Horario / Lugar | Casa | Escuela | Transporte | Evento o fiesta |
|---|---|---|---|---|
| Mañana | · | · | 8 · 4.9 | · |
| Tarde | · | 23 · 7.7 | · | · |
| Noche | 13 · 4.7 | · | · | 4 · 8.3 |

**Horario × estímulo**

| Horario / Estímulo | Ruido | Luz o brillo | Mucha gente | Olores | Exigencia o presión | Hambre, sueño o cansancio |
|---|---|---|---|---|---|---|
| Mañana | · | · | 8 · 4.9 | 5 · 4.4 | · | · |
| Tarde | 23 · 7.7 | · | 8 · 8.1 | · | 6 · 7.5 | · |
| Noche | 10 · 6 | 4 · 8.3 | 4 · 8.3 | · | · | 7 · 4.9 |

**Lugar × estímulo**

| Lugar / Estímulo | Ruido | Luz o brillo | Mucha gente | Olores | Exigencia o presión | Hambre, sueño o cansancio |
|---|---|---|---|---|---|---|
| Casa | 6 · 4.5 | · | · | · | · | 7 · 4.9 |
| Escuela | 23 · 7.7 | · | 8 · 8.1 | · | 6 · 7.5 | · |
| Transporte | · | · | 8 · 4.9 | 5 · 4.4 | · | · |
| Evento o fiesta | 4 · 8.3 | 4 · 8.3 | 4 · 8.3 | · | · | · |

**Validación del patrón esperado**

| Criterio | Esperado | Obtenido | Resultado |
|---|---|---|---|
| Horario con más situaciones | Tarde (12–19 h) | Tarde (12–19 h) | ✔ |
| Lugar con más situaciones | Escuela | Escuela | ✔ |
| Estímulo más frecuente | Ruido | Ruido | ✔ |
| Estrategia que más baja la intensidad | Ajuste sensorial | Ajuste sensorial | ✔ |

## Prueba B · trabajadora de oficina con sensibilidad a la luz

Oficina con lámparas fluorescentes y muchas pantallas por la mañana; exigencia por la tarde; vecinos ruidosos en la noche.

Registros: 48 · intensidad promedio 5.9 · baja promedio con estrategia 2.3 puntos

**Hallazgos de la vista inicial**

- Horario con más situaciones: mañana (6–12 h) — 22 de 48 (46 %), intensidad 6.4.
- Lugar con más situaciones: trabajo — 36 de 48 (75 %), intensidad 6.3.
- Estímulo más frecuente: luz o brillo — en 26 de 48 registros, intensidad 6.2.
- Situación que más se repite: luz o brillo en el trabajo, en la mañana (22 veces, intensidad 6.4).

**Resumen que ve la persona**

> El detonante más frecuente es luz o brillo (26 de 48 registros, intensidad promedio 6.2), seguido de exigencia o presión (14). Donde más pasa es en el trabajo (36 veces). El horario con más registros es la mañana. La situación que más se repite: luz o brillo en el trabajo. Lo que más te ha bajado la intensidad es descanso (en promedio 3.7 puntos, 100% de las veces bajó 2 o más).

**Horario × lugar** (veces · intensidad promedio)

| Horario / Lugar | Casa | Trabajo | Tienda o plaza |
|---|---|---|---|
| Mañana | · | 22 · 6.4 | · |
| Tarde | · | 14 · 6.2 | 2 · 4 |
| Noche | 8 · 4.6 | · | 2 · 6 |

**Horario × estímulo**

| Horario / Estímulo | Ruido | Luz o brillo | Mucha gente | Interacción social | Exigencia o presión | Pantallas |
|---|---|---|---|---|---|---|
| Mañana | 4 · 6.3 | 22 · 6.4 | · | · | · | 8 · 6.5 |
| Tarde | · | 2 · 4 | 2 · 4 | 9 · 6.3 | 14 · 6.2 | · |
| Noche | 8 · 4.6 | 2 · 6 | 2 · 6 | · | · | · |

**Lugar × estímulo**

| Lugar / Estímulo | Ruido | Luz o brillo | Mucha gente | Interacción social | Exigencia o presión | Pantallas |
|---|---|---|---|---|---|---|
| Casa | 8 · 4.6 | · | · | · | · | · |
| Trabajo | 4 · 6.3 | 22 · 6.4 | · | 9 · 6.3 | 14 · 6.2 | 8 · 6.5 |
| Tienda o plaza | · | 4 · 5 | 4 · 5 | · | · | · |

**Validación del patrón esperado**

| Criterio | Esperado | Obtenido | Resultado |
|---|---|---|---|
| Horario con más situaciones | Mañana (6–12 h) | Mañana (6–12 h) | ✔ |
| Lugar con más situaciones | Trabajo | Trabajo | ✔ |
| Estímulo más frecuente | Luz o brillo | Luz o brillo | ✔ |
| Estrategia que más baja la intensidad | Descanso | Descanso | ✔ |

## Prueba C · persona que se satura en multitudes y transporte

Trayectos largos en transporte lleno por la mañana, plazas y eventos con mucha gente; olores fuertes.

Registros: 48 · intensidad promedio 6.5 · baja promedio con estrategia 2.8 puntos

**Hallazgos de la vista inicial**

- Horario con más situaciones: mañana (6–12 h) — 28 de 48 (58 %), intensidad 6.9.
- Lugar con más situaciones: transporte — 26 de 48 (54 %), intensidad 7.1.
- Estímulo más frecuente: mucha gente — en 36 de 48 registros, intensidad 6.9.
- Situación que más se repite: mucha gente en el transporte, en la mañana (26 veces, intensidad 7.1).
- Lo más intenso pasa en: noche (19–24 h) (8 contra 6.5 en general).

**Resumen que ve la persona**

> El detonante más frecuente es mucha gente (36 de 48 registros, intensidad promedio 6.9), seguido de olores (18). Donde más pasa es en el transporte (26 veces). El horario con más registros es la mañana. Las situaciones más intensas suelen ser en la noche (8 contra 6.5 en general). La situación que más se repite: mucha gente en el transporte. Lo que más te ha bajado la intensidad es anclaje al presente (en promedio 4.1 puntos, 100% de las veces bajó 2 o más). Buena señal: en las últimas semanas la intensidad promedio bajó 1.5 puntos.

**Horario × lugar** (veces · intensidad promedio)

| Horario / Lugar | Trabajo | Transporte | Tienda o plaza | Evento o fiesta |
|---|---|---|---|---|
| Mañana | 2 · 4.5 | 26 · 7.1 | · | · |
| Tarde | 4 · 4.3 | · | 11 · 5.5 | · |
| Noche | · | · | · | 5 · 8 |

**Horario × estímulo**

| Horario / Estímulo | Ruido | Luz o brillo | Mucha gente | Olores | Contacto físico | Cambio de planes | Interacción social |
|---|---|---|---|---|---|---|---|
| Mañana | · | · | 26 · 7.1 | 12 · 6.6 | 6 · 7.8 | · | 2 · 4.5 |
| Tarde | 5 · 4.8 | · | 5 · 4.8 | 6 · 6 | · | 1 · 4 | 3 · 4.3 |
| Noche | 5 · 8 | 5 · 8 | 5 · 8 | · | · | · | · |

**Lugar × estímulo**

| Lugar / Estímulo | Ruido | Luz o brillo | Mucha gente | Olores | Contacto físico | Cambio de planes | Interacción social |
|---|---|---|---|---|---|---|---|
| Trabajo | · | · | · | · | · | 1 · 4 | 5 · 4.4 |
| Transporte | · | · | 26 · 7.1 | 12 · 6.6 | 6 · 7.8 | · | · |
| Tienda o plaza | 5 · 4.8 | · | 5 · 4.8 | 6 · 6 | · | · | · |
| Evento o fiesta | 5 · 8 | 5 · 8 | 5 · 8 | · | · | · | · |

**Validación del patrón esperado**

| Criterio | Esperado | Obtenido | Resultado |
|---|---|---|---|
| Horario con más situaciones | Mañana (6–12 h) | Mañana (6–12 h) | ✔ |
| Lugar con más situaciones | Transporte | Transporte | ✔ |
| Estímulo más frecuente | Mucha gente | Mucha gente | ✔ |
| Estrategia que más baja la intensidad | Anclaje al presente | Anclaje al presente | ✔ |

