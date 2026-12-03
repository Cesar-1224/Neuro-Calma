"""Registro y validación de temas para base_conocimiento.json v5 (lo usa construir.py)."""
import re
import unicodedata

TIPOS = {'respiracion', 'movimiento', 'presion', 'sensorial', 'presente', 'pensamiento', 'expresion',
         'social', 'planeacion', 'descanso', 'autocompasion', 'profesional', 'info'}
TEMAS = []
PROBLEMAS = []
_IDS = set()

PROHIBIDO = re.compile(r'(\*\*|\b\d+ ?mg\b|headphones|noise.cancelling|seamless|hack|sony|uniqlo|everlane|warby|axon|brain\.fm|'
                       r'mack\'s|myNoise|wim hof|breathwrk|ESCÚCHAME|\bADHD\b|\bAutism\b|cortisol|hielo)', re.I)


def norm(t):
    t = unicodedata.normalize('NFD', t.lower())
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    return re.sub(r'\s+', ' ', re.sub(r'[^\w\s]', ' ', t)).strip()


def T(id, titulo, kw, R, S=(), Q=(), rel=(), neg=False, calma=None):
    assert id not in _IDS, f'tema repetido: {id}'
    _IDS.add(id)
    assert R, id
    for tipo, resumen, texto in R:
        assert tipo in TIPOS, (id, tipo)
        assert resumen and len(resumen) < 140 and not resumen.endswith('.'), (id, resumen)
        assert 40 <= len(texto) <= 900, (id, len(texto), texto[:60])
        assert not PROHIBIDO.search(texto), (id, PROHIBIDO.search(texto).group(0), texto[:60])
    for tipo, texto in S:
        assert tipo in TIPOS, (id, tipo)
        assert 30 <= len(texto) <= 420, (id, len(texto), texto[:60])
        assert not PROHIBIDO.search(texto), (id, PROHIBIDO.search(texto).group(0), texto[:60])
    # Sin respuestas casi duplicadas dentro del tema
    textos = [norm(x[2]) for x in R] + [norm(x[1]) for x in S]
    for i in range(len(textos)):
        for j in range(i + 1, len(textos)):
            a, b = set(textos[i].split()), set(textos[j].split())
            sim = len(a & b) / max(1, min(len(a), len(b)))
            if sim >= 0.8: PROBLEMAS.append((id, round(sim, 2), textos[i][:70], '||', textos[j][:70]))
    # Prefijos: '~' = palabra débil (lugar o frase genérica, cuenta la mitad); '=' = solo coincidencia exacta.
    kws = list(dict.fromkeys((k[0] if k[:1] in '~=' else '') + norm(k.lstrip('~=')) for k in kw))
    TEMAS.append({
        'id': id, 'titulo': titulo, 'keywords': kws,
        'respuestas': [x[2] for x in R], 'resumenes': [x[1] for x in R], 'tipos': [x[0] for x in R],
        'seguimiento': [x[1] for x in S], 'tipos_seguimiento': [x[0] for x in S],
        'preguntas': list(Q), 'relacionados': list(rel),
        **({'negable': True} if neg else {}),
        **({'calma': calma} if calma is not None else {}),
    })


def X(id, kw=(), R=(), S=(), Q=(), quitar=()):
    """Amplía un tema que ya existe: agrega palabras clave, respuestas, consejos y preguntas AL FINAL
    (las valoraciones guardadas se conservan porque se guardan por posición)."""
    t = next((x for x in TEMAS if x['id'] == id), None)
    assert t, f'no existe el tema {id} (los archivos p1–p4 van antes que los de ampliación)'
    for tipo, resumen, texto in R:
        assert tipo in TIPOS, (id, tipo)
        assert resumen and len(resumen) < 140 and not resumen.endswith('.'), (id, resumen)
        assert 40 <= len(texto) <= 900, (id, len(texto), texto[:60])
        assert not PROHIBIDO.search(texto), (id, PROHIBIDO.search(texto).group(0), texto[:60])
    for tipo, texto in S:
        assert tipo in TIPOS, (id, tipo)
        assert 30 <= len(texto) <= 420, (id, len(texto), texto[:60])
        assert not PROHIBIDO.search(texto), (id, PROHIBIDO.search(texto).group(0), texto[:60])
    viejos = [norm(x) for x in t['respuestas']] + [norm(x) for x in t['seguimiento']]
    nuevos = [norm(x[2]) for x in R] + [norm(x[1]) for x in S]
    for i, a0 in enumerate(nuevos):
        for b0 in viejos + nuevos[i + 1:]:
            a, b = set(a0.split()), set(b0.split())
            sim = len(a & b) / max(1, min(len(a), len(b)))
            if sim >= 0.8: PROBLEMAS.append((id, round(sim, 2), a0[:70], '||', b0[:70]))
    for k in quitar:   # palabras clave que causaban confusiones (se quitan o se vuelven débiles con kw='~…')
        k2 = (k[0] if k[:1] in '~=' else '') + norm(k.lstrip('~='))
        assert k2 in t['keywords'], (id, 'no existe la palabra clave', k)
        t['keywords'].remove(k2)
    for k in kw:
        k2 = (k[0] if k[:1] in '~=' else '') + norm(k.lstrip('~='))
        if k2 not in t['keywords']: t['keywords'].append(k2)
    t['respuestas'] += [x[2] for x in R]; t['resumenes'] += [x[1] for x in R]; t['tipos'] += [x[0] for x in R]
    t['seguimiento'] += [x[1] for x in S]; t['tipos_seguimiento'] += [x[0] for x in S]
    t['preguntas'] += [q for q in Q if q not in t['preguntas']]
