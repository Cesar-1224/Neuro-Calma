"""v5.3.2 — Correcciones de palabras clave encontradas en pruebas con conversaciones reales."""
from base import X

# «no he estudiado», «trabajo y estudio» se iban a las citas médicas
X('citas_medicas', quitar=['estudios', 'analisis'],
  kw=['estudios medicos', 'estudios de sangre', 'estudios de laboratorio', 'analisis de sangre', 'analisis clinicos', 'me van a hacer estudios'])
# «no puedo cambiarme de lugar» se iba a los cambios de rutina
X('cambios_rutina', quitar=['cambio', 'cambios'], kw=['~cambio', '~cambios', 'cambio repentino', 'muchos cambios'])
# «solo quería platicar» se iba a la ansiedad social
X('ansiedad_social', quitar=['platicar', 'conversar', 'conversacion', 'platicas'],
  kw=['~platicar', '~conversar', '~conversacion', 'me cuesta platicar', 'no se platicar', 'me cuesta conversar'])
# «estoy bien» es neutral (lo maneja el motor), no una celebración
X('emociones_positivas', quitar=['estoy bien'], kw=['estoy muy bien', 'estoy super bien'])
# más contexto escolar
X('escuela', kw=['matematicas', 'materia', 'materias', 'estudiar', 'estudiando', 'no he estudiado', 'tengo que estudiar', 'tarea', 'tareas',
                 'proyectos de la escuela', 'tengo proyectos', 'entregas', 'calificaciones', 'reprobar', 'voy a reprobar'])
X('ansiedad_rendimiento', kw=['no he estudiado nada', 'no estudie', 'no me se nada', 'se me olvida todo en el examen'])
X('estres', kw=['trabajo y estudio', 'estudio y trabajo', 'no me da la vida', 'no me alcanza el tiempo', 'tengo 3 proyectos', 'muchos proyectos'])

# «casi no duermo» a media plática debe ir al sueño
X('dormir_mejor', kw=['casi no duermo', 'no duermo', 'duermo poco', 'duermo muy poco', 'duermo mal', 'me desvelo', 'no descanso en la noche'])
X('validacion_emocional', kw=['me siento muy mal', 'estoy muy mal', 'me siento super mal', 'me siento bien mal', 'ando muy mal', 'me siento pesimo'])
X('conflictos_familia', kw=['me pelee con mi hermano', 'me pelee con mi hermana', 'me pelee con mi mama', 'me pelee con mi papa', 'pelea con mi familia',
                            'me pelee con todos en mi casa', 'agarra mis cosas', 'toma mis cosas sin permiso'])
