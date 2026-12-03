"""v5.6 — Más amplitud en la respuesta normal (la del motor local, sin internet).
Una respuesta nueva para cada tema y consejos de seguimiento donde había menos.
No se agregan palabras clave: la clasificación de los mensajes no cambia, solo hay más variedad para responder.
Todo se agrega AL FINAL de cada lista para no mover las valoraciones guardadas."""
from base import X

# ── charla ────────────────────────────────────────────────
X('saludo_inicial',
  R=[('info', 'saludarte',
      '¡Hola! Qué gusto leerte. Aquí puedes llegar como vengas: con calma, con prisa, saturado/a o sin saber bien qué traes. ¿Qué tal va tu día hasta ahorita?'),
     ('info', 'saludarte',
      '¡Hola! Soy NeuroCalma y estoy para acompañarte sin prisa. Puedes contarme algo que te molestó, algo que quieras mejorar o solo platicar. ¿Por dónde quieres empezar?')])
X('como_estas',
  R=[('info', 'contarte cómo estoy',
      'Yo estoy bien, con muchas ganas de escucharte. Lo que más me importa es cómo estás tú: ¿cómo va tu energía hoy, del 1 al 10?'),
     ('info', 'contarte cómo estoy',
      'Muy bien, gracias por preguntar. Me gusta cuando alguien se toma un momento para platicar. ¿Y tú cómo llegas hoy: con calma, cansado/a o con muchas cosas en la cabeza?')])

# ── sensorial ─────────────────────────────────────────────
X('validacion_emocional',
  R=[('presente', 'hacer una pausa de un minuto para notar qué pide tu cuerpo',
      'Antes de buscarle explicación a lo que sientes, dale un minuto al cuerpo:\n1. Apoya los pies en el piso y nota su peso\n2. Suelta los hombros y la mandíbula\n3. Pregúntate: ¿tengo hambre, sed, frío, sueño o demasiado ruido alrededor?\n\nMuchas veces una emoción fuerte también trae una necesidad básica escondida. Atender eso primero hace que todo lo demás pese un poco menos.')])
X('ruido_oficina',
  R=[('pensamiento', 'entender que tu cerebro filtra menos el sonido y planear según eso',
      'A muchas personas neurodivergentes el cerebro no les filtra los sonidos de fondo: el refrigerador, las pláticas de al lado o un teclado llegan con el mismo volumen que lo importante. No es que seas exagerado/a; tu sistema recibe más. Saber eso ayuda a planear: protegerte antes de saturarte, elegir lugares con menos eco y darte pausas de silencio como parte normal del día.')])
X('luz_fluorescente',
  R=[('pensamiento', 'reconocer que la luz también gasta energía y contarla en tu día',
      'La luz intensa no solo molesta a los ojos: obliga al cerebro a procesar más, y eso cansa aunque no lo notes en el momento. Si sales de un lugar muy iluminado agotado/a o de malas, puede ser parte de la razón. Cuenta esa luz como un gasto de energía: después de un día con mucha, date un rato en penumbra antes de hacer otra cosa.')],
  S=[('presion', 'Cierra los ojos y apoya las palmas tibias sobre ellos, sin apretar, durante unas cuantas respiraciones lentas. La oscuridad breve y el calor de las manos relajan la vista.')])
X('texturas_sensibles',
  R=[('presion', 'usar presión firme para "reiniciar" la piel después de una textura molesta',
      'Cuando una textura se queda "pegada" en la piel y no deja de molestar, la presión firme ayuda a reiniciar la sensación:\n• Frota con firmeza la zona con la palma, de arriba hacia abajo\n• Abrázate fuerte unos segundos o ponte una sudadera pesada\n• Lávate las manos con agua tibia si la textura fue al tocar algo\n\nLos roces ligeros suelen molestar más que la presión fuerte; por eso un toque firme calma más que uno suave.')],
  S=[('planeacion', 'Cuando encuentres una prenda que sí te queda cómoda, anota marca, talla y tela. Así puedes buscar otra igual sin tener que probar mil cosas.')])
X('olores',
  R=[('pensamiento', 'entender que el olfato llega directo a las emociones y actuar rápido',
      'El olfato es de los sentidos que llegan más rápido a la parte del cerebro que maneja las emociones. Por eso un olor fuerte puede ponerte de malas, darte náuseas o sacarte de concentración en segundos. No es que estés exagerando. Lo que más ayuda es actuar pronto: alejarte, ventilar o cambiar a tu olor seguro antes de que el malestar crezca.')])
X('temperatura',
  R=[('planeacion', 'anticipar el clima del día y llevar lo necesario',
      'Para que la temperatura no te tome por sorpresa:\n• Revisa el clima en la mañana y elige ropa por capas\n• Lleva una botella de agua y una prenda extra en la mochila\n• Ubica en tus lugares de siempre dónde hace más fresco o más calor\n• Si un lugar siempre te incomoda, pregunta si puedes cambiarte de lugar o abrir una ventana\n\nCuando el cuerpo está cómodo, queda más energía para lo demás.')])
X('sobrecarga_sensorial',
  R=[('expresion', 'tener una señal o frase lista para avisar que estás al límite',
      'En plena sobrecarga cuesta mucho explicar lo que pasa. Ayuda tenerlo resuelto desde antes:\n• Una frase corta: "Estoy saturado/a, necesito unos minutos a solas"\n• Una señal acordada con personas de confianza (una palabra o un gesto)\n• Una nota en el celular que puedas mostrar si no te salen las palabras\n\nAvisar a tiempo no es hacer drama: es cuidarte para no llegar al límite.')])
X('meltdown',
  R=[('expresion', 'platicar después, con calma, qué ayudó y qué no',
      'Cuando ya pasó y te sientes estable (puede ser al día siguiente), sirve repasarlo sin culpa:\n• ¿Qué cosas se fueron sumando antes?\n• ¿Qué ayudó a que bajara?\n• ¿Qué hicieron otros que empeoró las cosas?\n\nCon eso puedes armar un plan para la próxima vez y compartirlo con quien convive contigo. No es para juzgarte: es para conocerte mejor.')],
  S=[('presion', 'Después de un meltdown, una cobija pesada o un abrazo firme (si te gusta) ayuda al cuerpo a sentirse seguro otra vez.')])
X('shutdown',
  R=[('autocompasion', 'entender que bloquearte no es flojera ni drama, es protección',
      'Un shutdown es la forma en que tu sistema se protege cuando ya no puede procesar más: baja el volumen de todo, incluso de la voz. No es flojera, ni ignorar a los demás, ni drama. Necesitas lo mismo que un aparato sobrecalentado: tiempo, poca estimulación y nada de presión. Cuando vuelvas, no tienes que dar explicaciones largas; un "ya estoy mejor" es suficiente.')],
  S=[('sensorial', 'Mientras sales del bloqueo, prueba algo sensorial suave: sostener una taza tibia, tocar una tela que te guste o escuchar un sonido constante.')])
X('descanso_sensorial',
  R=[('planeacion', 'repartir el descanso en pausas pequeñas a lo largo del día',
      'No hace falta una hora libre para descansar los sentidos. Pausas pequeñas repartidas también funcionan:\n• 2 minutos con los ojos cerrados entre clases o juntas\n• Ir al baño solo para estar unos minutos en silencio\n• Caminar sin audífonos ni celular de un lugar a otro\n• Comer sin pantalla una vez al día\n\nVarias pausas cortas evitan que la batería llegue a cero.')])
X('kit_sensorial',
  R=[('planeacion', 'revisar y reponer el kit cada cierto tiempo',
      'Un kit solo sirve si está listo cuando lo necesitas. Cada semana o cada quince días:\n• Revisa que los audífonos tengan pila y los tapones estén limpios\n• Repón lo que se acabó (dulces, toallitas, agua)\n• Cambia lo que ya no te funciona por algo nuevo que quieras probar\n• Pregúntate qué te hizo falta la última vez que te saturaste\n\nTu kit va cambiando contigo, y está bien.')],
  S=[('sensorial', 'Incluye algo para las manos: una pelota antiestrés, una piedra lisa o una liga de tela. Ocupar las manos ayuda a muchas personas a regularse sin llamar la atención.')])
X('stimming',
  R=[('planeacion', 'tener un "menú" de stims para cada lugar',
      'Ayuda tener opciones de stimming según dónde estés:\n• En casa: mecerte, brincar, aletear, tararear, lo que te pida el cuerpo\n• En clase o trabajo: mover el pie, apretar una pelota, jugar con un anillo o una liga\n• En la calle: contar pasos, frotar una tela en la bolsa, tararear bajito\n\nNo se trata de esconderte, sino de tener alternativas para regularte en cualquier lugar.')],
  S=[('autocompasion', 'Si alguien te hizo sentir mal por moverte, recuerda que regularte no es mala educación. Tu forma de calmarte es válida aunque otros no la entiendan.')])
X('tecnicas_respiracion',
  R=[('respiracion', 'respirar con un sonido largo: tararear al exhalar',
      'Si contar te estresa, prueba algo más sencillo: inhala por la nariz y al soltar el aire haz un "mmmm" largo, como tarareando, hasta que se acabe el aire. Repite cinco veces. La vibración ayuda a alargar la exhalación sin pensar en números, y muchas personas sienten cómo se afloja el pecho.')])
X('mindfulness_regulacion',
  R=[('presente', 'elegir una actividad diaria para hacerla con toda tu atención',
      'No necesitas sentarte a meditar. Elige algo que ya haces todos los días (lavarte las manos, tomar agua, caminar al camión) y hazlo con atención:\n• Nota la temperatura, los sonidos y las sensaciones\n• Si la mente se va, regrésala sin regañarte\n• Con un minuto basta\n\nAsí el mindfulness se vuelve parte de tu rutina sin agregar otra tarea.')])
X('emociones_regulacion',
  R=[('expresion', 'sacar la emoción del cuerpo con un dibujo, un garabato o música',
      'Cuando no salen palabras, la emoción puede salir de otra forma:\n• Haz un garabato con la fuerza que tiene lo que sientes\n• Elige una canción que suene como te sientes y escúchala completa\n• Escribe palabras sueltas, sin orden ni ortografía\n\nNo tiene que quedar bonito. La idea es que la emoción tenga por dónde salir y deje de dar vueltas adentro.')])

# ── emociones ─────────────────────────────────────────────
X('ansiedad_general',
  R=[('presion', 'usar presión firme para darle al cuerpo una señal de seguridad',
      'La presión profunda le da al cuerpo una señal clara de que está a salvo. Prueba:\n• Cruza los brazos y aprieta tus hombros con las manos, como un abrazo, 20 segundos\n• Empuja la pared con las dos manos mientras exhalas largo\n• Ponte una cobija pesada o una mochila con algo de peso en las piernas\n\nRepite dos o tres veces. A veces el cuerpo se calma antes que la mente, y eso ya ayuda.')])
X('panico',
  R=[('pensamiento', 'tener una frase lista para recordarte que el pánico pasa',
      'Durante un ataque de pánico la mente grita peligro, aunque no lo haya. Ayuda tener una frase preparada y repetirla despacio:\n"Esto es pánico. Es muy incómodo, pero no es peligroso. Ya me ha pasado y siempre baja."\n\nEscríbela en tu celular o en un papel en la cartera. Leerla te da algo de donde agarrarte mientras la ola sube y baja.')],
  S=[('presente', 'Toca algo con textura (tu ropa, una mesa, una llave) y descríbela en voz baja: si es fría, lisa, rugosa. Describir ocupa la mente y la trae al presente.')])
X('estres',
  R=[('descanso', 'cortar el día con una pausa de verdad, aunque sea corta',
      'Con estrés, el cuerpo sigue acelerado aunque ya hayas terminado. Ayuda marcar un corte claro:\n• Al terminar algo pesado, levántate, estírate y toma agua\n• Cambia de lugar o de ropa al llegar a casa\n• Date 10 minutos sin pantallas ni pendientes\n\nEse corte le avisa al cuerpo que ya puede bajar la guardia, aunque mañana siga habiendo trabajo.')])
X('sobrepensar',
  R=[('movimiento', 'mover el cuerpo para cortar la vuelta de los pensamientos',
      'Cuando un pensamiento no deja de girar, a veces el camino más corto es por el cuerpo:\n• Camina unos minutos a buen paso, fijándote en lo que ves\n• Haz algo con las manos: ordenar, cocinar, dibujar\n• Sube y baja escaleras o brinca un poco\n\nNo se trata de resolver el pensamiento, sino de darle a la mente otra cosa que hacer mientras baja la intensidad.')])
X('tension_corporal',
  R=[('respiracion', 'dirigir la exhalación a la zona tensa',
      'Ubica dónde está la tensión (cuello, hombros, mandíbula, estómago). Luego:\n1. Inhala despacio por la nariz\n2. Al exhalar, imagina que el aire sale justo por esa zona y la afloja\n3. Repite cinco veces, cada vez soltando un poquito más\n\nNo hace falta que se suelte por completo. Con que baje un poco ya le das un respiro al cuerpo.')],
  S=[('planeacion', 'Pon una alarma suave dos o tres veces al día que diga "hombros y mandíbula". Al sonar, suéltalos y exhala. Con el tiempo lo harás sin alarma.')])
X('tristeza',
  R=[('social', 'dejar que alguien te acompañe sin tener que explicar todo',
      'Con tristeza dan ganas de aislarse, y a veces está bien. Pero también ayuda tener compañía sin presión:\n• Escríbele a alguien de confianza: "hoy no ando bien, ¿me acompañas un rato?"\n• Ver algo juntos o estar en el mismo cuarto, sin tener que hablar\n• Si hablar cuesta, mandar un mensaje corto ya cuenta\n\nNo tienes que estar bien para merecer compañía.')])
X('duelo',
  R=[('planeacion', 'preparar las fechas difíciles con anticipación',
      'Cumpleaños, aniversarios y fiestas suelen pegar fuerte en el duelo. Ayuda prepararlas:\n• Decide desde antes si quieres compañía o espacio\n• Planea algo pequeño para recordar a esa persona o eso que perdiste\n• Avisa a alguien de confianza que ese día puede ser difícil\n• Date permiso de cambiar el plan si en el momento necesitas otra cosa\n\nNo hay una forma correcta de pasar esos días.')],
  S=[('expresion', 'Guarda en una caja o carpeta cosas que te recuerden lo que perdiste: fotos, notas, un objeto. Tener un lugar para el recuerdo ayuda a que no esté en todos lados.')])
X('enojo_frustracion',
  R=[('pensamiento', 'escuchar qué necesidad hay detrás del enojo',
      'El enojo casi siempre cuida algo: una necesidad que no se cumplió o un límite que alguien pasó. Cuando baje un poco, pregúntate:\n• ¿Qué esperaba que pasara?\n• ¿Qué necesitaba en ese momento (respeto, tiempo, silencio, que me escucharan)?\n• ¿Qué puedo pedir o cambiar para la próxima?\n\nAsí el enojo se convierte en información útil en lugar de solo desgaste.')])
X('emociones_positivas',
  R=[('social', 'compartir lo bueno con alguien para que dure más',
      '¡Qué gusto! Contarle a alguien lo que salió bien hace que la emoción dure más y se quede mejor guardada. Puedes mandar un mensaje, llamar a alguien o contárselo a quien tengas cerca. Y si prefieres guardarlo para ti, escríbelo: en un día difícil te va a servir leer que también hay días así.')],
  S=[('presente', 'Toma una foto mental: fíjate en tres detalles de este momento (un sonido, un color, cómo se siente tu cuerpo). Así es más fácil recordarlo después.')])
X('autoestima',
  R=[('expresion', 'guardar evidencia de lo que sí haces bien',
      'La voz crítica suele tener mala memoria para lo bueno. Ayúdale con evidencia:\n• Haz una carpeta o nota con mensajes bonitos, logros y cosas que te salieron bien\n• Anota también lo pequeño: terminar algo difícil, pedir ayuda, cuidarte\n• Léela cuando la voz crítica suba de volumen\n\nNo es presumir; es tener a la mano la otra parte de la historia.')])
X('culpa_perfeccionismo',
  R=[('pensamiento', 'diferenciar entre lo que te importa y lo que te exiges',
      'El perfeccionismo muchas veces nace de algo bueno: te importa hacer las cosas bien. El problema es cuando la exigencia no tiene fin. Pregúntate:\n• ¿Quién va a notar la diferencia entre "bien" y "perfecto"?\n• ¿Cuánto me cuesta ese extra en tiempo, sueño o tranquilidad?\n• ¿Qué le diría a un amigo que se exige así?\n\nPuedes cuidar la calidad sin castigarte en el camino.')],
  S=[('autocompasion', 'Cuando te equivoques, prueba decirte: "Me equivoqué y sigo siendo una persona valiosa". Separar el error de tu valor baja mucho la culpa.'),
     ('planeacion', 'Antes de empezar algo, decide cuánto tiempo le vas a dedicar. Al llegar al tiempo, revisa una vez y entrégalo. El límite protege tu energía.')])
X('sensibilidad_rechazo',
  R=[('autocompasion', 'cuidarte mientras pasa el golpe del rechazo',
      'Cuando un rechazo duele mucho, primero atiende el dolor, después analizas:\n• Date permiso de sentirte mal un rato, sin juzgarte\n• Haz algo que te reconforte: una bebida tibia, una cobija, tu música\n• Evita decidir o responder mensajes en ese momento\n• Más tarde, revisa los hechos con calma\n\nEl dolor es real aunque la situación haya sido pequeña. Ser amable contigo acorta el golpe.')])
X('soledad',
  R=[('planeacion', 'buscar espacios con actividades en lugar de solo convivir',
      'Para muchas personas es más fácil conectar haciendo algo que solo platicando:\n• Talleres, clubes o grupos de algo que te guste (juegos, lectura, deporte, dibujo)\n• Voluntariados, donde hay una tarea clara\n• Grupos en línea de tus intereses, para empezar desde casa\n\nLa actividad quita presión: no tienes que inventar de qué hablar, y la gente con tus mismos intereses llega sola.')],
  S=[('presente', 'Mientras tanto, haz algo que te haga compañía: un podcast, música, un lugar con gente alrededor como un café o una biblioteca.')])
X('aceptacion_autocuidado',
  R=[('planeacion', 'tener una lista de autocuidado ya escrita para los días difíciles',
      'En los días pesados cuesta pensar en qué te hace bien. Ten una lista ya escrita:\n• Tres cosas de cinco minutos (agua, estirarte, una canción)\n• Tres cosas de media hora (bañarte con calma, caminar, tu interés favorito)\n• Tres personas o lugares que te hacen bien\n\nPégala donde la veas. Cuando estés mal, no tienes que pensar: solo elegir.')])
X('aburrimiento_motivacion',
  R=[('social', 'hacer las cosas acompañado/a para arrancar más fácil',
      'A veces lo que falta no es ganas, sino un empujón de afuera. Prueba:\n• Pedirle a alguien que te acompañe mientras haces la tarea, en persona o en videollamada\n• Avisarle a alguien qué vas a hacer y a qué hora; el compromiso ayuda\n• Trabajar en un lugar con gente, como una biblioteca o un café\n\nMuchas personas neurodivergentes arrancan mucho más fácil con compañía.')],
  S=[('planeacion', 'Elige la tarea y deja todo listo desde la noche anterior (cuaderno abierto, archivo listo). Al día siguiente, empezar cuesta mucho menos.')])
X('burnout',
  R=[('autocompasion', 'dejar de medirte con lo que hacías antes del agotamiento',
      'En burnout es común compararte con lo que podías hacer antes y sentir que fallas. Pero tu batería ahora es otra, y exigirle lo mismo solo alarga el agotamiento. Mide tus días con otra regla: ¿descansé algo?, ¿comí?, ¿hice una cosa importante? Si sí, fue un buen día para tu situación actual. La recuperación es lenta y no en línea recta.')])

# ── vida diaria ───────────────────────────────────────────
X('concentracion_mejorar',
  R=[('movimiento', 'mover el cuerpo un poco para que la mente se enfoque',
      'Para muchas personas, estar completamente quietas hace más difícil concentrarse. Prueba:\n• Mover el pie, usar una pelota antiestrés o un objeto para las manos\n• Trabajar de pie un rato o cambiar de lugar cada cierto tiempo\n• Antes de empezar, dos minutos de movimiento fuerte: brincar, subir escaleras\n\nEl movimiento le da al cerebro el estímulo que busca, y así deja de buscarlo en distracciones.')],
  S=[('sensorial', 'Si el silencio total te distrae, prueba un sonido de fondo constante (lluvia, ventilador, música sin letra). A muchos cerebros les ayuda a enfocarse.')])
X('funciones_ejecutivas',
  R=[('pensamiento', 'entender que no es flojera: es la parte del cerebro que organiza',
      'Si te cuesta empezar, organizarte o recordar pendientes, no es flojera ni falta de voluntad: son las funciones ejecutivas, la parte del cerebro que planea y arranca las tareas. A algunas personas les cuesta más, sobre todo con TDAH o autismo. La buena noticia es que se pueden apoyar desde afuera: listas, alarmas, rutinas y ayuda de otras personas hacen el trabajo que al cerebro le cuesta.')],
  S=[('planeacion', 'Usa la regla de los dos minutos: si algo toma menos de dos minutos (contestar un mensaje, guardar algo), hazlo en el momento para que no se acumule.')])
X('hiperfoco',
  R=[('planeacion', 'acordar con alguien una señal para salir del hiperfoco',
      'Si te cuesta salir del hiperfoco aunque suene la alarma, pide apoyo:\n• Acuerda con alguien de casa que te avise 10 minutos antes de algo importante\n• Que la señal sea concreta: tocar la puerta, un mensaje, apagar una luz\n• Ten listo un "cierre" corto: anotar dónde te quedaste para retomarlo después\n\nSaber que no vas a perder lo que estabas haciendo hace más fácil soltarlo.')],
  S=[('descanso', 'Al salir de un hiperfoco largo, el cuerpo suele estar cansado o con hambre. Antes de pasar a otra cosa, toma agua, come algo y estírate.'),
     ('autocompasion', 'El hiperfoco no es un defecto. Es una forma de atención muy poderosa; solo necesita algunos apoyos para que no te deje sin comer ni dormir.')])
X('dormir_mejor',
  R=[('presente', 'hacer un escaneo del cuerpo ya acostado/a para soltar el día',
      'Ya acostado/a, recorre tu cuerpo despacio, de los pies a la cabeza:\n• Nota cada parte y pregúntale si puede aflojarse un poco más\n• Si aparece un pensamiento, déjalo pasar y regresa a la parte donde ibas\n• No intentes dormirte: solo descansa el cuerpo\n\nQuitar la presión de "tengo que dormir" muchas veces es justo lo que deja que el sueño llegue.')])
X('interocepcion',
  R=[('pensamiento', 'usar pistas de afuera cuando las del cuerpo no llegan claras',
      'Si te cuesta saber si tienes hambre, sed, frío o ganas de ir al baño, usa pistas de afuera:\n• Si estás de malas o sin concentración, revisa cuándo comiste y tomaste agua\n• Si te duele la cabeza, revisa agua, comida, luz y sueño\n• Si estás inquieto/a, revisa si hace calor o necesitas moverte\n\nCon práctica, vas a ir reconociendo qué siente tu cuerpo antes de que se vuelva urgente.')],
  S=[('planeacion', 'Ten agua y un snack siempre a la vista. Ver la botella funciona como recordatorio cuando el cuerpo no manda la señal.'),
     ('presente', 'Una vez al día, pon una mano en el estómago y otra en el pecho y pregúntate: ¿qué siento aquí? No hace falta ponerle nombre perfecto; solo notar.')])
X('comida_sensorial',
  R=[('planeacion', 'llevar comida segura cuando comes fuera de casa',
      'Comer fuera puede ser difícil cuando no sabes qué va a haber. Algunas ideas:\n• Revisa el menú antes de ir y elige una opción desde casa\n• Lleva un snack seguro por si no hay nada que te guste\n• Pide platillos sencillos o con ingredientes separados\n• Si es una reunión, come algo antes para no llegar con hambre\n\nCuidar tu comida no es ser delicado/a; es cuidar tu energía.')],
  S=[('sensorial', 'Si una textura te cuesta, prueba cambiar solo eso: el mismo alimento más crujiente, más suave o a otra temperatura puede sentirse muy distinto.'),
     ('autocompasion', 'Comer lo mismo seguido no es un problema si te hace sentir bien. Tener alimentos seguros es una forma válida de cuidarte.')])
X('pantallas_digital',
  R=[('pensamiento', 'notar cómo te sientes después del celular para decidir mejor',
      'Más que contar horas, fíjate en cómo te deja cada cosa:\n• ¿Salgo de esta app más tranquilo/a o más acelerado/a?\n• ¿Con qué contenido me comparo o me siento mal?\n• ¿Qué uso sí me recarga (hablar con alguien, mi interés, música)?\n\nCon esa información puedes quedarte con lo que te hace bien y reducir lo que te drena, sin culpa.')])
X('movimiento_ejercicio',
  R=[('presion', 'usar ejercicios de fuerza para regular el cuerpo',
      'Los ejercicios con fuerza dan una sensación de presión profunda que regula mucho:\n• Lagartijas contra la pared\n• Cargar algo pesado (bolsas, una mochila) de un lado a otro\n• Sentadillas lentas o empujar algo firme\n\nCon unos minutos basta. Muchas personas notan que después se sienten más centradas y con menos ansiedad.')],
  S=[('planeacion', 'Une el movimiento a algo que ya haces: estirarte al levantarte, caminar mientras hablas por teléfono o bailar una canción al terminar la tarea.'),
     ('autocompasion', 'Moverte no tiene que verse como ejercicio "de verdad". Todo movimiento que te haga sentir bien cuenta.')])
X('musica_regulacion',
  R=[('presente', 'escuchar una canción con atención completa, como pausa',
      'Elige una canción que te guste y escúchala con toda tu atención, sin hacer nada más:\n• Sigue un solo instrumento de principio a fin\n• Nota en qué parte del cuerpo sientes el ritmo\n• Cierra los ojos si puedes\n\nTres o cuatro minutos así funcionan como una pausa real para el cerebro.')],
  S=[('movimiento', 'Mueve el cuerpo al ritmo de la música aunque sea un poco: los pies, las manos, la cabeza. Ritmo más movimiento regula muy bien.'),
     ('expresion', 'Si una emoción no sale con palabras, busca una canción que suene a cómo te sientes. A veces la música dice lo que uno no puede.')])
X('citas_medicas',
  R=[('expresion', 'llevar escrito lo que necesitas decir en la consulta',
      'En consulta es fácil bloquearse u olvidar cosas. Lleva todo escrito:\n• Qué te pasa, desde cuándo y qué lo empeora\n• Tus preguntas, en orden de importancia\n• Lo que te ayuda durante la consulta (que te expliquen antes, ir despacio)\n\nPuedes darle la hoja al médico o leerla. También puedes pedir que te escriban las indicaciones para no tener que recordarlas.')],
  S=[('descanso', 'Después de una cita difícil, date un rato tranquilo antes de seguir con tu día. Ir al médico también gasta mucha energía.')])
X('buscar_ayuda',
  R=[('social', 'pedirle a alguien de confianza que te acompañe a buscar ayuda',
      'Dar el primer paso para buscar ayuda puede sentirse enorme. No tienes que hacerlo solo/a:\n• Pídele a alguien de confianza que te ayude a buscar opciones o a hacer la llamada\n• Que te acompañe a la primera cita, aunque espere afuera\n• Si te cuesta llamar, pregunta si se puede agendar por mensaje o en línea\n\nPedir ayuda para pedir ayuda también es válido.')],
  S=[('planeacion', 'Anota en un papel lo que quieres contar en la primera consulta. Si te bloqueas, puedes leerlo o dárselo a la persona que te atiende.')])
X('neurodiversidad',
  R=[('social', 'conocer a otras personas neurodivergentes y sus experiencias',
      'Conocer a otras personas neurodivergentes ayuda mucho: ver que no eres la única persona a la que le pasa, aprender estrategias que a otros les funcionan y sentirte parte de algo. Hay grupos en redes, en algunas universidades y en asociaciones civiles. Escucha a varias personas: cada cerebro es distinto, y está bien que no te identifiques con todo.')],
  S=[('autocompasion', 'Entender cómo funciona tu cerebro no es buscar excusas: es dejar de exigirte de una forma que no va contigo y empezar a usar lo que sí te funciona.')])

# ── contextos ─────────────────────────────────────────────
X('escuela',
  R=[('social', 'hacer equipo con un compañero o compañera de confianza',
      'Tener a alguien de confianza en la escuela ayuda mucho:\n• Para preguntarle lo que no entendiste sin pena\n• Para que te avise de cambios o entregas\n• Para hacer equipo en trabajos y repartir según lo que le sale mejor a cada quien\n• Para estar juntos en el receso cuando hay mucho ruido\n\nNo tiene que ser tu mejor amigo/a; con una persona amable basta.')],
  S=[('descanso', 'Si un día de escuela fue muy pesado, está bien dejar la tarea para después de un descanso. Hacerla saturado/a cuesta el doble.')])
X('trabajo_acomodaciones',
  R=[('descanso', 'proteger tus pausas en la jornada como parte del trabajo',
      'Las pausas no son perder el tiempo: son lo que te permite rendir el resto del día. Algunas ideas:\n• Agenda pausas cortas en tu calendario como si fueran juntas\n• Come lejos de tu lugar de trabajo cuando puedas\n• Busca un lugar tranquilo para recargar unos minutos\n• Al terminar la jornada, haz algo que marque el cierre\n\nCuidar tu energía también es cuidar tu trabajo.')],
  S=[('planeacion', 'Pide que las instrucciones importantes te las manden por escrito. Así puedes revisarlas a tu ritmo y no depender de la memoria.'),
     ('expresion', 'Si algo del ambiente te afecta, propón una solución concreta: "¿Podría sentarme en el escritorio del fondo? Ahí me concentro mejor".')])
X('ansiedad_rendimiento',
  R=[('autocompasion', 'separar el resultado de lo que vales como persona',
      'Antes de un examen, una exposición o una entrevista, la mente suele decir que todo depende de eso. Recuérdate: es una prueba de un momento, no una medida de quién eres. Puedes prepararte lo mejor posible y aun así tener un mal día. Si sale bien, qué gusto; si no, sigues teniendo opciones y sigues valiendo lo mismo. Bajar lo que está en juego baja también los nervios.')])
X('ansiedad_social',
  R=[('planeacion', 'planear la convivencia: cuánto tiempo, con quién y cómo salir',
      'Ir con un plan quita mucha ansiedad:\n• Decide desde antes cuánto tiempo te vas a quedar\n• Busca a una persona conocida para estar cerca\n• Ten preparada una frase para despedirte: "Ya me voy, ¡gracias por invitarme!"\n• Ubica un lugar más tranquilo por si necesitas una pausa\n\nSaber que puedes irte cuando quieras hace más fácil quedarte.')],
  S=[('descanso', 'Después de convivir, date tiempo de recuperación aunque la hayas pasado bien. Socializar gasta energía, y recargar es parte del plan.'),
     ('autocompasion', 'Si después repasas todo lo que dijiste, recuerda que los demás casi no se fijan en esos detalles. Lo más probable es que nadie lo haya notado.')])
X('multitudes_eventos',
  R=[('sensorial', 'llevar protección sensorial pensada para el evento',
      'Para un evento con mucha gente, prepara tu protección:\n• Tapones o audífonos para el ruido\n• Gorra o lentes oscuros si hay luces fuertes\n• Ropa cómoda y fresca\n• Algo para las manos y un olor seguro\n• Agua y un snack\n\nUsarlos desde el principio, y no hasta que ya estás saturado/a, hace que aguantes más y la pases mejor.')],
  S=[('presente', 'Si te abrumas en medio de la gente, fija la vista en un punto quieto (una pared, el piso) y exhala largo varias veces. Quitarle información a los ojos baja la alerta.'),
     ('social', 'Acuerda con quien vas una señal para decir "necesito salir un rato". Así no tienes que explicar en medio del ruido.')])
X('transporte_publico',
  R=[('presente', 'anclarte durante el trayecto con algo que puedas sentir',
      'Si el trayecto te satura, busca un ancla:\n• Sujeta firme el tubo o tu mochila y nota la textura\n• Cuenta las paradas que faltan\n• Respira lento al ritmo de tu música\n• Mira por la ventana un punto lejano\n\nTener algo en qué enfocarte hace que el ruido y la gente queden en segundo plano.')],
  S=[('planeacion', 'Ten una ruta alterna pensada por si tu camión o metro va muy lleno o se retrasa. Saber que hay plan B baja mucho la ansiedad.'),
     ('descanso', 'Al llegar a tu destino, date unos minutos antes de entrar: toma agua, estírate y quítate los audífonos con calma.')])
X('viajes',
  R=[('descanso', 'planear días de descanso dentro del viaje',
      'Viajar es emocionante, pero también muy cansado para los sentidos. Ayuda:\n• Dejar una tarde libre cada dos o tres días\n• No llenar el itinerario: una o dos actividades al día bastan\n• Regresar al hospedaje a descansar entre actividades\n• Tener un día tranquilo al volver, antes de regresar a la rutina\n\nDisfrutas más un viaje cuando no llegas al límite.')],
  S=[('planeacion', 'Haz una lista de equipaje con tus objetos de regulación: audífonos, tapones, tu almohada o cobija, tus snacks seguros.'),
     ('sensorial', 'En lugares nuevos, busca desde el primer día un rincón tranquilo (un parque, un café, tu cuarto) para tener a dónde ir si te saturas.')])
X('celebraciones',
  R=[('planeacion', 'acordar con tu familia cómo vas a participar en la fiesta',
      'Antes de una fiesta familiar, platica con alguien de confianza:\n• Cuánto tiempo te vas a quedar\n• Dónde puedes descansar si te saturas\n• Qué partes son importantes para ti y cuáles te puedes saltar\n• Qué decir si alguien insiste en que te quedes o convivas más\n\nTener el acuerdo hecho evita discusiones en el momento.')],
  S=[('descanso', 'Al día siguiente de una fiesta, deja espacio para recuperarte: menos planes, más descanso. Tu cuerpo lo va a necesitar.'),
     ('autocompasion', 'Está bien que las fiestas te cuesten aunque te guste ver a tu familia. Las dos cosas pueden ser verdad al mismo tiempo.')])
X('cambios_rutina',
  R=[('autocompasion', 'darte permiso de que el cambio te cueste',
      'A muchas personas neurodivergentes los cambios les cuestan más porque la rutina da seguridad y ahorra energía. No es terquedad ni falta de flexibilidad. Date permiso de sentirte incómodo/a y de tardar en acostumbrarte. Mientras tanto, protege lo que sí sigue igual: tu comida, tus horarios de dormir, tus ratos de descanso.')],
  S=[('planeacion', 'Cuando sepas de un cambio, escríbelo en tu calendario con un dibujo o una nota de qué va a pasar. Verlo con anticipación ayuda a que no te tome por sorpresa.'),
     ('presente', 'Si un cambio te tomó por sorpresa, detente, exhala largo y pregúntate: ¿qué es lo único que tengo que hacer ahorita? Solo eso.')])
X('explicar_a_otros',
  R=[('planeacion', 'tener una explicación corta lista para distintas personas',
      'Ayuda tener versiones distintas según con quién hables:\n• Para alguien que apenas conoces: "Me afecta mucho el ruido, por eso uso audífonos"\n• Para un maestro o jefe: qué te pasa y qué ajuste te ayuda\n• Para familia o amigos cercanos: con más detalle y ejemplos\n\nTenerlas pensadas evita que te bloquees o expliques de más.')],
  S=[('autocompasion', 'Si alguien no entiende aunque se lo expliques bien, no es tu culpa. No necesitas que todos lo entiendan para que tus necesidades sean válidas.'),
     ('social', 'Pídele a alguien que ya te entiende que te ayude a explicarlo a otros. A veces escucharlo de otra persona llega mejor.')])
X('relaciones',
  R=[('planeacion', 'acordar formas de comunicarse que funcionen para los dos',
      'En una relación ayuda hablar de cómo se comunican:\n• ¿Prefieren hablar de cosas difíciles en persona, por mensaje o por escrito?\n• ¿Qué señal pueden usar cuando uno necesita una pausa?\n• ¿Cuánto tiempo a solas necesita cada quien?\n\nNo hay una forma correcta; lo importante es que funcione para ustedes dos.')],
  S=[('autocompasion', 'Necesitar tiempo a solas no significa que quieras menos a la otra persona. Es la forma en que recargas para poder estar bien con ella.')])
X('conflictos_familia',
  R=[('presion', 'bajar la tensión del cuerpo después de una discusión',
      'Después de pelear con alguien de la familia, el cuerpo se queda tenso un buen rato. Antes de pensar en qué hacer:\n• Ve a tu espacio y aprieta un cojín con fuerza, luego suelta\n• Empuja la pared mientras exhalas largo\n• Date un baño tibio o ponte una cobija pesada\n\nCuando el cuerpo baje, vas a poder pensar con más claridad qué quieres decir o hacer.')],
  S=[('pensamiento', 'Pregúntate qué parte del conflicto depende de ti y qué no. Enfoca tu energía en lo que sí puedes cambiar.'),
     ('social', 'Si en casa está difícil, busca a alguien fuera de la familia con quien hablar: un amigo, un maestro o un profesional.')])
X('contacto_fisico',
  R=[('planeacion', 'avisar desde antes tus preferencias en reuniones',
      'Si sabes que en una reunión van a saludarte de beso o abrazo, prepárate:\n• Saluda tú primero con la mano o con un gesto, así marcas la pauta\n• Avisa a alguien de confianza para que te apoye\n• Ten lista una frase amable: "Prefiero saludar así, ¡pero qué gusto verte!"\n\nCuidar tu cuerpo no es ser grosero/a.')],
  S=[('presion', 'Si un contacto inesperado te dejó incómodo/a, frota con firmeza la zona o abrázate fuerte unos segundos para "reiniciar" la sensación.'),
     ('autocompasion', 'Que no te guste cierto contacto no dice nada de cuánto quieres a alguien. Hay muchas formas de demostrar cariño.')])
X('limites_asertividad',
  R=[('presente', 'notar en el cuerpo cuándo un límite se está cruzando',
      'Muchas veces el cuerpo avisa antes que la mente que algo no está bien: tensión en el estómago, apretar los dientes, ganas de salir. Cuando notes esas señales, haz una pausa antes de decir que sí. Pregúntate: ¿de verdad quiero o puedo hacer esto? Escuchar al cuerpo te ayuda a poner límites a tiempo.')],
  S=[('autocompasion', 'Poner un límite puede hacerte sentir culpa al principio, y eso no significa que hiciste algo malo. La culpa baja con la práctica.'),
     ('planeacion', 'Escribe tres frases para decir que no que te suenen naturales. Tenerlas listas hace más fácil usarlas en el momento.')])
X('toma_decisiones',
  R=[('presente', 'escuchar qué opción te da más calma en el cuerpo',
      'Cuando la mente da vueltas con las opciones, prueba con el cuerpo:\n1. Imagina que ya elegiste la opción A. Quédate ahí unos segundos. ¿Cómo se siente tu cuerpo?\n2. Ahora imagina que elegiste la B. ¿Se siente distinto?\n\nLa opción que te da más calma o alivio puede darte una pista de lo que de verdad quieres.')],
  S=[('social', 'Platica tus opciones con alguien de confianza. A veces, al decirlas en voz alta, te das cuenta de cuál prefieres.'),
     ('autocompasion', 'Si eliges algo y no sale como esperabas, no significa que decidiste mal. Decidiste con lo que sabías en ese momento.'),
     ('planeacion', 'Si hay muchas opciones, quita primero las que de plano no van contigo. Elegir entre dos o tres es mucho más fácil.')])
