# Starship VR — regreso a Starbase

Simulador WebXR (Meta Quest / PC) del aterrizaje de Starship y la captura del Super Heavy en Boca Chica, a escala real.

Misiones: **Nave**, **Booster** (regreso desde 7 km, quemado 13 → 5 → 3 motores y captura con los chopsticks, luego el carro lo baja a la mesa) y **Ambos**.

- La simulación arranca a 6 km, al final de la reentrada: la nave cae panza abajo a velocidad terminal, enciende 3 Raptor a 470 m, gira a vertical y aterriza con guiado (3 → 2 → 1 motor).
- Arranque configurable hasta 30 km (nave) y 25 km (booster); el estampido sónico suena cuando el vehículo pasa de supersónico a subsónico.
- Mapa hasta el horizonte con bruma, nubes (cúmulos y cirros), estelas de condensación en la caída y velo de condensación al cruzar nubes.
- Telemetría estilo SpaceX (velocidad, altitud, motores encendidos, reloj T+ y minimapa).
- Vistas realistas: cámaras remotas del pad (150 m) y de la torre (200 m), junto a la nave posada (30 m), cámaras en la torre (45 m, 90 m, chopstick, azotea), playa (1,2 km), prensa en Highway 4 (4 km), público en South Padre Island (8 km) y cámaras de persecución.
- El sonido llega con el retardo real según la distancia (343 m/s).
- Mensajes explicativos de cada evento (caída, chequeo de cardanes, encendido, giro, cortes de motores, aterrizaje, captura, estampido) y aviso de cuándo llega cada sonido a la cámara elegida.
- Los mensajes se leen en voz alta con estilo de radio: voz neuronal Piper "Daniela" (es_AR, licencia del proyecto piper-voices) grabada de antemano en `assets/voz` y filtrada como radio en vivo, con squelch, pitidos y estática (tecla V o botones en Sonido para desactivar). `assets/voz/generar.py` regenera las grabaciones si cambian los textos.
- Telemetría detallada (izquierda, H) y menú (derecha, M) como paneles colapsables, con secciones que se abren y cierran.
- Título "Simulador de Starship VR" arriba al centro y selector de cámaras con íconos de línea fina flotando a la derecha (nombre al pasar el mouse, teclas 1–9 y 0).
- Barra flotante de misión (Nave, Booster, Ambos, Reiniciar, Cerca del encendido) abajo al centro.
- Modo celular automático (pantallas de menos de 520 px de alto o 760 px de ancho): sin mensajes en pantalla ni título, ventana de persecución, íconos y barra de misión compactos.
- Más instalaciones de Starbase: Pad 2 (torre, OLM-B con zanja de llamas, tanques horizontales y diluvio) en su ubicación real, planta de separación de aire, vaporizadores y agua de diluvio del Pad 1, sitio de pruebas Massey's y sitio de producción (Mega Bay 1 y 2, High Bay, Mid Bay, Starfactory, Gigabay, Stargate, Rocket Garden y granja solar) en ubicaciones aproximadas.
- Nube de condensación en cada extremo del vehículo al bajar de Mach 1 (1–2 s, latido aleatorio), solo con aire húmedo.
- Estelas de condensación y nubes de choque según la humedad del aire: plenas bajo 2 km, decrecen hasta desaparecer a 8 km.
- Vista por defecto: Prensa — Highway 4, con zoom automático suave: predominan los planos medios; abiertos (a veces con el suelo) y cerrados cortos (3–5 s); se pausa 15 s si se usa el zoom a mano.
- Voz: avisos cortos en cada evento (estilo control de misión) y comentarios técnicos en los tramos tranquilos, sin pisar los eventos. Volumen propio (35 % por defecto), más bajo que los motores.
- Giro de la nave: primero encienden los Raptor y se inclinan los cardanes, después la nave rota suave (perfil de jerk acotado, ≈50°/s máx.) con un pequeño sobrepaso. Encendido por defecto a 700 m (rango real del giro: ~300 m a 2,4 km).
- Naves sin transparencias con zoom grande: se dibujan (con la torre) en una pasada de profundidad precisa.
- Segunda cámara de prensa a 4 km, girada 90° en sentido antihorario alrededor del sitio.
- Portada de inicio con imagen propia (`assets/portada.jpg`).
- Foto satelital hasta el horizonte (nivel z8, ≈840 km) y bruma que se aclara con la altura.
- Ventanas sin parpadeo: el paisaje y el vehículo se dibujan en dos pasadas con planos cercanos distintos.
- Texturas del casco: losetas hexagonales con juntas y variación de tono; acero con anillos soldados, costuras, remaches y pulido (también en el booster).
- Seguimiento de cámara centrado en el vehículo real (acostado o vertical) y con anticipo, más firme con zoom.
- Cámara onboard (O) debajo de la de persecución: montada al costado del vehículo mirando hacia la cola, con vibración según los motores.
- Ventana de persecución (P): una cámara fija al vehículo en una esquina, también como panel en VR.
- Terreno: foto satelital real (Esri World Imagery, se descarga al abrir; mar y lagunas se detectan de la foto, con ajuste de alineación en el menú) o procedural parecido a Boca Chica.
- Sonido fuerte con graves, saturación y paneo; estampido sónico doble del booster y de la nave que llega con el retardo real y sacude la cámara (vibración de los controles en VR).

## Archivos
- `index.html`: el simulador listo (un solo archivo, modelo 3D embebido).
- `src/part-head.html`, `src/part-mid.js`, `src/part-tail.js`: fuentes de la página. `src/sim-core.js` (física de la nave) y `src/booster-core.js` (física y guiado del booster).
- `assets/starbase_model.glb` (nave, OLM, base de la torre) y `assets/booster_model.glb` (Super Heavy), convertidos del proyecto Blender.
- `python3 build.py` regenera `index.html`.

## Controles
PC: arrastrar = mirar · rueda = zoom · WASD = caminar · 1–9, 0 = vistas · R = reiniciar · G = cerca del encendido · Espacio = pausa · F = seguir · +/− = velocidad del tiempo · M = menú · H = telemetría.

Quest: X = menú (apuntar con el control y gatillo) · gatillo der./izq. = vista siguiente/anterior · A = reiniciar · B = pausa · Y = cerca del encendido · stick izq. = caminar · stick der. = girar · click stick izq. = telemetría.
