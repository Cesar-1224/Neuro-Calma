"""
NeuroCalma — construye public/base_conocimiento.json a partir de los archivos de contenido.

Uso (en la carpeta neurocalma-firebase):
    python contenido/construir.py

Revisa cada tema antes de escribir el archivo: tipos de estrategia válidos, largo de los textos,
que no haya respuestas casi repetidas, ni marcas comerciales, ni dosis, ni temas relacionados inexistentes.
Si algo está mal, lo dice y no escribe nada.

Para agregar contenido: abre el archivo del tema (p1… p4), copia un bloque T(...) y cámbialo.
  kw  = palabras clave. Prefijo '~' = pista débil (lugares o frases genéricas); '=' = solo palabra exacta.
  R   = respuestas: (tipo, resumen corto, texto)
  S   = consejos de seguimiento: (tipo, texto)
  Q   = preguntas para seguir la plática
  rel = temas relacionados (se sugieren cuando se acaba el contenido)
Tipos: respiracion, movimiento, presion, sensorial, presente, pensamiento, expresion,
       social, planeacion, descanso, autocompasion, profesional, info

IMPORTANTE: agrega respuestas AL FINAL de cada lista. Las valoraciones se guardan por posición
(respuesta 0, 1, 2…); si insertas en medio o borras, las valoraciones de las siguientes se mueven.
"""
import json
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import base  # noqa: E402
import p1_charla_sensorial, p2_emociones, p3_vida_diaria, p4_social_contextos  # noqa: E402,F401
import p5a_ampliacion_sensorial, p5b_ampliacion_emociones, p5c_ampliacion_contextos  # noqa: E402,F401  (v5.3)
import p6_correcciones  # noqa: E402,F401  (v5.3.2)
import p7_ampliacion_v56  # noqa: E402,F401  (v5.6: más amplitud en la respuesta normal)

for x in base.PROBLEMAS:
    print('Casi repetido:', *x)
if base.PROBLEMAS:
    sys.exit('Corrige los textos casi repetidos antes de continuar.')
ids = {t['id'] for t in base.TEMAS}
for t in base.TEMAS:
    for r in t['relacionados']:
        if r not in ids:
            sys.exit(f"{t['id']}: el tema relacionado «{r}» no existe")
    if len(t['respuestas']) > 20 or len(t['seguimiento']) > 20:
        sys.exit(f"{t['id']}: máximo 20 respuestas y 20 consejos por tema (lo exigen las reglas de seguridad)")

destino = os.path.join(AQUI, '..', 'public', 'base_conocimiento.json')
with open(destino, 'w', encoding='utf-8') as f:
    json.dump({'version': 5, 'knowledge_base': base.TEMAS}, f, ensure_ascii=False, indent=1)
kb = base.TEMAS
print(f"Listo: {len(kb)} temas, {sum(len(t['respuestas']) for t in kb)} respuestas, "
      f"{sum(len(t['seguimiento']) for t in kb)} consejos, {sum(len(t['keywords']) for t in kb)} palabras clave → {os.path.normpath(destino)}")
print('Siguiente paso:  npm test   y luego   firebase deploy --only hosting')
