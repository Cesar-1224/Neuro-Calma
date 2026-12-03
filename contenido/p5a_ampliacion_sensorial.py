"""v5.3 — Ampliación: temas sensoriales y de regulación del cuerpo.
Más versiones de cada respuesta y más contexto (escuela, trabajo, casa, transporte; antes y después).
Todo se agrega AL FINAL de cada lista para no mover las valoraciones guardadas."""
from base import X

X('validacion_emocional',
  kw=['no se ni que siento', 'traigo algo', 'ando de malas', 'me siento apagado', 'me siento apagada', 'me siento vacio', 'me siento vacia', 'ando bajoneado', 'ando bajoneada', 'ando medio raro', 'ando medio rara'],
  R=[('expresion', 'ponerle nombre con una escala de colores o del 1 al 10',
      'A veces no hay palabras para lo que sientes, y está bien. Prueba con algo más sencillo:\n• Del 1 al 10, ¿qué tan fuerte está?\n• Si fuera un color, ¿cuál sería?\n• ¿Se siente más como peso, como nudo o como ruido por dentro?\n\nCon cualquiera de esas respuestas ya puedo entenderte mejor y buscar qué te ayuda.'),
     ('autocompasion', 'recordar que un mal día no define quién eres',
      'Un mal día no dice nada malo de ti. Dice que hoy tu cuerpo y tu mente están cargando más de lo normal. Para hoy, la meta no es estar bien: es pasarla lo más amable posible contigo. ¿Qué sería lo mínimo que te haría sentir un poquito mejor en la próxima hora?')],
  S=[('presente', 'Mira a tu alrededor y busca cinco cosas de un mismo color. Es una forma rápida de sacar a la mente del remolino y traerla al lugar donde estás.'),
     ('descanso', 'Si puedes, cancela o pospón una cosa no urgente de hoy. Quitar aunque sea un pendiente le da aire al resto del día.'),
     ('social', 'Contarle a alguien "hoy estoy raro/a, no sé por qué" también cuenta como pedir apoyo. No necesitas tener la explicación completa.')],
  Q=['Si lo pones del 1 al 10, ¿qué tan fuerte está ahorita?'])

X('ruido_oficina',
  kw=['no aguanto el ruido', 'me lastima el ruido', 'me duelen los oidos', 'sonidos me desesperan', 'ruido en el salon', 'ruido en clase', 'ruido en mi casa', 'bulla', 'relajo', 'alboroto'],
  R=[('planeacion', 'en el salón: pedir un lugar lejos del ruido y avisar con anticipación',
      'En la escuela, el ruido suele venir de lo mismo: compañeros platicando, sillas, eco del salón. Algunas ideas concretas:\n• Pide sentarte lejos de la puerta y de las ventanas a la calle\n• Pregunta si puedes usar tapones en exámenes o trabajo individual\n• Ubica un lugar tranquilo para el receso (biblioteca, un pasillo poco usado)\n• Si un profe es de confianza, avísale que el ruido te afecta; no necesitas dar diagnóstico'),
     ('sensorial', 'en casa: crear un rincón con menos sonido y horarios de silencio',
      'Cuando el ruido viene de casa (tele, vecinos, familia), ayuda tener un refugio y acuerdos:\n• Un rincón con cojines, cortinas gruesas o una cobija en la puerta para amortiguar\n• Un ventilador o ruido constante para tapar los ruidos sueltos\n• Acordar con tu familia una o dos horas de volumen bajo\n• Audífonos a la mano para los momentos que no puedes controlar')],
  S=[('presion', 'Cubre tus oídos con las palmas y presiona suave 20 segundos mientras exhalas lento. La presión más el silencio breve ayudan a bajar la alerta.'),
     ('planeacion', 'Anota dos o tres días a qué hora y dónde te molesta más el ruido. Con eso puedes mover lo pesado a otro horario o llevar tus audífonos justo a tiempo.'),
     ('expresion', 'Si alguien hace un sonido que te desespera, prueba una frase corta: "Ese sonido me cuesta mucho, ¿podrías bajarlo un poco?". Pedirlo temprano evita llegar a explotar.')],
  Q=['¿El ruido te afecta más en la escuela, en el trabajo o en casa?'])

X('luz_fluorescente',
  kw=['me molesta la luz', 'luz blanca', 'luz muy fuerte', 'me deslumbra', 'me arden los ojos', 'luces parpadeando', 'foco parpadea', 'mucho sol', 'reflejo', 'brillo de la pantalla'],
  R=[('sensorial', 'en clase u oficina: elegir lugar, usar gorra y bajar el brillo de pantallas',
      'Cuando la luz del salón o la oficina te cansa:\n• Siéntate lejos de la lámpara que parpadea o de la ventana con reflejo\n• Una gorra o visera corta la luz de arriba sin que se note mucho\n• Baja el brillo de la pantalla y usa modo oscuro o filtro cálido\n• Cada hora, mira algo lejano y con poca luz durante un minuto\n\nSi la lámpara parpadea, vale la pena reportarlo: a más personas les afecta.'),
     ('descanso', 'después de mucha luz: penumbra, ojos cerrados y compresa tibia',
      'Si ya te cansó la luz y traes dolor de cabeza o los ojos irritados, dales un descanso de verdad: un cuarto en penumbra, ojos cerrados unos 10 minutos y, si te gusta, una toalla tibia sobre los ojos. Evita la pantalla mientras tanto. Si el dolor es frecuente, coméntalo con un médico.')],
  S=[('planeacion', 'Ten unos lentes oscuros en la mochila o la bolsa, no solo en el carro. Así los tienes justo cuando entras a un lugar muy iluminado.'),
     ('sensorial', 'En casa, cambia uno o dos focos por luz cálida y usa lámparas bajas en la noche en lugar de la luz del techo.')],
  Q=['¿La luz que te molesta es más la del sol, la de los focos o la de las pantallas?'])

X('texturas_sensibles',
  kw=['me pica la ropa', 'no soporto la etiqueta', 'las costuras', 'ropa apretada', 'me molesta la tela', 'calcetines me molestan', 'uniforme me molesta', 'zapatos me molestan'],
  R=[('planeacion', 'con uniforme o ropa obligatoria: capas suaves debajo y ajustes pequeños',
      'Cuando no puedes elegir la ropa (uniforme, ropa de trabajo, ropa formal), los ajustes pequeños ayudan mucho:\n• Una playera suave de algodón debajo, para que la tela áspera no toque la piel\n• Quitar etiquetas con cuidado o voltear la prenda si nadie la ve\n• Calcetines sin costura o al revés\n• Lavar varias veces la ropa nueva antes de usarla para suavizarla\n\nSi es uniforme escolar, se vale preguntar si hay versión de otra tela.'),
     ('presion', 'cuando la piel ya está irritada: presión firme en lugar de roces',
      'Cuando una textura ya te tiene incómodo/a, los roces ligeros suelen empeorarlo y la presión firme lo calma. Prueba apretar tus brazos con las manos, ponerte una cobija pesada encima un rato o cambiarte a la prenda más suave que tengas. Darle a la piel algo predecible le ayuda a soltar la alerta.')],
  S=[('sensorial', 'Haz una lista de las telas y prendas que sí te funcionan. Así, al comprar ropa, ya sabes qué buscar y evitas probar a ciegas.'),
     ('expresion', 'Si alguien insiste en que te pongas algo que te molesta, se vale decir: "No es capricho, esa tela me lastima. ¿Puedo usar esta otra que se ve parecida?".')])

X('olores',
  kw=['me molestan los olores', 'olor muy fuerte', 'perfume fuerte', 'olor a comida', 'olor a cloro', 'huele horrible', 'me marea el olor', 'olor del baño', 'olor a cigarro'],
  R=[('sensorial', 'en transporte o lugares cerrados: un aroma propio y respirar por la boca un momento',
      'En el transporte, el salón o una oficina cerrada, los olores fuertes no se pueden apagar. Lo que sí puedes hacer:\n• Llevar un aroma que te guste (una bolsita de café, una cáscara de naranja o tu propia crema) para olerlo de cerca\n• Respirar unos momentos por la boca mientras te alejas del olor\n• Buscar una ventana o cambiar de lugar si se puede\n• Usar un cubrebocas, que filtra un poco y da sensación de barrera')],
  S=[('planeacion', 'Si el olor de la cocina en casa te cuesta, pide que te avisen antes de cocinar algo fuerte para salir un rato o abrir ventanas.'),
     ('respiracion', 'Cuando un olor te rebasa, exhala largo por la boca, como soplando una vela despacio, tres veces. Reduce cuánto aire entra por la nariz y calma el cuerpo.')])

X('temperatura',
  kw=['mucho calor', 'tengo calor', 'tengo frio', 'me sofoco', 'me asfixia el calor', 'el clima me afecta', 'aire acondicionado', 'me desespera el calor'],
  R=[('sensorial', 'con calor: agua fría en muñecas y nuca, sombra y ropa ligera',
      'El calor puede desregularte mucho, más si ya hay ruido o gente. Para bajar la temperatura rápido:\n• Moja con agua fría tus muñecas, la nuca y la cara\n• Busca sombra o un lugar con aire\n• Toma agua a traguitos, no todo de golpe\n• Afloja o quítate una capa de ropa\n\nSi te sientes muy mal, con mareo o confusión, busca ayuda: el calor extremo también es un riesgo para la salud.')],
  S=[('planeacion', 'En días de calor, mueve lo más pesado de tu día a la mañana o a la tarde-noche, y deja las horas más calientes para algo tranquilo.'),
     ('sensorial', 'Si el aire acondicionado de la oficina o el salón te congela, deja ahí un suéter o una cobija ligera. No tienes que aguantar el frío todo el día.')])

X('sobrecarga_sensorial',
  kw=['todo me molesta', 'todo me satura', 'estoy saturadisimo', 'estoy saturadisima', 'me sobrepasa todo', 'demasiados estimulos', 'mucho estimulo', 'necesito silencio ya'],
  R=[('sensorial', 'en la escuela o el trabajo: salir a un lugar tranquilo con una frase lista',
      'Cuando la sobrecarga te agarra en la escuela o el trabajo, salir unos minutos es regularte, no huir. Ten lista una frase para no tener que pensarla en el momento: "Necesito salir cinco minutos, ahorita regreso". Ve al baño, a un pasillo o afuera, baja estímulos (audífonos, ojos cerrados) y regresa cuando bajes del 7.'),
     ('presente', 'en el transporte: un punto fijo, respiración y cuenta de estaciones',
      'En el metro, el camión o la combi no siempre puedes bajarte. Mientras llegas:\n• Elige un punto fijo y míralo (o cierra los ojos)\n• Exhala más largo de lo que inhalas\n• Cuenta las paradas o estaciones que faltan\n• Agarra algo firme con la mano (el tubo, tu mochila)\n\nCada parada que cuentas es una parada menos.')],
  S=[('planeacion', 'Después de una sobrecarga, anota qué la detonó y cuánto llegó del 1 al 10. En unas semanas vas a ver patrones claros, y eso ayuda a prevenirla.'),
     ('descanso', 'Si tuviste una mañana muy cargada, protege la tarde: menos planes, menos pantallas y un rato a solas. La recuperación también se agenda.')],
  Q=['¿Dónde te pasa más seguido: en la escuela, el trabajo, el transporte o en casa?'])

X('meltdown',
  kw=['me dio un meltdown', 'explote', 'explote en', 'explote con', 'me puse como loco', 'me puse como loca', 'me descontrole', 'perdi el control', 'tuve una crisis', 'no me pude controlar'],
  R=[('autocompasion', 'después: reparar sin castigarte y explicar lo que pasó cuando estés listo/a',
      'Después de un meltdown es común sentir vergüenza o culpa. Un meltdown no es berrinche ni falta de educación: es tu sistema nervioso rebasado. Cuando ya estés en calma, si hace falta, puedes explicar con una frase corta: "Me saturé y perdí el control; no fue contra ti. Lo que me ayuda es…". Reparar no es castigarte; es cuidarte y cuidar la relación.'),
     ('planeacion', 'prevenir: reconocer tus señales previas y tener un plan de salida',
      'Los meltdowns casi siempre avisan antes. Piensa en el último:\n• ¿Qué sentiste antes? (calor, irritación, no tolerar que te hablen)\n• ¿Qué estaba pasando? (ruido, cansancio, cambio de planes)\n• ¿Qué te hubiera ayudado a salir a tiempo?\n\nCon eso arma un plan: señal temprana → acción (salir, audífonos, avisar) → lugar al que ir.')],
  S=[('social', 'Comparte con alguien de confianza tu plan para un meltdown: qué hacer, qué no hacer (por ejemplo, no tocarte ni hablarte mucho) y a dónde llevarte.'),
     ('descanso', 'El día después de un meltdown, baja exigencias. Es normal sentirte agotado/a o con "resaca"; tu cuerpo hizo un gran esfuerzo.')])

X('shutdown',
  kw=['me apague', 'me desconecte', 'no podia hablar', 'me quede en blanco', 'me congele', 'me bloquee'],
  R=[('expresion', 'comunicar sin hablar: tarjetas, señas o mensajes preparados',
      'En un shutdown hablar puede volverse casi imposible, y no es que no quieras. Prepara formas de comunicar sin voz:\n• Una nota en el celular: "Estoy en shutdown, no puedo hablar. Estoy bien, necesito tiempo."\n• Una seña acordada con tu familia o amigos\n• Una tarjeta en la cartera o la mochila\n\nTenerlo listo te quita la presión de explicar en el peor momento.')],
  S=[('descanso', 'Durante un shutdown, menos es más: un lugar tranquilo, poca luz, sin preguntas. Si alguien te acompaña, que solo esté cerca sin exigir respuestas.'),
     ('autocompasion', 'Un shutdown no es flojera ni drama. Es tu cerebro bajando el volumen para protegerse. Cuando regreses, sé amable contigo.')])

X('descanso_sensorial',
  kw=['necesito descansar', 'quiero descansar', 'estoy cansado de todo', 'estoy cansada de todo', 'necesito un respiro', 'recargar pila', 'recargar energia', 'cargar pila'],
  R=[('descanso', 'micro-descansos en un día con clases o trabajo',
      'Si no puedes darte un descanso largo, junta varios pequeños:\n• 2 minutos con los ojos cerrados entre clases o juntas\n• Ir al baño sin prisa y respirar\n• Comer lejos de la pantalla aunque sea 10 minutos\n• Caminar sin audífonos ni celular una cuadra\n\nVarios descansos cortos suman más de lo que parece.'),
     ('planeacion', 'el fin de semana: un bloque sin planes para recuperarte',
      'Si tu semana es muy cargada, aparta en el fin de semana un bloque sin compromisos, aunque sea medio día. Sin visitas, sin pendientes, con tus cosas favoritas y poca estimulación. Proteger ese bloque como si fuera una cita ayuda a llegar al lunes con más batería.')],
  S=[('sensorial', 'Prueba un "descanso de sentidos": una cosa para cada uno. Luz baja para los ojos, silencio o sonido suave para los oídos, algo cómodo para la piel.'),
     ('descanso', 'Recostarte con las piernas en alto contra la pared 5 minutos ayuda a muchas personas a soltar el cuerpo después de un día largo.')])

X('kit_sensorial',
  kw=['que llevo en mi kit', 'que meto en mi mochila', 'kit de calma', 'caja de calma', 'que me ayuda llevar'],
  R=[('planeacion', 'tres kits según el lugar: mochila, trabajo y casa',
      'Puedes tener versiones distintas del kit según dónde estés:\n• Mochila o bolsa: audífonos o tapones, lentes oscuros, algo para las manos, agua y un snack\n• Escuela o trabajo: suéter, una botella de agua, una tarjeta con tu frase para pedir pausa\n• Casa: cobija pesada, luz cálida, tu música o ruido de fondo favorito\n\nRevísalo cada semana para que no falte nada cuando lo necesites.')],
  S=[('sensorial', 'Agrega a tu kit algo de un sentido que casi no usas: un aroma que te guste o un dulce ácido o de menta, que ayuda a "despertar" cuando te desconectas.'),
     ('planeacion', 'Ponle a tu kit una nota con tus tres estrategias que más te funcionan. En una crisis cuesta recordarlas.')])

X('stimming',
  kw=['me muevo mucho', 'muevo la pierna', 'me balanceo', 'aleteo', 'toco cosas', 'juego con mis manos', 'me dicen que deje de moverme'],
  R=[('expresion', 'cuando te piden que dejes de moverte: buscar opciones discretas',
      'Si en la escuela o el trabajo te piden que dejes de moverte, puedes buscar stims más discretos que sigan ayudándote:\n• Apretar una pelota pequeña o plastilina en la bolsa\n• Mover los dedos de los pies dentro del zapato\n• Frotar una tela suave o un llavero\n• Presionar las palmas una contra otra\n\nY en los lugares donde puedes ser tú, muévete libre.')],
  S=[('autocompasion', 'Moverte no te hace raro/a. Es una herramienta que tu cuerpo eligió para regularse. Si no lastima a nadie, no tienes por qué esconderlo.'),
     ('movimiento', 'Si notas que haces más stimming en ciertos momentos, puede ser una señal temprana de saturación. Es buen momento para una pausa.')])

X('tecnicas_respiracion',
  kw=['como respiro', 'ejercicio de respiracion', 'no puedo respirar bien', 'respiracion para calmarme', 'respirar lento'],
  R=[('respiracion', 'respiración con los dedos: subir al inhalar, bajar al exhalar',
      'Si contar te cuesta, usa tu mano: con el dedo de la otra mano recorre el contorno de tus dedos. Al subir por un dedo inhalas, al bajar exhalas. Cinco dedos son cinco respiraciones. Ver y sentir el movimiento ayuda a que la mente no se vaya.'),
     ('respiracion', 'antes de algo difícil: tres exhalaciones largas en el camino',
      'Antes de entrar a un examen, una junta o un lugar lleno, haz tres exhalaciones largas en el camino: inhala normal y exhala lento como si empañaras un vidrio. No necesitas que nadie lo note. Llegar con el cuerpo un poco más calmado hace mucha diferencia.')],
  S=[('respiracion', 'Si respirar profundo te pone más ansioso/a, no lo fuerces. Solo alarga un poco la exhalación; con eso basta.'),
     ('presente', 'Junta respiración y tacto: inhala apretando los puños, exhala soltándolos. Tres veces.')])

X('mindfulness_regulacion',
  kw=['como estar en el presente', 'meditar me cuesta', 'no puedo meditar', 'atencion plena', 'calmar la mente'],
  R=[('presente', 'atención plena en una tarea diaria en lugar de meditar quieto/a',
      'Si meditar quieto/a no es lo tuyo, no pasa nada. Puedes practicar atención plena en algo que ya haces: lavarte las manos, comer una fruta, caminar a la tienda. Pon toda tu atención en lo que sientes, hueles y ves durante un par de minutos. Cuando la mente se vaya, solo regrésala. Eso ya es practicar.')],
  S=[('presente', 'Elige un sonido del lugar y síguelo con atención 30 segundos: dónde empieza, cómo cambia, cuándo termina.'),
     ('movimiento', 'Camina despacio diez pasos sintiendo cada pie al apoyarse. Es una forma de meditar en movimiento.')])

X('interocepcion',
  kw=['no se si tengo hambre', 'se me olvida comer', 'se me olvida tomar agua', 'no siento cuando estoy cansado', 'no siento cuando estoy cansada', 'no me doy cuenta'],
  R=[('planeacion', 'recordatorios externos para lo que el cuerpo no avisa a tiempo',
      'Si tu cuerpo no te avisa bien cuando tienes hambre, sed o cansancio, apóyate en avisos de fuera:\n• Alarmas suaves para comer y tomar agua\n• Una botella a la vista en tu escritorio\n• Revisar "¿comí, bebí, fui al baño?" cada vez que cambias de actividad\n\nNo es fallar: es darle al cuerpo una ayuda que le funciona mejor.')],
  S=[('presente', 'Haz un "chequeo de cuerpo" de 30 segundos: ¿cómo están tu estómago, tu garganta, tus hombros y tus ojos? Nombrar lo que notas mejora la conexión con el cuerpo.')])

X('comida_sensorial',
  kw=['no me gusta como se siente la comida', 'que comer', 'no se que comer', 'texturas de la comida', 'comer por las texturas', 'no me gustan las texturas al comer', 'como siempre lo mismo', 'pocas comidas', 'me dan asco las texturas'],
  R=[('planeacion', 'en comidas fuera de casa: revisar el menú antes y llevar algo seguro',
      'Comer en fiestas, restaurantes o con otras personas puede estresar si no sabes qué habrá. Ayuda:\n• Revisar el menú antes, si se puede\n• Comer algo seguro antes de ir\n• Llevar un snack que sepas que te gusta\n• Tener lista una frase: "Ya comí, gracias, solo voy a tomar algo"')],
  S=[('autocompasion', 'Comer siempre tus mismas comidas seguras no es malo. Si te preocupa la nutrición, un profesional de la salud puede ayudarte a ampliar opciones poco a poco y sin presión.')])

X('contacto_fisico',
  kw=['no me gusta que me abracen', 'no me gusta que me toquen', 'me incomodan los abrazos', 'saludos de beso', 'me empujan en el metro'],
  R=[('expresion', 'en saludos y reuniones: ofrecer una alternativa antes del abrazo',
      'En fiestas o reuniones, el saludo de beso o abrazo puede ser difícil. Una idea es adelantarte con otra forma de saludo: levantar la mano, chocar el puño o saludar de lejos con una sonrisa. Si alguien insiste, puedes decir con calma: "Prefiero saludar así, no es nada personal". Tu cuerpo es tuyo y se vale cuidarlo.')],
  S=[('sensorial', 'En el transporte lleno, ponte la mochila al frente y busca una esquina o pegarte a una pared: reduce los roces por varios lados.')])

X('pantallas_digital',
  kw=['no puedo dejar el celular', 'paso mucho tiempo en redes', 'me la paso en el celular', 'tiktok', 'scroll infinito', 'me desvelo con el celular'],
  R=[('planeacion', 'antes de dormir: una hora sin pantalla con un sustituto tranquilo',
      'Si el celular te quita sueño, no basta con "dejarlo": ayuda cambiarlo por otra cosa tranquila. Una hora antes de dormir, deja el celular cargando lejos de la cama y elige algo para ese rato: leer, dibujar, escuchar música suave, armar algo con las manos. Si al principio solo logras 15 minutos, también cuenta.')],
  S=[('sensorial', 'Pon tu celular en escala de grises unos días. Muchas personas notan que les llama menos la atención y que se cansan menos los ojos.'),
     ('pensamiento', 'Antes de abrir una app pregúntate: "¿Qué busco aquí: descansar, distraerme o evitar algo?". Saberlo ayuda a elegir mejor.')])

X('musica_regulacion',
  kw=['que musica me ayuda', 'musica para calmarme', 'musica para concentrarme', 'escuchar musica me ayuda'],
  R=[('sensorial', 'listas según el estado: para calmarte, para concentrarte y para recargar',
      'Prepara tres listas para no tener que elegir en el momento difícil:\n• Calma: lenta, sin letra o con letra conocida, volumen bajo\n• Concentración: instrumental, ritmo constante, sin cambios bruscos\n• Recarga: tus canciones favoritas, para cuando necesitas ánimo\n\nEn un mal momento, solo le das reproducir a la que toca.')],
  S=[('expresion', 'Cantar en voz alta (o tararear) ayuda a regular la respiración y soltar tensión. Si estás en un lugar donde se puede, inténtalo.')])

X('movimiento_ejercicio',
  kw=['necesito moverme', 'no puedo estar quieto', 'no puedo estar quieta', 'energia acumulada', 'quiero hacer ejercicio'],
  R=[('movimiento', 'movimientos rápidos en lugares donde no puedes salir',
      'Si estás en clase, en la oficina o en casa sin poder salir, algunos movimientos discretos ayudan a soltar energía:\n• Empujar con fuerza las palmas contra el escritorio 10 segundos\n• Levantarte por agua o ir al baño caminando un poco más lejos\n• Subir y bajar escaleras una vez\n• Estirar brazos y cuello en tu lugar')],
  S=[('movimiento', 'Saltar en tu lugar 30 segundos o bailar una canción completa puede cambiar tu estado de ánimo más rápido que pensarlo.')])

X('dormir_mejor',
  kw=['no puedo dormir', 'me despierto mucho', 'duermo mal', 'me cuesta dormirme', 'insomnio', 'no descanso al dormir'],
  R=[('sensorial', 'ajustar el cuarto: oscuridad, sonido constante y la cobija adecuada',
      'Un cuarto amigable con los sentidos ayuda mucho a dormir:\n• Oscuridad: cortinas gruesas o un antifaz\n• Sonido: un ventilador o ruido constante para tapar ruidos sueltos\n• Temperatura: un poco fresco\n• Peso: a muchas personas les ayuda una cobija pesada o varias cobijas\n\nCambia una cosa a la vez para saber qué te funciona.')],
  S=[('planeacion', 'Si te despiertas pensando en pendientes, deja una libreta junto a la cama. Anótalos y dile a tu mente: "Mañana me encargo".'),
     ('descanso', 'Si una noche dormiste mal, una siesta corta de 20 minutos antes de las 4 de la tarde ayuda sin quitarte el sueño de la noche.')])

X('tension_corporal',
  kw=['tengo el cuerpo tenso', 'me duele el cuello', 'me duele la espalda', 'aprieto los dientes', 'hombros tensos'],
  R=[('movimiento', 'soltar en cadena: hombros, mandíbula, manos y estómago',
      'La tensión se acumula en los mismos lugares. Hazles una revisión rápida:\n1. Sube los hombros a las orejas, aguanta 3 segundos y suéltalos\n2. Abre la boca y mueve la mandíbula de lado a lado\n3. Aprieta los puños y suéltalos\n4. Afloja el estómago y exhala largo\n\nRepite dos veces. Funciona en cualquier lugar.')],
  S=[('presion', 'Pon una toalla tibia o una bolsa de semillas caliente sobre los hombros 10 minutos. El calor y el peso ayudan a soltar.')])
