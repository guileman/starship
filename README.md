# Starship VR — aterrizaje en Starbase

Simulador WebXR (Meta Quest / PC) del aterrizaje de Starship en Boca Chica, a escala real.

- La simulación arranca a 6 km, al final de la reentrada: la nave cae panza abajo a velocidad terminal, enciende 3 Raptor a 470 m, gira a vertical y aterriza con guiado (3 → 2 → 1 motor).
- Vistas: bajo la plataforma, a la altura de una persona junto a la nave, borde del pad, pie de la torre, plataformas a 45 y 90 m, chopstick a 114 m, azotea a 146 m, debajo de la mesa OLM, médanos de la playa y cámara de persecución.
- El sonido llega con el retardo real según la distancia (343 m/s).
- Terreno procedural parecido a Boca Chica: costa del Golfo, médanos, lagunas y Highway 4.

## Archivos
- `index.html`: el simulador listo (un solo archivo, modelo 3D embebido).
- `src/index.src.html` + `src/sim-core.js`: fuentes. `assets/starbase_model.glb`: nave, OLM y base de la torre (convertidos del proyecto Blender).
- `python3 build.py` regenera `index.html`.

## Controles
PC: arrastrar = mirar · WASD = caminar · 1–9, 0 = vistas · R = reiniciar · G = cerca del giro · Espacio = pausa · F = seguir nave · +/− = velocidad del tiempo.

Quest: gatillo der./izq. = vista siguiente/anterior · A = reiniciar · B = pausa · X = velocidad · Y = cerca del giro · stick izq. = caminar · stick der. = girar · click stick izq. = panel.
