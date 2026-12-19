// ---------------------------------------------------------------- constantes del mundo
const SITE = new THREE.Vector3(0, 0, -260);        // centro de la mesa de lanzamiento (OLM)
const TOWER_X = -33.9, TOWER_HALF = 7.5, TOWER_TOP = 145.7;
const CHOP_Y = 100;                                   // altura del carro en la captura
const PIN_UNDER = 65.88, RAIL_TOP = 2.75;            // perno de captura del booster / riel del chopstick
const CHOP_REST = 26.46 + PIN_UNDER - RAIL_TOP;      // carro con el booster apoyado en la mesa
const BOOSTER_REST_Y = 26.46;
const ROAD_Z = -760;                                  // Highway 4
const SHIP_Y_OFF = 1.6;                               // el casco arranca 1,6 m sobre el pie de las patas
const NOZZLES = [[1.00, 0.58], [-1.02, 0.58], [-0.01, -1.18]]; // Raptor nivel del mar (x,z) en el modelo
const NOZZLE_Y = 1.07 + SHIP_Y_OFF;
const DEG = Math.PI / 180;
const towerLOD = { basic: null, detail: null };   // torre del Pad 1: reticulado simple (básico) o el real del modelo (detallado)

// ---------------------------------------------------------------- renderer / escena
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.55;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFoveation?.(1);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.25, 420000);
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
camera.position.set(0, 1.7, 0);
camera.rotation.order = 'YXZ';

// ---------------------------------------------------------------- utilidades de ruido
function hash2(i, j) { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
function fbm(x, z, o = 4) { let s = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++) { s += a * vnoise(x * f, z * f); f *= 2.03; a *= 0.5; } return s; }
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- cielo, sol y entorno
const sky = new Sky(); sky.scale.setScalar(45000); sky.renderOrder = -20;
const su = sky.material.uniforms;
su.turbidity.value = 5.5; su.rayleigh.value = 1.4; su.mieCoefficient.value = 0.005; su.mieDirectionalG.value = 0.8;
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, (90 - 32) * DEG, 290 * DEG);
su.sunPosition.value.copy(sunDir);
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
// suelo para los reflejos: sin esto el acero refleja el cielo bajo el horizonte (casi negro) y la nave se ve oscura desde abajo
const envGround = new THREE.Mesh(new THREE.CircleGeometry(40000, 48), new THREE.MeshBasicMaterial({ color: 0x7a7460 }));
envGround.rotation.x = -Math.PI / 2; envGround.position.y = -60; envScene.add(envGround);
function rebuildEnv() {
  envScene.add(sky);
  const old = scene.environment;
  scene.environment = pmrem.fromScene(envScene, 0, 0.1, 50000).texture;
  old?.dispose();
  scene.add(sky);
}
rebuildEnv();
scene.environmentIntensity = 0.9;
scene.fog = new THREE.FogExp2(0xb9c6d2, 0.000042);   // bruma: el horizonte se pierde a ~50 km

const sun = new THREE.DirectionalLight(0xfff2e0, 3.2);
sun.position.copy(sunDir).multiplyScalar(2000);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const shc = sun.shadow.camera; shc.left = -240; shc.right = 240; shc.top = 240; shc.bottom = -240; shc.near = 10; shc.far = 5000;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbfd6ff, 0x8a7a5c, 0.6); scene.add(hemi);
function aimShadow(center) { // la sombra sigue la zona de interés
  sun.target.position.copy(center); sun.position.copy(center).addScaledVector(sunDir, 2000);
}
aimShadow(new THREE.Vector3(-10, 0, -130));

// ---------------------------------------------------------------- terreno (Boca Chica)
const coastX = z => 1300 + 80 * Math.sin(z / 900) + 30 * Math.sin(z / 260 + 1.3);
// costa lejana: igual que la cercana dentro de la grilla y, afuera, con la curva del Golfo (Texas hacia el noroeste) y ondulaciones
const coastFar = z => coastX(z) + sstep(8000, 14000, Math.abs(z)) * (-0.2 * Math.max(0, -z - 9000) + 0.1 * Math.max(0, z - 9000) + 600 * Math.sin(z / 23000) + 250 * Math.sin(z / 7100 + 2));
const COAST_GLSL = `float coastF(float z){ float c = 1300.0 + 80.0 * sin(z / 900.0) + 30.0 * sin(z / 260.0 + 1.3);
  float w = smoothstep(8000.0, 14000.0, abs(z));
  return c + w * (-0.2 * max(0.0, -z - 9000.0) + 0.1 * max(0.0, z - 9000.0) + 600.0 * sin(z / 23000.0) + 250.0 * sin(z / 7100.0 + 2.0)); }`;
function siteMask(x, z) {
  const a = 1 - sstep(130, 175, Math.hypot(x, z));                                   // pad
  const bx = Math.max(-140 - x, 0, x - 110), bz = Math.max(SITE.z - 120 - z, 0, z - (SITE.z + 115));
  const b = 1 - sstep(0, 40, Math.hypot(bx, bz));                                     // explanada de la torre
  const cx = Math.max(Math.abs(x) - 25, 0), cz = Math.max(SITE.z - z, 0, z);
  const c = 1 - sstep(0, 25, Math.hypot(cx, cz));                                     // camino pad–torre
  // Pad 2 (OLP-2, ≈357 m al oeste y 63 m al norte de la OLM-A) y planta de separación de aire
  const ex = Math.max(-615 - x, 0, x + 245), ez = Math.max(SITE.z - 175 - z, 0, z - (SITE.z + 95));
  const e = 1 - sstep(0, 35, Math.hypot(ex, ez));
  const fx = Math.max(Math.abs(x + 190) - 70, 0), fz = Math.max(Math.abs(z - SITE.z + 20) - 12, 0);
  const f = 1 - sstep(0, 15, Math.hypot(fx, fz));                                     // camino entre pads
  const gx = Math.max(Math.abs(x + 1500) - 85, 0), gz = Math.max(Math.abs(z - (ROAD_Z + 180)) - 65, 0);
  const g = 1 - sstep(0, 25, Math.hypot(gx, gz));                                     // Massey's
  const px = Math.max(-2840 - x, 0, x + 2200), pz = Math.max(ROAD_Z - 190 - z, 0, z - (ROAD_Z + 160));
  const pr = 1 - sstep(0, 30, Math.hypot(px, pz));                                    // sitio de producción
  return Math.max(a, b, c, e, f, g, pr);
}
function lagoonAmt(x, z) {
  const far = sstep(380, 650, Math.hypot(x + 40, z + 130));
  const n = fbm(x * 0.0016 + 7.3, z * 0.0016 - 2.1, 4) + (x < -1500 ? 0.12 : 0) + (z > 1400 ? 0.1 : 0);
  return sstep(0.3, 0.42, n) * far;
}
function terrainH(x, z) {
  const d = coastX(z) - x;   // >0 tierra adentro
  let h;
  if (d < 0) h = Math.max(-14, -1.2 + d * 0.03);
  else if (d < 70) h = -1.2 + d * (1.25 / 70);
  else if (d < 330) {
    const t = (d - 70) / 260;
    const dune = fbm(x * 0.011, z * 0.011, 3) * 0.5 + 0.5;
    h = 0.05 + Math.sin(t * Math.PI) * (1.5 + 5.5 * dune) * (0.6 + 0.4 * Math.sin(t * Math.PI * 3 + z * 0.01)) + fbm(x * 0.05, z * 0.05, 2) * 0.5;
    h = Math.max(h, 0.05);
  } else {
    h = 0.55 + fbm(x * 0.02, z * 0.02, 3) * 0.3;
    const lg = lagoonAmt(x, z);
    h = lerp(h, -3.0, lg);
  }
  const sm = siteMask(x, z); h = lerp(h, 0, sm);
  if (d > 40) { const rm = 1 - sstep(8, 22, Math.abs(z - ROAD_Z)); h = lerp(h, 0.45, rm); }
  return h;
}
function terrainColor(x, z, h, out) {
  const d = coastX(z) - x, n = fbm(x * 0.08, z * 0.08, 2), n2 = fbm(x * 0.006 + 3, z * 0.006, 3);
  let r, g, b;
  if (h < -1.15 && d < 0) { r = 0.55; g = 0.52; b = 0.44; }            // fondo marino somero
  else if (d < 70) { const w = sstep(0, 25, d); r = lerp(0.56, 0.86, w); g = lerp(0.52, 0.79, w); b = lerp(0.44, 0.64, w); } // playa
  else if (d < 330) {                                                     // médanos con matorral
    const veg = sstep(0.0, 0.35, n2 + n * 0.3) * sstep(90, 160, d);
    r = lerp(0.84, 0.47, veg); g = lerp(0.77, 0.49, veg); b = lerp(0.62, 0.32, veg);
  } else {
    const lg = h < -0.3 ? 1 : 0;
    const veg = sstep(-0.2, 0.3, n2 + n * 0.25);
    r = lerp(0.70, 0.50, veg); g = lerp(0.66, 0.50, veg); b = lerp(0.55, 0.34, veg);
    if (lg) { r = 0.46; g = 0.44; b = 0.38; }
    const salt = sstep(0.25, 0.5, fbm(x * 0.0035 + 11, z * 0.0035, 2)) * (1 - veg) * 0.25;
    r = lerp(r, 0.86, salt); g = lerp(g, 0.84, salt); b = lerp(b, 0.78, salt);
  }
  const sm = siteMask(x, z);
  r = lerp(r, 0.58, sm * 0.92); g = lerp(g, 0.57, sm * 0.92); b = lerp(b, 0.54, sm * 0.92);
  if (d > 40) { const rm = 1 - sstep(6, 9, Math.abs(z - ROAD_Z)); r = lerp(r, 0.2, rm); g = lerp(g, 0.2, rm); b = lerp(b, 0.21, rm); }
  const k = 1 + n * 0.08; out[0] = r * k; out[1] = g * k; out[2] = b * k;
}
function makeNoiseTex(size, amp, seed = 0, base = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), im = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const x = i % size, y = (i / size) | 0;
    const v = base + amp * (0.6 * vnoise(x * 0.09 + seed, y * 0.09) + 0.4 * (hash2(x + seed, y) * 2 - 1));
    im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = clamp(v, 0, 255); im.data[i * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let terrain, scrubMesh;
// color de la tierra a gran escala (para la tierra lejana y el borde de la grilla): vegetación, salitrales y bañados
function farColor(x, z, out) {
  const v = fbm(x * 0.00035 + 3.1, z * 0.00035, 4), w = fbm(x * 0.0006 - 7.7, z * 0.0006 + 1.3, 4), sa = fbm(x * 0.0009 + 11, z * 0.0009 - 4, 3);
  let r = 0.62, g = 0.59, b = 0.47;
  const veg = sstep(-0.15, 0.35, v); r = lerp(r, 0.46, veg); g = lerp(g, 0.48, veg); b = lerp(b, 0.32, veg);
  const salt = sstep(0.2, 0.45, sa) * (1 - veg); r = lerp(r, 0.8, salt * 0.6); g = lerp(g, 0.78, salt * 0.6); b = lerp(b, 0.7, salt * 0.6);
  const wet = sstep(0.32, 0.42, w); r = lerp(r, 0.15, wet); g = lerp(g, 0.3, wet); b = lerp(b, 0.38, wet);
  out[0] = r; out[1] = g; out[2] = b; return out;
}
const WMASK = { uSat: { value: 0 } }, farStrips = [];
{
  const N = 300, R = 9000, a = 0.14;
  const map = (u, c) => c + R * Math.sign(u) * (a * Math.abs(u) + (1 - a) * Math.abs(u) ** 3);
  const pos = new Float32Array((N + 1) * (N + 1) * 3), col = new Float32Array(pos.length), uv = new Float32Array((N + 1) * (N + 1) * 2);
  const tmp = [0, 0, 0];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const k = j * (N + 1) + i;
    const x = map(i / N * 2 - 1, 450), z = map(j / N * 2 - 1, -150);
    let h = terrainH(x, z);
    // borde de la grilla: se funde con la tierra lejana (solo tierra adentro)
    const edge = sstep(0.72, 0.985, Math.max(Math.abs(x - 450), Math.abs(z + 150)) / R) * sstep(300, 600, coastX(z) - x);
    h = lerp(h, 0.45, edge);
    terrainColor(x, z, h, tmp);
    if (edge > 0) { const fc = farColor(x, z, [0, 0, 0]); tmp[0] = lerp(tmp[0], fc[0], edge); tmp[1] = lerp(tmp[1], fc[1], edge); tmp[2] = lerp(tmp[2], fc[2], edge); }
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; col[k * 3] = tmp[0]; col[k * 3 + 1] = tmp[1]; col[k * 3 + 2] = tmp[2];
    uv[k * 2] = x / 6; uv[k * 2 + 1] = z / 6;
  }
  const idx = new Uint32Array(N * N * 6); let p = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a0 = j * (N + 1) + i, b0 = a0 + 1, c0 = a0 + N + 1, d0 = c0 + 1;
    idx[p++] = a0; idx[p++] = c0; idx[p++] = b0; idx[p++] = b0; idx[p++] = c0; idx[p++] = d0;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: makeNoiseTex(256, 22, 1, 228) });
  terrain = new THREE.Mesh(geo, mat); terrain.receiveShadow = true;
  terrain.userData.orig = { pos: pos.slice(), col: col.slice() };
  scene.add(terrain);
}
// mapa de normales de olas, periódico (suma de ondas con frecuencias enteras → se repite sin costuras)
function makeWaterNormal(size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), im = g.createImageData(size, size);
  const W = []; for (let k = 0; k < 14; k++) { const a = Math.random() * Math.PI * 2, f = 1 + Math.floor(Math.random() * 6); W.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f) || 1, 1 / (1 + f), Math.random() * 6.28]); }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let dx = 0, dy = 0; const u = x / size * Math.PI * 2, v = y / size * Math.PI * 2;
    for (const [kx, ky, A, ph] of W) { const cs = Math.cos(kx * u + ky * v + ph) * A; dx += cs * kx; dy += cs * ky; }
    const n = new THREE.Vector3(-dx * 0.12, -dy * 0.12, 1).normalize(), i = (y * size + x) * 4;
    im.data[i] = (n.x * 0.5 + 0.5) * 255; im.data[i + 1] = (n.y * 0.5 + 0.5) * 255; im.data[i + 2] = (n.z * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// Mar del Golfo y lagunas (un solo plano de agua)
const water = new THREE.Mesh(new THREE.PlaneGeometry(800000, 800000), new THREE.MeshStandardMaterial({
  color: 0x316a78, roughness: 0.34, metalness: 0.0, envMapIntensity: 0.8, polygonOffset: false, normalMap: makeWaterNormal(256), normalScale: new THREE.Vector2(0.35, 0.35)
}));
water.material.normalMap.colorSpace = THREE.NoColorSpace;
water.material.normalMap.repeat.set(6000, 6000); water.material.normalMap.anisotropy = 4;
water.rotation.x = -Math.PI / 2; water.position.y = -1.2;
// el mar se pinta primero y sin escribir profundidad: la tierra (cercana o lejana) siempre queda encima.
// Así, visto desde muy alto, no hay pelea de profundidad entre el mar y la tierra baja de la costa (triángulos azules que parpadean).
water.material.depthWrite = false; water.renderOrder = -10;
// Máscara de tierra: el agua no se dibuja donde el terreno está por encima del nivel del mar.
// Evita que el océano "pinche" a través de la tierra por falta de precisión de profundidad vista desde lo alto.
{
  const N = 512, X0 = -8550, X1 = 9450, Z0 = -9150, Z1 = 8850;
  const data = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = X0 + (i + 0.5) / N * (X1 - X0), z = Z0 + (j + 0.5) / N * (Z1 - Z0);
    data[j * N + i] = terrainH(x, z) > -0.75 ? 255 : 0;
  }
  const maskTex = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.UnsignedByteType);
  WMASK.tex = maskTex; WMASK.data = data; WMASK.orig = data.slice(); Object.assign(WMASK, { N, X0, X1, Z0, Z1 });
  maskTex.magFilter = THREE.LinearFilter; maskTex.minFilter = THREE.LinearFilter; maskTex.needsUpdate = true;
  water.material.onBeforeCompile = (sh) => {
    sh.uniforms.uMask = { value: maskTex }; sh.uniforms.uSatOnW = WMASK.uSat;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWXZ;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWXZ; uniform sampler2D uMask; uniform float uSatOnW;\n' + COAST_GLSL)
      .replace('void main() {', `void main() {
  vec2 muv = vec2((vWXZ.x - (${X0}.0)) / ${X1 - X0}.0, (vWXZ.y - (${Z0}.0)) / ${Z1 - Z0}.0);
  bool inside = muv.x > 0.0 && muv.x < 1.0 && muv.y > 0.0 && muv.y < 1.0;
  if (inside && texture2D(uMask, muv).r > 0.5) discard;
  if (!inside && uSatOnW < 0.5 && vWXZ.x < coastF(vWXZ.y)) discard;   // con foto: el agua sigue debajo de toda la tierra lejana`);
  };
  // tierra lejana fuera de la grilla del terreno (oeste, norte y sur), para que el horizonte sea continuo
  // textura única de 160 × 160 km con el mismo patrón que el borde de la grilla (colores en lineal → se guardan como sRGB)
  const FR = 80000, FN = 1024;
  const fcv = document.createElement('canvas'); fcv.width = fcv.height = FN; const fg = fcv.getContext('2d'), fim = fg.createImageData(FN, FN), fo = [0, 0, 0];
  const toS = v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
  for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) {
    farColor(-FR + (i + 0.5) / FN * 2 * FR, -FR + (j + 0.5) / FN * 2 * FR, fo);
    const k = (j * FN + i) * 4; fim.data[k] = toS(fo[0]); fim.data[k + 1] = toS(fo[1]); fim.data[k + 2] = toS(fo[2]); fim.data[k + 3] = 255;
  }
  fg.putImageData(fim, 0, 0);
  const farTex = new THREE.CanvasTexture(fcv); farTex.colorSpace = THREE.SRGBColorSpace; farTex.flipY = false; farTex.anisotropy = 4;
  const farMat = new THREE.MeshLambertMaterial({ map: farTex, color: new THREE.Color(0.78, 0.78, 0.78) });   // igual brillo que el terreno (que se multiplica por su textura de detalle)
  // tierra lejana: una sola malla que sigue la costa (filas en z, columnas en x hasta la costa); la grilla de detalle la tapa por dentro
  {
    // columnas hasta la costa (tierra procedural) y más allá, mar adentro (aSea = 1): esa parte solo se ve con foto satelital, donde la foto muestra tierra (islas, South Padre)
    const NZ = 260, NX = 40, NE = 16, NC = NX + NE, pos = [], uv = [], sea = [], idx = [];
    const zmap = u => Math.sign(u) * 400000 * Math.pow(Math.abs(u), 2.2);
    for (let j = 0; j <= NZ; j++) {
      const z = zmap(j / NZ * 2 - 1), xc = coastFar(z) + 40;
      for (let i = 0; i <= NC; i++) {
        let x, sf = 0;
        if (i <= NX) { const t = i / NX; x = -400000 + (xc + 400000) * (1 - Math.pow(1 - t, 3)); }
        else { const t = (i - NX) / NE; x = xc + 420000 * Math.pow(t, 2); sf = 1; }
        // la tierra lejana sube de a poco con la distancia: separa su profundidad de la del mar (si no, el mar la tapa a lo lejos)
        const d = Math.hypot(x - 450, z + 150), y = 0.3 + Math.max(0, d - 9000) * 0.0008;
        pos.push(x, y, z); uv.push((x + FR) / (2 * FR), (z + FR) / (2 * FR)); sea.push(sf);
      }
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NC; i++) { const a0 = j * (NC + 1) + i, b0 = a0 + 1, c0 = a0 + NC + 1, d0 = c0 + 1; idx.push(a0, c0, b0, b0, c0, d0); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aSea', new THREE.Float32BufferAttribute(sea, 1)); g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, farMat); m.frustumCulled = false; scene.add(m); farStrips.push(m);
  }
}
scene.add(water);
// Rompiente: franja de espuma sobre la costa
{
  const pts = [], segs = 400, L = 18000;
  const g = new THREE.BufferGeometry(); const pos = [], ind = [];
  for (let i = 0; i <= segs; i++) {
    const z = -L / 2 + L * i / segs, x = coastX(z);
    pos.push(x - 3, -1.12, z, x + 28, -1.12, z);
    if (i < segs) { const k = i * 2; ind.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind);
  const foam = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xe8efee, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
  scene.add(foam); WMASK.foam = foam;
}

// ---------------------------------------------------------------- matorrales (instanciados)
{
  const geo = new THREE.IcosahedronGeometry(1, 0); geo.scale(1, 0.55, 1); geo.translate(0, 0.25, 0);
  const mat = new THREE.MeshLambertMaterial({ color: 0x5d6640 });
  const n = 3200, im = new THREE.InstancedMesh(geo, mat, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  let k = 0, tries = 0;
  while (k < n && tries < 60000) {
    tries++;
    const r = 180 + Math.pow(Math.random(), 1.6) * 3200, a = Math.random() * Math.PI * 2;
    const x = Math.cos(a) * r + 150, z = Math.sin(a) * r - 150;
    if (siteMask(x, z) > 0.05) continue;
    const d = coastX(z) - x; if (d < 110) continue;
    const h = terrainH(x, z); if (h < 0.0) continue;
    if (Math.abs(z - ROAD_Z) < 14) continue;
    const sc = 0.5 + Math.random() * 1.3;
    p.set(x, h - 0.1, z); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6.28); s.set(sc * (0.8 + Math.random() * 0.6), sc, sc * (0.8 + Math.random() * 0.6));
    m.compose(p, q, s); im.setMatrixAt(k, m);
    c.setHSL(0.17 + Math.random() * 0.06, 0.25 + Math.random() * 0.15, 0.22 + Math.random() * 0.12); im.setColorAt(k, c);
    k++;
  }
  im.count = k; scene.add(im); scrubMesh = im;
}

// ---------------------------------------------------------------- materiales comunes
const M = {
  concrete: new THREE.MeshStandardMaterial({ color: 0x9d9a93, roughness: 0.92, map: makeNoiseTex(256, 18, 4, 230) }),
  towerSteel: new THREE.MeshStandardMaterial({ color: 0x5d6064, roughness: 0.55, metalness: 0.55 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: 0x3b3e42, roughness: 0.5, metalness: 0.6 }),
  white: new THREE.MeshStandardMaterial({ color: 0xe9e9e4, roughness: 0.45, metalness: 0.15 }),
  yellow: new THREE.MeshStandardMaterial({ color: 0xd9a426, roughness: 0.6 }),
  grating: new THREE.MeshStandardMaterial({ color: 0x6e7174, roughness: 0.7, metalness: 0.4 }),
  shed: new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.6, metalness: 0.2 }),
};
M.concrete.map.repeat.set(6, 6);
function box(w, h, d, mat, x, y, z, parent = scene, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---------------------------------------------------------------- pad de aterrizaje
const padGroup = new THREE.Group(); scene.add(padGroup);
let scorchMat;
{
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#8f8c86'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${60 + Math.random() * 80},${60 + Math.random() * 70},${55 + Math.random() * 60},${Math.random() * 0.08})`; g.fillRect(Math.random() * 1024, Math.random() * 1024, 2 + Math.random() * 10, 2 + Math.random() * 10); }
  g.strokeStyle = 'rgba(40,40,40,.35)'; g.lineWidth = 2;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 1024); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(1024, i * 128); g.stroke(); }
  g.strokeStyle = '#e2b52c'; g.lineWidth = 16;
  g.beginPath(); g.arc(512, 512, 470, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(512, 512, 200, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 22; g.beginPath(); g.moveTo(512 - 130, 512 - 130); g.lineTo(512 + 130, 512 + 130); g.moveTo(512 + 130, 512 - 130); g.lineTo(512 - 130, 512 + 130); g.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const top = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(25, 25.6, 0.5, 72), [M.concrete, top, M.concrete]);
  pad.position.y = -0.1; pad.receiveShadow = true; padGroup.add(pad);
  // quemado que crece con la exposición al chorro
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; const s2 = sc.getContext('2d');
  const gr = s2.createRadialGradient(128, 128, 5, 128, 128, 128); gr.addColorStop(0, 'rgba(15,12,10,1)'); gr.addColorStop(0.45, 'rgba(25,20,16,.8)'); gr.addColorStop(1, 'rgba(30,25,20,0)');
  s2.fillStyle = gr; s2.fillRect(0, 0, 256, 256);
  scorchMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, opacity: 0, depthWrite: false });
  const scorch = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), scorchMat);
  scorch.rotation.x = -Math.PI / 2; scorch.position.y = 0.17; padGroup.add(scorch);
  // luces perimetrales y defensas
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    box(0.4, 0.5, 0.4, M.yellow, Math.cos(a) * 27, 0.25, Math.sin(a) * 27, padGroup);
  }
}

// ---------------------------------------------------------------- torre (celosía procedural, medidas del modelo)
const site = new THREE.Group(); site.position.copy(SITE); scene.add(site);
const chop = {};
{
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const mats = [];
  const tm = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const y0 = 11.3, y1 = 140.3, nSec = 14, hs = (y1 - y0) / nSec, W = TOWER_HALF;
  const add = (a, b, t) => { // viga entre puntos a y b (Vector3) de espesor t
    p.addVectors(a, b).multiplyScalar(0.5);
    const dir = new THREE.Vector3().subVectors(b, a), len = dir.length();
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    s.set(t, len, t); tm.compose(p, q, s); mats.push(tm.clone());
  };
  const V = (x, y, z) => new THREE.Vector3(TOWER_X + x, y, z);
  for (let i = 0; i < nSec; i++) {
    const ya = y0 + i * hs, yb = ya + hs;
    const cs = [[-W, -W], [W, -W], [W, W], [-W, W]];
    for (let k = 0; k < 4; k++) {
      const [xa, za] = cs[k], [xb, zb] = cs[(k + 1) % 4];
      add(V(xa, yb, za), V(xb, yb, zb), 0.55);             // horizontal
      add(V(xa, ya, za), V(xb, yb, zb), 0.42);             // diagonales en X
      add(V(xb, ya, zb), V(xa, yb, za), 0.42);
      const xm = (xa + xb) / 2, zm = (za + zb) / 2;
      add(V(xm, ya, zm), V(xm, yb, zm), 0.3);              // montante central
    }
    // diafragma interior cada 2 tramos
    if (i % 2 === 0) { add(V(-W, yb, -W), V(W, yb, W), 0.4); add(V(W, yb, -W), V(-W, yb, W), 0.4); }
  }
  const im = new THREE.InstancedMesh(unit, M.towerSteel, mats.length);
  mats.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; im.receiveShadow = true;
  site.add(im);
  towerLOD.basic = im;
  // carro y chopsticks
  const car = new THREE.Group(); car.position.set(TOWER_X, CHOP_REST, 0); site.add(car);
  box(2 * W + 3.2, 7, 2 * W + 3.2, M.darkSteel, 0, 0, 0, car);
  box(2 * W + 3.6, 0.8, 2 * W + 3.6, M.yellow, 0, 3.6, 0, car, false);
  const mkArm = (sgn) => {
    const piv = new THREE.Group(); piv.position.set(W + 1.6, 0, sgn * 6.2); car.add(piv);
    const L = 31;
    const top = box(L, 0.9, 2.6, M.darkSteel, L / 2, 1.9, 0, piv);
    const bot = box(L, 0.9, 2.6, M.darkSteel, L / 2, -1.9, 0, piv);
    for (let i = 0; i <= 10; i++) { const xx = 0.6 + i * (L - 1.2) / 10; box(0.5, 3.4, 0.5, M.towerSteel, xx, 0, sgn * 0.9, piv); box(0.5, 3.4, 0.5, M.towerSteel, xx, 0, -sgn * 0.9, piv); }
    box(L - 7, 0.4, 0.5, M.yellow, L / 2 + 1, 2.55, -sgn * 1.05, piv);        // riel de captura
    piv.userData.sgn = sgn;
    return piv;
  };
  chop.a = mkArm(1); chop.b = mkArm(-1); chop.car = car; chop.angle = 0;
  chop.set = (deg) => { chop.angle = deg; chop.a.rotation.y = -deg * DEG; chop.b.rotation.y = deg * DEG; }; // abre hacia afuera
  // brazo QD de la nave (retraído, paralelo a la cara de la torre)
  const qd = new THREE.Group(); qd.position.set(TOWER_X + W + 1, 78, -W + 1); site.add(qd);
  box(1.6, 3.2, 20, M.darkSteel, 0, 0, 9, qd); box(1.8, 0.5, 20, M.yellow, 0, 1.8, 9, qd, false);
  // plataformas de observación sobre la cara sur (+z, mirando al pad)
  const plat = (y) => {
    const g = new THREE.Group(); g.position.set(TOWER_X, y, W); site.add(g);
    box(7, 0.25, 4.4, M.grating, 0, -0.125, 2.2, g);
    for (const sx of [-3.45, 3.45]) box(0.08, 1.1, 4.4, M.yellow, sx, 0.55, 2.2, g, false);
    box(7, 0.08, 0.08, M.yellow, 0, 1.1, 4.4, g, false); box(7, 0.08, 0.08, M.yellow, 0, 0.55, 4.4, g, false);
    for (const sx of [-3.45, 3.45]) box(0.08, 1.1, 0.08, M.yellow, sx, 0.55, 4.4, g, false);
    return g;
  };
  plat(45); plat(90);
  // azotea
  const roof = new THREE.Group(); roof.position.set(TOWER_X, TOWER_TOP, 0); site.add(roof);
  box(2 * W + 2, 0.3, 2 * W + 2, M.grating, 0, -0.15, 0, roof);
  for (const [w, d, x, z] of [[2 * W + 2, 0.08, 0, W + 1], [2 * W + 2, 0.08, 0, -W - 1], [0.08, 2 * W + 2, W + 1, 0], [0.08, 2 * W + 2, -W - 1, 0]]) box(w, 0.08, d, M.yellow, x, 1.1, z, roof, false);
  box(0.4, 12, 0.4, M.towerSteel, -W + 1, 6, -W + 1, roof); // pararrayos
}
// granja de tanques, edificios de soporte
{
  const tg = new THREE.Group(); tg.position.set(SITE.x + 70, 0, SITE.z - 45); scene.add(tg);
  const tank = new THREE.CylinderGeometry(3.6, 3.6, 22, 24);
  for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(tank, M.white); m.position.set((i % 4) * 9, 11, Math.floor(i / 4) * 9); m.castShadow = m.receiveShadow = true; tg.add(m); }
  const ht = new THREE.CylinderGeometry(2.2, 2.2, 26, 20); ht.rotateZ(Math.PI / 2);
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(ht, M.white); m.position.set(14, 3, 24 + i * 6); m.castShadow = true; tg.add(m); }
  box(18, 6, 10, M.shed, -30, 3, 30, tg);
  box(40, 0.6, 1.2, M.darkSteel, -20, 3.5, 10, tg);                   // cañerías hacia la OLM
}
// ---------------------------------------------------------------- más instalaciones de Starbase (ubicaciones aproximadas salvo el Pad 2)
const baseExtra = new THREE.Group(); scene.add(baseExtra);
{
  const steel = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.32, metalness: 0.75 });      // acero inoxidable de los vehículos
  const glass = new THREE.MeshStandardMaterial({ color: 0x6f8796, roughness: 0.15, metalness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.8 });
  const solar = new THREE.MeshStandardMaterial({ color: 0x1b2633, roughness: 0.25, metalness: 0.4 });
  const cyl = (r, h, mat, x, y, z, parent, seg = 24) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const hTank = (r, L, mat, x, y, z, parent, alongX = true) => { const g = new THREE.CylinderGeometry(r, r, L, 20); alongX ? g.rotateZ(Math.PI / 2) : g.rotateX(Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m);
    for (const sx of [-1, 1]) { const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat); cap.rotation.z = alongX ? -sx * Math.PI / 2 : 0; cap.rotation.x = alongX ? 0 : sx * Math.PI / 2; cap.position.set(x + (alongX ? sx * L / 2 : 0), y, z + (alongX ? 0 : sx * L / 2)); parent.add(cap); }
    return m; };
  // celosía de torre (instanciada) reutilizable
  const lattice = (parent, cx, cz, W, y0, y1, nSec, t = 0.5) => {
    const mats = [], tm = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const add = (a, b, th) => { p.addVectors(a, b).multiplyScalar(0.5); const d = new THREE.Vector3().subVectors(b, a), L = d.length(); q.setFromUnitVectors(up, d.normalize()); sc.set(th, L, th); tm.compose(p, q, sc); mats.push(tm.clone()); };
    const V = (x, y, z) => new THREE.Vector3(cx + x, y, cz + z), hs = (y1 - y0) / nSec, cs = [[-W, -W], [W, -W], [W, W], [-W, W]];
    for (let i = 0; i < nSec; i++) { const ya = y0 + i * hs, yb = ya + hs;
      for (let k = 0; k < 4; k++) { const [xa, za] = cs[k], [xb, zb] = cs[(k + 1) % 4]; add(V(xa, yb, za), V(xb, yb, zb), t); add(V(xa, ya, za), V(xb, yb, zb), t * 0.8); add(V(xb, ya, zb), V(xa, yb, za), t * 0.8); add(V(xa, ya, za), V(xa, yb, za), t * 1.3); } }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.towerSteel, mats.length); mats.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = im.receiveShadow = true; parent.add(im); return im;
  };

  // ===== Pad 2 (Orbital Launch Pad 2): torre, mesa OLM-B sobre zanja de llamas, granja de tanques horizontales y diluvio de agua
  const P2 = new THREE.Group(); P2.position.set(-357, 0, SITE.z - 63); baseExtra.add(P2);
  box(150, 0.4, 130, M.concrete, -10, 0.05, 10, P2, false);                                  // explanada
  // zanja de llamas hacia el este, con paredes de hormigón y deflector
  box(16, 0.1, 70, dark, 0, 0.27, 34, P2, false);
  for (const sx of [-1, 1]) box(1.4, 7, 70, M.concrete, sx * 8.7, 3.5, 34, P2);
  const defl = box(16, 1.2, 24, M.darkSteel, 0, 2.2, 6, P2); defl.rotation.x = -0.35;
  // mesa OLM-B: anillo sobre cuatro patas de hormigón, con abrazaderas
  for (const [x, z] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) box(4.2, 15, 4.2, M.concrete, x, 7.5, z, P2);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 10.5, 3.2, 40, 1, true), M.darkSteel); ring.position.y = 16.6; ring.castShadow = true; P2.add(ring);
  const ringTop = new THREE.Mesh(new THREE.RingGeometry(5.2, 10.5, 40), M.darkSteel); ringTop.rotation.x = -Math.PI / 2; ringTop.position.y = 18.2; P2.add(ringTop);
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; box(0.9, 1.6, 1.2, M.yellow, Math.cos(a) * 6.2, 19, Math.sin(a) * 6.2, P2, false); }
  // torre (al oeste de la mesa, como en el Pad 1) con chopsticks más cortos
  const TX = TOWER_X;
  box(18, 11, 18, M.concrete, TX, 5.5, 0, P2);                                               // base de acero rellena de hormigón
  lattice(P2, TX, 0, TOWER_HALF, 11, 140, 14, 0.55);
  box(2 * TOWER_HALF + 2, 0.4, 2 * TOWER_HALF + 2, M.grating, TX, 140.2, 0, P2);
  const car2 = new THREE.Group(); car2.position.set(TX, 62, 0); P2.add(car2);
  box(2 * TOWER_HALF + 3.2, 7, 2 * TOWER_HALF + 3.2, M.darkSteel, 0, 0, 0, car2);
  for (const sg of [-1, 1]) { const pv = new THREE.Group(); pv.position.set(TOWER_HALF + 1.6, 0, sg * 6.2); pv.rotation.y = sg * 0.42; car2.add(pv);
    const L = 21; box(L, 0.9, 2.6, M.darkSteel, L / 2, 1.9, 0, pv); box(L, 0.9, 2.6, M.darkSteel, L / 2, -1.9, 0, pv);
    for (let i = 0; i <= 7; i++) box(0.5, 3.4, 0.5, M.towerSteel, 0.6 + i * (L - 1.2) / 7, 0, 0, pv); box(L - 5, 0.4, 0.5, M.yellow, L / 2 + 1, 2.55, -sg * 1.05, pv); }
  const sqd = new THREE.Group(); sqd.position.set(TX + TOWER_HALF + 1, 82, -TOWER_HALF + 1); P2.add(sqd);
  box(1.6, 3.2, 18, M.darkSteel, 0, 0, 8, sqd); box(1.8, 0.5, 18, M.yellow, 0, 1.8, 8, sqd, false);
  box(0.4, 14, 0.4, M.towerSteel, TX - TOWER_HALF + 1, 147, -TOWER_HALF + 1, P2);           // pararrayos
  // granja de tanques del Pad 2: módulos de tanques horizontales
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) hTank(2.7, 30, M.white, -30 + i * 14, 3.2, -58 - r * 11, P2, false);
  for (let i = 0; i < 4; i++) { box(1.2, 3.2, 1.2, M.darkSteel, -30 + i * 14, 1.6, -40, P2); }
  box(60, 0.7, 1.2, M.darkSteel, -9, 3.6, -40, P2);                                           // colector de cañerías
  box(1.2, 0.7, 40, M.darkSteel, 21, 3.6, -20, P2);
  // tanques de agua del diluvio y bombas
  for (let i = 0; i < 4; i++) cyl(5, 14, M.white, 40 + i * 12, 7, 40, P2);
  box(22, 6, 10, M.shed, 52, 3, 58, P2);
  // ===== planta de separación de aire (oxígeno y nitrógeno en el lugar)
  const ASU = new THREE.Group(); ASU.position.set(-560, 0, SITE.z - 30); baseExtra.add(ASU);
  box(70, 0.4, 60, M.concrete, 0, 0.05, 0, ASU, false);
  box(9, 46, 9, M.white, -18, 23, -10, ASU); box(7, 38, 7, M.white, -6, 19, -10, ASU);       // cajas frías
  box(36, 14, 18, M.shed, 12, 7, 12, ASU);                                                     // compresores
  for (let i = 0; i < 4; i++) { box(9, 8, 9, M.grating, -24 + i * 10, 4, 18, ASU); cyl(3.6, 1.2, M.darkSteel, -24 + i * 10, 8.6, 18, ASU, 16); }   // torres de enfriamiento
  for (let i = 0; i < 3; i++) cyl(3.4, 24, M.white, 26 + (i % 3) * 8, 12, -16, ASU);
  // vaporizadores de nitrógeno junto a la granja del Pad 1
  for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) box(1.1, 9, 1.1, M.grating, SITE.x + 50 + i * 2.2, 4.5, SITE.z - 75 - j * 3);
  // agua del diluvio del Pad 1
  for (let i = 0; i < 3; i++) cyl(4.5, 13, M.white, SITE.x + 120 + i * 11, 6.5, SITE.z - 20, baseExtra);

  // ===== sitio de pruebas Massey's (sobre la Highway 4, entre la fábrica y el sitio de lanzamiento)
  const MS = new THREE.Group(); MS.position.set(-1500, 0, ROAD_Z + 180); baseExtra.add(MS);
  box(160, 0.4, 120, M.concrete, 0, 0.05, 0, MS, false);
  box(20, 12, 20, M.concrete, -30, 6, 0, MS);                                                  // soporte de encendido estático
  lattice(MS, -30, 0, 5, 12, 30, 3, 0.45);
  box(4, 16, 60, M.concrete, 0, 8, 0, MS);                                                     // muro de protección
  for (let i = 0; i < 3; i++) cyl(4, 22, M.white, 30 + i * 11, 11, -25, MS);
  hTank(3, 34, M.white, 40, 3.5, 15, MS); hTank(3, 34, M.white, 40, 3.5, 25, MS);
  for (let i = 0; i < 2; i++) { cyl(4.5, 14, steel, -60 + i * 16, 7, 35, MS); }                 // tanques de prueba criogénica

  // ===== sitio de producción (Boca Chica): Mega Bay 1 y 2, High Bay, Starfactory, Gigabay, Rocket Garden y granja solar
  const PR = new THREE.Group(); PR.position.set(-2550, 0, ROAD_Z - 120); baseExtra.add(PR);
  const bay = (w, h, d, x, z, mat = M.shed) => { box(w, h, d, mat, x, h / 2, z, PR); box(w + 0.6, 1.2, d + 0.6, M.darkSteel, x, h + 0.6, z, PR, false); box(w * 0.5, h * 0.92, 0.3, dark, x, h * 0.46, z + d / 2 + 0.16, PR, false); };
  bay(50, 81, 50, 120, 0);            // Mega Bay 1 (boosters)
  bay(50, 72, 46, 185, 10, glass);    // Mega Bay 2 (naves, vidriada)
  bay(28, 81, 24, 70, 40);            // High Bay
  bay(26, 60, 22, 40, 55);            // Mid Bay
  box(230, 26, 70, glass, -90, 13, 10, PR); box(232, 1.2, 72, M.darkSteel, -90, 26.6, 10, PR, false);   // Starfactory
  box(80, 95, 60, M.shed, 290, 47.5, -10, PR); lattice(PR, 290, -10, 34, 95, 110, 2, 0.6);             // Gigabay
  box(28, 9, 16, glass, -60, 4.5, 80, PR);                                                     // Stargate (centro de control)
  // Rocket Garden: vehículos retirados de pie
  for (let i = 0; i < 5; i++) { const big = i % 2 === 0; const h = big ? 60 : 44; cyl(4.5, h, steel, -10 + i * 13, h / 2, 92, PR);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(4.5, big ? 6 : 14, 24), steel); nose.position.set(-10 + i * 13, h + (big ? 3 : 7), 92); PR.add(nose); }
  // granja solar del pueblo
  const pg = new THREE.BoxGeometry(14, 0.15, 3.2);
  const solarIM = new THREE.InstancedMesh(pg, solar, 120); const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.45);
  let k = 0; for (let r = 0; r < 20; r++) for (let c = 0; c < 6; c++) { m4.compose(new THREE.Vector3(-260 + c * 16, 1.6, 160 + r * 6), qq, new THREE.Vector3(1, 1, 1)); solarIM.setMatrixAt(k++, m4); }
  PR.add(solarIM);
}
// personas y vehículos para escala
const people = new THREE.Group(); scene.add(people);
function person(x, z, rotY = 0, vest = 0xff7a1a) {
  const g = new THREE.Group(); g.position.set(x, groundAt(x, z), z); g.rotation.y = rotY;
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b2f38, roughness: 0.8 });
  const v = new THREE.MeshStandardMaterial({ color: vest, roughness: 0.6 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xc59c7e, roughness: 0.7 });
  box(0.16, 0.86, 0.18, dark, -0.11, 0.43, 0, g); box(0.16, 0.86, 0.18, dark, 0.11, 0.43, 0, g);
  box(0.46, 0.62, 0.26, v, 0, 1.18, 0, g); box(0.11, 0.6, 0.12, v, -0.3, 1.2, 0, g); box(0.11, 0.6, 0.12, v, 0.3, 1.2, 0, g);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), skin); h.position.y = 1.62; g.add(h);
  const hat = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.white); hat.position.y = 1.65; g.add(hat);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  people.add(g); return g;
}
function pickup(x, z, rotY) {
  const g = new THREE.Group(); g.position.set(x, groundAt(x, z), z); g.rotation.y = rotY; people.add(g);
  const paint = new THREE.MeshStandardMaterial({ color: 0xf2f2f0, roughness: 0.35, metalness: 0.3 });
  box(5.6, 0.9, 2.0, paint, 0, 0.85, 0, g); box(2.6, 0.75, 1.9, paint, 0.6, 1.65, 0, g);
  const glass = new THREE.MeshStandardMaterial({ color: 0x1b2530, roughness: 0.1, metalness: 0.6 });
  box(2.4, 0.55, 1.95, glass, 0.6, 1.65, 0, g, false);
  const wg = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 16); wg.rotateX(Math.PI / 2);
  for (const [a, b] of [[-1.8, 0.95], [-1.8, -0.95], [1.8, 0.95], [1.8, -0.95]]) { const w = new THREE.Mesh(wg, M.darkSteel); w.position.set(a, 0.42, b); g.add(w); }
}
person(-10.3, 8.6, 2.3); person(31, -6, -1.4, 0xd6ff3a); person(29.5, -8, -1.2);
person(TOWER_X + 10, SITE.z + 15, 0.4); person(TOWER_X + 12, SITE.z + 13, 2.2, 0xd6ff3a);
person(-44, 38, 0.8); person(30, SITE.z + 33, 0.9); person(31.5, SITE.z + 31, -2.4, 0xd6ff3a);
pickup(36, -14, 0.5); pickup(TOWER_X + 22, SITE.z + 24, 1.4);
