"""v5.3 — Ampliación: vida diaria, lugares y relaciones. Más versiones y contexto; todo AL FINAL de cada lista."""
from base import X

X('escuela',
  kw=['en el salon me abrumo', 'no aguanto la escuela', 'me cuesta la escuela', 'en la uni', 'trabajo en equipo', 'tengo trabajo en equipo', 'equipo de la escuela', 'exposicion en clase', 'mis companeros'],
  R=[('social', 'trabajo en equipo: pedir un rol claro desde el inicio',
      'El trabajo en equipo puede ser pesado por la parte social y la falta de claridad. Ayuda pedir desde el inicio un rol concreto: "Yo me encargo de investigar y armar la presentación". Así sabes qué te toca, puedes trabajar a tu ritmo y reduces juntas improvisadas. Acordar fechas por escrito en el chat del equipo también quita incertidumbre.'),
     ('planeacion', 'en exámenes: llegar temprano, ubicar tu lugar y tener tu kit',
      'En días de examen, el ambiente suma estrés. Llega con tiempo para elegir un lugar tranquilo, lleva agua y algo para las manos, y si se permite, tapones. Al empezar, lee todo el examen y comienza por lo que sabes. Si te bloqueas, suelta la pluma, exhala largo tres veces y regresa.')],
  S=[('social', 'Muchas escuelas tienen un departamento de orientación o apoyo psicopedagógico. Se vale preguntar qué ajustes pueden darte.'),
     ('descanso', 'Al llegar a casa después de la escuela, date 20 o 30 minutos sin pedirte nada antes de hacer tarea. Es tiempo de recuperación.')])

X('trabajo_acomodaciones',
  kw=['en mi trabajo me abrumo', 'en la oficina me saturo', 'home office', 'trabajo desde casa', 'juntas largas', 'mi jefe no entiende'],
  R=[('planeacion', 'juntas largas: pedir la agenda antes y pausas a la mitad',
      'Las juntas largas cansan mucho: atención sostenida, ruido, interacción. Puedes pedir:\n• La agenda antes, para saber qué esperar\n• Cámara apagada en juntas en línea cuando no presentas\n• Una pausa a la mitad si dura más de una hora\n• Resumen por escrito al final\n\nPresentarlo como algo que mejora tu trabajo suele funcionar mejor.'),
     ('sensorial', 'trabajo en casa: separar espacio y horario para que la mente distinga',
      'Trabajar desde casa ayuda con el ruido, pero puede borrar el límite entre trabajo y descanso. Ayuda tener un lugar fijo para trabajar (aunque sea una esquina), un horario de inicio y fin, y un pequeño ritual al terminar: cerrar la computadora, salir a caminar o cambiarte de ropa. Así tu cerebro sabe cuándo ya puede descansar.')],
  S=[('social', 'Si necesitas un ajuste, pídelo por escrito y de forma concreta: qué necesitas, por qué te ayuda a rendir y cómo se haría.')])

X('ansiedad_rendimiento',
  kw=['tengo exposicion', 'me toca exponer', 'tengo entrevista de trabajo', 'nervios por el examen', 'me tiemblan las manos al hablar'],
  R=[('planeacion', 'entrevista de trabajo: preparar respuestas y preguntar el formato',
      'Para una entrevista, prepararte quita mucha ansiedad:\n• Escribe respuestas cortas a preguntas comunes (por qué te interesa, tus fortalezas, un reto que resolviste)\n• Pregunta antes el formato: en persona o en línea, cuánto dura, con quién\n• Practica en voz alta una o dos veces\n• Lleva una libreta con tus notas; se vale consultarla\n\nNo tienes que ser perfecto/a, solo mostrar lo que sabes hacer.')],
  S=[('respiracion', 'Justo antes de empezar, exhala largo dos veces y apoya bien los pies. Tu voz sale más firme con el cuerpo un poco más calmado.'),
     ('pensamiento', 'Cambia "no la voy a regar" por "voy a compartir lo que sé". Enfocarte en el contenido, no en ti, baja la presión.')])

X('ansiedad_social',
  kw=['me da pena hablar', 'no se que decir', 'me cuesta hablar con gente', 'me pongo nervioso con gente', 'me pongo nerviosa con gente'],
  R=[('planeacion', 'tener tres temas y dos frases de salida para una reunión',
      'Antes de una reunión o fiesta, prepara:\n• Tres temas o preguntas para hacer plática ("¿cómo conociste a…?", "¿qué has estado viendo?")\n• Dos frases para retirarte con amabilidad ("Voy por algo de tomar", "Fue un gusto platicar")\n• Un tiempo límite para quedarte\n\nTener esto listo quita la presión de improvisar.')],
  S=[('autocompasion', 'Si después de una reunión necesitas estar solo/a un rato, es completamente válido. Socializar también gasta energía.')])

X('multitudes_eventos',
  kw=['voy a un concierto', 'voy a una boda', 'mucha gente en la fiesta', 'en el estadio', 'en la feria', 'en el centro comercial lleno'],
  R=[('planeacion', 'en conciertos y estadios: ubicarte cerca de una salida y llevar protección auditiva',
      'Para un concierto, partido o feria:\n• Ubica al llegar dónde están las salidas y los baños\n• Lleva tapones o protección auditiva, que bajan el volumen sin quitar la música\n• Acuerda con quien vas una señal para "necesito salir un rato"\n• Sal antes del final si quieres evitar la multitud de la salida\n\nDisfrutar también se puede con ajustes.')],
  S=[('descanso', 'Al día siguiente de un evento grande, deja la mañana libre si puedes. La recuperación es parte de haber disfrutado.')])

X('transporte_publico',
  kw=['en el camion me abrumo', 'en el metro me saturo', 'hay mucha gente en el metro', 'odio el transporte', 'me mareo en el camion', 'en la combi'],
  R=[('planeacion', 'planear el viaje: horario, lugar dentro del vagón y ruta alterna',
      'Para que el transporte sea menos pesado:\n• Si puedes, viaja en horarios menos llenos\n• Súbete al primer o último vagón, que suelen ir más vacíos\n• Ten audífonos y algo para mirar o escuchar\n• Conoce una ruta alterna por si la tuya va muy llena\n\nTener opciones te da sensación de control.')],
  S=[('presente', 'Durante el trayecto, cuenta lo que ves por la ventana de un solo color o tipo (carros rojos, árboles). Ocupa la mente sin cansarla.')])

X('viajes',
  kw=['voy a viajar', 'viaje largo', 'en el avion', 'en el aeropuerto', 'me estresan los viajes'],
  R=[('planeacion', 'antes del viaje: itinerario visual y kit para el trayecto',
      'Viajar trae muchos cambios juntos. Prepararte ayuda:\n• Haz un itinerario sencillo con horarios y lugares, con fotos si puedes\n• Ve videos del aeropuerto o la terminal para saber qué esperar\n• Arma un kit para el trayecto: audífonos, snack, agua, algo para las manos y cargador\n• Deja tiempo extra para no correr')],
  S=[('descanso', 'Al llegar a tu destino, date un rato de descanso antes de salir a hacer cosas. Adaptarte al lugar nuevo también cansa.')])

X('celebraciones',
  kw=['navidad me estresa', 'las fiestas me agotan', 'reunion familiar', 'cumpleanos me estresa', 'posada'],
  R=[('planeacion', 'en reuniones familiares: tener un cuarto de descanso y un horario de salida',
      'Las fiestas familiares (Navidad, posadas, cumpleaños) mezclan ruido, gente, comida y expectativas. Antes de ir:\n• Pregunta si puedes usar un cuarto tranquilo para descansar un rato\n• Decide a qué hora te vas a ir y avísalo desde el inicio\n• Lleva algo que te guste comer\n• Acuerda con alguien de confianza que te apoye si necesitas salir')],
  S=[('autocompasion', 'No tienes que disfrutar todas las celebraciones. Ir un rato, a tu manera, también cuenta.')])

X('cambios_rutina',
  kw=['me cambiaron los planes', 'cancelaron todo', 'no me avisaron', 'me cambiaron el horario', 'imprevisto', 'algo inesperado'],
  R=[('planeacion', 'cuando cambia el plan de último momento: pausar, entender y hacer un plan nuevo pequeño',
      'Un cambio inesperado puede sentirse como perder el piso. Tres pasos:\n1. Pausa: respira y date unos minutos antes de responder\n2. Entiende: pregunta qué cambia exactamente y qué sigue igual\n3. Re-planea: arma un plan nuevo pequeño, solo para las próximas horas\n\nNo tienes que adaptarte al instante; se vale pedir un momento.')],
  S=[('expresion', 'Se vale pedir a las personas cercanas que te avisen de los cambios con anticipación. Puedes decir: "Me ayuda mucho saber antes, aunque sea un poco".')])

X('explicar_a_otros',
  kw=['no me entienden', 'como le explico a mi familia', 'como le digo a mi jefe', 'piensan que exagero', 'me dicen que exagero'],
  R=[('expresion', 'explicar con un ejemplo: "es como si el volumen estuviera al máximo"',
      'A veces ayuda explicar con una comparación: "Para mí el ruido de la cafetería es como si alguien subiera el volumen al máximo y no lo pudiera bajar". O: "Al final del día mi batería está en 5% y cualquier cosa extra me cuesta el doble". Los ejemplos concretos se entienden mejor que los términos técnicos.')],
  S=[('social', 'Comparte un artículo o video corto que explique lo que vives. A veces es más fácil que otra voz lo explique.')])

X('relaciones',
  kw=['problemas con mi pareja', 'mi pareja no me entiende', 'me peleo con mi novio', 'me peleo con mi novia', 'no se como decirle a mi pareja'],
  R=[('expresion', 'hablar de lo que necesitas en un momento tranquilo, no en la pelea',
      'Las conversaciones importantes salen mejor cuando los dos están en calma. Elige un momento tranquilo y habla de lo que necesitas, no solo de lo que molesta: "Cuando hay mucho ruido me cuesta platicar; ¿podemos hablar en un lugar tranquilo?". Las peticiones concretas son más fáciles de cumplir que las quejas generales.')],
  S=[('social', 'Acuerden una palabra o señal para "necesito una pausa" en una discusión. Volver a hablar después, ya en calma, es parte del acuerdo.')])

X('conflictos_familia',
  kw=['me pelee con mi mama', 'me pelee con mi papa', 'mi familia no me entiende', 'problemas en mi casa', 'discusion en casa'],
  R=[('planeacion', 'tener un lugar y una frase para salir de una discusión que escala',
      'Si las discusiones en casa suben de tono rápido, ten un plan: una frase como "Ahorita no puedo hablar bien, lo platicamos en un rato" y un lugar a dónde ir (tu cuarto, el patio, una caminata). Retirarte no es huir; es evitar decir cosas que no sientes. Después, regresa a la conversación cuando haya calma.')],
  S=[('expresion', 'Escribir lo que quieres decirle a tu familia, y luego leerlo o mandarlo, puede ser más fácil que decirlo en el momento.')])

X('limites_asertividad',
  kw=['no se decir que no', 'me cuesta poner limites', 'siempre digo que si', 'abusan de mi', 'me cuesta negarme'],
  R=[('expresion', 'frases cortas para decir que no sin dar mil explicaciones',
      'Decir que no se practica. Algunas frases que funcionan:\n• "Esta vez no puedo, gracias por pensar en mí"\n• "Déjame revisarlo y te aviso"\n• "No me late, pero gracias"\n• "Puedo ayudarte con esto, pero no con todo"\n\nNo tienes que justificarte de más; un no amable sigue siendo amable.')],
  S=[('pensamiento', 'Antes de decir que sí, pregúntate: "¿Tengo energía para esto?". Si la respuesta es no, tu límite es válido.')])

X('citas_medicas',
  kw=['me da miedo el dentista', 'odio ir al doctor', 'tengo cita medica', 'me van a sacar sangre', 'ir al hospital'],
  R=[('planeacion', 'antes de la cita: escribir lo que quieres decir y pedir que te expliquen los pasos',
      'Para que una cita médica sea menos estresante:\n• Escribe antes lo que quieres contar y tus preguntas\n• Pide la primera cita del día, cuando suele haber menos espera\n• Avisa que eres sensible al ruido, la luz o el contacto; muchos profesionales pueden adaptar algo\n• Pide que te expliquen cada paso antes de hacerlo')],
  S=[('presion', 'En la sala de espera o durante el procedimiento, aprieta una pelota o tus propias manos y exhala largo. La presión ayuda a calmar.')])

X('buscar_ayuda',
  kw=['necesito un psicologo', 'donde busco ayuda', 'terapia', 'quiero ir a terapia', 'necesito ayuda profesional'],
  R=[('profesional', 'opciones de apoyo: escuela, centros de salud y servicios de bajo costo',
      'Buscar ayuda profesional es una muestra de cuidado. Algunas opciones:\n• El departamento de orientación o psicología de tu escuela o universidad\n• Centros de salud públicos y clínicas universitarias, que suelen tener costos bajos\n• Asociaciones sobre neurodiversidad en tu ciudad\n• En crisis: la Línea de la Vida 800 911 2000, todos los días a toda hora\n\nSi quieres, te ayudo a pensar qué decir en la primera cita.')],
  S=[('planeacion', 'Para la primera cita, anota en tu celular tres cosas que quieres contar. Así no se te olvidan aunque te pongas nervioso/a.')])

X('neurodiversidad',
  kw=['que es la neurodivergencia', 'soy neurodivergente', 'creo que soy autista', 'creo que tengo tdah', 'que es neurodiversidad'],
  R=[('info', 'NeuroCalma apoya en lo diario, pero no hace diagnósticos',
      'Neurodiversidad es la idea de que los cerebros funcionan de formas distintas y que esas diferencias son parte natural de la variedad humana. Si te identificas con algo y quieres saber más, solo un profesional de la salud puede hacer una evaluación. NeuroCalma es una herramienta de apoyo para el día a día; no da diagnósticos, pero sí puede ayudarte a conocer tus patrones y probar estrategias.')],
  S=[('social', 'Conocer a otras personas neurodivergentes, en grupos o comunidades, ayuda a muchas personas a sentirse comprendidas.')])
