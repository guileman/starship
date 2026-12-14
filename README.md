# Starship VR — regreso a Starbase

Simulador WebXR (Meta Quest / PC) del aterrizaje de Starship y la captura del Super Heavy en Boca Chica, a escala real.

Misiones: **Nave**, **Booster** (regreso desde 7 km, quemado 13 → 3 motores y captura con los chopsticks, luego el carro lo baja a la mesa) y **Ambos**.

- La simulación arranca a 6 km, al final de la reentrada: la nave cae panza abajo a velocidad terminal, enciende 3 Raptor a 470 m, gira a vertical y aterriza con guiado (3 → 2 → 1 motor).
- Vistas: bajo la plataforma, a la altura de una persona junto a la nave, borde del pad, pie de la torre, plataformas a 45 y 90 m, chopstick a 114 m, azotea a 146 m, debajo de la mesa OLM, médanos de la playa y cámara de persecución.
- El sonido llega con el retardo real según la distancia (343 m/s).
- Terreno procedural parecido a Boca Chica: costa del Golfo, médanos, lagunas y Highway 4.

## Archivos
- `index.html`: el simulador listo (un solo archivo, modelo 3D embebido).
- `src/part-head.html`, `src/part-mid.js`, `src/part-tail.js`: fuentes de la página. `src/sim-core.js` (física de la nave) y `src/booster-core.js` (física y guiado del booster).
- `assets/starbase_model.glb` (nave, OLM, base de la torre) y `assets/booster_model.glb` (Super Heavy), convertidos del proyecto Blender.
- `python3 build.py` regenera `index.html`.

## Controles
PC: arrastrar = mirar · rueda = zoom · WASD = caminar · 1–9, 0 = vistas · R = reiniciar · G = cerca del encendido · Espacio = pausa · F = seguir · +/− = velocidad del tiempo · M = menú · H = telemetría.

Quest: X = menú (apuntar con el control y gatillo) · gatillo der./izq. = vista siguiente/anterior · A = reiniciar · B = pausa · Y = cerca del encendido · stick izq. = caminar · stick der. = girar · click stick izq. = telemetría.
