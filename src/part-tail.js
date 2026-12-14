
// ================================================================ VEHÍCULOS
const shipMats = {
  steel: new THREE.MeshStandardMaterial({ color: 0xe4e6ea, metalness: 0.72, roughness: 0.3, envMapIntensity: 1.25 }),
  tile: new THREE.MeshStandardMaterial({ color: 0x2c2c30, metalness: 0.0, roughness: 0.82, map: (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#1b1b1d'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#0b0b0c'; g.lineWidth = 3;
    const r = 16, h = r * Math.sqrt(3);
    for (let y = -1; y < 10; y++) for (let x = -1; x < 10; x++) {
      const cx = x * r * 3 + (y % 2 ? r * 1.5 : 0), cy = y * h / 2;
      g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } g.closePath(); g.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  })() }),
  engine: new THREE.MeshStandardMaterial({ color: 0x3a3836, metalness: 0.75, roughness: 0.45 }),
  boosterSteel: new THREE.MeshStandardMaterial({ color: 0xdadde2, metalness: 0.7, roughness: 0.34, envMapIntensity: 1.2 }),
  soot: new THREE.MeshStandardMaterial({ color: 0x2b2826, metalness: 0.3, roughness: 0.7 }),
};
shipMats.tile.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', 'vMapUv = vec2(atan(position.z, position.x) * 4.5 / 0.9, position.y / 0.9) * 0.18;');
};

// ---------------------------------------------------------------- nave
const ship = new THREE.Group(); scene.add(ship);           // origen = pie de las patas
const shipModel = new THREE.Group(); shipModel.position.y = SHIP_Y_OFF; ship.add(shipModel);
const flaps = [];
function setupStarbaseGLTF(root) {
  for (const c of [...shipModel.children]) shipModel.remove(c);
  flaps.length = 0;
  const flapGroups = {};
  root.traverse(o => {
    if (!o.isMesh) return;
    if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    const n = o.name || o.parent?.name || '';
    if (/^ship_/.test(n) || /^flap_/.test(n)) {
      const mesh = new THREE.Mesh(o.geometry, n.includes('tile') ? shipMats.tile : n.includes('engine') ? shipMats.engine : shipMats.steel);
      mesh.castShadow = true; mesh.receiveShadow = true;
      if (n.startsWith('flap_')) {
        const key = n.slice(5, 7);
        let f = flapGroups[key];
        if (!f) {
          o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox;
          const sgn = key[1] === 'p' ? 1 : -1;
          const piv = new THREE.Group(); piv.position.set(0, (bb.min.y + bb.max.y) / 2, sgn * 4.45);
          shipModel.add(piv);
          f = flapGroups[key] = { piv, sign: sgn, fwd: key[0] === 'F' };
          flaps.push(f);
        }
        mesh.position.set(0, -f.piv.position.y, -f.piv.position.z);
        f.piv.add(mesh);
      } else shipModel.add(mesh);
    } else if (['olm', 'olm_feed', 'tower_found', 'tower_cols'].includes(n)) {
      const mat = n === 'tower_cols' ? M.towerSteel : n === 'olm_feed' ? M.darkSteel : M.concrete;
      const mesh = new THREE.Mesh(o.geometry, mat); mesh.castShadow = true; mesh.receiveShadow = true; site.add(mesh);
    }
  });
}
function setupShipFromUser(root) {
  for (const c of [...shipModel.children]) shipModel.remove(c);
  flaps.length = 0;
  const holder = new THREE.Group(); holder.add(root);
  let bb = new THREE.Box3().setFromObject(holder), sz = bb.getSize(new THREE.Vector3());
  if (sz.x > sz.y && sz.x >= sz.z) root.rotation.z = Math.PI / 2; else if (sz.z > sz.y && sz.z > sz.x) root.rotation.x = -Math.PI / 2;
  holder.updateMatrixWorld(true);
  bb = new THREE.Box3().setFromObject(holder); sz = bb.getSize(new THREE.Vector3());
  holder.scale.setScalar(50 / sz.y); holder.updateMatrixWorld(true);
  bb = new THREE.Box3().setFromObject(holder); const c = bb.getCenter(new THREE.Vector3());
  holder.position.set(-c.x, -bb.min.y, -c.z);
  holder.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  shipModel.add(holder);
  toast('Modelo de nave reemplazado');
}
// patas de aterrizaje (estilo SN)
const legs = [];
let showLegs = true;
for (let i = 0; i < 6; i++) {
  const a = (i * 60 + 30) * DEG;
  const piv = new THREE.Group(); piv.position.set(Math.cos(a) * 4.15, SHIP_Y_OFF + 3.2, Math.sin(a) * 4.15);
  const foot = new THREE.Vector3(Math.cos(a) * 5.0, 0, Math.sin(a) * 5.0);
  const dir = foot.clone().sub(piv.position); const L = dir.length();
  piv.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
  const tele = new THREE.Group(); piv.add(tele);
  const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, L, 10), M.darkSteel); strut.position.y = -L / 2; tele.add(strut);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.15, 14), M.darkSteel); pad.position.y = -L; tele.add(pad);
  strut.castShadow = pad.castShadow = true;
  ship.add(piv); legs.push({ piv, tele });
}
function setLegs(e) { for (const l of legs) { l.tele.scale.y = 0.35 + 0.65 * e; l.piv.visible = showLegs; } }

// ---------------------------------------------------------------- booster
const booster = new THREE.Group(); scene.add(booster);     // origen = salida de las toberas
const boosterModel = new THREE.Group(); booster.add(boosterModel);
function setupBoosterGLTF(root) {
  root.traverse(o => {
    if (!o.isMesh) return;
    if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    const n = o.name || o.parent?.name || '';
    const mat = n === 'booster_engines' ? shipMats.engine : n === 'booster_grid' ? shipMats.soot : n === 'booster_pins' ? M.darkSteel : shipMats.boosterSteel;
    const mesh = new THREE.Mesh(o.geometry, mat); mesh.castShadow = true; mesh.receiveShadow = true;
    boosterModel.add(mesh);
  });
  // franja de hollín en el faldón (como los boosters que volvieron)
  const soot = new THREE.Mesh(new THREE.CylinderGeometry(4.62, 4.62, 9, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x1d1a18, roughness: 0.9, transparent: true, opacity: 0.55, depthWrite: false }));
  soot.position.y = 7.5; boosterModel.add(soot);
}

// ---------------------------------------------------------------- penachos
const plumeVS = `
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`;
const plumeFS = `
uniform float uT, uThr, uLen, uOuter; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
float h(float n){ return fract(sin(n)*43758.5453); }
void main(){
  float s = 1.0 - vUv.y;
  float edge = pow(abs(dot(vN, vV)), uOuter > 0.5 ? 1.2 : 2.2);
  float d = s * uLen;
  float diamonds = uOuter > 0.5 ? 0.0 : pow(0.5 + 0.5*cos(d * 6.2832 / 2.1), 6.0) * smoothstep(0.75, 0.05, s);
  float flick = 0.85 + 0.15 * h(floor(uT*60.0) + vUv.x*7.0);
  float fall = pow(1.0 - s, uOuter > 0.5 ? 1.6 : 1.1);
  vec3 core = vec3(0.45, 0.5, 1.0), hot = vec3(1.0, 0.78, 0.6), tail = vec3(0.9, 0.35, 0.45);
  vec3 c = mix(core, tail, smoothstep(0.1, 0.9, s));
  c = mix(c, hot, diamonds);
  float a = (uOuter > 0.5 ? 0.35 : 1.0) * edge * fall * flick * uThr + diamonds * 0.7 * uThr;
  a *= smoothstep(0.0, 0.03, s + 0.02);
  gl_FragColor = vec4(c * a * 2.4, a);
}`;
const plumeGeoIn = new THREE.CylinderGeometry(0.64, 1.25, 1, 18, 1, true); plumeGeoIn.translate(0, -0.5, 0);
const plumeGeoOut = new THREE.CylinderGeometry(0.8, 3.2, 1, 18, 1, true); plumeGeoOut.translate(0, -0.5, 0);
function makePlume(parent, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const mk = (geo, outer) => {
    const mat = new THREE.ShaderMaterial({ vertexShader: plumeVS, fragmentShader: plumeFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uT: { value: 0 }, uThr: { value: 0 }, uLen: { value: 30 }, uOuter: { value: outer ? 1 : 0 } } });
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; g.add(m); return m;
  };
  return { g, inner: mk(plumeGeoIn, false), outer: mk(plumeGeoOut, true), on: 0 };
}
function updatePlume(p, target, dt, t, lenK = 1) {
  p.on = lerp(p.on, target, Math.min(1, dt * 12 + (target === 0 ? dt * 6 : 0)));
  const L = (8 + 30 * p.on) * lenK;
  p.inner.scale.set(1, L, 1); p.outer.scale.set(1, L * 0.8, 1);
  p.inner.material.uniforms.uThr.value = p.outer.material.uniforms.uThr.value = p.on;
  p.inner.material.uniforms.uLen.value = L;
  p.inner.material.uniforms.uT.value = p.outer.material.uniforms.uT.value = t;
  p.g.visible = p.on > 0.01;
  return p.on;
}
const shipPlumes = NOZZLES.map(([x, z]) => makePlume(ship, x, NOZZLE_Y, z));
const shipLight = new THREE.PointLight(0xff9a5a, 0, 400, 2); shipLight.position.set(0, NOZZLE_Y - 10, 0); ship.add(shipLight);
// booster: 3 centrales + 10 del anillo intermedio (los 20 exteriores no se usan para aterrizar)
const B_CENTER = [[-1.02, 0.58], [-0.01, -1.18], [1.00, 0.58]];
const B_MID = [[-2.76, -0.30], [-2.41, 1.37], [-2.07, -1.86], [-1.14, 2.52], [-0.59, -2.72], [0.57, 2.70], [1.12, -2.54], [2.05, 1.84], [2.39, -1.39], [2.74, 0.28]];
const boosterPlumes = [...B_CENTER, ...B_MID].map(([x, z]) => makePlume(booster, x, 0.05, z));
const boosterLight = new THREE.PointLight(0xffa060, 0, 600, 2); boosterLight.position.set(0, -12, 0); booster.add(boosterLight);
function makeSplash() {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
    fragmentShader: 'uniform float uA; varying vec2 vP; void main(){ float r=length(vP); float a=uA*pow(1.0-r,2.0); gl_FragColor=vec4(vec3(1.0,0.72,0.45)*a*1.5,a);} '
  }));
  m.rotation.x = -Math.PI / 2; scene.add(m); return m;
}
const shipSplash = makeSplash(), boosterSplash = makeSplash();

// ---------------------------------------------------------------- partículas
const PN = 4000;
const pPos = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN), pMax = new Float32Array(PN);
const pSize = new Float32Array(PN), pS0 = new Float32Array(PN), pS1 = new Float32Array(PN), pAlpha = new Float32Array(PN), pCol = new Float32Array(PN * 3), pKind = new Uint8Array(PN);
let pHead = 0;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('aAlpha', new THREE.BufferAttribute(pAlpha, 1).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('aCol', new THREE.BufferAttribute(pCol, 3).setUsage(THREE.DynamicDrawUsage));
const pMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uScale: { value: 800 }, uLight: { value: 1 } },
  vertexShader: `attribute float aSize; attribute float aAlpha; attribute vec3 aCol; uniform float uScale;
    varying float vA; varying vec3 vC;
    void main(){ vA=aAlpha; vC=aCol; vec4 mv=modelViewMatrix*vec4(position,1.0);
      gl_PointSize = min(aSize * uScale / max(-mv.z, 0.5), 2048.0); gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform float uLight; varying float vA; varying vec3 vC;
    void main(){ vec2 d=gl_PointCoord-0.5; float r=length(d)*2.0; if(r>1.0) discard;
      float a = vA * (1.0-r*r); float shade = 0.82 + 0.25*(0.5-d.y);
      gl_FragColor = vec4(vC*shade*uLight, a); }`
});
const particles = new THREE.Points(pGeo, pMat); particles.frustumCulled = false; scene.add(particles);
function spawn(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, kind = 0) {
  const i = pHead; pHead = (pHead + 1) % PN;
  pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z; pVel[i * 3] = vx; pVel[i * 3 + 1] = vy; pVel[i * 3 + 2] = vz;
  pLife[i] = 0; pMax[i] = life; pS0[i] = s0; pS1[i] = s1; pCol[i * 3] = r; pCol[i * 3 + 1] = g; pCol[i * 3 + 2] = b; pKind[i] = kind;
}
const WIND = new THREE.Vector3(-4, 0, 0);
function updateParticles(dt) {
  for (let i = 0; i < PN; i++) {
    if (pMax[i] <= 0) { pAlpha[i] = 0; pSize[i] = 0; continue; }
    pLife[i] += dt; const t = pLife[i] / pMax[i];
    if (t >= 1) { pMax[i] = 0; pAlpha[i] = 0; pSize[i] = 0; continue; }
    const k = pKind[i], e = Math.exp(-(k === 0 ? 0.55 : 0.8) * dt);
    pVel[i * 3] = WIND.x + (pVel[i * 3] - WIND.x) * e; pVel[i * 3 + 2] = WIND.z + (pVel[i * 3 + 2] - WIND.z) * e;
    pVel[i * 3 + 1] = pVel[i * 3 + 1] * e + (k === 0 ? 0.6 : 0.9) * dt;
    pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
    if (pPos[i * 3 + 1] < 0.3) { pPos[i * 3 + 1] = 0.3; pVel[i * 3 + 1] = Math.abs(pVel[i * 3 + 1]) * 0.2; }
    pSize[i] = lerp(pS0[i], pS1[i], Math.sqrt(t));
    pAlpha[i] = (k === 0 ? 0.26 : 0.42) * sstep(0, 0.06, t) * (1 - sstep(0.45, 1, t));
  }
  pGeo.attributes.position.needsUpdate = pGeo.attributes.aSize.needsUpdate = pGeo.attributes.aAlpha.needsUpdate = pGeo.attributes.aCol.needsUpdate = true;
}
function clearParticles() { pMax.fill(0); pAlpha.fill(0); pSize.fill(0); }

// ---------------------------------------------------------------- sonido (retardo físico, estampido sónico)
const audio = { ctx: null, on: true, vol: 0.8, delayOn: true };
function initAudio() {
  if (audio.ctx) { audio.ctx.resume?.(); return; }
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 + w * 0.12; }
  const crackBuf = ctx.createBuffer(1, len, ctx.sampleRate), cd = crackBuf.getChannelData(0);
  for (let i = 0; i < len; i++) cd[i] = (Math.random() < 0.004 ? (Math.random() * 2 - 1) : 0) + (Math.random() * 2 - 1) * 0.05;
  const master = ctx.createGain(); master.gain.value = audio.vol; master.connect(ctx.destination);
  const voice = (lpHz) => {
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const crack = ctx.createBufferSource(); crack.buffer = crackBuf; crack.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = lpHz; lp.Q.value = 0.4;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.6;
    const g = ctx.createGain(); g.gain.value = 0; const cg = ctx.createGain(); cg.gain.value = 0;
    const delay = ctx.createDelay(60); delay.delayTime.value = 10;
    const air = ctx.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 3000;
    const dist = ctx.createGain(); dist.gain.value = 0;
    src.connect(lp).connect(g).connect(delay); crack.connect(bp).connect(cg).connect(delay);
    delay.connect(air).connect(dist).connect(master);
    src.start(); crack.start();
    return { g, cg, delay, air, dist };
  };
  const wind = ctx.createBufferSource(); wind.buffer = buf; wind.loop = true; wind.playbackRate.value = 0.5;
  const wlp = ctx.createBiquadFilter(); wlp.type = 'lowpass'; wlp.frequency.value = 300; const wg = ctx.createGain(); wg.gain.value = 0.05;
  wind.connect(wlp).connect(wg).connect(master); wind.start();
  // estampido sónico (onda N doble)
  const sr = ctx.sampleRate, bb = ctx.createBuffer(1, sr * 1.2, sr), bd = bb.getChannelData(0);
  const nwave = (t0, dur) => { const a = Math.floor(t0 * sr), n = Math.floor(dur * sr); for (let i = 0; i < n; i++) bd[a + i] += 1 - 2 * i / n; };
  nwave(0.0, 0.09); nwave(0.22, 0.09);
  for (let i = 1; i < bd.length; i++) bd[i] = bd[i] * 0.6 + bd[i - 1] * 0.4;
  Object.assign(audio, { ctx, master, ship: voice(520), booster: voice(380), boomBuf: bb, wg });
}
function updateVoice(v, thrSum, dist, k = 1) {
  if (!audio.ctx) return;
  const t = audio.ctx.currentTime;
  v.g.gain.setTargetAtTime(thrSum > 0 ? 0.55 * k * Math.sqrt(thrSum / 3) : 0, t, 0.05);
  v.cg.gain.setTargetAtTime(thrSum > 0 ? 0.9 * k * Math.sqrt(thrSum / 3) : 0, t, 0.05);
  v.delay.delayTime.setTargetAtTime(audio.delayOn ? Math.min(dist / 343, 59) : 0, t, 0.08);
  v.dist.gain.setTargetAtTime(audio.on ? Math.min(1.4, 160 / (dist + 60)) : 0, t, 0.1);
  v.air.frequency.setTargetAtTime(clamp(9000 * Math.exp(-dist / 2500), 400, 9000), t, 0.1);
}
function playBoom() {
  if (!audio.ctx) return;
  const s = audio.ctx.createBufferSource(); s.buffer = audio.boomBuf;
  const g = audio.ctx.createGain(); g.gain.value = 6; s.connect(g).connect(audio.booster.delay); s.start();
}

// ================================================================ ESTADO
let mission = 'both', simT = 0, timeScale = 1, paused = false, followMode = 'auto';
let hShip0 = 6000, hBooster0 = 7000, shipDelay = 30;
let S = SIM.create(hShip0), B = null, boomDone = false, shipStarted = false;
let flapTime = 0, legExt = 0, scorch = 0, ventS = 0, ventB = 0, boosterSub = 0; // 0 vuelo/captura, 1 bajando, 2 en la mesa
let fxDust = true, fxVent = true;
const eventsLog = [];
const histS = [], histB = [];
const CATCH_TARGET = () => ({ x: SITE.x, y: CHOP_Y + RAIL_TOP - PIN_UNDER, z: SITE.z });
const SHIP_EV = { ign: 'Nave: encendido de 3 Raptor', eng2: 'Nave: quedan 2 motores', eng1: 'Nave: queda 1 motor', flipEnd: 'Nave: fin del giro', touchdown: 'Nave: aterrizaje' };
const BOOST_EV = { ign13: 'Booster: encendido de 13 motores', eng3: 'Booster: quedan los 3 centrales', catch: 'Booster: ¡capturado!' };
const hasShip = () => mission !== 'booster';
const hasBooster = () => mission !== 'ship';
function restart(near) {
  simT = 0; shipStarted = false; boomDone = false; eventsLog.length = 0; histS.length = histB.length = 0;
  evS.n = 0; evB.n = 0;
  S = SIM.create(hShip0);
  if (near && mission === 'ship') S = SIM.nearFlip(SIM.create(hShip0));
  B = hasBooster() ? BSIM.create(CATCH_TARGET(), hBooster0) : null;
  if (B && near) { BSIM.nearBurn(B); boomDone = true; }
  if (near) simT = B ? B.t : S.t;               // el reloj de la misión sigue al vehículo adelantado
  if (mission === 'ship') shipStarted = true;
  else if (mission === 'both' && simT >= shipDelay) { shipStarted = true; S = SIM.create(hShip0); while (S.t < simT - shipDelay) SIM.step(S, 1 / 60); }
  boosterSub = 0; ventB = 0; ventS = 0;
  clearParticles(); scorch = 0; legExt = 0;
  chop.car.position.y = hasBooster() ? CHOP_Y : CHOP_REST;
  chop.set(hasBooster() ? 24 : 0);
  ship.visible = hasShip() && shipStarted;
  booster.visible = true;
  if (!hasBooster()) { booster.position.set(SITE.x, BOOSTER_REST_Y, SITE.z); booster.quaternion.identity(); }
  refreshUI();
}
const SHIP_PH = ['Caída panza abajo', 'Encendido y giro', 'Quemado de aterrizaje', 'En tierra'];
const BOOST_PH = ['Regreso (caída)', 'Quemado 13 motores', 'Quemado final 3 motores', 'Capturado', 'Bajando a la mesa', 'Sobre la mesa'];
const boosterPhaseIdx = () => !B ? 5 : B.phase < 3 ? B.phase : 3 + boosterSub;
const focusVeh = () => {
  if (followMode === 'ship') return 'ship';
  if (followMode === 'booster') return 'booster';
  if (mission === 'ship') return 'ship';
  if (mission === 'booster') return 'booster';
  return (B && B.phase < 3) || !shipStarted ? 'booster' : 'ship';
};

// ================================================================ PUNTOS DE VISTA
const twFaceZ = SITE.z + TOWER_HALF;
const PAD_LOOK = [0, 20, 0], OLM_LOOK = [0, 50, SITE.z];
const VIEWS = [
  { name: 'Bajo la plataforma (18 m)', pos: [-13, 0, 12.5], look: PAD_LOOK, ground: true },
  { name: 'Junto a la nave — altura persona', pos: [-8.6, 0, 7.0], look: [0, 18, 0], ground: true },
  { name: 'Borde del pad (45 m)', pos: [-34, 0, 30], look: PAD_LOOK, ground: true },
  { name: 'Mesa OLM — persona a 40 m', pos: [27, 0, SITE.z + 30], look: OLM_LOOK, ground: true },
  { name: 'Debajo de la mesa OLM', pos: [1.5, 0, SITE.z + 2], look: [0, 80, SITE.z + 30], ground: true },
  { name: 'Pie de la torre', pos: [TOWER_X + 4, 0, twFaceZ + 9], look: [0, 40, SITE.z], ground: true },
  { name: 'Torre — plataforma 45 m', pos: [TOWER_X, 45, twFaceZ + 3], look: [0, 30, -100] },
  { name: 'Torre — plataforma 90 m', pos: [TOWER_X, 90, twFaceZ + 3], look: [0, 30, -100] },
  { name: 'Torre — chopstick (captura)', chop: true, look: [0, 75, SITE.z] },
  { name: 'Torre — azotea 146 m', pos: [TOWER_X + 2, TOWER_TOP, SITE.z + 6], look: [0, 0, -100] },
  { name: 'Médanos de la playa (1,2 km)', pos: [1180, null, 160], look: [0, 60, -100], ground: true },
  { name: 'Persecución — nave', chase: 'ship' },
  { name: 'Persecución — booster', chase: 'booster' },
];
let viewIdx = 0, lookYaw = 0, lookPitch = 0, eyeH = 1.7;
function chopTipWorld() { const tip = new THREE.Vector3(13, 2.35, 0.6); chop.a.updateWorldMatrix(true, false); return tip.applyMatrix4(chop.a.matrixWorld); }
function vehPos(k) { return k === 'ship' ? new THREE.Vector3(S.x, S.y + 25, S.z) : new THREE.Vector3(booster.position.x, booster.position.y + 34, booster.position.z); }
function chaseTarget(k) { const p = vehPos(k); return new THREE.Vector3(p.x - 95, Math.max(p.y - 10, 5), p.z + 95); }
function setView(i) {
  viewIdx = (i + VIEWS.length) % VIEWS.length;
  const v = VIEWS[viewIdx];
  let p;
  if (v.chop) p = chopTipWorld();
  else if (v.chase) p = chaseTarget(v.chase);
  else { p = new THREE.Vector3(...v.pos.map(x => x ?? 0)); if (v.ground) p.y = groundAt(p.x, p.z); }
  rig.position.copy(p);
  const look = v.look ? new THREE.Vector3(...v.look) : vehPos(v.chase);
  const dx = look.x - p.x, dz = look.z - p.z;
  const yaw = Math.atan2(-dx, -dz);
  if (renderer.xr.isPresenting) rig.rotation.y = yaw;
  else { rig.rotation.y = 0; lookYaw = yaw; lookPitch = Math.atan2(look.y - p.y - eyeH, Math.hypot(dx, dz)); }
  aimShadow(new THREE.Vector3(lerp(p.x, -10, 0.5), 0, lerp(p.z, -130, 0.5)));
  refreshUI(); vrMenuDirty = true;
}
function groundAt(x, z) { return x * x + z * z < 625 ? 0.15 : Math.max(terrainH(x, z), -1.2); }

// ================================================================ ESCENARIO: hora del día y viento
const TODS = {
  amanecer: { name: 'Amanecer', el: 6, az: 98, col: 0xffb98a, int: 1.7, hemi: 0.35, turb: 9, exp: 0.62, fog: 0xc9b8a8 },
  manana: { name: 'Mañana', el: 26, az: 112, col: 0xfff0dc, int: 3.0, hemi: 0.55, turb: 5.5, exp: 0.55, fog: 0xbac8d6 },
  mediodia: { name: 'Mediodía', el: 70, az: 180, col: 0xffffff, int: 3.4, hemi: 0.6, turb: 4.5, exp: 0.5, fog: 0xbfcfdd },
  tarde: { name: 'Tarde', el: 32, az: 290, col: 0xfff2e0, int: 3.2, hemi: 0.6, turb: 5.5, exp: 0.55, fog: 0xb9c6d2 },
  atardecer: { name: 'Atardecer', el: 5, az: 262, col: 0xffa36a, int: 1.6, hemi: 0.3, turb: 10, exp: 0.65, fog: 0xc7a993 },
  noche: { name: 'Noche', el: -12, az: 270, col: 0x8899bb, int: 0.05, hemi: 0.06, turb: 2, exp: 0.9, fog: 0x0b0f18 },
};
let todKey = 'tarde';
const siteLights = [];
for (const [x, y, z] of [[30, 12, 30], [-30, 12, -30], [SITE.x + 48, 18, SITE.z + 44], [SITE.x - 20, 30, SITE.z + 25]]) {
  const l = new THREE.SpotLight(0xffe2b0, 0, 260, 0.7, 0.6, 1.5); l.position.set(x, y, z); l.target.position.set(x > SITE.x - 40 && z < -100 ? SITE.x : 0, 0, z < -100 ? SITE.z : 0);
  scene.add(l, l.target); siteLights.push(l);
  box(0.4, y, 0.4, M.darkSteel, x, y / 2, z);
}
function setTOD(k) {
  todKey = k; const T = TODS[k];
  sunDir.setFromSphericalCoords(1, (90 - T.el) * DEG, T.az * DEG);
  su.sunPosition.value.copy(sunDir); su.turbidity.value = T.turb;
  sun.color.setHex(T.col); sun.intensity = T.int; sun.castShadow = T.el > 0 && shadowsOn;
  hemi.intensity = T.hemi; renderer.toneMappingExposure = T.exp;
  scene.fog.color.setHex(T.fog);
  scene.environmentIntensity = k === 'noche' ? 0.15 : 0.9;
  pMat.uniforms.uLight.value = k === 'noche' ? 0.25 : k === 'amanecer' || k === 'atardecer' ? 0.75 : 1;
  for (const l of siteLights) l.intensity = k === 'noche' ? 9000 : k === 'atardecer' || k === 'amanecer' ? 2500 : 0;
  rebuildEnv();
  aimShadow(sun.target.position.clone());
  refreshUI(); vrMenuDirty = true;
}
let windSpeed = 4, windFrom = 90;
function setWind() { const a = windFrom * DEG; WIND.set(-Math.sin(a) * windSpeed, 0, Math.cos(a) * windSpeed); } // N = -z
setWind();
let shadowsOn = true;

// ================================================================ UI DE ESCRITORIO
const $ = id => document.getElementById(id);
const fmt = (v, d = 0) => v.toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
function toast(msg) { const t = $('toast'); t.textContent = msg; t.style.opacity = 1; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.opacity = 0, 1800); }
function mkBtns(container, items, onClick) { const c = $(container); c.innerHTML = ''; items.forEach(([k, label]) => { const b = document.createElement('button'); b.textContent = label; b.dataset.k = k; b.onclick = () => onClick(k); c.appendChild(b); }); }
const MISSIONS = [['ship', 'Nave'], ['booster', 'Booster'], ['both', 'Ambos']];
const MISSION_NAMES = { ship: 'Nave', booster: 'Booster', both: 'Ambos' };
const SPEEDS = [0.25, 0.5, 1, 2, 4, 8];
const FOLLOWS = [['auto', 'Auto'], ['ship', 'Nave'], ['booster', 'Booster'], ['off', 'No']];
const RESOS = [['0.75', 'Baja'], ['1', 'Normal'], ['1.5', 'Alta']];
function setMission(m) { mission = m; restart(false); toast('Misión: ' + MISSION_NAMES[m]); }
function setSpeed(s) { timeScale = s; refreshUI(); vrMenuDirty = true; }
function setPause(p) { paused = p; refreshUI(); vrMenuDirty = true; }
function setFollow(f) { followMode = f; refreshUI(); vrMenuDirty = true; }
mkBtns('missions', MISSIONS, setMission);
mkBtns('speeds', SPEEDS.map(s => [s, '×' + String(s).replace('.', ',')]), k => setSpeed(+k));
mkBtns('follows', FOLLOWS, setFollow);
mkBtns('tods', Object.entries(TODS).map(([k, t]) => [k, t.name]), setTOD);
mkBtns('resos', RESOS, k => { renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * +k); if (renderer.xr.setFramebufferScaleFactor && !renderer.xr.isPresenting) renderer.xr.setFramebufferScaleFactor(+k); resoK = k; refreshUI(); });
let resoK = '1';
mkBtns('views', VIEWS.map((v, i) => [i, `${i < 9 ? i + 1 : i === 9 ? 0 : '·'}  ${v.name}`]), k => setView(+k));
function refreshUI() {
  const on = (cid, pred) => [...$(cid).children].forEach(b => b.classList.toggle('on', pred(b.dataset.k)));
  on('missions', k => k === mission); on('speeds', k => +k === timeScale); on('follows', k => k === followMode);
  on('tods', k => k === todKey); on('views', k => +k === viewIdx); on('resos', k => k === resoK);
  $('bPause').textContent = paused ? '▶ Seguir' : '⏸ Pausa'; $('bPause').classList.toggle('on', paused);
  $('bNear').textContent = mission === 'ship' ? '⏭ Cerca del giro' : '⏭ Cerca del encendido';
}
$('bRestart').onclick = () => restart(false);
$('bNear').onclick = () => restart(true);
$('bPause').onclick = () => setPause(!paused);
$('bStep').onclick = () => { stepSim(1); };
const slider = (id, out, fn, show) => { const el = $(id); const upd = () => { const v = +el.value; $(out).textContent = show(v); fn(v); }; el.oninput = upd; upd(); };
slider('fov', 'fovV', v => { camera.fov = v; camera.updateProjectionMatrix(); }, v => v + '°');
slider('eye', 'eyeV', v => { eyeH = v; camera.position.y = v; }, v => fmt(v, 2) + ' m');
slider('hShip', 'hShipV', v => hShip0 = v * 1000, v => fmt(v, 1) + ' km');
slider('hBooster', 'hBoosterV', v => hBooster0 = v * 1000, v => fmt(v, 1) + ' km');
slider('delay', 'delayV', v => shipDelay = v, v => v + ' s');
slider('wind', 'windV', v => { windSpeed = v; setWind(); }, v => v + ' m/s');
slider('vol', 'volV', v => { audio.vol = v / 100; if (audio.master) audio.master.gain.value = audio.vol; }, v => v + ' %');
$('windDir').onchange = e => { windFrom = +e.target.value; setWind(); };
const toggle = (id, fn) => { const b = $(id); b.onclick = () => { const v = !b.classList.contains('on'); b.classList.toggle('on', v); fn(v); vrMenuDirty = true; }; };
toggle('tDust', v => fxDust = v); toggle('tVent', v => fxVent = v);
toggle('tLegs', v => showLegs = v);
toggle('tShadows', v => { shadowsOn = v; sun.castShadow = v && TODS[todKey].el > 0; });
toggle('tPeople', v => people.visible = v);
toggle('tHud', v => $('hud').style.display = v ? '' : 'none');
toggle('tSound', v => audio.on = v); toggle('tDelay', v => audio.delayOn = v);
$('fileGlb').onchange = (e) => {
  const f = e.target.files[0]; if (!f) return;
  new GLTFLoader().load(URL.createObjectURL(f), g => setupShipFromUser(g.scene), undefined, err => alert('No se pudo cargar: ' + err.message));
};
const keys = {};
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  const k = e.key.toLowerCase(); keys[k] = true;
  if (k >= '1' && k <= '9') setView(+k - 1); else if (k === '0') setView(9);
  else if (k === 'r') restart(false); else if (k === 'g') restart(true);
  else if (k === ' ') { setPause(!paused); e.preventDefault(); }
  else if (k === 'f') setFollow(followMode === 'off' ? 'auto' : 'off');
  else if (k === 'c') setView(VIEWS.findIndex(v => v.chase === focusVeh()));
  else if (k === 'm') $('side').style.display = $('side').style.display === 'none' ? '' : 'none';
  else if (k === 'h') $('tHud').click();
  else if (k === '+' || k === '=') setSpeed(SPEEDS[Math.min(SPEEDS.indexOf(timeScale) + 1, SPEEDS.length - 1)]);
  else if (k === '-') setSpeed(SPEEDS[Math.max(SPEEDS.indexOf(timeScale) - 1, 0)]);
});
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
let drag = null;
renderer.domElement.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointermove', e => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY };
  if (Math.abs(dx) + Math.abs(dy) > 1 && followMode !== 'off') setFollow('off');
  lookYaw -= dx * 0.004; lookPitch = clamp(lookPitch - dy * 0.004, -1.5, 1.5);
});
renderer.domElement.addEventListener('pointerup', () => drag = null);
renderer.domElement.addEventListener('wheel', e => { const v = clamp(camera.fov + e.deltaY * 0.03, 20, 100); $('fov').value = v; $('fov').oninput(); });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
document.querySelectorAll('#start .modes button').forEach(b => b.onclick = () => {
  initAudio(); $('start').style.display = 'none'; mission = b.dataset.m; restart(false);
  setView(mission === 'booster' ? 3 : 0);
});

// ================================================================ VR: controles, menú con puntero y panel de telemetría
const vrBtn = VRButton.createButton(renderer); document.body.appendChild(vrBtn);
const ctrlFactory = new XRControllerModelFactory();
const raycaster = new THREE.Raycaster();
const controllers = [];
for (let i = 0; i < 2; i++) {
  const c = renderer.xr.getController(i); rig.add(c);
  const rayGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]);
  const ray = new THREE.Line(rayGeo, new THREE.LineBasicMaterial({ color: 0xff7a2f, transparent: true, opacity: 0.8 }));
  ray.scale.z = 3; ray.visible = false; c.add(ray);
  c.userData.ray = ray;
  c.addEventListener('connected', e => { c.userData.hand = e.data.handedness; });
  c.addEventListener('selectstart', () => {
    if (vrMenu.visible) { const hit = menuHit(c); if (hit) { hit.act(); vrMenuDirty = true; } return; }
    setView(viewIdx + (c.userData.hand === 'left' ? -1 : 1));
  });
  const grip = renderer.xr.getControllerGrip(i); grip.add(ctrlFactory.createControllerModel(grip)); rig.add(grip);
  controllers.push(c);
}
renderer.xr.addEventListener('sessionstart', () => { initAudio(); $('start').style.display = 'none'; setView(viewIdx); infoPanel.visible = true; });
renderer.xr.addEventListener('sessionend', () => { rig.rotation.y = 0; vrMenu.visible = false; setView(viewIdx); });
// --- menú VR
const MW = 1024, MH = 1400;
const menuCanvas = document.createElement('canvas'); menuCanvas.width = MW; menuCanvas.height = MH;
const menuTex = new THREE.CanvasTexture(menuCanvas); menuTex.colorSpace = THREE.SRGBColorSpace;
const vrMenu = new THREE.Mesh(new THREE.PlaneGeometry(0.73, 0.73 * MH / MW), new THREE.MeshBasicMaterial({ map: menuTex, transparent: true, depthTest: false }));
vrMenu.renderOrder = 20; vrMenu.visible = false; rig.add(vrMenu);
let vrMenuDirty = true, menuButtons = [], menuHover = null;
function layoutMenu() {
  const btns = []; let y = 96;
  const sec = (t) => { btns.push({ title: t, y }); y += 46; };
  const row = (items, cols, h = 66) => {
    const W = MW - 60, gap = 10, bw = (W - gap * (cols - 1)) / cols;
    items.forEach((it, i) => { const c = i % cols, r = Math.floor(i / cols); btns.push({ ...it, x: 30 + c * (bw + gap), y: y + r * (h + gap), w: bw, h }); });
    y += Math.ceil(items.length / cols) * (h + gap) + 8;
  };
  sec('Misión');
  row([...MISSIONS.map(([k, l]) => ({ label: l, on: () => mission === k, act: () => setMission(k) })),
    { label: '⟲ Reiniciar', act: () => restart(false) }, { label: '⏭ Cerca encendido', act: () => restart(true) }, { label: paused ? '▶ Seguir' : '⏸ Pausa', on: () => paused, act: () => setPause(!paused) }], 3);
  sec('Punto de vista');
  row(VIEWS.map((v, i) => ({ label: v.name, on: () => viewIdx === i, act: () => setView(i), small: true })), 2, 58);
  sec('Tiempo');
  row(SPEEDS.map(s => ({ label: '×' + String(s).replace('.', ','), on: () => timeScale === s, act: () => setSpeed(s) })), 6);
  sec('Hora del día');
  row(Object.entries(TODS).map(([k, t]) => ({ label: t.name, on: () => todKey === k, act: () => setTOD(k) })), 6, 60);
  sec('Seguir con la mirada · opciones');
  row([...FOLLOWS.slice(0, 3).map(([k, l]) => ({ label: 'Seguir: ' + l, on: () => followMode === k, act: () => setFollow(k) })),
    { label: 'Sonido', on: () => audio.on, act: () => $('tSound').click() }, { label: 'Polvo y vapor', on: () => fxDust, act: () => $('tDust').click() }, { label: '✕ Cerrar menú', act: () => vrMenu.visible = false }], 3);
  return btns;
}
function drawMenu() {
  menuButtons = layoutMenu();
  const g = menuCanvas.getContext('2d');
  g.clearRect(0, 0, MW, MH);
  g.fillStyle = 'rgba(12,15,20,.93)'; g.beginPath(); g.roundRect(0, 0, MW, MH, 28); g.fill();
  g.fillStyle = '#ff7a2f'; g.font = '600 44px system-ui'; g.fillText('Starship VR — menú', 30, 62);
  for (const b of menuButtons) {
    if (b.title) { g.fillStyle = '#8a94a3'; g.font = '600 26px system-ui'; g.fillText(b.title.toUpperCase(), 32, b.y + 30); continue; }
    const on = b.on?.(), hov = menuHover === b.label;
    g.fillStyle = on ? '#3a2414' : hov ? '#242c38' : '#181d25';
    g.strokeStyle = on ? '#ff7a2f' : hov ? '#6a7a90' : '#2f3744'; g.lineWidth = 3;
    g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 12); g.fill(); g.stroke();
    g.fillStyle = '#e8ecf1'; g.font = (b.small ? '25px' : '28px') + ' system-ui'; g.textBaseline = 'middle';
    let txt = b.label; while (g.measureText(txt).width > b.w - 24 && txt.length > 4) txt = txt.slice(0, -2) + '…';
    g.fillText(txt, b.x + 14, b.y + b.h / 2 + 1); g.textBaseline = 'alphabetic';
  }
  menuTex.needsUpdate = true; vrMenuDirty = false;
}
function menuHit(c) {
  c.updateMatrixWorld(true);
  const m = new THREE.Matrix4().extractRotation(c.matrixWorld);
  raycaster.ray.origin.setFromMatrixPosition(c.matrixWorld); raycaster.ray.direction.set(0, 0, -1).applyMatrix4(m);
  const hit = raycaster.intersectObject(vrMenu)[0];
  if (!hit) return null;
  c.userData.ray.scale.z = hit.distance;
  const px = hit.uv.x * MW, py = (1 - hit.uv.y) * MH;
  return menuButtons.find(b => !b.title && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) || null;
}
function toggleVrMenu() {
  vrMenu.visible = !vrMenu.visible;
  if (vrMenu.visible) {
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); fwd.y = 0; fwd.normalize();
    vrMenu.position.copy(camera.position).addScaledVector(fwd, 0.75); vrMenu.position.y = camera.position.y - 0.12;
    vrMenu.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-fwd.x, -fwd.z));
    vrMenuDirty = true;
  }
  for (const c of controllers) c.userData.ray.visible = vrMenu.visible;
}
// --- panel de telemetría en VR
const panelCanvas = document.createElement('canvas'); panelCanvas.width = 640; panelCanvas.height = 420;
const panelTex = new THREE.CanvasTexture(panelCanvas); panelTex.colorSpace = THREE.SRGBColorSpace;
const infoPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.3675), new THREE.MeshBasicMaterial({ map: panelTex, transparent: true, depthTest: false }));
infoPanel.position.set(0, 0.95, -0.75); infoPanel.rotation.x = -0.55; infoPanel.renderOrder = 10; infoPanel.visible = false; rig.add(infoPanel);
const prevBtn = {};
function pollGamepads(dt) {
  const sess = renderer.xr.getSession(); if (!sess) return;
  for (const src of sess.inputSources) {
    const gp = src.gamepad; if (!gp) continue;
    const h = src.handedness, pb = prevBtn[h] || (prevBtn[h] = []);
    const pressed = k => gp.buttons[k]?.pressed && !pb[k];
    if (h === 'right') {
      if (pressed(4)) restart(false);
      if (pressed(5)) setPause(!paused);
      const ax = gp.axes[2] ?? 0;
      if (Math.abs(ax) > 0.7 && !pb.turn) { rig.rotation.y -= Math.sign(ax) * 30 * DEG; pb.turn = true; }
      if (Math.abs(ax) < 0.3) pb.turn = false;
    } else if (h === 'left') {
      if (pressed(4)) toggleVrMenu();
      if (pressed(5)) restart(true);
      if (pressed(3)) infoPanel.visible = !infoPanel.visible;
      const mx = gp.axes[2] ?? 0, my = gp.axes[3] ?? 0;
      const v = VIEWS[viewIdx];
      if (Math.hypot(mx, my) > 0.15 && !v.chase && !v.chop) {
        const xrCam = renderer.xr.getCamera(); const fwd = new THREE.Vector3(); xrCam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
        const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
        rig.position.addScaledVector(fwd, -my * 2.2 * dt).addScaledVector(right, mx * 2.2 * dt);
        if (v.ground) rig.position.y = groundAt(rig.position.x, rig.position.z);
      }
    }
    gp.buttons.forEach((b, k) => pb[k] = b.pressed);
  }
  if (vrMenu.visible) {
    let hov = null;
    for (const c of controllers) { const b = menuHit(c); if (b) hov = b.label; else c.userData.ray.scale.z = 3; }
    if (hov !== menuHover) { menuHover = hov; vrMenuDirty = true; }
    if (vrMenuDirty) drawMenu();
  }
}
function drawPanel(lines) {
  const g = panelCanvas.getContext('2d');
  g.clearRect(0, 0, 640, 420);
  g.fillStyle = 'rgba(10,12,16,.84)'; g.beginPath(); g.roundRect(0, 0, 640, 420, 24); g.fill();
  let y = 50;
  for (const l of lines) {
    if (l.head) { g.fillStyle = l.color; g.font = '600 30px system-ui'; g.fillText(l.head, 24, y); y += 40; continue; }
    g.font = '25px ui-monospace, monospace'; g.fillStyle = '#8a94a3'; g.fillText(l[0], 24, y);
    g.fillStyle = '#e8ecf1'; g.textAlign = 'right'; g.fillText(l[1], 616, y); g.textAlign = 'left'; y += 32;
  }
  g.fillStyle = '#8a94a3'; g.font = '21px system-ui'; g.fillText(`Vista: ${VIEWS[viewIdx].name}`, 24, 400);
  panelTex.needsUpdate = true;
}

// ================================================================ CARGA DE MODELOS
const loadMsg = $('loadmsg');
function b64ToBuf(b64) { const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
let loaded = 0;
const loader = new GLTFLoader();
const onLoaded = () => { if (++loaded === 2) { loadMsg.textContent = 'Modelos listos. Elegí una misión.'; window.__ready = true; } };
loader.parse(b64ToBuf(window.STARBASE_GLB_B64), '', g => { setupStarbaseGLTF(g.scene); onLoaded(); }, err => loadMsg.textContent = 'Error: ' + err);
loader.parse(b64ToBuf(window.BOOSTER_GLB_B64), '', g => { setupBoosterGLTF(g.scene); onLoaded(); }, err => loadMsg.textContent = 'Error: ' + err);

// ================================================================ SIMULACIÓN
function logEvents(st, map, already) {
  while (st.events.length > already.n) { const [k, t] = st.events[already.n++]; if (map[k]) eventsLog.push([simT - (st.t - t), map[k]]); }
}
const evS = { n: 0 }, evB = { n: 0 };
function stepSim(dt) {
  let acc = dt;
  while (acc > 1e-6) {
    const h = Math.min(1 / 120, acc); acc -= h; simT += h;
    if (B) {
      BSIM.step(B, h);
      if (B.phase >= 3) {
        if (boosterSub === 0 && B.catchT > 9) boosterSub = 1;
        if (boosterSub === 1) {
          chop.car.position.y = Math.max(CHOP_REST, chop.car.position.y - 0.6 * h);
          if (chop.car.position.y <= CHOP_REST + 1e-3) { boosterSub = 2; eventsLog.push([simT, 'Booster: apoyado en la mesa OLM']); }
        }
      }
    }
    if (hasShip()) {
      const start = mission === 'both' ? shipDelay : 0;
      if (simT >= start || shipStarted) {
        if (!shipStarted) { shipStarted = true; ship.visible = true; if (mission === 'both' && simT > 1) eventsLog.push([simT, 'Nave: inicia el descenso']); }
        SIM.step(S, h);
      }
    }
  }
  if (B) logEvents(B, BOOST_EV, evB); else evB.n = 0;
  logEvents(S, SHIP_EV, evS);
}

// ================================================================ BUCLE PRINCIPAL
const clock = new THREE.Clock();
const qS = new THREE.Quaternion(), qP = new THREE.Quaternion();
const AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1);
const camW = new THREE.Vector3();
let tWall = 0, hudT = 0, histT = 0;
const hudEl = $('hudTxt'), graph = $('graph'), gctx = graph.getContext('2d');
function attitude(obj, pitch, side) { qP.setFromAxisAngle(AZ, -pitch * DEG); qS.setFromAxisAngle(AX, side); obj.quaternion.copy(qS).multiply(qP); }
function emitGround(x, z, gy, intensity, n, steam) {
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2, sp = (22 + Math.random() * 38) * (0.4 + 0.6 * intensity);
    const r = 2 + Math.random() * 4;
    if (steam) spawn(x + Math.cos(a) * r, gy, z + Math.sin(a) * r, Math.cos(a) * sp, 2 + Math.random() * 8, Math.sin(a) * sp, 3 + Math.random() * 6, 4, 16 + Math.random() * 22, 0.93, 0.94, 0.96, 1);
    else { const c = 0.62 + Math.random() * 0.18; spawn(x + Math.cos(a) * r, gy, z + Math.sin(a) * r, Math.cos(a) * sp, 1 + Math.random() * 6, Math.sin(a) * sp, 2.5 + Math.random() * 5, 3 + Math.random() * 2, 10 + Math.random() * 16, c * 1.02, c * 0.97, c * 0.88, 0); }
  }
}
function frame() {
  const dtw = Math.min(clock.getDelta(), 0.1); tWall += dtw;
  const dt = paused ? 0 : dtw * timeScale;
  if (dt > 0 && window.__ready && $('start').style.display === 'none') stepSim(dt);

  // ---------------- nave
  ship.position.set(S.x, S.y, S.z); attitude(ship, S.pitch, S.side);
  flapTime += dt;
  for (const f of flaps) {
    let a;
    if (S.phase === 0) a = (f.fwd ? 12 : 4) + Math.sin(flapTime * (f.fwd ? 2.1 : 2.6) + (f.sign > 0 ? 0 : 1.3)) * 6 + (f.fwd ? -S.flap : S.flap) * 4;
    else if (S.phase === 1) a = lerp(f.fwd ? 12 : 4, 60, sstep(0.5, 3.5, S.flipT));
    else a = 60;
    f.piv.rotation.y = -f.sign * a * DEG;
  }
  const wantLegs = (S.phase === 2 && S.y < 220) || S.phase === 3 ? 1 : 0;
  legExt = clamp(legExt + (wantLegs - legExt) * Math.min(1, dt * 1.6), 0, 1); setLegs(legExt);
  let thrS = 0;
  shipPlumes.forEach((p, i) => thrS += updatePlume(p, ship.visible && i < S.nEng ? S.thr : 0, dt, tWall));
  shipLight.intensity = thrS * 9000 * (0.9 + Math.random() * 0.2);
  {
    const nozH = S.y + NOZZLE_Y * Math.cos(S.pitch * DEG), reach = 10 + 30 * thrS / Math.max(S.nEng, 1);
    const imp = thrS > 0.05 ? clamp(1 - (nozH - 4) / (reach + 25), 0, 1) : 0;
    shipSplash.position.set(S.x, groundAt(S.x, S.z) + 0.25, S.z); shipSplash.scale.setScalar(6 + 26 * imp); shipSplash.material.uniforms.uA.value = imp * thrS / 3 * 1.5;
    if (dt > 0 && imp > 0) {
      scorch = Math.min(1, scorch + dt * imp * thrS * 0.08 * (Math.hypot(S.x, S.z) < 25 ? 1 : 0));
      if (fxDust) emitGround(S.x, S.z, groundAt(S.x, S.z) + 0.8, imp, Math.floor(imp * thrS * 95 * dt * 3 + Math.random()), false);
    }
  }
  scorchMat.opacity = scorch * 0.85;
  if (S.phase === 3 && dt > 0 && fxVent && ship.visible) {
    ventS += dt; let n = Math.floor(Math.max(0, 1 - ventS / 90) * 40 * dt + Math.random());
    while (n-- > 0) {
      const y = S.y + SHIP_Y_OFF + (Math.random() < 0.5 ? 18 + Math.random() * 4 : 40 + Math.random() * 5), a = Math.random() < 0.5 ? 0.3 : 3.5;
      spawn(S.x + Math.cos(a) * 4.7, y, S.z + Math.sin(a) * 4.7, Math.cos(a) * (4 + Math.random() * 4), Math.random() * 1.5, Math.sin(a) * (4 + Math.random() * 4), 3 + Math.random() * 3, 0.8, 6 + Math.random() * 4, 0.95, 0.96, 0.98, 1);
    }
  }

  // ---------------- booster
  let thrB = 0;
  if (B) {
    if (B.phase < 3) {
      booster.position.set(B.x, B.y, B.z); attitude(booster, B.pitch, B.side);
      const hh = B.y - B.ty;
      chop.set(B.phase === 2 ? clamp(lerp(1.0, 24, hh / 70), 1.0, 24) : 24);
    } else {
      const t = B.catchT;
      const tx = B.tx, tz = B.tz, k = Math.min(1, t / 0.8);
      const by = chop.car.position.y + RAIL_TOP - PIN_UNDER;
      const bounce = t < 4 ? -0.35 * Math.exp(-2.2 * t) * Math.sin(8 * t) : 0;
      booster.position.set(lerp(B.x, tx, k), by + bounce, lerp(B.z, tz, k));
      attitude(booster, B.pitch * Math.exp(-2 * t) * Math.cos(5 * t), B.side * Math.exp(-2 * t));
      chop.set(Math.max(0, 1.0 - t * 2));
      if (fxVent && dt > 0 && t < 120) {
        ventB += dt; let n = Math.floor(Math.max(0, 1 - t / 100) * 30 * dt + Math.random());
        while (n-- > 0) { const a = Math.random() * 6.28, y = booster.position.y + 20 + Math.random() * 40; spawn(booster.position.x + Math.cos(a) * 4.7, y, booster.position.z + Math.sin(a) * 4.7, Math.cos(a) * 5, Math.random(), Math.sin(a) * 5, 3 + Math.random() * 3, 1, 7, 0.95, 0.96, 0.98, 1); }
      }
    }
    // estampido sónico: se emite en la caída supersónica y llega con el retardo real
    if (!boomDone && B.phase === 0 && B.t > 2.5 && Math.hypot(B.vx, B.vy) > 300) { boomDone = true; playBoom(); }
  }
  boosterPlumes.forEach((p, i) => thrB += updatePlume(p, B && i < B.nEng ? B.thr : 0, dt, tWall, 1.25));
  boosterLight.intensity = thrB * 5000 * (0.9 + Math.random() * 0.2);
  {
    const bx = booster.position.x, bz = booster.position.z, nozH = booster.position.y;
    const reach = 60 * Math.min(1, thrB / 3);
    const imp = thrB > 0.05 ? clamp(1 - (nozH - 5) / (reach + 30), 0, 1) : 0;
    const gy = groundAt(bx, bz);
    boosterSplash.position.set(bx, gy + 0.3, bz); boosterSplash.scale.setScalar(10 + 30 * imp); boosterSplash.material.uniforms.uA.value = imp * Math.min(1, thrB / 3) * 1.4;
    if (dt > 0 && imp > 0 && fxDust) {
      const nearOLM = Math.hypot(bx - SITE.x, bz - SITE.z) < 25;
      emitGround(bx, bz, gy + 0.8, imp, Math.floor(imp * Math.min(thrB, 6) * 70 * dt * 3 + Math.random()), nearOLM);  // diluvio: vapor blanco
      if (nearOLM) for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28; spawn(SITE.x + Math.cos(a) * 9, 22, SITE.z + Math.sin(a) * 9, Math.cos(a) * 12, 4 + Math.random() * 4, Math.sin(a) * 12, 4, 4, 18, 0.95, 0.95, 0.97, 1); }
    }
  }
  if (dt > 0) updateParticles(dt);

  // ---------------- cámara
  const v = VIEWS[viewIdx];
  if (v.chase) rig.position.lerp(chaseTarget(v.chase), Math.min(1, dtw * 6));
  if (v.chop) rig.position.copy(chopTipWorld());
  const fv = focusVeh();
  if (!renderer.xr.isPresenting) {
    if (followMode !== 'off') {
      camera.getWorldPosition(camW);
      const tp = fv === 'ship' ? new THREE.Vector3(S.x, S.y + 22, S.z) : new THREE.Vector3(booster.position.x, booster.position.y + 30, booster.position.z);
      const tx = tp.x - camW.x, ty = tp.y - camW.y, tz = tp.z - camW.z;
      const yaw = Math.atan2(-tx, -tz), pit = Math.atan2(ty, Math.hypot(tx, tz));
      let dy = yaw - lookYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      lookYaw += dy * Math.min(1, dtw * 4); lookPitch += (pit - lookPitch) * Math.min(1, dtw * 4);
    }
    camera.rotation.set(lookPitch, lookYaw, 0);
    const sp = (keys['shift'] ? 15 : 3) * dtw;
    const f = (keys['w'] ? 1 : 0) - (keys['s'] ? 1 : 0), r = (keys['d'] ? 1 : 0) - (keys['a'] ? 1 : 0), u = (keys['e'] ? 1 : 0) - (keys['q'] ? 1 : 0);
    if ((f || r || u) && !v.chase && !v.chop) {
      rig.position.x += (-Math.sin(lookYaw) * f + Math.cos(lookYaw) * r) * sp;
      rig.position.z += (-Math.cos(lookYaw) * f - Math.sin(lookYaw) * r) * sp;
      rig.position.y += u * sp;
      if (v.ground && !u) rig.position.y = groundAt(rig.position.x, rig.position.z);
    }
  } else pollGamepads(dtw);
  water.material.normalMap.offset.set(tWall * 0.004, tWall * 0.0025);

  // ---------------- sonido
  camera.getWorldPosition(camW);
  const dShip = camW.distanceTo(new THREE.Vector3(S.x, S.y + 2, S.z));
  const dBoost = camW.distanceTo(booster.position);
  updateVoice(audio.ship, thrS, dShip, 1);
  updateVoice(audio.booster, thrB, dBoost, 1.15);
  if (audio.wg) audio.wg.gain.value = 0.02 + windSpeed * 0.008;

  // ---------------- HUD
  pMat.uniforms.uScale.value = (renderer.xr.isPresenting ? 1600 : innerHeight) * 0.5 / Math.tan(camera.fov * DEG / 2);
  histT += dt;
  if (histT > 0.25) { histT = 0; if (hasShip() && shipStarted) histS.push([simT, S.y]); if (B) histB.push([simT, Math.max(booster.position.y, 0)]); }
  hudT += dtw;
  if (hudT > 0.12) {
    hudT = 0;
    const blocks = [], vr = [];
    const tag = (paused ? ' · pausa' : '') + (timeScale !== 1 ? ` · ×${String(timeScale).replace('.', ',')}` : '');
    if (hasShip()) {
      const vh = Math.hypot(S.vx, S.vz);
      const waiting = !shipStarted ? `En espera (sale en ${fmt(Math.max(shipDelay - simT, 0))} s)` : SHIP_PH[S.phase];
      const rows = !shipStarted ? [] : [['Altitud', fmt(Math.max(S.y - 0.15, 0)) + ' m'], ['Vel. vert. / horiz.', fmt(S.vy, 1) + ' / ' + fmt(vh, 1) + ' m/s'],
        ['Actitud', fmt(S.pitch, 0) + '°'], ['Raptor', S.nEng ? `${S.nEng} × ${fmt(S.thr * 100)} %` : '—'], ['Distancia · sonido', `${fmt(dShip)} m · ${fmt(dShip / 343, 1)} s`]];
      if (S.phase === 3) rows.push(['Toque', `${fmt(S.tdV, 1)} m/s a ${fmt(Math.hypot(S.x, S.z), 1)} m`]);
      blocks.push({ cls: 'ship', title: 'NAVE — ' + waiting, rows });
      vr.push({ head: 'Nave: ' + waiting, color: '#ff7a2f' }, ...rows.slice(0, 4));
    }
    if (B || mission === 'ship') {
      const ph = BOOST_PH[boosterPhaseIdx()];
      const rows = B ? [['Altura (toberas)', fmt(Math.max(booster.position.y, 0)) + ' m'], ['Velocidad', fmt(B.phase < 3 ? Math.hypot(B.vx, B.vy, B.vz) : 0, 1) + ' m/s'],
        ['Raptor', B.nEng ? `${B.nEng} × ${fmt(B.thr * 100)} %` : '—'], ['Distancia · sonido', `${fmt(dBoost)} m · ${fmt(dBoost / 343, 1)} s`]] : [];
      if (B && B.phase >= 3) rows.push(['Captura', `${fmt(B.catchV, 1)} m/s · error ${fmt(B.catchErr * 100)} cm`]);
      blocks.push({ cls: 'booster', title: 'BOOSTER — ' + ph, rows });
      if (B) vr.push({ head: 'Booster: ' + ph, color: '#4fb3ff' }, ...rows.slice(0, 3));
    }
    hudEl.innerHTML = `<div class="row"><span>Misión: ${MISSION_NAMES[mission]}${tag}</span><span>T+${fmt(simT, 1)} s</span></div><div class="sep"></div>` +
      blocks.map(b => `<div class="veh"><div class="ph ${b.cls}">${b.title}</div>` + b.rows.map(([a, c]) => `<div class="row"><span>${a}</span><span>${c}</span></div>`).join('') + '</div>').join('') +
      (eventsLog.length ? '<div class="sep"></div><div class="log">' + eventsLog.slice(-5).map(([t, e]) => `T+${fmt(t, 1)} ${e}`).join('<br>') + '</div>' : '');
    drawGraph();
    if (infoPanel.visible) drawPanel(vr.slice(0, 9));
  }
  renderer.render(scene, camera);
}
function drawGraph() {
  const W = graph.width, H = graph.height; gctx.clearRect(0, 0, W, H);
  const tMax = Math.max(simT, 30), hMax = Math.max(hasBooster() ? hBooster0 : 0, hasShip() ? hShip0 : 0);
  gctx.strokeStyle = 'rgba(255,255,255,.08)'; gctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) { gctx.beginPath(); gctx.moveTo(0, H * i / 4); gctx.lineTo(W, H * i / 4); gctx.stroke(); }
  const plot = (hist, col) => { if (hist.length < 2) return; gctx.strokeStyle = col; gctx.lineWidth = 3; gctx.beginPath(); hist.forEach(([t, h], i) => { const x = t / tMax * W, y = H - Math.sqrt(Math.max(h, 0) / hMax) * (H - 10) - 4; i ? gctx.lineTo(x, y) : gctx.moveTo(x, y); }); gctx.stroke(); };
  plot(histB, '#4fb3ff'); plot(histS, '#ff7a2f');
  gctx.fillStyle = '#8a94a3'; gctx.font = '20px system-ui'; gctx.fillText(`Altura (escala √) — máx. ${fmt(hMax / 1000, 1)} km`, 10, 24);
}

// ================================================================ ARRANQUE
setTOD('tarde');
restart(false);
setView(0);
renderer.setAnimationLoop(frame);
window.__dbg = {
  get S() { return S; }, get B() { return B; }, setView, restart, setMission: m => { mission = m; restart(false); }, setTOD, setSpeed, setPause, toggleVrMenu, drawMenu, vrMenu,
  start: m => { $('start').style.display = 'none'; mission = m; restart(false); },
  step: (t) => stepSim(t), rig, camera, scene, look: (y, p) => { followMode = 'off'; lookYaw = y; lookPitch = p; },
};
