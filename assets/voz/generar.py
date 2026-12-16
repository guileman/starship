import json, wave, re, hashlib
from piper import PiperVoice
from piper.config import SynthesisConfig
v = PiperVoice.load('/tmp/voices/es_AR-daniela-high.onnx')
L = json.load(open('/tmp/phrases.json'))
def say(t):
    t = t.replace('Llega el sonido .', 'Llega el sonido.')
    t = re.sub(r'\bbooster\b', 'búster', t, flags=re.I).replace('chopsticks', 'chópstiks').replace('(o ele eme)', ', o ele eme')
    t = t.replace('Mach 1', 'Mach uno').replace('Raptor', 'Ráptor').replace('OLM', 'o ele eme').replace(' g.', ' ges.').replace('40 %', 'cuarenta por ciento')
    return t
cfg = SynthesisConfig(length_scale=0.95)
for i, p in enumerate(L):
    with wave.open(f'/tmp/clips/{i:02d}.wav', 'wb') as w:
        v.synthesize_wav(say(p), w, syn_config=cfg)
print('ok', len(L))
