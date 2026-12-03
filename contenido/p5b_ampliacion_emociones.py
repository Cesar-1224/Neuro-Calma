"""v5.3 — Ampliación: emociones y pensamiento. Más versiones y contexto; todo AL FINAL de cada lista."""
from base import X

X('emociones_regulacion',
  kw=['no se controlar mis emociones', 'mis emociones me ganan', 'siento todo muy fuerte', 'cambio de humor', 'me cambia el humor'],
  R=[('pensamiento', 'la regla de los 90 segundos: dejar pasar la ola antes de actuar',
      'Una emoción fuerte suele tener un pico que dura poco si no la alimentamos. Cuando sientas la ola, date 90 segundos antes de responder o decidir: respira, nota dónde la sientes y nómbrala. Después del pico es más fácil elegir qué hacer. No se trata de no sentir, sino de no actuar en lo más alto.')],
  S=[('expresion', 'Al final del día, escribe tres emociones que sentiste y qué las provocó. Con el tiempo vas a reconocer tus patrones más rápido.'),
     ('presente', 'Cuando una emoción sube, toca algo con textura (tu ropa, la mesa) y describe cómo se siente. El tacto ayuda a bajar del pico.')])

X('ansiedad_general',
  kw=['me siento ansioso todo el tiempo', 'me siento ansiosa todo el tiempo', 'ansiedad en la noche', 'ansiedad en la manana', 'me preocupo por todo', 'me late rapido el corazon'],
  R=[('pensamiento', 'separar lo que puedes controlar de lo que no, en dos columnas',
      'Cuando la ansiedad trae muchas preocupaciones juntas, ponlas en papel en dos columnas:\n• Lo que depende de mí (puedo hacer algo hoy o esta semana)\n• Lo que no depende de mí\n\nPara la primera, elige un paso pequeño. Para la segunda, prueba decirte: "Esto no lo controlo; puedo soltarlo por ahora". Verlo separado baja mucho el ruido mental.'),
     ('presente', 'en la mañana: empezar el día con calma antes de revisar el celular',
      'Si la ansiedad aparece desde que despiertas, intenta que lo primero del día no sea el celular. Antes de revisarlo: toma agua, abre la ventana, estírate un minuto y haz tres respiraciones largas. Darle al cuerpo un inicio tranquilo hace que el resto del día empiece desde un lugar más estable.')],
  S=[('planeacion', 'Agenda 15 minutos al día como "tiempo para preocuparme". Si una preocupación aparece fuera de ese horario, anótala y déjala para ese momento.'),
     ('movimiento', 'Una caminata de 10 minutos a buen paso ayuda a gastar la energía que la ansiedad acumula en el cuerpo.')],
  Q=['¿La ansiedad aparece más en algún momento del día o en algún lugar?'])

X('panico',
  kw=['siento que me voy a morir', 'me falta el aire', 'me dio un ataque', 'siento que me desmayo', 'me temblaba todo'],
  R=[('respiracion', 'durante el ataque: exhalar largo y recordarte que va a pasar',
      'Si ahorita sientes que te falta el aire, lo más importante es la exhalación: sopla lento como si inflaras un globo, más largo de lo que inhalas. Repite. Dite: "Esto es pánico, es muy incómodo pero va a pasar; mi cuerpo está a salvo". Los ataques de pánico suben y bajan en minutos. Si es la primera vez o tienes dudas de tu salud, busca atención médica.')],
  S=[('planeacion', 'Escribe en tu celular una nota para leer durante un ataque: "Esto ya me pasó, se me pasa en unos minutos, exhala largo". Tu yo calmado le ayuda a tu yo asustado.'),
     ('profesional', 'Si los ataques se repiten, un psicólogo puede enseñarte técnicas específicas que funcionan muy bien para el pánico.')])

X('estres',
  kw=['tengo mucho que hacer', 'no me da tiempo', 'estoy hasta el tope', 'mucha presion', 'estoy agobiado', 'estoy agobiada'],
  R=[('planeacion', 'cuando todo es urgente: elegir solo tres cosas para hoy',
      'Cuando todo parece urgente, la mente se paraliza. Prueba esto:\n1. Escribe todo lo pendiente, sin orden\n2. Marca solo tres cosas que sí o sí van hoy\n3. Del resto, mira qué puedes posponer, pedir ayuda o dejar\n\nTerminar tres cosas se siente mucho mejor que avanzar un poquito en veinte.')],
  S=[('descanso', 'Aunque tengas mucho que hacer, una pausa de 5 minutos cada hora te hace rendir más. No es tiempo perdido.'),
     ('social', 'Si el estrés viene de demasiadas tareas, pregunta a quien te las asignó qué es lo prioritario. Muchas veces no todo es para hoy.')])

X('sobrepensar',
  kw=['no dejo de pensar', 'le doy muchas vueltas', 'mi mente no para', 'pienso demasiado', 'pensamientos en bucle', 'repaso lo que dije'],
  R=[('pensamiento', 'después de una conversación: revisar la evidencia en lugar de repasar',
      'Si te quedas repasando lo que dijiste en una plática, haz tres preguntas:\n• ¿Qué pasó de verdad? (hechos, no interpretaciones)\n• ¿Qué evidencia tengo de que salió mal?\n• Si un amigo me contara esto, ¿qué le diría?\n\nCasi siempre lo que imaginamos que pensó la otra persona es más duro que la realidad.')],
  S=[('movimiento', 'Cambiar de actividad con el cuerpo (lavar trastes, caminar, ordenar algo) interrumpe el bucle mejor que intentar "dejar de pensar".'),
     ('expresion', 'Escribe el pensamiento que se repite y al lado una versión más amable y realista. Léela cuando vuelva.')])

X('tristeza',
  kw=['tengo ganas de llorar', 'me siento triste sin razon', 'ando triste', 'estoy desanimado', 'estoy desanimada', 'nada me alegra'],
  R=[('autocompasion', 'permitir la tristeza un rato y cuidar lo básico',
      'Está bien estar triste; no tienes que arreglarlo de inmediato. Date permiso de sentirlo un rato, de llorar si lo necesitas. Y mientras, cuida lo básico: comer algo, tomar agua, abrigarte, no quedarte solo/a todo el día si se puede. Si la tristeza se queda por semanas o te quita las ganas de todo, hablarlo con un profesional puede ayudar mucho.')],
  S=[('movimiento', 'Sal aunque sea a la puerta o a la ventana unos minutos con luz natural. El cuerpo lo agradece aunque la mente no tenga ganas.'),
     ('social', 'Mándale un mensaje sencillo a alguien que quieres, aunque no hables de lo que sientes. A veces solo sentir compañía ayuda.')])

X('duelo',
  kw=['extrano a alguien', 'se fue alguien importante', 'perdi a mi', 'murio mi mascota', 'se murio mi gato', 'aniversario de su muerte'],
  R=[('expresion', 'fechas difíciles: planear cómo recordar a quien se fue',
      'Los aniversarios, cumpleaños o fechas especiales suelen doler más. Ayuda planear ese día en lugar de esperar a que llegue: puedes visitar un lugar significativo, cocinar algo que le gustaba, escribirle una carta o pasar el día con alguien que también le quería. No hay una forma correcta; lo importante es que tenga sentido para ti.')],
  S=[('autocompasion', 'El duelo no tiene un tiempo fijo ni va en línea recta. Hay días mejores y peores, y los dos son parte del proceso.'),
     ('social', 'Si en tu escuela o trabajo no saben lo que pasó y te cuesta rendir, se vale avisar a alguien de confianza para que te den un poco de margen.')])

X('enojo_frustracion',
  kw=['estoy muy enojado', 'estoy muy enojada', 'me da coraje', 'me encabrona', 'me desespera todo', 'tengo ganas de gritar'],
  R=[('movimiento', 'sacar el enojo con el cuerpo de forma segura',
      'El enojo trae mucha energía. Sacarla con el cuerpo de forma segura ayuda a que baje antes de hablar:\n• Apretar una toalla o una almohada con fuerza\n• Caminar rápido o subir escaleras\n• Empujar una pared con las manos 20 segundos\n• Gritar en una almohada si estás en un lugar privado\n\nDespués, cuando bajes, decide qué quieres decir o hacer.')],
  S=[('expresion', 'Escribe el mensaje que quisieras mandarle a quien te hizo enojar… y no lo mandes todavía. Léelo en una hora y decide.'),
     ('pensamiento', 'Pregúntate: "¿Qué necesito que no estoy recibiendo?". Detrás del enojo casi siempre hay una necesidad o un límite que se cruzó.')])

X('emociones_positivas',
  kw=['estoy contento', 'estoy contenta', 'me fue muy bien', 'estoy emocionadisimo', 'tuve un buen dia', 'me salio bien'],
  R=[('expresion', 'guardar el momento: escribir qué salió bien y qué lo hizo posible',
      'Qué bonito que te esté yendo bien. Vale la pena guardar este momento: anota qué salió bien y qué hiciste tú para que pasara. En días difíciles, releerlo te recuerda que sí puedes y qué te funciona.')],
  S=[('social', 'Compártelo con alguien que te quiere. Contar algo bueno lo hace sentir todavía mejor.')])

X('autoestima',
  kw=['no sirvo para nada', 'me siento menos', 'todos son mejores que yo', 'me comparo mucho', 'no me gusta como soy'],
  R=[('pensamiento', 'dejar de compararte con lo que ves de otros',
      'Compararte con otros suele ser injusto: comparas tu interior completo (dudas, cansancio, errores) con lo que otros muestran por fuera. Una idea: compárate solo con quien eras hace un tiempo. ¿Qué has aprendido, qué aguantaste, qué lograste aunque sea pequeño? Ese es un punto de comparación más justo.')],
  S=[('expresion', 'Escribe tres cosas que haces bien, aunque te parezcan pequeñas (escuchar, dibujar, saber mucho de un tema). Todas cuentan.'),
     ('autocompasion', 'Cuando te digas algo duro, pregúntate si se lo dirías a un amigo. Si no, busca otra forma de decírtelo.')])

X('culpa_perfeccionismo',
  kw=['todo tiene que estar perfecto', 'si no es perfecto no sirve', 'me siento culpable', 'no me perdono', 'nunca es suficiente'],
  R=[('planeacion', 'definir "suficientemente bien" antes de empezar',
      'El perfeccionismo no tiene fin porque siempre se puede mejorar algo. Antes de empezar una tarea, decide qué es "suficientemente bien": qué debe tener sí o sí y cuánto tiempo le vas a dedicar. Cuando llegues ahí, la entregas o la cierras. Al principio incomoda, pero libera mucha energía.')],
  S=[('autocompasion', 'Equivocarte no te hace mala persona. Puedes reparar lo que haga falta y seguir; castigarte no arregla nada.')])

X('sensibilidad_rechazo',
  kw=['siento que me odian', 'me dejaron en visto', 'no me contestan', 'me duele que me critiquen', 'pienso que estan enojados conmigo'],
  R=[('pensamiento', 'cuando te dejan en visto: buscar otras explicaciones posibles',
      'Cuando alguien no te contesta, la mente suele ir directo a "hice algo mal" o "ya no me quiere". Antes de creerlo, piensa en al menos tres explicaciones distintas: está ocupado/a, no vio el mensaje, no sabe qué responder. Casi siempre la razón no tiene que ver contigo. Si te sigue pesando, puedes preguntar con calma.')],
  S=[('presente', 'Cuando sientas el golpe del rechazo, pon una mano en el pecho y respira: la emoción es real, aunque la interpretación puede no serlo.')])

X('soledad',
  kw=['me siento solo', 'me siento sola', 'no tengo amigos', 'nadie me entiende', 'no encajo'],
  R=[('social', 'encontrar gente por intereses: grupos, clubes o comunidades en línea',
      'A muchas personas neurodivergentes se les hace más fácil conectar a través de un interés en común que en una plática sin tema. Busca grupos sobre lo que te gusta: un club en la escuela, un taller, una comunidad en línea de tu tema favorito. Ahí la conversación ya tiene de qué tratar, y eso quita mucha presión.')],
  S=[('autocompasion', 'Sentirte solo/a no significa que haya algo mal contigo. A veces solo no has encontrado a tu gente todavía.')])

X('aceptacion_autocuidado',
  kw=['no me cuido', 'como me cuido', 'necesito cuidarme', 'me descuido mucho'],
  R=[('planeacion', 'autocuidado mínimo para días difíciles',
      'En días difíciles, el autocuidado puede ser muy básico, y aun así cuenta:\n• Comer algo, aunque sea sencillo\n• Tomar agua\n• Lavarte la cara o bañarte\n• Ponerte ropa cómoda\n• Dormir a una hora razonable\n\nSi hoy solo lograste una de estas, ya es algo.')],
  S=[('autocompasion', 'Hoy no tiene que ser un día productivo. Si lo único que hiciste fue cuidarte, ya hiciste algo importante.')])

X('aburrimiento_motivacion',
  kw=['no tengo ganas de nada', 'me da flojera todo', 'no me motivo', 'no puedo empezar', 'todo me aburre'],
  R=[('planeacion', 'la regla de los 5 minutos para empezar algo',
      'Cuando cuesta mucho empezar, haz un trato contigo: solo cinco minutos. Si después de cinco minutos quieres dejarlo, lo dejas. Muchas veces lo difícil es arrancar, y una vez que empiezas, seguir es más fácil. Y si no, al menos avanzaste cinco minutos.')],
  S=[('movimiento', 'Cambia de lugar para trabajar: otro cuarto, la biblioteca, un café. Un ambiente nuevo a veces despierta las ganas.'),
     ('social', 'Trabaja junto a alguien, aunque cada quien haga lo suyo. La compañía ayuda a muchas personas a empezar y mantenerse.')])

X('burnout',
  kw=['ya no puedo mas', 'estoy quemado', 'estoy quemada', 'estoy agotado de todo', 'estoy agotada de todo', 'no tengo energia para nada'],
  R=[('planeacion', 'recortar exigencias por un tiempo y decir qué vas a soltar',
      'Salir del burnout casi siempre requiere quitar carga, no solo descansar un fin de semana. Haz una lista de lo que haces en la semana y marca qué puedes soltar, delegar o hacer más sencillo por un tiempo. Se vale avisar en la escuela, el trabajo o la casa que necesitas bajar el ritmo. Si el agotamiento es muy fuerte, consulta con un profesional.')],
  S=[('descanso', 'Elige una actividad que te recargue y hazla cada día, aunque sea 15 minutos. Es medicina, no premio.'),
     ('autocompasion', 'Perder habilidades que antes tenías durante un burnout es común y suele recuperarse con descanso. No es que te estés volviendo peor.')])

X('concentracion_mejorar',
  kw=['no me puedo concentrar', 'me distraigo con todo', 'no me concentro', 'pierdo la atencion', 'me cuesta estudiar'],
  R=[('planeacion', 'bloques cortos con descanso y un solo objetivo',
      'Para concentrarte, ayuda trabajar en bloques cortos con un objetivo concreto:\n1. Elige una sola tarea pequeña ("leer 3 páginas", no "estudiar")\n2. Pon un temporizador de 15 a 25 minutos\n3. Celular fuera de vista\n4. Descansa 5 minutos al terminar\n\nRepite. Si 25 minutos son muchos, empieza con 10.')],
  S=[('sensorial', 'Prueba qué sonido te ayuda: silencio, ruido de fondo o música sin letra. Cada cerebro se concentra distinto.')])

X('funciones_ejecutivas',
  kw=['se me olvidan las cosas', 'no me organizo', 'dejo todo para despues', 'pierdo mis cosas', 'no se por donde empezar'],
  R=[('planeacion', 'sacar todo de la cabeza: una sola lista y un lugar para las cosas',
      'La memoria de trabajo se cansa rápido si intenta guardarlo todo. Dos ayudas sencillas:\n• Una sola lista (en papel o en el celular) donde va todo lo que tienes que hacer\n• Un lugar fijo para lo que siempre pierdes (llaves, cartera, audífonos), junto a la puerta\n\nNo es falta de esfuerzo: es darle a tu cerebro herramientas externas.')],
  S=[('planeacion', 'Divide una tarea grande en pasos tan pequeños que el primero se pueda hacer en dos minutos.')])

X('hiperfoco',
  kw=['se me pasa el tiempo', 'no puedo dejar lo que estoy haciendo', 'me clavo mucho', 'pierdo la nocion del tiempo'],
  R=[('planeacion', 'alarmas de salida y dejar una nota de dónde te quedaste',
      'El hiperfoco puede ser muy útil, pero cuesta salir de él. Pon alarmas antes de empezar (por ejemplo, una a la hora de comer) y, cuando suene, deja una nota rápida de dónde te quedaste. Saber que puedes retomarlo fácil hace más sencillo pausar.')],
  S=[('descanso', 'Después de un hiperfoco largo, revisa tu cuerpo: agua, comida, baño y estirarte. El cuerpo se queda esperando mientras la mente trabaja.')])

X('toma_decisiones',
  kw=['no se que decidir', 'no me puedo decidir', 'me cuesta elegir', 'tengo que tomar una decision'],
  R=[('pensamiento', 'decidir con tres preguntas y un límite de tiempo',
      'Cuando una decisión te paraliza, ponle límite de tiempo y usa tres preguntas:\n• ¿Qué opción se acerca más a lo que me importa?\n• ¿Qué es lo peor que podría pasar con cada una, y lo podría manejar?\n• ¿Qué elegiría si no tuviera miedo a equivocarme?\n\nLa mayoría de las decisiones se pueden ajustar después.')],
  S=[('planeacion', 'Para decisiones pequeñas (qué comer, qué ponerte), ten opciones fijas por día. Ahorras energía para las decisiones grandes.')])
