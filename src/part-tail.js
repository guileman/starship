
// ================================================================ VEHÍCULOS
// ---------------------------------------------------------------- texturas del casco (proyección cilíndrica, repeticiones enteras: sin costura)
const R_HULL = 4.5;
function canvasTex(c, srgb) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
// losetas hexagonales: 7 pares de columnas por textura, 9 texturas por vuelta (hexágonos de ≈0,3 m), con juntas oscuras y variación de tono
const TILE_TEX = (() => {
  const W = 512, H = 512, N = 7, M = 12, r = W / (3 * N), hy = H / M;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const b = document.createElement('canvas'); b.width = W; b.height = H; const gb = b.getContext('2d');
  const q = document.createElement('canvas'); q.width = W; q.height = H; const gq = q.getContext('2d');
  g.fillStyle = '#070708'; g.fillRect(0, 0, W, H); gb.fillStyle = '#000'; gb.fillRect(0, 0, W, H); gq.fillStyle = '#e8e8e8'; gq.fillRect(0, 0, W, H);
  const hex = (ctx, cx, cy, rr) => { ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a) * (hy / (r * Math.sqrt(3)))); } ctx.closePath(); };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = -1; y <= 2 * M; y++) for (let x = -1; x <= N; x++) {
    const cx = x * r * 3 + (y % 2 ? r * 1.5 : 0), cy = y * hy / 2;
    const v = rnd(); let base = 26 + v * 12; if (v > 0.985) base = 62; else if (v < 0.03) base = 16;   // alguna loseta reemplazada o más quemada
    for (const [dx, dy] of [[0, 0], [W, 0], [0, H], [W, H], [-W, 0], [0, -H]]) {
      hex(g, cx + dx, cy + dy, r * 0.93); g.fillStyle = `rgb(${base},${base},${base + 2})`; g.fill();
      hex(gb, cx + dx, cy + dy, r * 0.93); gb.fillStyle = '#fff'; gb.fill();
      hex(gq, cx + dx, cy + dy, r * 0.9); gq.fillStyle = `rgb(${200 + v * 40},${200 + v * 40},${200 + v * 40})`; gq.fill();
    }
  }
  // grano fino de la cerámica
  const id = g.getImageData(0, 0, W, H), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 10; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(id, 0, 0);
  return { map: canvasTex(c, true), bump: canvasTex(b, false), rough: canvasTex(q, false), ru: 3, rv: M * r * Math.sqrt(3) / W * (2 * Math.PI * R_HULL / 3) / M };
})();
// acero inoxidable: anillos soldados de ≈1,8 m, costuras verticales alternadas, líneas de remaches y pulido vertical
const STEEL_TEX = (() => {
  const W = 512, H = 512, RINGS = 4;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const b = document.createElement('canvas'); b.width = W; b.height = H; const gb = b.getContext('2d');
  const q = document.createElement('canvas'); q.width = W; q.height = H; const gq = q.getContext('2d');
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#d9dce0'; g.fillRect(0, 0, W, H); gb.fillStyle = '#808080'; gb.fillRect(0, 0, W, H); gq.fillStyle = '#5a5a5a'; gq.fillRect(0, 0, W, H);
  const rh = H / RINGS;
  for (let i = 0; i < RINGS; i++) { const t = 212 + rnd() * 20; g.fillStyle = `rgb(${t},${t + 2},${t + 4})`; g.fillRect(0, i * rh, W, rh); }      // tono levemente distinto por anillo
  for (let i = 0; i < 900; i++) { const x = rnd() * W, a = 0.04 + rnd() * 0.06, l = 40 + rnd() * 200, y = rnd() * H;   // pulido vertical
    g.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(90,95,105,${a})`; g.fillRect(x, y, 1, l); g.fillRect(x, y - H, 1, l);
    gq.fillStyle = `rgba(${rnd() < 0.5 ? 40 : 120},${0},${0},0)`; }
  for (let i = 0; i < RINGS; i++) {
    const y = i * rh;
    // soldadura circunferencial: cordón con decoloración por calor
    // zona afectada por calor (paja arriba, azulada abajo) apagada, y cordón gris oscuro angosto; intensidad distinta por anillo
    const wk = 0.7 + rnd() * 0.5;
    const gr = g.createLinearGradient(0, y - 9, 0, y + 9); gr.addColorStop(0, 'rgba(180,150,95,0)'); gr.addColorStop(0.3, `rgba(165,138,95,${0.22 * wk})`); gr.addColorStop(0.44, `rgba(105,100,98,${0.55 * wk})`); gr.addColorStop(0.5, `rgba(62,62,68,${0.8 * wk})`); gr.addColorStop(0.56, `rgba(105,105,115,${0.5 * wk})`); gr.addColorStop(0.72, `rgba(115,122,150,${0.18 * wk})`); gr.addColorStop(1, 'rgba(120,130,170,0)');
    for (const yy of [y, y + H]) {
      g.fillStyle = gr; g.save(); g.translate(0, yy - y); g.fillRect(0, y - 9, W, 18); g.restore();
      // cordón en relieve con perfil redondeado (no un escalón) y algo más rugoso que la chapa
      const gbb = gb.createLinearGradient(0, yy - 4, 0, yy + 4); gbb.addColorStop(0, '#808080'); gbb.addColorStop(0.3, '#b8b8b8'); gbb.addColorStop(0.5, '#d8d8d8'); gbb.addColorStop(0.7, '#b8b8b8'); gbb.addColorStop(1, '#808080');
      gb.fillStyle = gbb; gb.fillRect(0, yy - 4, W, 8);
      const gqq = gq.createLinearGradient(0, yy - 6, 0, yy + 6); gqq.addColorStop(0, 'rgba(150,150,150,0)'); gqq.addColorStop(0.5, 'rgba(150,150,150,1)'); gqq.addColorStop(1, 'rgba(150,150,150,0)');
      gq.fillStyle = gqq; gq.fillRect(0, yy - 6, W, 12);
    }
    // costura vertical: una por chapa, en distinto lugar de cada anillo; las chapas son de casi media vuelta
    if (i % 2 === 0) { const x = W * (i ? 0.68 : 0.21); g.fillStyle = 'rgba(92,92,98,.5)'; g.fillRect(x - 1, y, 2, rh); g.fillStyle = 'rgba(175,150,105,.16)'; g.fillRect(x - 5, y, 10, rh); gb.fillStyle = '#b4b4b4'; gb.fillRect(x - 1.5, y, 3, rh); }
    // puntos de soldadura de los refuerzos verticales interiores: columnas finas de marcas apenas visibles
    for (let k = 0; k < 16; k++) { const x = (k + 0.5) / 16 * W; for (let v = 7; v < rh - 5; v += 8) { g.fillStyle = `rgba(95,97,104,${0.16 + rnd() * 0.14})`; g.beginPath(); g.arc(x, y + v, 1.1, 0, 7); g.fill(); gb.fillStyle = 'rgba(90,90,90,.55)'; gb.beginPath(); gb.arc(x, y + v, 1.5, 0, 7); gb.fill(); } }
  }
  return { map: canvasTex(c, true), bump: canvasTex(b, false), rough: canvasTex(q, false) };
})();
// ---------------------------------------------------------------- desgaste del casco (texturas procedurales; sin geometría nueva)
// ruido de valor periódico (para texturas que se repiten sin costura)
function perNoise(px, py, P, Q, seed) {
  const h = (i, j) => { let n = (((i % P) + P) % P) * 374761393 + (((j % Q) + Q) % Q) * 668265263 + seed * 2147483647; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  const i = Math.floor(px), j = Math.floor(py), fx = px - i, fy = py - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (h(i, j) * (1 - sx) + h(i + 1, j) * sx) * (1 - sy) + (h(i, j + 1) * (1 - sx) + h(i + 1, j + 1) * sx) * sy;
}
// mugre del acero (256², lineal): R = chorreaduras verticales, G = manchas grandes, B = moteado fino. Se repite 2 veces por vuelta y cada 16 m
const GRIME_TEX = (() => {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), id = g.createImageData(S, S), d = id.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S;
    const st = perNoise(u * 48, v * 2, 48, 2, 1) * 0.6 + perNoise(u * 96, v * 4, 96, 4, 2) * 0.4;           // chorreaduras: alta frecuencia horizontal, baja vertical
    const bl = perNoise(u * 6, v * 6, 6, 6, 3) * 0.65 + perNoise(u * 14, v * 14, 14, 14, 4) * 0.35;         // manchas
    const sp = perNoise(u * 24, v * 24, 24, 24, 5) * 0.6 + perNoise(u * 64, v * 64, 64, 64, 6) * 0.4;   // moteado suave
    const k = (y * S + x) * 4; d[k] = st * 255; d[k + 1] = bl * 255; d[k + 2] = sp * 255; d[k + 3] = 255;
  }
  g.putImageData(id, 0, 0); return canvasTex(c, false);
})();
// desgaste de las losetas de la nave (512×1024, lineal), UNA vuelta × 55,8 m (= 9 × 18 repeticiones de TILE_TEX, con la misma grilla hexagonal),
// así cada loseta tiene su propio valor sin repetirse: R = calor (tono dorado/marrón), G = variación de tono, B = loseta faltante o astillada
const SHIP_WEAR_H = 55.8;
const WEAR_TEX = (() => {
  const W = MOVIL ? 512 : 1024, H = W * 2, TW = 512, N = 7, M = 12, r = TW / (3 * N), hy = TW / M;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = 'rgb(60,128,0)'; g.fillRect(0, 0, W, H);
  const VW = TW * 9, VH = TW * 18; g.setTransform(W / VW, 0, 0, W / VW, 0, 0);               // espacio virtual = 9×18 copias de la textura de losetas
  const hex = (cx, cy, rr) => { g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a) * (hy / (r * Math.sqrt(3)))); } g.closePath(); };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let y = -1; y <= 2 * M * 18; y++) for (let x = -1; x <= N * 9; x++) {
    const cx = x * r * 3 + (y % 2 ? r * 1.5 : 0), cy = y * hy / 2;
    let ang = cx / VW * 2 * Math.PI; if (ang > Math.PI) ang -= 2 * Math.PI;  // ángulo físico (0 = centro del lado de losetas)
    const ym = (1 - cy / VH) * SHIP_WEAR_H, aa = Math.abs(ang);
    const edge = ss(1.45, 2.0, aa);                                          // borde del escudo
    const flapZ = ss(1.1, 1.45, aa) * (1 - ss(14, 17, ym) + ss(35, 38, ym) * (1 - ss(45, 47, ym)));
    const aft = 1 - ss(0, 9, ym), nose = ss(41, 49, ym);
    let heat = 0.2 + 0.35 * edge + 0.4 * flapZ + 0.35 * aft + 0.5 * nose + (rnd() - 0.5) * 0.45;
    if (rnd() < 0.08) heat += 0.4;                                          // losetas sueltas más castigadas
    heat = Math.min(1, Math.max(0, heat));
    const vr = 0.5 + (rnd() - 0.5) * 0.55;
    const risk = 0.0012 + 0.006 * (flapZ + nose + 0.6 * edge + 0.5 * aft), q = rnd();
    const R = Math.round(heat * 255), G = Math.round(vr * 255);
    for (const dx of cx < 2 * r ? [0, VW] : cx > VW - 2 * r ? [0, -VW] : [0]) {
      hex(cx + dx, cy, r * 0.95);
      g.fillStyle = `rgb(${R},${G},${q < risk ? 255 : 0})`; g.fill();
      if (q >= risk && q < risk * 3) {                                       // astillada: falta una porción de la loseta
        g.save(); g.clip(); const a = rnd() * 6.283, o = r * (0.15 + rnd() * 0.5);
        g.translate(cx + dx + Math.cos(a) * o, cy + Math.sin(a) * o); g.rotate(a + (rnd() - 0.5) * 0.8);
        g.fillStyle = `rgb(${R},${G},255)`; g.fillRect(0, -r * 2, r * 2, r * 4); g.restore();
      }
    }
  }
  return canvasTex(c, false);
})();
// hollín: línea base pequeña + crece con el tiempo acumulado de motores (motor·segundos); se reinicia en restart()
const HULL_U = { sootS: { value: 0 }, sootB: { value: 0 }, wear: { value: WEAR_TEX }, grime: { value: GRIME_TEX } };
const HULL_SOOT = { s0: 0.15, b0: 0.3, sK: 20, bK: 90 };   // base nave/booster y motor·s (motores × empuje relativo × s) para ~63 % del máximo
let hullBurnS = 0, hullBurnB = 0;
// se llama en cada subpaso de stepSim (no en frame), así el hollín es el mismo con cámara lenta, ×N o saltos de tiempo
function updateHullWear(h) {
  if (h > 0) { if (shipStarted && S.nEng) hullBurnS += h * S.nEng * S.thr; if (B && B.nEng) hullBurnB += h * B.nEng * B.thr; }
  HULL_U.sootS.value = HULL_SOOT.s0 + (1 - HULL_SOOT.s0) * (1 - Math.exp(-hullBurnS / HULL_SOOT.sK));
  HULL_U.sootB.value = HULL_SOOT.b0 + (1 - HULL_SOOT.b0) * (1 - Math.exp(-hullBurnB / HULL_SOOT.bK));
}
function resetHullWear() { hullBurnS = hullBurnB = 0; updateHullWear(0); }
resetHullWear();
// trozos de shader del desgaste: se calculan en el fragmento con la posición del objeto (sin costura de atan) y textureGrad
const HULL_FRAG = {
  tile: `
    { float hA = atan(vHullP.z, vHullP.x);
      vec2 wUv = vec2(hA * 0.1591549, vHullP.y / ${SHIP_WEAR_H.toFixed(1)});
      vec2 gx = dFdx(wUv), gy = dFdy(wUv); gx.x -= floor(gx.x + 0.5); gy.x -= floor(gy.x + 0.5);   // derivadas sin el salto de la costura
      vec3 w = textureGrad(uHullWear, wUv, gx, gy).rgb;
      diffuseColor.rgb *= 0.7 + w.g * 0.6;                                         // tono por loseta (no se repite)
      vec3 burnt = diffuseColor.rgb * vec3(1.35, 1.12, 0.92) + vec3(0.05, 0.03, 0.012);    // cerámica tostada (marrón/dorado apagado)
      diffuseColor.rgb = mix(diffuseColor.rgb, burnt, smoothstep(0.2, 0.95, w.r) * 0.85);
      roughnessFactor = min(1.0, roughnessFactor + w.r * 0.08);
      float miss = smoothstep(0.35, 0.75, w.b);                                    // sustrato a la vista: acero oscurecido, algo metálico
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.045, 0.03), miss);           // acero chamuscado: bronce oscuro, mate-metálico
      metalnessFactor = mix(metalnessFactor, 0.6, miss); roughnessFactor = mix(roughnessFactor, 0.5, miss); }`,
  steel: (booster) => `
    { float hA = atan(vHullP.z, vHullP.x), hY = vHullP.y, hR = length(vHullP.xz);
      vec2 gUv = vec2(hA * 0.3183099, hY / 16.0);
      vec2 gx = dFdx(gUv), gy = dFdy(gUv); gx.x -= 2.0 * floor(gx.x * 0.5 + 0.5); gy.x -= 2.0 * floor(gy.x * 0.5 + 0.5);
      vec3 gr = textureGrad(uHullGrime, gUv, gx, gy).rgb;
      ${booster ? `
      float heat = (0.25 * (1.0 - smoothstep(3.0, 14.0, hY)) + 0.18 * smoothstep(58.0, 68.0, hY)) * (0.4 + 1.2 * gr.g);   // base y zona de grid fins
      float front = (2.5 + 9.0 * uHullSoot) * (0.6 + 0.8 * gr.r);                 // frente del hollín con dedos verticales (chorreaduras)
      float soot = (0.55 + 0.45 * uHullSoot) * smoothstep(front, front * 0.35, hY - 2.5);` : `
      float aA = abs(hA);
      float edge = smoothstep(1.8, 2.0, aA) * (1.0 - smoothstep(2.1, 2.7, aA));   // franja de acero junto al borde de las losetas
      float flap = step(4.75, hR);                                                 // flaps (sólo su lado de acero usa este material)
      float aft = 1.0 - smoothstep(0.5, 7.0, hY), nose = smoothstep(42.0, 48.0, hY);
      float heat = clamp((0.9 * edge + 0.55 * flap + 0.35 * aft + 0.3 * nose) * (0.35 + 1.1 * gr.g) + 0.08 * gr.r, 0.0, 1.0);
      float front = (0.8 + 4.5 * uHullSoot) * (0.6 + 0.8 * gr.r);
      float soot = (0.5 + 0.5 * uHullSoot) * smoothstep(front, front * 0.3, hY - 0.2) * (1.0 - flap);`}
      // decoloración por calor del inoxidable: paja → bronce → marrón oscuro (sutil; actúa también sobre el color del reflejo)
      vec3 tint = mix(vec3(1.0, 0.87, 0.64), vec3(0.74, 0.53, 0.36), smoothstep(0.3, 0.75, heat));
      tint = mix(tint, vec3(0.46, 0.39, 0.35), smoothstep(0.75, 1.0, heat));
      diffuseColor.rgb *= mix(vec3(1.0), tint, smoothstep(0.0, 0.3, heat) * 0.85);
      roughnessFactor = min(1.0, roughnessFactor + heat * 0.1);
      // hollín negro-marrón, mate y con moteado
      soot = clamp(soot * (0.75 + 0.5 * gr.b), 0.0, 1.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.04, 0.034, 0.03), soot * 0.95);
      metalnessFactor = mix(metalnessFactor, 0.05, soot); roughnessFactor = mix(roughnessFactor, 0.9, soot); }`,
};
// UV cilíndricas para todos los mapas (color, relieve y rugosidad) — repeticiones enteras alrededor del casco
// kind: 'tile' | 'ship' | 'booster' → agrega el desgaste correspondiente (+1 lectura de textura por material)
function cylUV(mat, perTurn, vMeters, kind, flat = false) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHullP;').replace('#include <uv_vertex>', `#include <uv_vertex>
      vHullP = position;
      vec2 cylUv = vec2(${flat ? `position.z / ${(2 * Math.PI * R_HULL / perTurn).toFixed(4)}` : `atan(position.z, position.x) * ${(perTurn / (2 * Math.PI)).toFixed(5)}`}, position.y / ${vMeters.toFixed(3)});
      #ifdef USE_MAP
        vMapUv = cylUv;
      #endif
      #ifdef USE_BUMPMAP
        vBumpMapUv = cylUv;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv = cylUv;
      #endif`);
    if (!kind) return;
    sh.uniforms.uHullSoot = kind === 'booster' ? HULL_U.sootB : HULL_U.sootS;
    sh.uniforms.uHullWear = HULL_U.wear; sh.uniforms.uHullGrime = HULL_U.grime;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHullP;\nuniform float uHullSoot;\nuniform sampler2D ' + (kind === 'tile' ? 'uHullWear;' : 'uHullGrime;'))
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (kind === 'tile' ? HULL_FRAG.tile : HULL_FRAG.steel(kind === 'booster')));
    // la chapa fina no queda perfectamente cilíndrica: ondula entre refuerzos y hace temblar los reflejos
    if (kind !== 'tile') sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat3 normalMatrix;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float oA = atan(vHullP.z, vHullP.x), oY = vHullP.y * 3.4334;      // 3,4334 = 2π / 1,83 m
        float o1 = sin(oA * 32.0 + 0.7 * sin(oY * 0.5)) * (0.6 + 0.4 * sin(oY + sin(oA * 5.0) * 2.0)), o2 = sin(oY + 1.3 * sin(oA * 7.0)) * (0.6 + 0.4 * sin(oA * 13.0 + oY * 0.3));
        normal = normalize(normal + normalMatrix * (vec3(-sin(oA), 0.0, cos(oA)) * o1 * 0.02 + vec3(0.0, o2 * 0.016, 0.0))); }`);
  };
  // clave propia: si no, three.js reutiliza el programa de otro material con el mismo onBeforeCompile (mismo texto) y otra escala de UV
  mat.customProgramCacheKey = () => `cylUV:${perTurn}:${vMeters}:${kind || ''}:${flat}`;
  mat.needsUpdate = true;
}
const shipMats = {
  steel: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.62, roughness: 0.34, envMapIntensity: 1.2, map: STEEL_TEX.map, bumpMap: STEEL_TEX.bump, bumpScale: 0.9, roughnessMap: STEEL_TEX.rough }),
  tile: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.0, roughness: 0.85, map: TILE_TEX.map, bumpMap: TILE_TEX.bump, bumpScale: 1.2, roughnessMap: TILE_TEX.rough }),
  engine: new THREE.MeshStandardMaterial({ color: 0x4a4643, metalness: 0.82, roughness: 0.36, side: THREE.DoubleSide }),   // dos caras: se ve el interior de la tobera
  boosterSteel: new THREE.MeshStandardMaterial({ color: 0xf2f3f5, metalness: 0.62, roughness: 0.36, envMapIntensity: 1.15, map: STEEL_TEX.map, bumpMap: STEEL_TEX.bump, bumpScale: 0.9, roughnessMap: STEEL_TEX.rough }),
  soot: new THREE.MeshStandardMaterial({ color: 0x2b2826, metalness: 0.3, roughness: 0.7 }),
};
// las losetas son una capa casi pegada al casco: sin este desplazamiento de profundidad se mezclan con el acero a distancia (manchas)
shipMats.tile.polygonOffset = true; shipMats.tile.polygonOffsetFactor = -2; shipMats.tile.polygonOffsetUnits = -8;
cylUV(shipMats.tile, 9, 3.1, 'tile');   // hexágonos de ≈0,3 m entre caras, como las losetas reales
shipMats.flapTile = shipMats.tile.clone(); shipMats.flapSteel = shipMats.steel.clone(); cylUV(shipMats.flapTile, 9, 3.1, 'tile', true); cylUV(shipMats.flapSteel, 4, 7.3, 'ship', true);
cylUV(shipMats.steel, 4, 7.3, 'ship');          // 4 anillos de ≈1,83 m por textura, 8 chapas por vuelta
cylUV(shipMats.boosterSteel, 4, 7.3, 'booster');

// ---------------------------------------------------------------- nave
const ship = new THREE.Group(); scene.add(ship);           // origen = pie de las patas
const shipModel = new THREE.Group(); shipModel.position.y = SHIP_Y_OFF; ship.add(shipModel);
const flaps = [];
// los modelos vienen con posiciones en 16 bits (escala en el nodo): se pasan a metros para trabajar siempre en las mismas unidades
function geoFix(root) {
  root.updateMatrixWorld(true);
  root.traverse(o => { if (!o.isMesh) return; const s = o.scale, t = o.position, a = o.geometry.attributes.position; if (a.array instanceof Float32Array) return;
    const n = a.count, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = a.getX(i) * s.x + t.x; p[i * 3 + 1] = a.getY(i) * s.y + t.y; p[i * 3 + 2] = a.getZ(i) * s.z + t.z; }
    o.geometry.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.geometry.boundingBox = o.geometry.boundingSphere = null; o.scale.set(1, 1, 1); o.position.set(0, 0, 0); });
}
const AO_V = (() => { const b = new Uint8Array(b64ToBuf(window.AO_VERT_B64)); return { olm: b.subarray(0, 53459), olm_feed: b.subarray(53459, 53501), tower_cols: b.subarray(53501, 54533) }; })();
// desgaste para los materiales de las instalaciones fijas: chorreado, manchas y juntas de chapa según la posición en el mundo (no hacen falta UV)
function weather(mat, o) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uDetT = { value: DET.c };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wq = vec4(position, 1.0); vec3 wn = normal;
      #ifdef USE_INSTANCING
        wq = instanceMatrix * wq; wn = mat3(instanceMatrix) * wn;
      #endif
      vWP = (modelMatrix * wq).xyz; vWN = normalize(mat3(modelMatrix) * wn);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform sampler2D uDetT;').replace('#include <map_fragment>', `#include <map_fragment>
      vec3 an = abs(vWN); float sd = step(an.y, 0.75); vec2 pc = an.y > 0.75 ? vWP.xz : vec2(vWP.x * an.z + vWP.z * an.x, vWP.y);
      float st = texture2D(uDetT, vec2(pc.x / 7.0, pc.y / 60.0)).g - 0.5, bl = texture2D(uDetT, pc / 17.0).g - 0.5;
      float cv = 1.0 + st * ${o.streak} * sd + bl * ${o.blotch};
      ${o.seam ? `{ float fw = fwidth(pc.x) + 0.02, u = abs(fract(pc.x / ${o.seam}) - 0.5) * ${o.seam}; cv *= 1.0 - 0.2 * sd * (1.0 - smoothstep(0.03, 0.03 + fw, ${o.seam} * 0.5 - u)) * (1.0 - smoothstep(0.2, 1.0, fw)); }` : ''}
      diffuseColor.rgb *= mix(vec3(1.0), vec3(${o.dirt}), clamp(0.5 - st - bl, 0.0, 1.0) * ${o.dirtK}) * cv;
      diffuseColor.rgb *= mix(vec3(0.8, 0.74, 0.65), vec3(1.0), smoothstep(0.0, 1.8, vWP.y + bl * 2.0));      // polvo y salpicaduras al pie`);
  };
  mat.customProgramCacheKey = () => 'wx' + JSON.stringify(o); mat.needsUpdate = true;
}
weather(M.white, { streak: '0.3', blotch: '0.14', dirt: '0.78, 0.69, 0.55', dirtK: '0.5' });
weather(M.shed, { streak: '0.22', blotch: '0.12', dirt: '0.8, 0.74, 0.65', dirtK: '0.4', seam: '3.0' });
weather(M.concrete, { streak: '0.4', blotch: '0.3', dirt: '0.78, 0.72, 0.62', dirtK: '0.4', seam: '6.0' });
weather(M.grating, { streak: '0.3', blotch: '0.2', dirt: '0.75, 0.6, 0.48', dirtK: '0.35' });
// hormigón de la base y de los cimientos: juntas de encofrado, chorreado vertical y hollín hacia arriba (sin UV: usa la posición)
function siteConcrete(vc) {
  const m = new THREE.MeshStandardMaterial({ color: 0xa39f96, roughness: 0.93, vertexColors: vc });
  m.onBeforeCompile = sh => {
    sh.uniforms.uDetT = { value: DET.c };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON; uniform sampler2D uDetT;')
      .replace('#include <map_fragment>', `
  vec3 an = abs(vON); vec2 pc = an.y > 0.7 ? vOP.xz : vec2(vOP.x * an.z + vOP.z * an.x, vOP.y);
  float st = texture2D(uDetT, vec2(pc.x / 9.0, pc.y / 70.0)).g, bl = texture2D(uDetT, pc / 13.0).g, gr = texture2D(uDetT, pc / 2.1).r;
  float cv = 1.0 + (st - 0.5) * 0.55 * step(an.y, 0.7) + (bl - 0.5) * 0.35 + (gr - 0.5) * 0.22;
  float jy = abs(fract(vOP.y / 2.44) - 0.5) * 2.44; cv *= 1.0 - 0.22 * (1.0 - smoothstep(0.02, 0.05, 1.22 - jy)) * step(an.y, 0.7);
  float soot = smoothstep(9.0, 22.0, vOP.y + (st - 0.5) * 8.0);
  diffuseColor.rgb *= cv * mix(vec3(1.0), vec3(0.62, 0.57, 0.52), soot * 0.75) * mix(vec3(0.86, 0.8, 0.72), vec3(1.0), smoothstep(0.0, 1.6, vOP.y + bl));`);
  };
  return m;
}
// explanada de hormigón al pie de la base y la torre: paños con juntas, manchas, huellas, tierra quemada y la sombra de contacto calculada en Blender
function buildApron() {
  const big = !(DEV.quest || DEV.mobile), W = big ? 2048 : 1024, H = W * 100 / 120, k = W / 120, X = x => (x + 80) * k, Z = z => (z + 50) * k;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Math.round(H); const g = cv.getContext('2d'), R = Math.random;
  const blob = (x, z, r, col) => { const q = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * k); q.addColorStop(0, `rgba(${col})`); q.addColorStop(1, `rgba(${col.split(',').slice(0, 3)},0)`); g.fillStyle = q; g.fillRect(X(x - r), Z(z - r), 2 * r * k, 2 * r * k); };
  for (let x = -74; x < 34; x += 6) for (let z = -44; z < 44; z += 6) { const v = 128 + (R() - 0.5) * 22; g.fillStyle = `rgb(${v + 4},${v},${v - 9})`; g.fillRect(X(x), Z(z), 6 * k + 1, 6 * k + 1); }
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 26000; i++) { const v = R() < 0.5 ? 60 : 190; g.fillStyle = `rgba(${v},${v - 4},${v - 12},${R() * 0.16})`; const s = 1 + R() * 2.5; g.fillRect(R() * W, R() * H, s, s); }
  for (let i = 0; i < 90; i++) blob(-80 + R() * 120, -50 + R() * 100, 2 + R() * 9, R() < 0.6 ? `62,56,48,${0.1 + R() * 0.16}` : `190,178,150,${0.08 + R() * 0.16}`);
  g.strokeStyle = 'rgba(38,35,31,.6)'; g.lineWidth = Math.max(1, 0.07 * k);
  for (let x = -74; x <= 34; x += 6) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), H); g.stroke(); } for (let z = -44; z <= 46; z += 6) { g.beginPath(); g.moveTo(0, Z(z)); g.lineTo(W, Z(z)); g.stroke(); }
  for (let i = 0; i < 26; i++) { let x = -70 + R() * 100, z = -40 + R() * 80, a = R() * 6.28; g.strokeStyle = 'rgba(40,37,33,.45)'; g.lineWidth = 0.035 * k; g.beginPath(); g.moveTo(X(x), Z(z)); for (let j = 0; j < 14; j++) { a += (R() - 0.5) * 0.9; x += Math.cos(a) * 0.7; z += Math.sin(a) * 0.7; g.lineTo(X(x), Z(z)); } g.stroke(); }
  for (let i = 0; i < 7; i++) { const z0 = 16 + R() * 26, b = (R() - 0.5) * 30, y = 80 * R(); for (const o of [0, 1.9]) { g.strokeStyle = `rgba(48,42,35,${0.12 + R() * 0.12})`; g.lineWidth = 0.32 * k; g.beginPath(); g.moveTo(X(-80), Z(z0 + o)); g.bezierCurveTo(X(-40), Z(z0 + o + b * 0.2), X(-y * 0.2), Z(z0 + o + b), X(42), Z(z0 + o + b * 0.6)); g.stroke(); } }
  blob(0, 0, 30, '34,28,23,0.62'); blob(0, 0, 17, '20,17,15,0.7');
  for (let i = 0; i < 260; i++) { const a = R() * 6.28, r0 = 8 + R() * 10, r1 = r0 + 4 + R() * 16; g.strokeStyle = `rgba(28,23,19,${0.02 + R() * 0.035})`; g.lineWidth = (0.3 + R() * 2.6) * k; g.beginPath(); g.moveTo(X(Math.cos(a) * r0), Z(Math.sin(a) * r0)); g.lineTo(X(Math.cos(a) * r1), Z(Math.sin(a) * r1)); g.stroke(); }
  // la arena invade los bordes de forma irregular
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 520; i++) { const t = R() * 2 * (108 + 90), e = (R() - 0.3) * 5; let x, z; if (t < 108) { x = -74 + t; z = -44 - e; } else if (t < 198) { x = 34 + e; z = -44 + t - 108; } else if (t < 306) { x = -74 + t - 198; z = 46 + e; } else { x = -74 - e; z = -44 + t - 306; } blob(x, z, 2.5 + R() * 5, '0,0,0,0.85'); }
  g.globalCompositeOperation = 'source-over';
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mk = (map, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 100), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, ...o })); m.rotation.x = -Math.PI / 2; m.position.set(-20, 0.05, 0); m.receiveShadow = true; m.renderOrder = -5; site.add(m); return m; };
  WMASK.apron = mk(tex, {}); if (SAT && SAT.on && SAT.ok) WMASK.apron.material.opacity = 0.28;
  const im = new Image(); im.onload = () => {      // la oclusión se guarda como opacidad de una capa negra
    const c2 = document.createElement('canvas'); c2.width = 300; c2.height = 250; const q = c2.getContext('2d'); q.drawImage(im, 0, 0); const d = q.getImageData(0, 0, 300, 250);
    for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = Math.round(255 * clamp((1 - d.data[i] / 255) * 0.85, 0, 0.8)); d.data[i] = d.data[i + 1] = d.data[i + 2] = 0; } q.putImageData(d, 0, 0);
    mk(new THREE.CanvasTexture(c2), { roughness: 1, envMapIntensity: 0, color: 0x000000 }).renderOrder = -4;
  }; im.src = 'data:image/webp;base64,' + window.AO_GROUND_B64;
}
function setupStarbaseGLTF(root) {
  geoFix(root);
  buildApron();
  for (const c of [...shipModel.children]) shipModel.remove(c);
  flaps.length = 0;
  const flapGroups = {};
  root.traverse(o => {
    if (!o.isMesh) return;
    if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    const n = o.name || o.parent?.name || '';
    if (n === 'ship_engines') return;                       // reemplazado por motores separados (vectorizables)
    if (/^ship_/.test(n) || /^flap_/.test(n)) {
      const mesh = new THREE.Mesh(o.geometry, n.includes('tile') ? (n.startsWith('flap_') ? shipMats.flapTile : shipMats.tile) : n.includes('engine') ? shipMats.engine : n.startsWith('flap_') ? shipMats.flapSteel : shipMats.steel);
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
      const ao = AO_V[n], cnt = o.geometry.attributes.position.count;
      if (ao && ao.length === cnt) {      // sombra de contacto calculada en Blender (assets/ao_base.py), un valor por vértice
        const c = new Float32Array(cnt * 3); for (let i = 0; i < cnt; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = 0.3 + 0.7 * Math.pow(ao[i] / 255, 0.6);
        o.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3));
      }
      const m2 = mat === M.concrete ? siteConcrete(!!ao) : ao ? Object.assign(mat.clone(), { vertexColors: true }) : mat;
      const mesh = new THREE.Mesh(o.geometry, m2); mesh.castShadow = true; mesh.receiveShadow = true; site.add(mesh);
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
  geoFix(root);
  root.traverse(o => {
    if (!o.isMesh) return;
    if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    const n = o.name || o.parent?.name || '';
    if (n === 'booster_engines') return;
    const mat = n === 'booster_engines' ? shipMats.engine : n === 'booster_grid' ? shipMats.soot : n === 'booster_pins' ? M.darkSteel : shipMats.boosterSteel;
    const mesh = new THREE.Mesh(o.geometry, mat); mesh.castShadow = true; mesh.receiveShadow = true;
    boosterModel.add(mesh);
  });
  // el hollín del faldón ahora está en el material del casco (HULL_U.sootB): ya no hace falta el cilindro transparente superpuesto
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
  float fall = pow(1.0 - s, uOuter > 0.5 ? 1.1 : 0.75);
  vec3 core = vec3(0.62, 0.66, 1.0), hot = vec3(1.0, 0.88, 0.65), tail = vec3(1.0, 0.52, 0.22);
  vec3 c = uOuter > 0.5 ? vec3(1.0, 0.62, 0.3) : mix(core, tail, smoothstep(0.04, 0.6, s));
  c = mix(c, hot, diamonds);
  float a = (uOuter > 0.5 ? 0.8 : 1.3) * edge * fall * flick * uThr + diamonds * 0.6 * uThr;
  a *= smoothstep(0.0, 0.03, s + 0.02);
  gl_FragColor = vec4(c * a * 4.2, a);
}`;
const plumeGeoIn = new THREE.CylinderGeometry(0.66, 1.9, 1, 18, 1, true); plumeGeoIn.translate(0, -0.5, 0);
const plumeGeoOut = new THREE.CylinderGeometry(0.9, 5.6, 1, 18, 1, true); plumeGeoOut.translate(0, -0.5, 0);
function makePlume(parent, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const mk = (geo, outer) => {
    const mat = new THREE.ShaderMaterial({ vertexShader: plumeVS, fragmentShader: plumeFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uT: { value: 0 }, uThr: { value: 0 }, uLen: { value: 30 }, uOuter: { value: outer ? 1 : 0 } } });
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = outer ? 42 : 41; g.add(m); return m;
  };
  return { g, inner: mk(plumeGeoIn, false), outer: mk(plumeGeoOut, true), on: 0 };
}
function updatePlume(p, target, dt, t, lenK = 1) {
  p.on = lerp(p.on, target, Math.min(1, dt * 12 + (target === 0 ? dt * 6 : 0)));
  const L = (16 + 60 * p.on) * lenK;                      // chorro largo (≈ 75 m a plena potencia)
  p.inner.scale.set(1, L, 1); p.outer.scale.set(1, L * 0.8, 1);
  p.inner.material.uniforms.uThr.value = p.outer.material.uniforms.uThr.value = p.on;
  p.inner.material.uniforms.uLen.value = L;
  p.inner.material.uniforms.uT.value = p.outer.material.uniforms.uT.value = t;
  p.g.visible = p.on > 0.01;
  return p.on;
}
const shipPlumes = NOZZLES.map(([x, z]) => makePlume(ship, x, NOZZLE_Y, z));
const shipLight = new THREE.PointLight(0xff9a5a, 0, 1800, 2); shipLight.position.set(0, NOZZLE_Y - 10, 0); ship.add(shipLight);
// booster: 3 centrales + 10 del anillo intermedio (los 20 exteriores no se usan para aterrizar)
const B_CENTER = [[-1.02, 0.58], [-0.01, -1.18], [1.00, 0.58]];
const B_MID = [[-2.76, -0.30], [-2.41, 1.37], [-2.07, -1.86], [-1.14, 2.52], [-0.59, -2.72], [0.57, 2.70], [1.12, -2.54], [2.05, 1.84], [2.39, -1.39], [2.74, 0.28]];
const boosterPlumes = [...B_CENTER, ...B_MID].map(([x, z]) => makePlume(booster, x, 0.05, z));
const B_SET5 = new Set([0, 1, 2, 3, 12]), B_SET3 = new Set([0, 1, 2]);
const boosterLight = new THREE.PointLight(0xffa060, 0, 2500, 2); boosterLight.position.set(0, -12, 0); booster.add(boosterLight);
function makeSplash() {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
    fragmentShader: 'uniform float uA; varying vec2 vP; void main(){ float r=length(vP); float a=uA*pow(1.0-r,2.0); gl_FragColor=vec4(vec3(1.0,0.72,0.45)*a*1.5,a);} '
  }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 43; scene.add(m); return m;
}
const shipSplash = makeSplash(), boosterSplash = makeSplash();

// ---------------------------------------------------------------- partículas
const PN = 7000;
const pPos = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN), pMax = new Float32Array(PN);
const pSize = new Float32Array(PN), pS0 = new Float32Array(PN), pS1 = new Float32Array(PN), pAlpha = new Float32Array(PN), pCol = new Float32Array(PN * 3), pKind = new Uint8Array(PN);
let pHead = 0;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('aAlpha', new THREE.BufferAttribute(pAlpha, 1).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('aCol', new THREE.BufferAttribute(pCol, 3).setUsage(THREE.DynamicDrawUsage));
const pMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uScale: { value: 800 }, uLight: { value: 1 }, uEng0: { value: new THREE.Vector4() }, uEng1: { value: new THREE.Vector4() } },
  vertexShader: `attribute float aSize; attribute float aAlpha; attribute vec3 aCol; uniform float uScale; uniform vec4 uEng0, uEng1;
    varying float vA; varying vec3 vC; varying float vG;
    void main(){ vA=aAlpha; vC=aCol; vec4 mv=modelViewMatrix*vec4(position,1.0);
      vec3 d0 = position - uEng0.xyz, d1 = position - uEng1.xyz;   // el humo cerca de un motor encendido brilla (luz del fuego difundida en el humo)
      vG = uEng0.w / (1.0 + dot(d0,d0) / 3600.0) + uEng1.w / (1.0 + dot(d1,d1) / 10000.0);
      gl_PointSize = min(aSize * uScale / max(-mv.z, 0.5), 2048.0); gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform float uLight; varying float vA; varying vec3 vC; varying float vG;
    void main(){ vec2 d=gl_PointCoord-0.5; float r=length(d)*2.0; if(r>1.0) discard;
      float a = vA * (1.0-r*r); float shade = 0.82 + 0.25*(0.5-d.y);
      float g = clamp(vG, 0.0, 6.0);
      vec3 c = vC*shade*uLight + vec3(1.0, 0.62, 0.30) * g * 0.55 * (1.0-r*r);   // anaranjado cálido
      gl_FragColor = vec4(c, clamp(a * (1.0 + g * 0.2), 0.0, 0.85)); }`
});
const particles = new THREE.Points(pGeo, pMat); particles.frustumCulled = false; particles.renderOrder = 20; scene.add(particles);   // el humo se dibuja antes que lo emisivo (fuego, penacho, halo)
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

// ---------------------------------------------------------------- fuego: llamaradas que escapan del faldón y suben
const FN = 2400;
const fPos = new Float32Array(FN * 3), fVel = new Float32Array(FN * 3), fLife = new Float32Array(FN), fMax = new Float32Array(FN);
const fSize = new Float32Array(FN), fS1 = new Float32Array(FN), fAlpha = new Float32Array(FN), fCol = new Float32Array(FN * 3);
let fHead = 0, fireLightS = 0, fireLightB = 0, engLightK = 1;
const fGeo = new THREE.BufferGeometry();
fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3).setUsage(THREE.DynamicDrawUsage));
fGeo.setAttribute('aSize', new THREE.BufferAttribute(fSize, 1).setUsage(THREE.DynamicDrawUsage));
fGeo.setAttribute('aAlpha', new THREE.BufferAttribute(fAlpha, 1).setUsage(THREE.DynamicDrawUsage));
fGeo.setAttribute('aCol', new THREE.BufferAttribute(fCol, 3).setUsage(THREE.DynamicDrawUsage));
const fMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uScale: pMat.uniforms.uScale },
  vertexShader: `attribute float aSize; attribute float aAlpha; attribute vec3 aCol; uniform float uScale; varying float vA; varying vec3 vC;
    void main(){ vA=aAlpha; vC=aCol; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=min(aSize*uScale/max(-mv.z,0.5),2048.0); gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vA; varying vec3 vC;
    void main(){ vec2 d=gl_PointCoord-0.5; float r=length(d)*2.0; if(r>1.0) discard;
      float core = pow(1.0-r, 1.6); float a = vA*core;
      vec3 c = mix(vC, vec3(1.0,0.9,0.7), core*core*0.35);
      gl_FragColor = vec4(c*a*1.05, a); }`
});
const fire = new THREE.Points(fGeo, fMat); fire.frustumCulled = false; fire.renderOrder = 40; scene.add(fire);
function spawnFire(x, y, z, vx, vy, vz, life, s1) {
  const i = fHead; fHead = (fHead + 1) % FN;
  fPos[i * 3] = x; fPos[i * 3 + 1] = y; fPos[i * 3 + 2] = z; fVel[i * 3] = vx; fVel[i * 3 + 1] = vy; fVel[i * 3 + 2] = vz;
  fLife[i] = 0; fMax[i] = life; fS1[i] = s1;
}
function updateFire(dt) {
  for (let i = 0; i < FN; i++) {
    if (fMax[i] <= 0) { fAlpha[i] = 0; fSize[i] = 0; continue; }
    fLife[i] += dt; const t = fLife[i] / fMax[i];
    if (t >= 1) {
      fMax[i] = 0; fAlpha[i] = 0; fSize[i] = 0;
      if (fxDust && Math.random() < 0.5) { const g = 0.22 + Math.random() * 0.12; spawn(fPos[i * 3], fPos[i * 3 + 1], fPos[i * 3 + 2], fVel[i * 3] * 0.3, 2 + Math.random() * 2, fVel[i * 3 + 2] * 0.3, 3 + Math.random() * 3, fS1[i] * 0.6, fS1[i] * 2.2, g, g * 0.97, g * 0.95, 1); } // humo negro
      continue;
    }
    // el fuego frena contra el aire y sube por flotación (como una fogata)
    const e = Math.exp(-2.2 * dt);
    fVel[i * 3] = WIND.x + (fVel[i * 3] - WIND.x) * e; fVel[i * 3 + 2] = WIND.z + (fVel[i * 3 + 2] - WIND.z) * e;
    fVel[i * 3 + 1] = fVel[i * 3 + 1] * Math.exp(-0.9 * dt) + 14 * dt;
    fPos[i * 3] += fVel[i * 3] * dt; fPos[i * 3 + 1] += fVel[i * 3 + 1] * dt; fPos[i * 3 + 2] += fVel[i * 3 + 2] * dt;
    fSize[i] = fS1[i] * (0.25 + 0.75 * Math.pow(Math.sin(Math.PI * Math.min(t * 1.15, 1)), 0.6));   // crece y se extingue
    fAlpha[i] = 0.75 * (1 - sstep(0.55, 1, t)) * sstep(0, 0.05, t);
    // color: blanco-amarillo → naranja → rojo oscuro
    const r = 1, g = lerp(0.85, 0.28, sstep(0.05, 0.6, t)), b = lerp(0.45, 0.04, sstep(0.0, 0.4, t));
    fCol[i * 3] = r * (1 - 0.45 * sstep(0.6, 1, t)); fCol[i * 3 + 1] = g * (1 - 0.6 * sstep(0.6, 1, t)); fCol[i * 3 + 2] = b;
  }
  fGeo.attributes.position.needsUpdate = fGeo.attributes.aSize.needsUpdate = fGeo.attributes.aAlpha.needsUpdate = fGeo.attributes.aCol.needsUpdate = true;
}
function clearFire() { fMax.fill(0); fAlpha.fill(0); fSize.fill(0); }
// ráfagas aleatorias: cada una dura 1–2 s y sale por un sector del faldón
const flS = { next: 0.3, bursts: [] }, flB = { next: 0.3, bursts: [] };
const _v = new THREE.Vector3(), _o = new THREE.Vector3();
function updateFlares(st, obj, intensity, radius, yLocal, vel, dt) {
  let light = 0;
  if (intensity > 0) {
    st.next -= dt;
    if (st.next <= 0) {
      st.next = (0.25 + Math.random() * 1.1) / intensity;
      st.bursts.push({ az: Math.random() * Math.PI * 2, t: 0, dur: 1 + Math.random(), power: (0.6 + Math.random() * 0.8) * intensity, y: yLocal + (Math.random() - 0.3) * 3 });
    }
  }
  for (let k = st.bursts.length - 1; k >= 0; k--) {
    const b = st.bursts[k]; b.t += dt;
    if (b.t > b.dur) { st.bursts.splice(k, 1); continue; }
    const env = Math.sin(Math.PI * b.t / b.dur);                       // la llamarada crece y se apaga
    light += env * b.power * 9000;
    const n = Math.floor(env * b.power * 90 * dt + Math.random());
    for (let j = 0; j < n; j++) {
      const az = b.az + (Math.random() - 0.5) * 0.7;
      _o.set(Math.cos(az) * radius, b.y + Math.random() * 1.5, Math.sin(az) * radius); obj.localToWorld(_o);
      _v.set(Math.cos(az), 0, Math.sin(az)).applyQuaternion(obj.quaternion);
      const sp = 6 + Math.random() * 10;
      spawnFire(_o.x, _o.y, _o.z, vel[0] + _v.x * sp, vel[1] + _v.y * sp + 2 + Math.random() * 3, vel[2] + _v.z * sp, 0.7 + Math.random() * 0.8, (2 + Math.random() * 2.8) * b.power);
    }
  }
  return light;
}
// humo/vapor en la cola de los chorros (más denso cerca del suelo)
function plumeSmoke(obj, plumes, thr, noz, dt) {
  if (thr < 0.05) return;
  const agl = obj.position.y;
  const k = agl < 800 ? 1 : Math.max(0, 1 - (agl - 800) / 1500);
  let n = Math.floor(thr * 7 * k * dt * 10 + Math.random());
  const L = plumes[0].inner.scale.y;
  while (n-- > 0) {
    const p = plumes[Math.floor(Math.random() * plumes.length)]; if (!p.g.visible) continue;
    _o.set(p.g.position.x, noz - L * (0.55 + Math.random() * 0.45), p.g.position.z); obj.localToWorld(_o);
    if (_o.y < 0.5) continue;
    const g = 0.72 + Math.random() * 0.15;
    spawn(_o.x + (Math.random() - 0.5) * 4, _o.y, _o.z + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 6, -4 - Math.random() * 6, (Math.random() - 0.5) * 6, 4 + Math.random() * 4, 5, 16 + Math.random() * 14, g, g * 0.98, g * 0.95, 0);
  }
}

// ---------------------------------------------------------------- nubes (cúmulos instanciados como billboards) y cirros
const CLOUDS = { list: [], mesh: null, amount: 1, cirrus: null, deck: null, inside: 0, fogBase: new THREE.Color(0xb9c6d2) };
// capa de estratocúmulos: manchas grandes y chatas (base plana a ~1,7 km) repartidas con ruido; la misma función da el aspecto, la densidad y la sombra
const DECK = { y: 1750, th: 430, thr: 0.12, R: 24000 };
function deckMask(x, z) { return sstep(DECK.thr, DECK.thr + 0.2, fbm(x * 0.00011 + 40, z * 0.00011 - 9, 3)); }
// atlas de 4 cúmulos: cada uno es un relieve de lóbulos con borde de coliflor (ruido). Guarda la normal (RG), el espesor (B) y la opacidad (A),
// así cada mancha se ilumina según de dónde viene el sol en vez de ser un borrón blanco.
const cloudTex = (() => {
  const N = MOVIL ? 128 : 256, Q = N / 256, W = N * 2, data = new Uint8Array(W * W * 4), H = new Float32Array(N * N);
  for (let v = 0; v < 4; v++) {
    const L = [], nL = 9 + v * 2;
    for (let i = 0; i < nL; i++) { const u = (i + 0.5) / nL * 2 - 1, r = 0.1 + 0.17 * (1 - Math.abs(u)) * (0.5 + 0.7 * Math.random()); L.push([0.5 + u * 0.32, 0.26 + r * 0.6 + (1 - u * u) * 0.34 * Math.random(), r]); }
    const M2 = N / 2 + 1, F = [0, 1, 2].map(() => new Float32Array(M2 * M2));
    for (let j = 0; j < M2; j++) for (let i = 0; i < M2; i++) { const sx = i * 2 / N * 7 + v * 19, sy = j * 2 / N * 7 + v * 7, k = j * M2 + i; F[0][k] = fbm(sx, sy, 5); F[1][k] = fbm(sx + 31, sy - 17, 5); F[2][k] = fbm(sx * 0.9, sy * 0.9, 3); }
    const sm = (f, x, y) => { const i = x >> 1, j = y >> 1, a = (x & 1) / 2, b = (y & 1) / 2, k = j * M2 + i; return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + M2] * (1 - a) + f[k + M2 + 1] * a) * b; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let px = x / N, py = y / N;
      px += sm(F[0], x, y) * 0.11; py += sm(F[1], x, y) * 0.11;
      let h = 0; for (const [cx, cy, r] of L) { const d2 = ((px - cx) ** 2 + (py - cy) ** 2); if (d2 < r * r) h = Math.max(h, Math.sqrt(r * r - d2)); }
      const bil = 1 - Math.abs(sm(F[2], x, y)) * 2;                         // ondulado de coliflor
      H[y * N + x] = h > 0 ? h * (0.86 + 0.16 * bil) : 0;
    }
    const at = (x, y) => H[clamp(y, 0, N - 1) * N + clamp(x, 0, N - 1)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const h = at(x, y), q6 = Math.round(6 * Q), q2 = Math.round(2 * Q), dx = (at(x + q6, y) - at(x - q6, y) + at(x + q2, y) - at(x - q2, y)) * 16, dy = (at(x, y + q6) - at(x, y - q6) + at(x, y + q2) - at(x, y - q2)) * 16, l = Math.hypot(dx, dy, 1.0);
      const edge = Math.min(x, y, N - 1 - x, N - 1 - y) / (10 * Q), a = Math.pow(sstep(0.0, 0.2, h), 1.3) * clamp(edge, 0, 1);
      const k = ((y + (v >> 1) * N) * W + x + (v & 1) * N) * 4;
      data[k] = (-dx / l * 0.5 + 0.5) * 255; data[k + 1] = (-dy / l * 0.5 + 0.5) * 255; data[k + 2] = clamp(h * 3.2, 0, 1) * 255; data[k + 3] = a * 255;
    }
  }
  const t = new THREE.DataTexture(data, W, W, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
})();
const cloudMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uTex: { value: cloudTex }, uFog: { value: new THREE.Color() }, uFogD: { value: 0.00004 }, uLit: { value: new THREE.Color(1, 1, 1) }, uShade: { value: new THREE.Color(0.62, 0.66, 0.74) }, uSunY: { value: 0.5 }, uSunD: { value: sunDir } },
  vertexShader: `uniform vec3 uSunD; varying vec3 vSun; varying vec2 vRay; attribute vec3 iC; attribute float iS; attribute float iK; attribute vec2 iBT; varying vec2 vUv; varying float vD; varying float vK; varying float vY; varying float vWy; varying vec2 vBT; varying float vSz; varying float vFl;
    void main(){ vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vec3 u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vec3 wp = iC + (r * position.x + u * position.y) * iS; vec4 mv = viewMatrix * vec4(wp, 1.0); vD = -mv.z; vK = iK; vSun = (viewMatrix * vec4(uSunD, 0.0)).xyz; vRay = mv.xy / max(-mv.z, 1.0);
      float cell = floor(fract(iK * 7.31) * 4.0); float fl = step(0.5, fract(iK * 13.7)); vec2 q = vec2(mix(uv.x, 1.0 - uv.x, fl), uv.y); vUv = (q + vec2(mod(cell, 2.0), floor(cell / 2.0))) * 0.5; vFl = 1.0 - 2.0 * fl; vY = position.y; vWy = wp.y; vBT = iBT; vSz = iS; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying vec3 vSun; varying vec2 vRay; varying float vFl; uniform sampler2D uTex; uniform vec3 uFog, uLit, uShade; uniform float uFogD, uSunY; varying vec2 vUv; varying float vD; varying float vK; varying float vY; varying float vWy; varying vec2 vBT; varying float vSz;
    void main(){ vec4 tx = texture2D(uTex, vUv); float a = tx.a; if (a < 0.01) discard;
      vec3 n; n.xy = (tx.rg * 2.0 - 1.0) * vec2(vFl, 1.0); n.z = sqrt(max(0.0, 1.0 - dot(n.xy, n.xy)));
      float dif = clamp(dot(n, vSun) * 0.5 + 0.5, 0.0, 1.0);                              // difusa envolvente: la nube deja pasar luz
      float fwd = pow(clamp(dot(normalize(vec3(vRay, -1.0)), vSun), 0.0, 1.0), 10.0);      // mirando hacia el sol, los bordes finos se encienden
      vec3 c = mix(uShade, uLit, clamp(0.12 + dif * dif * 0.85 + vY * 0.35 + vK * 0.12, 0.0, 1.0)) + uLit * fwd * (1.0 - tx.b) * 0.7;
      // base plana (aire más húmedo abajo: se condensa a una altura definida) y techo plano en las capas; la base se ve más oscura
      float th = vBT.y - vBT.x;
      float hn = clamp((vWy - vBT.x) / max(min(th, vSz * 0.8), 1.0), 0.0, 1.0);
      c *= mix(0.55, 1.0, smoothstep(0.0, 0.55, hn));
      float f = 1.0 - exp(-pow(uFogD * vD, 2.0)); c = mix(c, uFog, f);
      a *= smoothstep(8.0, 120.0, vD) * (1.0 - f * 0.6);
      float wj = (tx.b + tx.r - 1.0) * min(th, vSz), wb = vWy + wj * 0.12, wt = vWy + wj * 0.6;      // cortes irregulares: base casi pareja, techo ondulado
      a *= smoothstep(vBT.x - 0.04 * vSz, vBT.x + 0.16 * vSz, wb) * (1.0 - smoothstep(vBT.y - 0.7 * min(th, vSz), vBT.y, wt));
      if (a < 0.01) discard;
      gl_FragColor = vec4(c, a * 0.92);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
});
function buildClouds(amount) {
  CLOUDS.amount = amount;
  if (CLOUDS.mesh) { scene.remove(CLOUDS.mesh); CLOUDS.mesh.geometry.dispose(); CLOUDS.mesh = null; }
  CLOUDS.list = [];
  const nClusters = [0, 70, 170][amount];
  if (!nClusters) { if (CLOUDS.cirrus) CLOUDS.cirrus.visible = false; CLOUDS.deck = null; updateCloudShadow(); return; }
  const C = [], S_ = [], K = [], BT = [];
  const addCluster = (cx, cy, cz, R) => {
    CLOUDS.list.push({ x: cx, y: cy, z: cz, R, H: R * 0.45 });
    const n = 6 + Math.floor(Math.random() * 9);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * R * 0.8;
      C.push(cx + Math.cos(a) * rr, cy + R * (0.14 + 0.62 * (1 - rr / (R * 0.8)) * Math.random()), cz + Math.sin(a) * rr);   // más alta en el centro
      S_.push(R * (0.7 + Math.random() * 0.6)); K.push(Math.random()); BT.push(cy - R * 0.1, 1e5);   // base plana, sin techo
    }
  };
  // algunas nubes atravesadas por las trayectorias (sobre el mar, al este)
  for (const [x, y, z, R] of [[900, 1700, -80, 420], [1900, 3200, -150, 600], [600, 5200, -300, 700], [2300, 8500, -200, 900], [700, 1500, -330, 380], [1500, 4300, -420, 550]]) addCluster(x, y, z, R);
  for (let i = 0; i < nClusters; i++) {
    const a = Math.random() * 6.28, d = 1500 + Math.pow(Math.random(), 0.7) * 38000;
    const kind = Math.random();
    const y = kind < 0.6 ? 1200 + Math.random() * 1300 : kind < 0.88 ? 3500 + Math.random() * 2500 : 7000 + Math.random() * 2500;
    addCluster(Math.cos(a) * d, y, -260 + Math.sin(a) * d, 300 + Math.random() * 800);
  }
  // capa de estratocúmulos (menos manchas en Quest / celulares: cada una es muy grande y rellena mucha pantalla)
  DECK.thr = amount === 1 ? 0.12 : -0.02;
  { const nD = Math.round([0, 420, 1000][amount] * (DEV.quest || DEV.mobile || DEV.soft ? 0.4 : 1));
    for (let n = 0, tries = 0; n < nD && tries < nD * 40; tries++) {
      const a = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * DECK.R, x = Math.cos(a) * rr, z = -260 + Math.sin(a) * rr;
      if (Math.random() > deckMask(x, z) * 1.25) continue;
      C.push(x, DECK.y + DECK.th * (0.22 + Math.random() * 0.4), z); S_.push(700 + Math.random() * 800); K.push(Math.random()); BT.push(DECK.y, DECK.y + DECK.th); n++;
    } }
  CLOUDS.deck = DECK;
  const base = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.uv = base.attributes.uv;
  g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(C), 3));
  g.setAttribute('iS', new THREE.InstancedBufferAttribute(new Float32Array(S_), 1));
  g.setAttribute('iK', new THREE.InstancedBufferAttribute(new Float32Array(K), 1));
  g.setAttribute('iBT', new THREE.InstancedBufferAttribute(new Float32Array(BT), 2));
  g.instanceCount = S_.length;
  const m = new THREE.Mesh(g, cloudMat); m.frustumCulled = false; m.renderOrder = -1; scene.add(m); CLOUDS.mesh = m;
  if (!CLOUDS.cirrus) {
    const c = document.createElement('canvas'); c.width = c.height = 512; const gg = c.getContext('2d');
    // textura repetible sin costuras: cada trazo se dibuja también desplazado ±512 px (envuelve en los bordes)
    for (let i = 0; i < 140; i++) {
      gg.strokeStyle = `rgba(255,255,255,${0.04 + Math.random() * 0.08})`; gg.lineWidth = 4 + Math.random() * 18;
      const x = Math.random() * 512, y = Math.random() * 512, ex = 220 + Math.random() * 80, ey = (Math.random() - 0.5) * 40;
      for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
        gg.beginPath(); gg.moveTo(x + ox, y + oy); gg.bezierCurveTo(x + ox + 60, y + oy - 20, x + ox + 140, y + oy + 25, x + ox + ex, y + oy + ey); gg.stroke();
      }
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10);
    const ci = new THREE.Mesh(new THREE.PlaneGeometry(200000, 200000), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.85, side: THREE.DoubleSide, fog: true }));
    ci.rotation.x = -Math.PI / 2; ci.position.set(0, 10500, -260); ci.renderOrder = -2; scene.add(ci); CLOUDS.cirrus = ci;
  }
  CLOUDS.cirrus.visible = true;
  updateCloudShadow(); envClouds();
}
// las nubes también se reflejan en el mar y en el acero
// ---------------------------------------------------------------- pasto costero en 3D alrededor de la cámara, donde la foto muestra vegetación
const GRASS = (() => {
  const P = [], N = [], C = [], I = []; const nb = MOVIL ? 9 : 16;
  for (let b = 0; b < nb; b++) { const a = b / nb * 6.283 + Math.random(), r = 0.05 * Math.random(), h = 0.32 + Math.random() * 0.36, be = 0.14 + Math.random() * 0.22, w = 0.006 + Math.random() * 0.006, k = P.length / 3, S = 3, cx = Math.cos(a), cz = Math.sin(a);
    for (let i = 0; i <= S; i++) { const t = i / S, q = w * (1 - t * t) + 0.0008, x = cx * (r + be * t ** 1.7), z = cz * (r + be * t ** 1.7), y = h * (t - 0.35 * t ** 2.6) - 0.03; for (const s of [-1, 1]) { P.push(x - cz * q * s, y, z + cx * q * s); N.push(cx * 0.35, 0.9, cz * 0.35); const c = 0.42 + 0.75 * t; C.push(c, c, c * 0.96); } if (i < S) I.push(k + i * 2, k + i * 2 + 1, k + i * 2 + 2, k + i * 2 + 1, k + i * 2 + 3, k + i * 2 + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const n = MOVIL ? 1300 : 9000, mt = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mt.onBeforeCompile = sh => { sh.uniforms.uT = OCEAN.uT; sh.uniforms.uWindK = OCEAN.uWindK; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uWindK;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec2 o = instanceMatrix[3].xz; float s = position.y * position.y * uWindK * 0.9; transformed.xz += s * vec2(-0.7 + sin(uT * 2.1 + o.x * 0.35 + o.y * 0.2) + 0.4 * sin(uT * 5.3 + o.x), 0.5 * sin(uT * 1.7 + o.y * 0.4)); }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  const im = new THREE.InstancedMesh(g, mt, n); im.count = 0; im.frustumCulled = false; im.receiveShadow = false; scene.add(im); im.setColorAt(0, new THREE.Color(1, 1, 1));
  return { im, n, R: MOVIL ? 26 : 62, cell: MOVIL ? 1.15 : 0.92, x: 1e9, z: 1e9, sat: null };
})();
const _gl = v => Math.pow(v / 255, 2.2);
function vegAt(x, z) {            // misma regla que el sombreador; devuelve [cuánto, r, g, b]
  const e = coastX(z) - x; if (e < 45) return null; const dx = Math.max(Math.abs(x + 165) - 270, 0), dz = Math.max(Math.abs(z - SITE.z + 62) - 112, 0); if (Math.hypot(dx, dz) < 40 || x * x + z * z < 3000 || Math.abs(z - ROAD_Z) < 9) return null;
  const c = sampleBest(x, z); if (!c || isWaterPx(c)) return null; const m = satU.uMatch.value, r = _gl(c[0]) * m.x, g = _gl(c[1]) * m.y, b = _gl(c[2]) * m.z, L = 0.3 * r + 0.59 * g + 0.11 * b, mx = Math.max(r, g, b), sat = (mx - Math.min(r, g, b)) / Math.max(mx, 0.01), gr = (g - r) / Math.max(L, 0.02);
  const s = (a, q, v) => { const t = clamp((v - a) / (q - a), 0, 1); return t * t * (3 - 2 * t); };
  return [clamp(s(0.30, 0.17, L) + s(-0.10, 0.10, gr) * s(0.42, 0.26, L), 0, 1) * s(40, 95, e) * s(0.10, 0.2, sat), r, g, b];
}
function updateGrass() {
  const G = GRASS, on = !!(SAT && SAT.on && SAT.ok) && satU.uDetL.value > 0.5; G.im.visible = on; if (!on) return;
  const high = camW.y - 0.45 > 45; if (high) { G.im.visible = false; return; }
  if (Math.hypot(camW.x - G.x, camW.z - G.z) < G.R * 0.14 && G.sat === SAT.fine) return;
  G.x = camW.x; G.z = camW.z; G.sat = SAT.fine; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color(), cs = G.cell, i0 = Math.floor((G.x - G.R) / cs), i1 = Math.ceil((G.x + G.R) / cs), j0 = Math.floor((G.z - G.R) / cs), j1 = Math.ceil((G.z + G.R) / cs); let n = 0;
  for (let j = j0; j <= j1 && n < G.n; j++) for (let i = i0; i <= i1 && n < G.n; i++) {
    const r1 = hash2(i, j), r2 = hash2(i + 71, j - 13), r3 = hash2(i - 37, j + 91), x = (i + r1) * cs, z = (j + r2) * cs, d = Math.hypot(x - G.x, z - G.z); if (d > G.R) continue;
    const v = vegAt(x, z); if (!v || v[0] < 0.25 + 0.7 * r3) continue;
    const f = 1 - sstep(G.R * 0.65, G.R, d), s = (0.55 + 0.9 * r3) * (0.35 + 0.65 * f) * (0.7 + 0.5 * v[0]); if (f < 0.02) continue;
    m.compose(p.set(x, groundAt(x, z), z), q.setFromEuler(e.set(0, r1 * 6.28, 0)), sc.set(s * 1.15, s, s * 1.15)); G.im.setMatrixAt(n, m);
    const k = satU.uGain.value * (0.85 + 0.45 * r2), dry = r1 > 0.6 ? 1.18 : 1; G.im.setColorAt(n, col.setRGB(Math.min(1.6, v[1] * k * dry), Math.min(1.6, v[2] * k * 1.04), Math.min(1.4, v[3] * k * 0.85))); n++;
  }
  G.im.count = n; G.im.instanceMatrix.needsUpdate = true; G.im.instanceColor.needsUpdate = true;
}
function envClouds() { envExtra.length = 0; if (CLOUDS.mesh && CLOUDS.mesh.parent === scene && !MOVIL) envExtra.push(CLOUDS.mesh); rebuildEnv(); }
// sombra de las nubes sobre el terreno: textura de baja resolución (cada texel ~190 m); se rehace al cambiar nubes u hora
const CSH = { N: 256, half: 24000, cv: null, tex: null, on: false };
function updateCloudShadow() {
  if (typeof satU === 'undefined' || !satU.uCsTex) return;
  const N = CSH.N, el = sunDir.y;
  CSH.on = !!CLOUDS.mesh && el > 0.04;
  satU.uCsK.value = CSH.on ? 0.5 * clamp(el * 6, 0, 1) : 0;
  if (!CSH.on) return;
  if (!CSH.cv) { CSH.cv = document.createElement('canvas'); CSH.cv.width = CSH.cv.height = N; CSH.tex = new THREE.CanvasTexture(CSH.cv); CSH.tex.flipY = false; CSH.tex.colorSpace = THREE.NoColorSpace; satU.uCsTex.value = CSH.tex; }
  const g = CSH.cv.getContext('2d'), sc = N / (2 * CSH.half), k = 1 / Math.max(el, 0.18);
  const ox = -sunDir.x * k, oz = -sunDir.z * k;                    // la sombra cae al lado opuesto del sol, más lejos cuanto más alta la nube
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
  // capa de estratocúmulos: se evalúa por texel con la misma máscara que usa para dibujarse
  const im = g.getImageData(0, 0, N, N), d = im.data;
  if (CLOUDS.deck) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const wx = (i / N - 0.5) * 2 * CSH.half, wz = (j / N - 0.5) * 2 * CSH.half;
    const ym = DECK.y + DECK.th * 0.5, m = deckMask(wx - ox * ym, SITE.z + wz - oz * ym);
    const v = Math.round(255 * m); const o = (j * N + i) * 4; d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  g.globalCompositeOperation = 'lighten';
  for (const c of CLOUDS.list) {
    const px = (c.x + ox * c.y + CSH.half) * sc, pz = (c.z - SITE.z + oz * c.y + CSH.half) * sc, r = c.R * 0.85 * sc;
    if (px < -r || pz < -r || px > N + r || pz > N + r) continue;
    const gr = g.createRadialGradient(px, pz, 0, px, pz, r); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(px - r, pz - r, 2 * r, 2 * r);
  }
  g.globalCompositeOperation = 'source-over';
  CSH.tex.needsUpdate = true;
}
const cloudVeil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, fog: false,
  uniforms: { uCol: { value: new THREE.Color(1, 1, 1) }, uOp: { value: 0 } },
  vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform vec3 uCol; uniform float uOp; void main(){ gl_FragColor = vec4(uCol, uOp);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` }));
cloudVeil.visible = false; cloudVeil.frustumCulled = false; cloudVeil.renderOrder = 999; cloudVeil.userData.op = 0; cloudVeil.layers.enable(5);
cloudVeil.onBeforeRender = (r, sc, cam) => { cloudVeil.material.uniforms.uOp.value = (cam.layers.mask & 1) ? cloudVeil.userData.op : 0; };   // en la pasada de las naves no se repite: ahí manda la niebla
scene.add(cloudVeil);
function cloudDensityAt(p) {
  let d = 0;
  for (const c of CLOUDS.list) {
    const dx = (p.x - c.x) / c.R, dy = (p.y - c.y) / c.H, dz = (p.z - c.z) / c.R, q = dx * dx + dy * dy + dz * dz;
    if (q < 1) d = Math.max(d, 1 - q);
  }
  if (CLOUDS.deck && p.y > DECK.y && p.y < DECK.y + DECK.th) {   // dentro de la capa de estratocúmulos: perfil con bordes suaves arriba y abajo
    const t = (p.y - DECK.y) / DECK.th;
    d = Math.max(d, deckMask(p.x, p.z) * Math.min(1, t * 6, (1 - t) * 4));
  }
  return d;
}
// ---------------------------------------------------------------- condensación: estelas cortas en la caída y vórtices al cruzar nubes
const vapS = { next: 3, burst: 0, inCloud: 0 }, vapB = { next: 2, burst: 0, inCloud: 0 };
const _p = new THREE.Vector3();
function tipPointsShip() {
  const pts = [];
  for (const f of flaps) for (const yy of [-1.6, 1.6]) { _p.set(0, yy, f.sign * 4.1); f.piv.localToWorld(_p); pts.push(_p.clone()); }
  _p.set(0, SHIP_Y_OFF + 49.5, 0); ship.localToWorld(_p); pts.push(_p.clone());
  return pts;
}
const B_TIPS = [[4.9, 67, 5.3], [-4.9, 67, 5.3], [4.9, 67, -5.3], [-4.9, 67, -5.3], [0, 68, 0]];
function tipPointsBooster() { return B_TIPS.map(([x, y, z]) => booster.localToWorld(_p.set(x, y, z)).clone()); }
// humedad disponible para condensar según la altura: casi toda el agua está en la troposfera baja;
// arriba de ~8 km el aire es demasiado seco y frío para nubes de condensación aerodinámica
function humidityAt(h) { return h <= 2000 ? 1 : h >= 8000 ? 0 : Math.pow(1 - (h - 2000) / 6000, 1.5); }
function updateVapor(st, obj, enginesOff, vel, getTips, bodyLen, dt) {
  const spd = Math.hypot(vel[0], vel[1], vel[2]);
  if (!obj.visible || spd < 60) { st.burst = 0; return; }
  const cd = cloudDensityAt(obj.position.clone().add(_p.set(0, bodyLen * 0.5, 0)));
  st.inCloud = cd;
  // estelas repentinas y cortas en la caída con motores apagados: solo donde hay humedad (aire bajo)
  const hum = humidityAt(obj.position.y);
  if (enginesOff) {
    st.next -= dt;
    if (st.next <= 0) { if (Math.random() < hum) st.burst = (0.35 + Math.random() * 0.9) * (0.5 + 0.5 * hum); st.next = 2 + Math.random() * 5; }
  }
  st.burst = Math.max(0, st.burst - dt);
  const k = Math.min(1, spd / 250);
  const rateTip = (st.burst > 0 ? spd * 0.9 * Math.max(hum, 0.3) : 0) + cd * Math.max(420, spd * 1.4) * k;   // ~1 partícula por metro recorrido
  if (rateTip <= 0) return;
  const tips = getTips();
  for (const t of tips) {
    let n = Math.floor(rateTip * dt + Math.random());
    while (n-- > 0) {
      const back = Math.random() * dt;                                 // repartidos a lo largo del paso: estela continua
      spawn(t.x - vel[0] * back, t.y - vel[1] * back, t.z - vel[2] * back, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3,
        cd > 0.05 ? 1.2 + Math.random() : 0.5 + Math.random() * 0.6, cd > 0.05 ? 1.6 : 1.1, cd > 0.05 ? 5.5 : 3.2, 0.97, 0.98, 1.0, 1);
    }
  }
  // al cruzar una nube: velo de condensación alrededor del cuerpo
  if (cd > 0.05) {
    let n = Math.floor(cd * 260 * k * dt + Math.random());
    while (n-- > 0) {
      const a = Math.random() * 6.28, y = Math.random() * bodyLen;
      _p.set(Math.cos(a) * 5.2, y, Math.sin(a) * 5.2); obj.localToWorld(_p);
      spawn(_p.x, _p.y, _p.z, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, 0.8 + Math.random() * 0.8, 2, 7, 0.96, 0.97, 1.0, 1);
    }
  }
}

// ---------------------------------------------------------------- estela larga del booster y venteo de la nave
// Como en la transmisión real: el booster vuelve a ~Mach 3 dejando una estela blanca larga y persistente, con el extremo
// de los motores al rojo por el calentamiento; la estela se apaga al bajar de ~Mach 1,3. La nave ventea gases de los tanques
// por el costado de popa durante la caída y, ya en los brazos, por la base.
const TN = 2600;
const tPos = new Float32Array(TN * 3), tVel = new Float32Array(TN * 3), tLife = new Float32Array(TN), tMax = new Float32Array(TN);
const tSize = new Float32Array(TN), tS0 = new Float32Array(TN), tS1 = new Float32Array(TN), tAlpha = new Float32Array(TN), tA0 = new Float32Array(TN), tCol = new Float32Array(TN * 3);
let tHead = 0;
const tGeo = new THREE.BufferGeometry();
tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3).setUsage(THREE.DynamicDrawUsage));
tGeo.setAttribute('aSize', new THREE.BufferAttribute(tSize, 1).setUsage(THREE.DynamicDrawUsage));
tGeo.setAttribute('aAlpha', new THREE.BufferAttribute(tAlpha, 1).setUsage(THREE.DynamicDrawUsage));
tGeo.setAttribute('aCol', new THREE.BufferAttribute(tCol, 3).setUsage(THREE.DynamicDrawUsage));
const trailPts = new THREE.Points(tGeo, pMat); trailPts.frustumCulled = false; trailPts.renderOrder = 20; scene.add(trailPts);
function spawnT(x, y, z, vx, vy, vz, life, s0, s1, a0, c) {
  const i = tHead; tHead = (tHead + 1) % TN;
  tPos[i * 3] = x; tPos[i * 3 + 1] = y; tPos[i * 3 + 2] = z; tVel[i * 3] = vx; tVel[i * 3 + 1] = vy; tVel[i * 3 + 2] = vz;
  tLife[i] = 0; tMax[i] = life; tS0[i] = s0; tS1[i] = s1; tA0[i] = a0; tCol[i * 3] = c; tCol[i * 3 + 1] = c * 1.005; tCol[i * 3 + 2] = c * 1.02;
}
function clearTrail() { tMax.fill(0); tAlpha.fill(0); tSize.fill(0); trailAcc.b = trailAcc.v = 0; ventT = 0; }
const trailAcc = { b: 0, v: 0 }; let ventT = 0;
function updateTrail(dt) {
  for (let i = 0; i < TN; i++) {
    if (tMax[i] <= 0) { tAlpha[i] = 0; tSize[i] = 0; continue; }
    tLife[i] += dt; const t = tLife[i] / tMax[i];
    if (t >= 1) { tMax[i] = 0; tAlpha[i] = 0; tSize[i] = 0; continue; }
    const h = tPos[i * 3 + 1], e = Math.exp(-1.2 * dt);
    // el viento cambia con la altura: la estela se ondula y se deriva de a poco
    const wx = -4 - h * 0.0016 + Math.sin(h * 0.0011) * 3, wz = Math.cos(h * 0.0007) * 2.5;
    tVel[i * 3] = wx + (tVel[i * 3] - wx) * e; tVel[i * 3 + 1] *= e; tVel[i * 3 + 2] = wz + (tVel[i * 3 + 2] - wz) * e;
    tPos[i * 3] += tVel[i * 3] * dt; tPos[i * 3 + 1] += tVel[i * 3 + 1] * dt; tPos[i * 3 + 2] += tVel[i * 3 + 2] * dt;
    tSize[i] = lerp(tS0[i], tS1[i], Math.sqrt(t));
    tAlpha[i] = tA0[i] * sstep(0, 0.006, t) * (1 - sstep(0.3, 1, t));
  }
  tGeo.attributes.position.needsUpdate = tGeo.attributes.aSize.needsUpdate = tGeo.attributes.aAlpha.needsUpdate = tGeo.attributes.aCol.needsUpdate = true;
}
const _q = new THREE.Vector3(), _d = new THREE.Vector3();
function emitBoosterTrail(vel, mach, dt) {
  const spd = Math.hypot(vel[0], vel[1], vel[2]); if (spd < 1) return;
  const k = sstep(1.3, 2.2, mach); if (k <= 0) return;
  trailAcc.b += spd * dt / 9;                                         // una bocanada cada ~9 m recorridos
  booster.localToWorld(_q.set(0, 3, 0));
  while (trailAcc.b >= 1) {
    trailAcc.b -= 1; const back = Math.random() * dt;
    spawnT(_q.x - vel[0] * back + (Math.random() - 0.5) * 3, _q.y - vel[1] * back, _q.z - vel[2] * back + (Math.random() - 0.5) * 3,
      vel[0] * 0.02 + (Math.random() - 0.5) * 4, vel[1] * 0.02, vel[2] * 0.02 + (Math.random() - 0.5) * 4,
      38 + Math.random() * 14, 9 + Math.random() * 3, 34 + Math.random() * 16, 0.6 * k, 0.9 + Math.random() * 0.06);
  }
}
function emitVent(obj, localPt, localDir, relSpd, vel, rate, s0, s1, life, a0, dt) {
  trailAcc.v += rate * dt; if (trailAcc.v < 1) return;
  obj.localToWorld(_q.copy(localPt)); _d.copy(localDir).transformDirection(obj.matrixWorld);
  while (trailAcc.v >= 1) {
    trailAcc.v -= 1; const back = Math.random() * dt;
    spawnT(_q.x - vel[0] * back, _q.y - vel[1] * back, _q.z - vel[2] * back,
      _d.x * relSpd + vel[0] * 0.15 + (Math.random() - 0.5) * 2, _d.y * relSpd + vel[1] * 0.15 + (Math.random() - 0.5) * 2, _d.z * relSpd + vel[2] * 0.15 + (Math.random() - 0.5) * 2,
      life * (0.8 + Math.random() * 0.4), s0, s1, a0, 0.95);
  }
}
// brillo del extremo de los motores por el calentamiento de la reentrada (a alta velocidad, motores apagados)
const heatGlow = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,214,140,1)'); gr.addColorStop(0.2, 'rgba(255,140,40,.85)'); gr.addColorStop(0.55, 'rgba(240,70,10,.3)'); gr.addColorStop(1, 'rgba(200,40,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  sp.scale.set(18, 18, 1); sp.position.set(0, -3, 0); sp.layers.enableAll(); booster.add(sp); return sp;
})();

// halo de brillo (tipo bloom) de los motores encendidos: sprite aditivo que crece con el empuje y con la distancia a la cámara.
// Es un sprite y no un postproceso para que funcione igual en VR y no cueste una pasada de pantalla completa.
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,240,205,1)'); gr.addColorStop(0.12, 'rgba(255,200,130,.75)'); gr.addColorStop(0.35, 'rgba(255,140,60,.28)'); gr.addColorStop(0.7, 'rgba(255,100,30,.06)'); gr.addColorStop(1, 'rgba(255,90,20,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const streakTex = (() => {      // destello alargado: línea horizontal muy fina con núcleo brillante
  const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, 'rgba(255,150,70,0)'); gr.addColorStop(0.35, 'rgba(255,190,120,.35)'); gr.addColorStop(0.5, 'rgba(255,245,225,1)'); gr.addColorStop(0.65, 'rgba(255,190,120,.35)'); gr.addColorStop(1, 'rgba(255,150,70,0)');
  g.fillStyle = gr; g.fillRect(0, 9, 256, 14);
  const v = g.createLinearGradient(0, 0, 0, 32); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = v; g.fillRect(0, 0, 256, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
function makeHalo(parent, y) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0, fog: false, toneMapped: false, color: new THREE.Color(2.6, 2.1, 1.6) }));   // sin tonemapping y con color >1: es una fuente de luz, no una superficie
  sp.position.set(0, y, 0); sp.renderOrder = 60; sp.visible = false; sp.userData.op = 0;
  // cada cámara lo ve según su propia distancia: pegada al fuego (onboard) el halo se desvanece en vez de velar la imagen
  sp.onBeforeRender = (r, s, cam) => {
    cam.getWorldPosition(_haloC); sp.getWorldPosition(_haloW);
    sp.material.opacity = sp.userData.op * sstep(sp.scale.x * 1.0, sp.scale.x * 4.0, _haloC.distanceTo(_haloW));
  };
  const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: streakTex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0, fog: false, toneMapped: false, color: new THREE.Color(3.2, 2.7, 2.2) }));
  st.renderOrder = 61; st.visible = false; sp.userData.streak = st; sp.add(st);
  st.onBeforeRender = (r, s, cam) => { cam.getWorldPosition(_haloC); sp.getWorldPosition(_haloW); st.material.opacity = sp.userData.op * 0.8 * sstep(sp.scale.x * 1.0, sp.scale.x * 4.0, _haloC.distanceTo(_haloW)); };
  parent.add(sp); return sp;
}
const _haloC = new THREE.Vector3(), _haloW = new THREE.Vector3();
const shipHalo = makeHalo(ship, NOZZLE_Y - 2), boosterHalo = makeHalo(booster, -2);
const _haloV = new THREE.Vector3();
function updateHalo(h, k, baseSize) {      // k: 0..1 = fracción de empuje encendido
  if (k < 0.02) { h.visible = false; return; }
  h.visible = true; h.userData.streak.visible = true; h.getWorldPosition(_haloV);
  const d = _haloV.distanceTo(camera.position);
  const fl = 0.9 + Math.random() * 0.2;
  h.scale.setScalar((baseSize * (0.55 + 0.45 * k) + d * 0.013 * k) * fl);
  h.userData.op = Math.min(1, k * (0.65 + 0.35 * clamp(d / 1500, 0, 1)) + 0.12 * k) * fl;     // más intenso: debe imponerse al humo
  const st = h.userData.streak; st.scale.set(3.4, 0.6, 1);                         // relativo al tamaño del halo (el sprite hijo hereda su escala)
}
// luz de los motores sobre el humo (para el shader de partículas): posición mundial y fuerza
const _engP = new THREE.Vector3();
function setSmokeLight(u, obj, localY, k) { obj.localToWorld(_engP.set(0, localY, 0)); u.value.set(_engP.x, _engP.y, _engP.z, obj.visible ? k : 0); }

// ---------------------------------------------------------------- nube de condensación al desprenderse la onda de choque (Mach 1)
// una nube en cada extremo del vehículo, pegada a él, que dura 1–2 s y late de forma aleatoria
const shockTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const x = 64 + (Math.random() - 0.5) * 50, y = 64 + (Math.random() - 0.5) * 50, r = 16 + Math.random() * 30;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
function makeShockCloud(obj, ends, R) {
  const sc = { active: false, t: 0, dur: 1.5, ends: [] };
  for (const y of ends) {
    const grp = new THREE.Group(); grp.position.y = y; grp.visible = false; obj.add(grp);
    const sp = [];
    for (let i = 0; i < 17; i++) {
      const m = new THREE.SpriteMaterial({ map: shockTex, transparent: true, depthWrite: false, opacity: 0, fog: true });
      const s = new THREE.Sprite(m); const a = i / 12 * Math.PI * 2, ring = i < 12;
      s.userData = { a, ring, base: ring ? 17 + Math.random() * 9 : 22 + Math.random() * 8, f: 14 + Math.random() * 26, ph: Math.random() * 6.28, f2: 3 + Math.random() * 5 };
      s.position.set(ring ? Math.cos(a) * R : (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 7, ring ? Math.sin(a) * R : (Math.random() - 0.5) * 3);
      grp.add(s); sp.push(s);
    }
    sc.ends.push({ grp, sp, gain: 1 });
  }
  return sc;
}
const shockS = makeShockCloud(ship, [SHIP_Y_OFF + 4, SHIP_Y_OFF + 44], 8.5), shockB = makeShockCloud(booster, [4, 64], 8.5);
// en aire húmedo (abajo) la nube es densa; arriba, con aire seco y frío, igual se ve un velo más tenue (cristales de hielo)
function triggerShock(sc, h = 0) { const hum = humidityAt(h); sc.active = true; sc.hum = hum; sc.t = 0; sc.dur = 1.2 + Math.random() * 0.8; for (const e of sc.ends) { e.gain = (0.85 + Math.random() * 0.4) * (0.6 + 0.4 * hum); e.grp.visible = true; } }
function stopShock(sc) { sc.active = false; for (const e of sc.ends) e.grp.visible = false; }
function updateShock(sc, dt) {
  if (!sc.active) return;
  sc.t += dt; const t = sc.t, d = sc.dur;
  if (t >= d) { stopShock(sc); return; }
  const env = t < 0.07 ? t / 0.07 : Math.pow(1 - (t - 0.07) / (d - 0.07), 0.7);   // aparece de golpe y se apaga
  const light = pMat.uniforms.uLight.value;
  for (const e of sc.ends) for (const s of e.sp) {
    const u = s.userData;
    // latido aleatorio: dos frecuencias y parpadeo
    const pulse = 0.5 + 0.5 * Math.sin(t * u.f + u.ph) * Math.sin(t * u.f2 + u.ph * 1.7);
    const flick = Math.random() < 0.08 ? 0.3 : 1;
    s.material.opacity = Math.min(1, env * e.gain * (0.45 + 0.85 * pulse) * flick);
    s.material.color.setScalar(0.92 * light + 0.08);
    const k = u.base * (0.8 + 0.35 * pulse) * (0.85 + 0.3 * (t / d));
    s.scale.set(k, k * (u.ring ? 0.75 : 0.9), 1);
  }
}

// ---------------------------------------------------------------- sonido (retardo físico, estampido sónico)
// Cadena por vehículo: ruido marrón (rugido) + sub-graves + crepitar → saturación → retardo (d/343) → aire → distancia → paneo → master
const audio = { ctx: null, on: true, vol: 0.8, delayOn: true, shake: 0 };
function initAudio() {
  if (audio.ctx) { audio.ctx.resume?.(); return; }
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const sr = ctx.sampleRate, len = sr * 4;
  const mkBuf = (fill) => { const b = ctx.createBuffer(1, len, sr); fill(b.getChannelData(0)); return b; };
  const brown = mkBuf(d => { let l = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5 + w * 0.1; } });
  const crackle = mkBuf(d => { for (let i = 0; i < len; i++) { const p = Math.random(); d[i] = (p < 0.006 ? (Math.random() * 2 - 1) * (0.6 + Math.random()) : 0) + (Math.random() * 2 - 1) * 0.04; } });
  const sat = (k) => { const ws = ctx.createWaveShaper(), n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } ws.curve = c; ws.oversample = '2x'; return ws; };
  // master: compresor + limitador suave para que suene fuerte sin romper
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -24; comp.knee.value = 10; comp.ratio.value = 6; comp.attack.value = 0.006; comp.release.value = 0.3;
  const master = ctx.createGain(); master.gain.value = audio.vol;
  const post = ctx.createGain(); post.gain.value = 1.05;
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.1;
  master.connect(comp).connect(post).connect(lim).connect(ctx.destination);   // compresor + limitador, sin saturación final
  const voice = (lpHz) => {
    const src = ctx.createBufferSource(); src.buffer = brown; src.loop = true;
    const sub = ctx.createBufferSource(); sub.buffer = brown; sub.loop = true; sub.playbackRate.value = 0.37;
    const crack = ctx.createBufferSource(); crack.buffer = crackle; crack.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = lpHz; lp.Q.value = 0.5;
    const subLp = ctx.createBiquadFilter(); subLp.type = 'lowpass'; subLp.frequency.value = 70;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 0.5;
    const g = ctx.createGain(), sg = ctx.createGain(), cg = ctx.createGain(); g.gain.value = sg.gain.value = cg.gain.value = 0;
    const mix = ctx.createGain(); mix.gain.value = 0.7; const drive = sat(1.5);
    src.connect(lp).connect(g).connect(mix); sub.connect(subLp).connect(sg).connect(mix); crack.connect(bp).connect(cg).connect(mix);
    const delay = ctx.createDelay(60); delay.delayTime.value = 10;
    const air = ctx.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 4000;
    const dist = ctx.createGain(); dist.gain.value = 0;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    mix.connect(drive).connect(delay).connect(air).connect(dist).connect(pan).connect(master);
    src.start(); sub.start(); crack.start();
    return { g, sg, cg, delay, air, dist, pan, level: 0 };
  };
  const wind = ctx.createBufferSource(); wind.buffer = brown; wind.loop = true; wind.playbackRate.value = 0.5;
  const wlp = ctx.createBiquadFilter(); wlp.type = 'lowpass'; wlp.frequency.value = 300; const wg = ctx.createGain(); wg.gain.value = 0.05;
  wind.connect(wlp).connect(wg).connect(master); wind.start();
  // estampido sónico: doble onda N (proa y cola) + retumbo largo que rebota en el terreno
  const BL = 8, bb = ctx.createBuffer(2, sr * BL, sr);
  for (let ch = 0; ch < 2; ch++) {
    const bd = bb.getChannelData(ch);
    const nwave = (t0, dur, amp) => { const a = Math.floor(t0 * sr), n = Math.floor(dur * sr); for (let i = 0; i < n; i++) bd[a + i] += amp * (1 - 2 * i / n); };
    nwave(0.0, 0.11, 1); nwave(0.21 + ch * 0.004, 0.11, 0.95);
    // ecos en el terreno y el mar (más suaves y tardíos)
    for (const [t0, amp] of [[0.65 + ch * 0.03, 0.32], [1.35 - ch * 0.04, 0.2], [2.2 + ch * 0.05, 0.12]]) { nwave(t0, 0.16, amp); nwave(t0 + 0.21, 0.16, amp * 0.9); }
    // retumbo que rueda como un trueno y se apaga de a poco
    let l = 0, l2 = 0;
    for (let i = Math.floor(0.05 * sr); i < bd.length; i++) {
      const t = i / sr; l = (l + 0.03 * (Math.random() * 2 - 1)) / 1.03; l2 += 0.02 * (l - l2);
      const env = (1 - Math.exp(-(t - 0.05) * 9)) * Math.exp(-(t - 0.05) * 0.6) * (0.75 + 0.25 * Math.sin(t * 2.1 + ch));
      bd[i] += (l * 1.6 + l2 * 5) * env;
    }
    for (let i = 1; i < bd.length; i++) bd[i] = bd[i] * 0.55 + bd[i - 1] * 0.45;
    // fundido final de 2 s: termina en silencio, sin corte
    for (let i = 0; i < bd.length; i++) { const t = i / sr; if (t > BL - 2) bd[i] *= 0.5 + 0.5 * Math.cos(Math.PI * (t - (BL - 2)) / 2); }
  }
  const boomBus = ctx.createGain(); boomBus.gain.value = 1;
  boomBus.connect(master);
  // explosión de encendido: golpe grave (barrido 95→28 Hz) + estallido de ruido + crepitar que se apaga
  const ib = ctx.createBuffer(2, sr * 3, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ib.getChannelData(ch); let ph = 0, lp = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr, f = 28 + 67 * Math.exp(-t * 5); ph += 2 * Math.PI * f / sr;
      const thump = Math.sin(ph) * Math.exp(-t * 3.2) * Math.min(1, t * 400);
      lp += 0.25 * ((Math.random() * 2 - 1) - lp);
      const blast = lp * 1.8 * Math.exp(-t * 7) * Math.min(1, t * 900);
      const crack = (Math.random() < 0.012 * Math.exp(-t * 1.3) ? (Math.random() * 2 - 1) * 1.6 : 0) * Math.exp(-t * 1.5);
      d[i] = (thump * 1.25 + blast + crack) * (t > 2 ? 0.5 + 0.5 * Math.cos(Math.PI * (t - 2)) : 1);   // fundido final
    }
  }
  Object.assign(audio, { ctx, master, ship: voice(560), booster: voice(420), boomBuf: bb, boomBus, wg, ignBuf: ib });
  setTimeout(() => { if (window.VOICE_CLIPS) Object.keys(window.VOICE_CLIPS).forEach(k => voiceBuf(k)); }, 300);   // audios listos de antemano
}
const camFwd = new THREE.Vector3();
function updateVoice(v, thrSum, dist, srcPos, k = 1) {
  if (!audio.ctx) return;
  const t = audio.ctx.currentTime;
  const on = thrSum > 0 ? Math.sqrt(thrSum / 3) : 0;
  v.g.gain.setTargetAtTime(0.9 * k * on, t, 0.04);
  v.sg.gain.setTargetAtTime(2.4 * k * on, t, 0.04);
  v.cg.gain.setTargetAtTime(1.6 * k * on, t, 0.04);
  v.delay.delayTime.setTargetAtTime(audio.delayOn ? Math.min(dist / 343, 59) : 0, t, 0.08);
  const near = Math.min(3.0, 520 / (dist + 90));              // decae ~1/d, satura cerca
  v.dist.gain.setTargetAtTime(audio.on ? near : 0, t, 0.1);
  v.air.frequency.setTargetAtTime(clamp(12000 * Math.exp(-dist / 3000), 350, 12000), t, 0.1);
  if (v.pan.pan) {
    camera.getWorldDirection(camFwd);
    const dx = srcPos.x - camW.x, dz = srcPos.z - camW.z;
    const right = camFwd.x * dz - camFwd.z * dx;               // producto cruz (y)
    v.pan.pan.setTargetAtTime(clamp(-right / (Math.hypot(dx, dz) + 1), -0.85, 0.85), t, 0.1);
  }
  v.level = k * on * near;                                       // para vibración y sacudón
}
const pendingBooms = [];
function playIgnition(v, src, k, what = 'Encendido') {
  camera.getWorldPosition(camW);
  const d = camW.distanceTo(src), delay = audio.delayOn ? d / 343 : 0;
  soundCaption(what, d, delay);
  pendingBooms.push({ at: tWall + delay, amp: clamp(1800 / (d + 300), 0.4, 2.0) * k });
  if (!audio.ctx || !audio.on) return;
  const s = audio.ctx.createBufferSource(); s.buffer = audio.ignBuf;
  const g = audio.ctx.createGain(); g.gain.value = 2.2 * k;
  s.connect(g).connect(v.delay); s.start();          // pasa por el retardo, el aire, la distancia y el paneo del vehículo
}
// bola de fuego en las toberas al encender
function ignitionFlash(obj, nozY, radius, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, r = Math.random() * radius;
    _o.set(Math.cos(a) * r, nozY - Math.random() * 3, Math.sin(a) * r); obj.localToWorld(_o);
    _v.set(Math.cos(a), -0.6 - Math.random(), Math.sin(a)).applyQuaternion(obj.quaternion);
    const sp = 12 + Math.random() * 22;
    spawnFire(_o.x, _o.y, _o.z, _v.x * sp, _v.y * sp, _v.z * sp, 0.8 + Math.random() * 0.8, 6 + Math.random() * 7);
  }
}
function playBoom(src, label, hVeh = 0) {
  camera.getWorldPosition(camW);
  const d = camW.distanceTo(src);
  const delay = audio.delayOn ? d / 343 : 0;
  pendingBooms.push({ at: tWall + delay, amp: clamp(5000 / (d + 1500), 0.6, 2.2) });
  eventsLog.push([simT, `${label}: estampido sónico a ${fmt(hVeh / 1000, 1)} km (llega en ${fmt(delay, 1)} s)`]);
  if (label !== 'Prueba') { const e = EXPLAIN.boom, hum = humidityAt(hVeh);
    const nube = hum >= 0.05 ? ' Ahora se ve una nube de condensación en cada extremo.' : ` A ${fmt(hVeh / 1000, 1)} km el aire es seco y frío: la nube de condensación en cada extremo es más tenue.`;
    caption(label + ' · ' + e[0], e[1] + nube + (delay > 0.4 ? ` Llegará a esta cámara en ${fmt(delay, 1)} s.` : ''), label === 'Booster' ? 'b' : 's', simT, `Estampido sónico de${label === 'Nave' ? ' la nave' : 'l booster'}.`); }
  soundCaption(label === 'Prueba' ? 'Estampido de prueba' : `Estampido sónico de${label === 'Nave' ? ' la nave' : 'l booster'}`, d, delay);
  if (!audio.ctx) return;
  const s = audio.ctx.createBufferSource(); s.buffer = audio.boomBuf;
  const g = audio.ctx.createGain(); g.gain.value = audio.on ? 2.2 * clamp(5000 / (d + 1500), 0.6, 2.2) : 0;
  s.connect(g).connect(audio.boomBus); s.start(audio.ctx.currentTime + delay);
}

// ================================================================ ESTADO
let mission = 'both', simT = 0, timeScale = 1, paused = false, followMode = 'auto';
let prevEngS = 0, prevEngB = 0, ignFlashS = 0, ignFlashB = 0;
let hShip0 = 25000, hBooster0 = 15000, shipDelay = 0, prevMachS = 0, prevMachB = 0, tuneKey = '';
const machOf = (v, h) => v / Math.sqrt(1.4 * 287 * Math.max(288.15 - 0.0065 * Math.max(h, 0), 216.65));
function ensureTune() { const k = `${hShip0}|${SIM_CFG.M}|${SIM_CFG.hIgn}|${hBooster0}|${BSIM_CFG.M}`; if (k !== tuneKey) { SIM.autoTune(hShip0); BSIM.autoTune(CATCH_TARGET(), hBooster0); tuneKey = k; } }
let S = SIM.create(hShip0), B = null, boomDone = false, shipBoomDone = false, shipStarted = false;
let flapTime = 0, legExt = 0, scorch = 0, ventS = 0, ventB = 0, boosterSub = 0; // 0 vuelo/captura, 1 bajando, 2 en la mesa
let fxDust = true, fxVent = true;
const eventsLog = [];
const histS = [], histB = [];
const CATCH_TARGET = () => ({ x: SITE.x, y: CHOP_Y + RAIL_TOP - PIN_UNDER, z: SITE.z });
// explicación de cada evento (cartel en pantalla y en VR)
const EXPLAIN = {
  s_start: ['Nave · caída panza abajo', 'Cae acostada, con los motores apagados, frenada por el aire y guiada por los cuatro flaps.'],
  s_check: ['Nave · chequeo de cardanes', 'Los Raptor se mueven sobre sus cardanes para probar los actuadores antes del encendido.'],
  ign: ['Nave · encendido y giro', 'A unos 700 m encienden los tres Raptor de nivel del mar; las toberas se inclinan y recién entonces la nave empieza a rotar.'],
  flipEnd: ['Nave · fin del giro', 'Vertical y cola abajo: frena con los motores y corrige la trayectoria hacia el centro del pad.'],
  eng2: ['Nave · corte a 2 motores', 'Con menos peso y velocidad le sobra empuje: apaga un Raptor.'],
  eng1: ['Nave · un solo motor', 'El tramo final, con un solo Raptor cerca de su empuje mínimo.'],
  touchdown: ['Nave · aterrizaje', 'Toca el suelo a poco más de 1 m/s y se cortan los motores.'],
  b_check: ['Booster · chequeo de cardanes', 'Los motores centrales prueban sus cardanes antes del quemado de aterrizaje.'],
  ign13: ['Booster · encendido de 13 motores', 'A poco más de 1 km, todavía a unos 1100 km/h, encienden los 13 motores centrales; los 20 exteriores quedan apagados.'],
  eng5: ['Booster · corte a 5 motores', 'Ya frenado a unos 400 km/h, apaga 8 motores y sigue con 5 hacia la torre.'],
  eng3: ['Booster · 3 motores centrales', 'A unos 250 m quedan los tres centrales para entrar entre los brazos de la torre.'],
  catch: ['Booster · captura', 'Los chopsticks lo atrapan por sus dos pernos de apoyo y se cortan los motores.'],
  b_olm: ['Booster · sobre la mesa', 'Los brazos lo bajan por la torre y lo apoyan en la mesa de lanzamiento (OLM).'],
  boom: ['Estampido sónico', 'Al bajar de Mach 1, la onda de choque que acompañaba al vehículo se desprende y viaja hasta el suelo como un trueno doble.'],
};


const SAY = {"s_start": "Nave en caída libre, panza abajo.", "s_check": "Chequeo de cardanes de la nave.", "ign": "Encendido de los Ráptor. Comienza el giro.", "flipEnd": "Fin del giro. Nave vertical.", "eng2": "Corte de un motor. Quedan dos.", "eng1": "Un solo Ráptor para el aterrizaje.", "touchdown": "Aterrizaje confirmado.", "b_check": "Chequeo de cardanes del booster.", "ign13": "Encendido del booster. Trece motores.", "eng5": "Corte a cinco motores.", "eng3": "Tres motores centrales. Aproximación a la torre.", "catch": "Captura confirmada.", "b_olm": "Booster sobre la mesa de lanzamiento."};
let capsOn = true;
const capsEl = document.getElementById('caps'), capList = [], pendingCaps = [];
function caption(title, text, kind = 's', t = simT, say = null, comment = false) {
  if (!capsOn) return;
  // se apilan hacia abajo; quedan visibles los últimos 3 y el más viejo se desvanece cuando entra uno nuevo
  const d = document.createElement('div'); d.className = 'cap ' + kind; d.style.opacity = 0; d.style.transform = 'translateY(8px)';
  d.innerHTML = `<b><i>T+${fmt(t, 1)}</i>${title}</b>${text}`;
  capsEl.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => { d.style.opacity = 1; d.style.transform = 'none'; }));
  capList.push({ el: d, title, text, kind, t, born: tWall });
  while (capList.length > 3) {
    const el = capList.shift().el; el.style.maxHeight = el.offsetHeight + 'px';
    requestAnimationFrame(() => { el.classList.add('gone'); });
    setTimeout(() => el.remove(), 800);
  }
  vrCapsDirty = true;
  speak(say || title + '. ' + text, comment);
}
let vrCapFade = 1, frameN = 0, mainHag = 0;
// ---- voz (texto a voz del navegador)
let ttsOn = true, ttsVoice = null;
const TTS = window.speechSynthesis || null;
function pickVoice() {
  if (!TTS) return; const vs = TTS.getVoices(); if (!vs.length) return;
  const pref = ['es-AR', 'es-419', 'es-US', 'es-MX', 'es-ES', 'es'];
  for (const p of pref) { const v = vs.find(v => v.lang.replace('_', '-').toLowerCase().startsWith(p.toLowerCase())); if (v) { ttsVoice = v; return; } }
}
if (TTS) { pickVoice(); TTS.onvoiceschanged = pickVoice; }
function ttsClean(t) {
  return t.replace(/🔊\s*/g, '').replace(/\s*·\s*/g, ', ').replace(/[«»]/g, '').replace(/\s*\(343 m\/s\)/g, '')
    .replace(/km\/h/g, 'kilómetros por hora').replace(/m\/s/g, 'metros por segundo')
    .replace(/(\d) km\b/g, '$1 kilómetros').replace(/(\d) m\b/g, '$1 metros').replace(/(\d) s\b/g, '$1 segundos')
    .replace(/\bOLM\b/g, 'o ele eme').replace(/—/g, ',');
}
// ---- voz grabada (Piper "Daniela", es_AR): cada frase fija está embebida como Opus; si falta, se usa la voz del navegador
const voiceBufs = {}; let voiceGen = 0, voiceBusy = false, voiceQueue = [], voicePlaying = null, voiceStart = 0, voiceVol = 0.35, voiceOut = null;   // la voz, más baja que los motores
function voiceBuf(key) {
  if (!audio.ctx || !window.VOICE_CLIPS || !window.VOICE_CLIPS[key]) return null;
  if (!voiceBufs[key]) {
    const bin = atob(window.VOICE_CLIPS[key]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    voiceBufs[key] = audio.ctx.decodeAudioData(u.buffer).catch(() => null);
  }
  return voiceBufs[key];
}
function radioCurve() { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * 2.6) / Math.tanh(2.6); } return c; }
let _rc = null;
async function playVoiceClip(p) {
  const gen = voiceGen, buf = await p; if (!buf || gen !== voiceGen) return gen === voiceGen ? false : true;   // si se canceló mientras cargaba, no suena
  const ctx = audio.ctx, src = ctx.createBufferSource(); src.buffer = buf;
  const out = ctx.createGain(); out.gain.value = clamp(+$('vol').value / 100, 0, 1.5) * voiceVol; out.connect(ctx.destination); voiceOut = out;
  if (radioOn) {   // la voz misma pasa por "la radio": banda de teléfono, saturación y un poco más de presencia
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 380; hp.Q.value = 0.9;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000; lp.Q.value = 0.9;
    const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1700; pk.gain.value = 6; pk.Q.value = 1;
    const ws = ctx.createWaveShaper(); ws.curve = _rc || (_rc = radioCurve()); ws.oversample = '2x';
    const pre = ctx.createGain(); pre.gain.value = 1.6;
    src.connect(hp).connect(pk).connect(pre).connect(ws).connect(lp).connect(out);
  } else src.connect(out);
  return new Promise(res => {
    src.onended = () => { radioStop(false); voicePlaying = null; voiceBusy = false; voiceIdleSince = tWall; res(true); nextVoice(); };
    radioStart(); voicePlaying = src; voiceStart = audio.ctx.currentTime; src.start(audio.ctx.currentTime + (radioOn ? 0.22 : 0));
  });
}
// ---- comentarios técnicos: salen en los tramos tranquilos (caídas largas, después de aterrizar), nunca encima de un evento
const COMMENTS = {
  n1: 'Starship mide 50 metros de alto y 9 de diámetro. Cae acostada, ofreciendo todo el escudo térmico al aire para frenar al máximo, y los cuatro flaps, dos delanteros y dos traseros, se mueven por separado para mantener la actitud y dirigir la caída hacia el pad.',
  n2: 'A unos 700 metros de altura encenderá los tres Raptor de nivel del mar. Primero suben de empuje y se inclinan sus toberas; recién entonces ese empuje desviado hace rotar la nave hasta quedar vertical, en unos cuatro segundos. Los motores de vacío no se usan para aterrizar.',
  n3: 'Un Raptor no puede bajar de alrededor del 40 % de empuje. Por eso, a medida que la nave frena y se aliviana, va apagando motores: de tres pasa a dos y termina con uno solo, cerca de su empuje mínimo.',
  n4: 'La nave tocó el suelo a poco más de un metro por segundo. Ahora ventea los gases de los tanques para bajar la presión de forma segura.',
  b1: 'El Super Heavy mide unos 71 metros y vuelve con los motores adelante a unas tres veces la velocidad del sonido. El aire lo frena, la zona de los motores se pone al rojo y deja una larga estela blanca. Recién a un kilómetro de altura encenderá los 13 motores centrales para frenar.',
  b2: 'En la aproximación final quedan solo los tres motores centrales. Con sus cardanes llevan al booster entre los brazos de la torre, que lo atrapan por dos pernos cerca de la parte superior.',
  b3: 'Ahora los brazos bajan el booster por la torre hasta la mesa de lanzamiento, donde queda listo para ser revisado y volver a volar.',
};
const COMMENT_SEC = { n1: 16, n2: 17, n3: 12, n4: 8, b1: 15, b2: 11, b3: 9 };
let commentsDone = new Set(), voiceIdleSince = 0, voiceIsComment = false;
function sayComment(key) {
  if (commentsDone.has(key)) return false;
  commentsDone.add(key);
  const txt = COMMENTS[key];
  caption(key[0] === 'b' ? 'Booster' : 'Nave', txt, 'info', simT, txt, true);
  return true;
}
function updateComments() {
  if (!capsOn || !ttsOn || !audio.on || !audio.ctx || (TTS && TTS.speaking) || voiceBusy || voicePlaying || voiceQueue.length || tWall - voiceIdleSince < 3 || paused) return;
  const ts = Math.max(timeScale, 0.01), free = (simSec) => simSec / ts;     // segundos reales hasta el próximo evento
  if (B && B.phase === 0) {
    const tIgn = free((B.y - 1300) / Math.max(-B.vy, 1));
    if (tIgn > COMMENT_SEC.b1 + 2 && sayComment('b1')) return;
  }
  if (B && B.phase > 0 && B.phase < 3 && B.y > 300 && sayComment('b2')) return;
  if (B && B.phase === 3 && boosterSub < 2 && sayComment('b3')) return;
  if (hasShip() && shipStarted && S.phase === 0) {
    const tIgn = free((S.y - SIM_CFG.hIgn) / Math.max(-S.vy, 1));
    for (const k of ['n1', 'n2', 'n3']) if (!commentsDone.has(k) && tIgn > COMMENT_SEC[k] + 3) { sayComment(k); return; }
  }
  if (hasShip() && S.phase === 3 && sayComment('n4')) return;
}
function nextVoice() {
  // la voz queda ocupada desde que se pide el audio (antes de decodificarlo): así nunca arrancan dos a la vez
  if (voiceBusy || voicePlaying || !voiceQueue.length) return;
  const it = voiceQueue.shift(); voiceIsComment = !!it.comment; voiceBusy = true;
  playVoiceClip(it.p).then(ok => { if (!ok) { voiceBusy = false; voiceIdleSince = tWall; nextVoice(); } });
}
// si hay un mensaje nuevo esperando, el que se lee se corta (como en la radio) después de 5 s, para no quedar atrasados
function voiceTick() {
  if (voicePlaying && voiceQueue.length && audio.ctx && audio.ctx.currentTime - voiceStart > (voiceIsComment ? 0.4 : 2.5)) {
    const src = voicePlaying; src.onended = null; try { src.stop(); } catch (e) {} voicePlaying = null; voiceBusy = false; radioStop(false);
    setTimeout(nextVoice, 350);
  }
}
function stopVoice() { voiceGen++; voiceQueue = []; voiceBusy = false; if (voicePlaying) { try { voicePlaying.onended = null; voicePlaying.stop(); } catch (e) {} voicePlaying = null; radioStop(true); } }
function speak(phrase, comment = false) {
  if (!ttsOn || !audio.on) return;
  const key = ttsClean(phrase), p = voiceBuf(key);
  if (p) {
    if (voiceQueue.length >= 1) voiceQueue = [];          // si se acumulan (tiempo acelerado), se descarta lo viejo
    voiceQueue.push({ p, comment }); nextVoice(); return;
  }
  if (!TTS) return;
  try {
    if (TTS.pending) TTS.cancel();                    // frases cortas en fila; si se acumulan (tiempo acelerado), se descarta lo viejo
    const u = new SpeechSynthesisUtterance(ttsClean(phrase));
    u.lang = ttsVoice ? ttsVoice.lang : 'es-AR'; if (ttsVoice) u.voice = ttsVoice;
    u.rate = radioOn ? 1.1 : 1.05; u.pitch = radioOn ? 0.9 : 1; u.volume = clamp(+$('vol').value / 100 * voiceVol, 0.05, 1);
    u.onstart = radioStart; u.onend = () => radioStop(false); u.onerror = () => radioStop(true);
    TTS.speak(u);
  } catch (e) {}
}
// ---- estilo radio: squelch, pitidos de transmisión y estática de fondo mientras habla la voz
// (la voz del sistema no pasa por WebAudio, así que el "efecto radio" se arma alrededor de ella)
let radioOn = true, radioNoise = null, radioBed = null;
function radioOut() {
  const ctx = audio.ctx;
  if (!radioNoise) {
    radioNoise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = radioNoise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const g = ctx.createGain(); g.gain.value = clamp(+$('vol').value / 100, 0, 1.5) * voiceVol * 0.8; g.connect(ctx.destination); return g;   // por fuera del compresor de los motores
}
function radioBurst(t0, dur, amp, f) {
  const ctx = audio.ctx, out = radioOut(), n = ctx.createBufferSource(); n.buffer = radioNoise; n.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(amp, t0 + 0.008); g.gain.setValueAtTime(amp, t0 + dur * 0.6); g.gain.linearRampToValueAtTime(0, t0 + dur);
  n.connect(bp).connect(g).connect(out); n.start(t0, Math.random()); n.stop(t0 + dur + 0.02);
}
function radioBeep(t0, f) {
  const ctx = audio.ctx, out = radioOut(), o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.09, t0 + 0.01); g.gain.setValueAtTime(0.09, t0 + 0.2); g.gain.linearRampToValueAtTime(0, t0 + 0.23);
  o.connect(g).connect(out); o.start(t0); o.stop(t0 + 0.25);
}
function radioStart() {
  if (!radioOn || !audio.ctx || !audio.on) return;
  const ctx = audio.ctx, t = ctx.currentTime;
  radioBurst(t, 0.09, 0.35, 1600); radioBeep(t + 0.02, 2525);
  radioStop(true);
  const out = radioOut(), n = ctx.createBufferSource(); n.buffer = radioNoise; n.loop = true;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 450;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + 0.15);
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.6 + Math.random() * 0.6; lg.gain.value = 0.012; lfo.connect(lg).connect(g.gain); lfo.start(t);   // la señal "flamea"
  n.connect(hp).connect(lp).connect(g).connect(out); n.start(t, Math.random());
  radioBed = { n, g, lfo };
}
function radioStop(silent) {
  if (!radioBed || !audio.ctx) return;
  const t = audio.ctx.currentTime, b = radioBed; radioBed = null;
  b.g.gain.cancelScheduledValues(t); b.g.gain.setValueAtTime(b.g.gain.value, t); b.g.gain.linearRampToValueAtTime(0, t + 0.08);
  b.n.stop(t + 0.1); b.lfo.stop(t + 0.1);
  if (!silent) { radioBeep(t + 0.05, 2475); radioBurst(t + 0.3, 0.22, 0.3, 1400); }
}
function setRadio(on) { radioOn = on; $('tRadio').classList.toggle('on', on); if (!on) radioStop(true); vrMenuDirty = true; }
function setVoice(on) { ttsOn = on; $('tVoice').classList.toggle('on', on); if (!on) { stopVoice(); if (TTS) { TTS.cancel(); radioStop(true); } } vrMenuDirty = true; }
function explain(key, kind, t) { const e = EXPLAIN[key]; if (e) caption(e[0], e[1], kind, t, SAY[key]); }   // en los eventos, la voz da un aviso corto (como el control de misión)
// el sonido llega a la cámara con el retardo de la distancia: aviso cuando efectivamente se escucha
function soundCaption(what, d, delay) {
  if (!audio.delayOn || delay < 0.4) return;
  const say = /estampido/i.test(what) ? 'Llega el sonido del estampido.' : /booster/.test(what) ? 'Llega el sonido del encendido del booster.' : /nave/.test(what) ? 'Llega el sonido del encendido de la nave.' : 'Llega el sonido.';
  pendingCaps.push({ at: tWall + delay, title: '🔊 Llega el sonido', kind: 'snd', say,
    text: `${what}: recorrió ${d >= 1000 ? fmt(d / 1000, 1) + ' km' : fmt(d) + ' m'} hasta «${VIEWS[viewIdx].name}» en ${fmt(delay, 1)} s (343 m/s). Lo viste antes de oírlo.` });
}
function updateCaps() {
  voiceTick(); updateComments();
  for (let i = pendingCaps.length - 1; i >= 0; i--) if (tWall >= pendingCaps[i].at) { const c = pendingCaps.splice(i, 1)[0]; caption(c.title, c.text, c.kind, simT, c.say); }
  if (vrCapFade < 1) { vrCapFade = Math.min(1, vrCapFade + 0.05); capPanel.material.opacity = vrCapFade; }
}
let vrCapsDirty = false;
const SHIP_EV = { ign: 'Nave: enciende los 3 Raptor de nivel del mar', eng2: 'Nave: quedan 2 motores', eng1: 'Nave: queda 1 motor', flipEnd: 'Nave: fin del giro', touchdown: 'Nave: aterrizaje' };
const BOOST_EV = { ign13: 'Booster: encendido de 13 motores centrales', eng5: 'Booster: apaga 8, quedan 5 motores', eng3: 'Booster: quedan los 3 centrales', catch: 'Booster: ¡capturado!' };
const hasShip = () => mission !== 'booster';
const hasBooster = () => mission !== 'ship';
function restart(near) {
  ensureTune(); prevMachS = prevMachB = 0; prevEngS = prevEngB = 0;
  stopShock(shockS); stopShock(shockB); simT = 0; shipStarted = false; boomDone = false; shipBoomDone = !!near; pendingBooms.length = 0; eventsLog.length = 0; histS.length = histB.length = 0;
  evS.n = 0; evB.n = 0; pendingCaps.length = 0; capList.forEach(c => c.el.remove()); capList.length = 0; vrCapsDirty = true; chkS = chkB = false; stopVoice(); commentsDone = new Set(); voiceIdleSince = tWall;
  S = SIM.create(hShip0);
  if (near && mission === 'ship') S = SIM.nearFlip({}, 2400, hShip0);
  B = hasBooster() ? BSIM.create(CATCH_TARGET(), hBooster0) : null;
  if (B && near) { BSIM.nearBurn(B, 2100, hBooster0); boomDone = true; }
  if (near) simT = B ? B.t : S.t;               // el reloj de la misión sigue al vehículo adelantado
  if (mission === 'ship') { shipStarted = true; if (!near) explain('s_start', 's'); }
  else if (mission === 'both' && simT >= shipDelay) { shipStarted = true; S = SIM.create(hShip0); while (S.t < simT - shipDelay) SIM.step(S, 1 / 60); }
  boosterSub = 0; ventB = 0; ventS = 0;
  clearParticles(); clearTrail(); clearFire(); for (const f of flaps) f.sm = undefined; flS.bursts.length = flB.bursts.length = 0; scorch = 0; legExt = 0; resetHullWear();
  chop.car.position.y = hasBooster() ? CHOP_Y : CHOP_REST;
  chop.set(hasBooster() ? 24 : 0);
  ship.visible = hasShip() && shipStarted;
  booster.visible = true;
  if (!hasBooster()) { booster.position.set(SITE.x, BOOSTER_REST_Y, SITE.z); booster.quaternion.identity(); }
  refreshUI();
}
const SHIP_PH = ['Caída panza abajo', 'Encendido y giro', 'Quemado de aterrizaje', 'En tierra'];
const BOOST_PH = ['Regreso (caída)', 'Quemado de aterrizaje', 'Quemado final 3 motores', 'Capturado', 'Bajando a la mesa', 'Sobre la mesa'];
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
  { name: 'Cámara remota del pad (150 m)', pos: [-110, 0, 100], look: [0, 25, 0], ground: true },
  { name: 'Junto a la nave posada (30 m)', pos: [-21, 0, 21], look: [0, 22, 0], ground: true },
  { name: 'Cámara remota de la torre (200 m)', pos: [150, 0, SITE.z + 130], look: [0, 60, SITE.z], ground: true },
  { name: 'Cámara en la torre — 45 m', pos: [TOWER_X, 45, twFaceZ + 3], look: [0, 30, -100] },
  { name: 'Cámara en la torre — 90 m', pos: [TOWER_X, 90, twFaceZ + 3], look: [0, 30, -100] },
  { name: 'Cámara en el chopstick', chop: true, look: [0, 75, SITE.z] },
  { name: 'Cámara en la azotea — 146 m', pos: [TOWER_X + 2, TOWER_TOP, SITE.z + 6], look: [0, 0, -100] },
  { name: 'Playa de Boca Chica (500 m)', pos: [488, null, 60], look: [0, 60, -100], ground: true, beach: true },
  { name: 'Prensa — Highway 4 (4 km)', pos: [-4000, null, ROAD_Z + 18], look: [0, 80, -130], ground: true, press: true },
  { name: 'Público — South Padre Island (8 km)', pos: [70, null, -8480], look: [0, 180, -260], ground: true, press: true },
  { name: 'Prensa 2 — 90° antihorario (4 km)', pos: [-612, null, 3870], look: [0, 80, -130], ground: true, press: true, land: true },
  { name: 'Persecución — nave', chase: 'ship' },
  { name: 'Persecución — booster', chase: 'booster' },
];
let viewIdx = 0, lookYaw = 0, lookPitch = 0, eyeH = 1.7;
function chopTipWorld() { const tip = new THREE.Vector3(13, 2.35, 0.6); chop.a.updateWorldMatrix(true, false); return tip.applyMatrix4(chop.a.matrixWorld); }
const _vc = new THREE.Vector3(), _vc2 = new THREE.Vector3();
function vehCenter(k) { const o = k === 'ship' ? ship : booster; o.updateMatrixWorld(); return o.localToWorld(new THREE.Vector3(0, k === 'ship' ? SHIP_Y_OFF + 24 : 35, 0)); }
function vehPos(k) { return k === 'ship' ? new THREE.Vector3(S.x, S.y + 25, S.z) : new THREE.Vector3(booster.position.x, booster.position.y + 34, booster.position.z); }
function chaseTarget(k) { const p = vehPos(k); return new THREE.Vector3(p.x - 95, Math.max(p.y - 10, 5), p.z + 95); }
function setView(i) {
  if (azActive && !VIEWS[(i + VIEWS.length) % VIEWS.length].press) { azActive = false; applyZoomAuto(1); $('fov').value = sliderOf(1); $('fov').oninput(); }
  viewIdx = (i + VIEWS.length) % VIEWS.length;
  const v = VIEWS[viewIdx];
  let p;
  if (v.chop) p = chopTipWorld();
  else if (v.chase) p = chaseTarget(v.chase);
  else {
    p = new THREE.Vector3(...v.pos.map(x => x ?? 0));
    if (v.beach && SAT.on && SAT.ok) { let x = 200; while (x < 5000) { const c = sampleBest(x, p.z); if (c && isWaterPx(c)) break; x += 10; } p.x = x - 70; }
    if (v.land) {   // si cae en el agua (Río Bravo, lagunas, mar), se acerca al sitio hasta pisar tierra
      const cx = 0, cz = -130;
      for (let t = 1; t > 0.3; t -= 0.01) { const x = cx + (p.x - cx) * t, z = cz + (p.z - cz) * t; if (groundAt(x, z) > -0.5) { p.x = x; p.z = z; break; } }
    }
    if (v.ground) p.y = groundAt(p.x, p.z);
  }
  rig.position.copy(p);
  const look = v.look ? new THREE.Vector3(...v.look) : vehPos(v.chase);
  const dx = look.x - p.x, dz = look.z - p.z;
  const yaw = Math.atan2(-dx, -dz);
  if (renderer.xr.isPresenting) rig.rotation.y = yaw;
  else { rig.rotation.y = 0; lookYaw = yaw; lookPitch = Math.atan2(look.y - p.y - eyeH, Math.hypot(dx, dz)); }
  aimShadow(new THREE.Vector3(lerp(p.x, -10, 0.5), 0, lerp(p.z, -130, 0.5)));
  refreshUI(); vrMenuDirty = true;
}
function groundAt(x, z) {
  if (x * x + z * z < 625) return 0.15;
  if (SAT && SAT.on && SAT.ok) { if (siteMask(x, z) > 0.5) return 0; const sc = seaByCoast(x, z); if (sc > 0) return -1.2; const c = sc < 0 ? sampleBest(x, z) : null; return c && isWaterPx(c) ? -1.2 : satLandH(x, z); }
  return Math.max(terrainH(x, z), -1.2);
}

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
  scene.fog.color.setHex(T.fog); CLOUDS.fogBase.setHex(T.fog);
  scene.environmentIntensity = k === 'noche' ? 0.15 : 0.9;
  pMat.uniforms.uLight.value = k === 'noche' ? 0.25 : k === 'amanecer' || k === 'atardecer' ? 0.75 : 1;
  for (const l of siteLights) l.visible = k === 'noche' || k === 'atardecer' || k === 'amanecer';      // de día no se calculan
  for (const l of siteLights) l.intensity = k === 'noche' ? 3000 : k === 'atardecer' || k === 'amanecer' ? 700 : 0;
  envGround.material.color.setHex(k === 'noche' ? 0x07080a : T.el < 10 ? 0x4a3e32 : 0x7a7460);
  OCEAN.uSunC.value.setHex(T.col).multiplyScalar(k === 'noche' ? 0.05 : T.int / 3);
  aimShadow(sun.target.position.clone());
  cloudMat.uniforms.uFog.value.setHex(T.fog);
  const lit = new THREE.Color(T.col).multiplyScalar(k === 'noche' ? 0.1 : T.el < 10 ? 1.7 : 2.6);
  cloudMat.uniforms.uLit.value.copy(lit); cloudMat.uniforms.uShade.value.copy(lit).multiply(new THREE.Color(0.55, 0.6, 0.7));
  cloudMat.uniforms.uFog.value.copy(new THREE.Color(T.fog)).multiplyScalar(k === 'noche' ? 1 : 1.9);
  CLOUDS.veilCol = (CLOUDS.veilCol || new THREE.Color()).copy(cloudMat.uniforms.uShade.value).lerp(lit, 0.6);   // color del interior de la nube: gris claro de día, naranja con sol bajo
  updateCloudShadow();
  if (CLOUDS.cirrus) CLOUDS.cirrus.material.color.copy(lit);
  envClouds();
  refreshUI(); vrMenuDirty = true;
}
let windSpeed = 4, windFrom = 90, simOceanT = 100;
function setWind() { const a = windFrom * DEG; WIND.set(-Math.sin(a) * windSpeed, 0, Math.cos(a) * windSpeed); OCEAN.uWindK.value = clamp(windSpeed / 12, 0.08, 1.3); OCEAN.uAmp.value = 0.65 + 0.75 * OCEAN.uWindK.value; } // N = -z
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
{ // íconos de misión, del mismo estilo que los de las cámaras
  const I = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const MI = {
    ship: '<path d="M10 21V8c0-3 1-5 2-6 1 1 2 3 2 6v13z"/><path d="M10 7.5l-2.2 1.6v2.4l2.2-1M14 7.5l2.2 1.6v2.4l-2.2-1M10 17l-2.2 1.6V21H10M14 17l2.2 1.6V21H14"/>',
    booster: '<rect x="9" y="3" width="6" height="16" rx=".5"/><path d="M9 5H7v2.2h2M15 5h2v2.2h-2M10.2 19l-.6 2.5M12 19v2.5M13.8 19l.6 2.5"/>',
    both: '<path d="M4 21V9c0-2.6.85-4.3 1.8-5.2.95.9 1.8 2.6 1.8 5.2v12z"/><rect x="14" y="4.5" width="5" height="16.5" rx=".5"/><path d="M14 6.5h-1.6v1.8H14M19 6.5h1.6v1.8H19"/>',
  };
  [...$('missions').children].forEach(b => { b.dataset.name = 'Misión: ' + MISSION_NAMES[b.dataset.k]; b.innerHTML = I(MI[b.dataset.k]); });
  $('bRestart').innerHTML = I('<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 3.5v4.5H15"/>'); $('bRestart').dataset.name = 'Reiniciar (R)'; $('bRestart').removeAttribute('title');
  $('bNear').innerHTML = I('<path d="M5 5.5l9 6.5-9 6.5z"/><path d="M17.5 5.5v13"/>'); $('bNear').removeAttribute('title');
}
mkBtns('speeds', SPEEDS.map(s => [s, '×' + String(s).replace('.', ',')]), k => setSpeed(+k));
mkBtns('follows', FOLLOWS, setFollow);
mkBtns('tods', Object.entries(TODS).map(([k, t]) => [k, t.name]), setTOD);
mkBtns('resos', RESOS, k => { renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * +k); if (renderer.xr.setFramebufferScaleFactor && !renderer.xr.isPresenting) renderer.xr.setFramebufferScaleFactor(+k); resoK = k; refreshUI(); });
let resoK = '1';
// ---- detalle de la torre del Pad 1: elige solo según el equipo (Quest / móvil / render por software → básica; PC → detallada) y baja solo si no rinde
const GPU_STR = (() => { try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) { return ''; } })();
const DEV = { quest: /OculusBrowser|Quest/i.test(navigator.userAgent), mobile: /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent), soft: /SwiftShader|llvmpipe|Software/i.test(GPU_STR), gpu: GPU_STR };
let torreMode = (new URLSearchParams(location.search).get('torre') || 'auto').toLowerCase().replace('á', 'a');   // ?torre=alta|basica fuerza el nivel
if (!['auto', 'alta', 'basica'].includes(torreMode)) torreMode = 'auto';
let camMode = /^(si|no)$/.test(new URLSearchParams(location.search).get('camara') || '') ? new URLSearchParams(location.search).get('camara') : 'auto', camDown = false;   // ?camara=si|no
let sueloMode = /^(alto|basico)$/.test(new URLSearchParams(location.search).get('suelo') || '') ? new URLSearchParams(location.search).get('suelo') : 'auto';             // ?suelo=alto|basico
const camPost = () => camMode === 'si' || (camMode === 'auto' && !(DEV.quest || DEV.mobile || DEV.soft || camDown));
function applySuelo() { satU.uDetL.value = sueloMode === 'alto' || (sueloMode === 'auto' && !(DEV.quest || DEV.mobile || DEV.soft || torreDown)) ? 2 : 1; }
let torreDown = false, perfEMA = 1 / 60, perfBad = 0, perfT = 0;
function torreWantsDetail() { return torreMode === 'alta' || (torreMode === 'auto' && !(DEV.quest || DEV.mobile || DEV.soft || torreDown)); }
function applyTorre() {
  const d = !!towerLOD.detail && torreWantsDetail();
  if (towerLOD.detail) towerLOD.detail.visible = d;
  if (towerLOD.basic) towerLOD.basic.visible = !d;
  const why = torreMode !== 'auto' ? 'elegido a mano' : torreDown ? 'bajó sola: el equipo no llegaba a ~40 cuadros/s' : DEV.quest ? 'Quest detectado' : DEV.mobile ? 'equipo móvil detectado' : DEV.soft ? 'render por software detectado' : 'equipo potente detectado';
  const n = $('torreNote'); if (n) n.textContent = 'Ahora: ' + (d ? 'detallada' : 'básica') + ' (' + why + ').';
}
mkBtns('torreSel', [['auto', 'Auto'], ['alta', 'Alta'], ['basica', 'Básica']], k => { torreMode = k; if (k === 'auto') { torreDown = false; perfBad = 0; } applyTorre(); refreshUI(); });
mkBtns('camSel', [['auto', 'Auto'], ['si', 'Sí'], ['no', 'No']], k => { camMode = k; if (k === 'auto') { camDown = false; perfBad = 0; } refreshUI(); });
mkBtns('sueloSel', [['auto', 'Auto'], ['alto', 'Alto'], ['basico', 'Básico']], k => { sueloMode = k; applySuelo(); refreshUI(); });
// selector de cámaras: íconos flotando a la derecha (nombre al pasar el mouse)
{
  // íconos de línea fina (24×24), dibujados a mano
  const tw = (y) => `<path d="M9 21V3h6v18M9 7h6M9 11h6M9 15h6"/><circle cx="18.5" cy="${y}" r="1.6" fill="currentColor" stroke="none"/><path d="M15 ${y}h2"/>`;
  const SVG = [
    '<rect x="6" y="5" width="12" height="7.5" rx="1"/><circle cx="12" cy="8.75" r="2"/><path d="M12 12.5l-5 8.5M12 12.5l5 8.5M12 12.5V21"/>',
    '<circle cx="6" cy="9" r="1.6"/><path d="M6 11v6M6 13l-2.5 2M6 13l2.5 2M6 17l-2 4M6 17l2 4M15 21V9c0-3.5 1.4-5.8 2.75-7 1.35 1.2 2.75 3.5 2.75 7v12z"/>',
    '<rect x="2" y="13" width="9" height="6" rx="1"/><path d="M11 15l4-2v6l-4-2M18 21V3h3v18M18 8h3M18 13h3"/>',
    tw(15), tw(9),
    '<path d="M6 21V3h4v18M6 8h4M6 13h4M10 8.5h11M10 11.5h11"/><circle cx="21" cy="10" r="1.3" fill="currentColor" stroke="none"/>',
    '<path d="M9 21V7h6v14M9 11h6M9 15h6"/><path d="M12 7V4"/><circle cx="12" cy="3" r="1.6" fill="currentColor" stroke="none"/>',
    '<circle cx="17" cy="6.5" r="2.5"/><path d="M2 15c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M2 19.5c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/>',
    '<rect x="9" y="3" width="6" height="10" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>',
    '<circle cx="8" cy="8" r="2.2"/><path d="M3.5 20c0-3 2-5 4.5-5s4.5 2 4.5 5"/><circle cx="16.5" cy="9" r="2"/><path d="M14 15c.7-.4 1.5-.6 2.5-.6 2.3 0 4 1.8 4 4.6"/>',
    '<rect x="9" y="3" width="6" height="10" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>',
    '<path d="M10 21V9c0-3.5 1-6 2-7 1 1 2 3.5 2 7v12zM10 7l-2 2v2l2-1M14 7l2 2v2l-2-1M10 17l-2 2v2h2M14 17l2 2v2h-2M4 3v5M20 3v5" />',
    '<rect x="9.5" y="3" width="5" height="17" rx=".5"/><path d="M9.5 5h-2v2h2M14.5 5h2v2h-2M10.5 20l1.5 2.5 1.5-2.5M4 3v5M20 3v5"/>',
  ];
  const TAG = ['', '', '', '45 M', '90 M', '', '146 M', '', '', '', '2', '', ''];
  const ICON = SVG.map(d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`);
  const box = $('views');
  VIEWS.forEach((v, i) => {
    const b = document.createElement('button'); b.dataset.k = i;
    const key = i < 9 ? String(i + 1) : i === 9 ? '0' : '';
    b.dataset.name = v.name + (key ? `  (${key})` : '');
    b.innerHTML = `${TAG[i] ? `<sup>${TAG[i]}</sup>` : ''}${ICON[i]}${key ? `<sub>${key}</sub>` : ''}`;
    b.onclick = () => setView(i); box.appendChild(b);
  });
}
function refreshUI() {
  const on = (cid, pred) => [...$(cid).children].forEach(b => b.classList.toggle('on', pred(b.dataset.k)));
  on('missions', k => k === mission); on('speeds', k => +k === timeScale); on('follows', k => k === followMode);
  on('tods', k => k === todKey); on('cloudsSel', k => +k === CLOUDS.amount); on('views', k => +k === viewIdx); on('resos', k => k === resoK); on('torreSel', k => k === torreMode); on('camSel', k => k === camMode); on('sueloSel', k => k === sueloMode);
  $('bPause').textContent = paused ? '▶ Seguir' : '⏸ Pausa'; $('bPause').classList.toggle('on', paused);
  $('bNear').dataset.name = (mission === 'ship' ? 'Saltar cerca del giro' : 'Saltar cerca del encendido') + ' (G)';
  $('tSatOn').classList.toggle('on', SAT.on && SAT.ok); $('tSatOff').classList.toggle('on', !(SAT.on && SAT.ok)); if (SAT.loading) $('tSatOn').textContent = 'Descargando…'; else $('tSatOn').textContent = 'Foto satelital';
}
$('bRestart').onclick = () => restart(false);
$('bNear').onclick = () => restart(true);
$('bPause').onclick = () => setPause(!paused);
$('bStep').onclick = () => { stepSim(1); };
const slider = (id, out, fn, show) => { const el = $(id); const upd = () => { const v = +el.value; $(out).textContent = show(v); fn(v); }; el.oninput = upd; upd(); };
slider('engL', 'engLV', v => { engLightK = v / 100; }, v => v + ' %');
// zoom: el control va de ×1 a ×80 en escala logarítmica (campo de visión 70° → 0,9°)
const ZMAX = 80, BASE_FOV = 70;
const zoomOf = v => Math.pow(ZMAX, v / 1000), sliderOf = z => Math.round(Math.log(clamp(z, 1, ZMAX)) / Math.log(ZMAX) * 1000);
let zoom = 1, teleZoom = 10;
const fmtZ = z => '×' + (z < 10 ? fmt(z, 1) : fmt(z, 0));
slider('fov', 'fovV', v => { zoom = zoomOf(v); camera.fov = BASE_FOV / zoom; camera.updateProjectionMatrix(); refreshZooms(); }, v => `${fmtZ(zoomOf(v))} (${fmt(BASE_FOV / zoomOf(v), 1)}°)`);
slider('tele', 'teleV', v => { teleZoom = zoomOf(v); }, v => fmtZ(zoomOf(v)));
function setZoom(z) { manualZoomUntil = tWall + 15; $('fov').value = sliderOf(z); $('fov').oninput(); }
// zoom automático de las cámaras de prensa: como un camarógrafo, encuadra al vehículo y acerca/aleja despacio al azar
let autoZoomOn = true, manualZoomUntil = 0, azRnd = 0.35, azNext = 0, azLog = 0, azActive = false, azLbl = 0;
$('fov').addEventListener('input', () => { manualZoomUntil = tWall + 15; });
function applyZoomAuto(z) {
  zoom = z; camera.fov = BASE_FOV / zoom; camera.updateProjectionMatrix();
  if (++azLbl % 8 === 0) { $('fov').value = sliderOf(z); $('fovV').textContent = `${fmtZ(z)} (${fmt(BASE_FOV / z, 1)}°)`; refreshZooms(); }
}
// plano: abierto (largo, con entorno y a veces el suelo), medio, o cerrado (corto); nunca dos cerrados seguidos
let azShot = 'wide', azGround = false;
function pickShot() {
  const r = Math.random();
  // predominan los planos medios; abiertos un poco más cerrados que antes; cerrados cortos y nunca dos seguidos
  azShot = azShot === 'close' ? (r < 0.55 ? 'medium' : 'wide') : (r < 0.3 ? 'wide' : r < 0.75 ? 'medium' : 'close');
  if (azShot === 'wide') { azRnd = 0.08 + Math.random() * 0.06; azGround = Math.random() < 0.35; azNext = tWall + 8 + Math.random() * 6; }
  else if (azShot === 'medium') { azRnd = 0.17 + Math.random() * 0.1; azGround = false; azNext = tWall + 7 + Math.random() * 6; }
  else { azRnd = 0.32 + Math.random() * 0.16; azGround = false; azNext = tWall + 3 + Math.random() * 2.5; }
}
function updateAutoZoom(dtw) {
  const v = VIEWS[viewIdx];
  if (!v.press || !autoZoomOn || renderer.xr.isPresenting || tWall < manualZoomUntil || !(hasShip() && shipStarted || B)) { azActive = false; return; }
  if (!azActive) { azActive = true; azLog = Math.log(zoom); azShot = 'close'; pickShot(); }
  const kf = focusVeh(), mF = kf === 'ship' ? prevMachS : prevMachB, scF = kf === 'ship' ? shockS : shockB;
  // poco antes de bajar de Mach 1 (y mientras dura la nube) la prensa cierra el plano para que se vea la nube de condensación
  if (scF.active || (mF >= 1 && mF < 1.12 && !(kf === 'ship' ? shipBoomDone : boomDone))) {
    if (azShot !== 'shock') { azShot = 'shock'; azRnd = 0.34; azGround = false; }
    azNext = tWall + 2.5;
  } else if (tWall > azNext) pickShot();
  const k = kf, tgt = vehCenter(k); camera.getWorldPosition(camW);
  const d = camW.distanceTo(tgt), objH = k === 'ship' ? 50 : 71;
  let want = clamp(Math.tan(BASE_FOV / 2 * DEG) * 2 * d * azRnd / objH, 1, ZMAX);
  if (azGround) {   // que entre el suelo: el campo vertical debe llegar debajo del horizonte
    const el = Math.atan2(tgt.y - camW.y, Math.hypot(tgt.x - camW.x, tgt.z - camW.z));
    const half = Math.atan(Math.tan(BASE_FOV / 2 * DEG) * innerHeight / Math.max(innerWidth, innerHeight));
    want = Math.max(want / 2.5, Math.min(want, Math.tan(half) / Math.tan(Math.min(el + 0.012, 1.2))));
  }
  want = clamp(want, 1, ZMAX);
  const dl = (Math.log(want) - azLog) * (1 - Math.exp(-dtw / 3));          // suave: constante de tiempo de 3 s
  azLog += clamp(dl, -0.35 * dtw, 0.35 * dtw);                              // y nunca más rápido que ~×1,4 por segundo
  applyZoomAuto(Math.exp(azLog));
}
const ZOOMS = [1, 3, 10, 25, 50, 80];
mkBtns('zooms', ZOOMS.map(z => [z, '×' + z]), k => setZoom(+k));
$('tAutoZoom').onclick = () => { autoZoomOn = !autoZoomOn; $('tAutoZoom').classList.toggle('on', autoZoomOn); manualZoomUntil = 0; vrMenuDirty = true; };
function refreshZooms() { [...$('zooms').children].forEach(b => b.classList.toggle('on', Math.abs(+b.dataset.k - zoom) < 0.05 * zoom)); }
slider('eye', 'eyeV', v => { eyeH = v; camera.position.y = v; }, v => fmt(v, 2) + ' m');
slider('hShip', 'hShipV', v => hShip0 = v * 1000, v => fmt(v, 1) + ' km');
slider('hBooster', 'hBoosterV', v => hBooster0 = v * 1000, v => fmt(v, 1) + ' km');
slider('delay', 'delayV', v => shipDelay = v, v => v + ' s');
slider('wind', 'windV', v => { windSpeed = v; setWind(); }, v => v + ' m/s');
slider('vol', 'volV', v => { audio.vol = v / 100; if (audio.master) audio.master.gain.value = audio.vol; }, v => v + ' %');
$('windDir').onchange = e => { windFrom = +e.target.value; setWind(); };
// parámetros de las naves: al cambiar se recalcula el guiado y se reinicia la misión
const pSlider = (id, out, show, apply) => { const el = $(id); el.oninput = () => $(out).textContent = show(+el.value); el.onchange = () => { apply(+el.value); retune(); }; el.oninput(); };
let retuneTimer = 0;
function retune() {
  clearTimeout(retuneTimer);
  retuneTimer = setTimeout(() => { restart(false); toast('Guiado recalculado con los nuevos parámetros'); }, 250);
}
pSlider('pShipM', 'pShipMV', v => v + ' t', v => SIM_CFG.M = v * 1000);
pSlider('pShipH', 'pShipHV', v => v + ' m', v => SIM_CFG.hIgn = v);
pSlider('pBoostM', 'pBoostMV', v => v + ' t', v => BSIM_CFG.M = v * 1000);
for (const id of ['hShip', 'hBooster']) $(id).addEventListener('change', retune);
const toggle = (id, fn) => { const b = $(id); b.onclick = () => { const v = !b.classList.contains('on'); b.classList.toggle('on', v); fn(v); vrMenuDirty = true; }; };
toggle('tDust', v => fxDust = v); toggle('tVent', v => fxVent = v);
toggle('tLegs', v => showLegs = v);
toggle('tShadows', v => { shadowsOn = v; sun.castShadow = v && TODS[todKey].el > 0; });
toggle('tPeople', v => people.visible = v);
$('tPip').onclick = () => setPip(!pipOn);
$('tObw').onclick = () => setOb(!obOn);
$('tVoice').onclick = () => setVoice(!ttsOn);
$('tRadio').onclick = () => setRadio(!radioOn);
slider('vVoice', 'vVoiceV', v => { voiceVol = v / 100; if (voiceOut && audio.ctx) voiceOut.gain.value = clamp(+$('vol').value / 100, 0, 1.5) * voiceVol; }, v => v + ' %');
$('bVoiceTest').onclick = () => { const was = ttsOn; ttsOn = true; speak('Prueba de voz. Así se leen los mensajes de cada evento.'); ttsOn = was || ttsOn; };
toggle('tCaps', v => { capsOn = v; if (!v) { stopVoice(); if (TTS) TTS.cancel(); capList.forEach(c => c.el.remove()); capList.length = 0; pendingCaps.length = 0; } });
// modo celular: pantallas bajas o angostas
function applyCompact() { document.body.classList.toggle('compact', innerHeight < 520 || innerWidth < 760); }
applyCompact(); addEventListener('resize', applyCompact);
let sideOpen = false;
function setSideOpen(on) { sideOpen = on; $('sideBody').style.display = on ? '' : 'none'; $('views').classList.toggle('shift', on); document.body.classList.toggle('menu-open', on); $('caps').classList.toggle('narrow', on); $('side').classList.toggle('closed', !on); $('sideHead').innerHTML = (on ? '▾' : '▸') + ' Menú <small>(M)</small>'; }
$('sideHead').onclick = () => setSideOpen(!sideOpen); setSideOpen(false);
const hudClosed = new Set(['log']); let hudOpen = false;
function setHudOpen(on) { hudOpen = on; $('hudBody').style.display = on ? '' : 'none'; $('hudHead').innerHTML = (on ? '▾' : '▸') + ' Telemetría detallada <small>(H)</small>'; $('tHud').classList.toggle('on', on); $('tHud').textContent = on ? 'Telemetría detallada (cerrar)' : 'Telemetría detallada (abrir)'; hudT = 1; }
$('tHud').onclick = () => setHudOpen(!hudOpen);
$('hudHead').onclick = () => setHudOpen(!hudOpen);
$('hud').addEventListener('click', e => { const h = e.target.closest('.hs'); if (!h) return; const k = h.dataset.k; hudClosed.has(k) ? hudClosed.delete(k) : hudClosed.add(k);
  if (k === 'graph') { $('graph').style.display = hudClosed.has(k) ? 'none' : ''; h.textContent = (hudClosed.has(k) ? '▸' : '▾') + ' Gráfico de altura'; } hudT = 1; });
toggle('tSound', v => audio.on = v);
$('bBoom').onclick = () => { initAudio(); camera.getWorldPosition(camW); playBoom(camW.clone().add(new THREE.Vector3(600, 1500, -400)), 'Prueba'); }; toggle('tDelay', v => audio.delayOn = v);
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
  else if (k === 'p') setPip(!pipOn);
  else if (k === 'o') setOb(!obOn);
  else if (k === 'v') setVoice(!ttsOn);
  else if (k === 'f') setFollow(followMode === 'off' ? 'auto' : 'off');
  else if (k === 'c') setView(VIEWS.findIndex(v => v.chase === focusVeh()));
  else if (k === 'm') setSideOpen(!sideOpen);
  else if (k === 'h') $('tHud').click();
  else if (k === 't') $('tSx').click();
  else if (k === 'z') setZoom(zoom * 1.5);
  else if (k === 'x') setZoom(zoom / 1.5);
  else if (k === '+' || k === '=') setSpeed(SPEEDS[Math.min(SPEEDS.indexOf(timeScale) + 1, SPEEDS.length - 1)]);
  else if (k === '-') setSpeed(SPEEDS[Math.max(SPEEDS.indexOf(timeScale) - 1, 0)]);
});
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
let drag = null, manualLookUntil = 0;
renderer.domElement.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointermove', e => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY };
  if (Math.abs(dx) + Math.abs(dy) > 1) manualLookUntil = tWall + 4;   // mirar a mano pausa el seguimiento unos segundos, sin cambiar la opción
  const sens = 0.004 / zoom; lookYaw -= dx * sens; lookPitch = clamp(lookPitch - dy * sens, -1.5, 1.5);
});
renderer.domElement.addEventListener('pointerup', () => drag = null);
renderer.domElement.addEventListener('wheel', e => { e.preventDefault(); setZoom(zoom * Math.pow(1.0015, -e.deltaY)); }, { passive: false });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
document.querySelectorAll('#start .modes button').forEach(b => b.onclick = () => {
  initAudio(); $('start').style.display = 'none'; mission = b.dataset.m; restart(false);
  if (!SAT.ok && !SAT.loading) setSatellite(true);
  setView(8);   // por defecto: Prensa — Highway 4
});

// ================================================================ TERRENO SATELITAL (Esri World Imagery)
// Las fotos se bajan en el navegador/Quest al momento. Tres niveles: cerca (z17 ≈ 1 m/px), medio (z15) y lejos (z13).
var SAT = { on: false, loading: false, ok: false, lat0: 25.9962, lon0: -97.154423, offE: 0, offN: 0, rot: 0, levels: [] };
const TILE_URL = (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
const M_LAT = 110574, M_LON = () => 111320 * Math.cos(SAT.lat0 * DEG);
function lonLatToTile(lon, lat, z) { const n = 2 ** z, r = lat * DEG; return [(lon + 180) / 360 * n, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n]; }
function tileToLonLat(x, y, z) { const n = 2 ** z; return [x / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) / DEG]; }
function loadImg(url) { return new Promise((res, rej) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = rej; im.src = url; }); }
// ortofoto NAIP del USGS (dominio público, sin nubes, ~1 m de origen y 2,1 m en el zoom 16, que es el máximo del servicio); si falta un mosaico se usa Esri
const USGS_URL = (z, x, y) => `https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/${z}/${y}/${x}`;
async function loadLevel(z, tiles, onTile, dN = 0, fine = false, usgs = false) {
  const [cx, cy] = lonLatToTile(SAT.lon0, SAT.lat0 + dN / M_LAT, z);
  const x0 = Math.floor(cx - tiles / 2), y0 = Math.floor(cy - tiles / 2);
  const cv = document.createElement('canvas'); cv.width = cv.height = tiles * 256;
  const g = cv.getContext('2d'); g.fillStyle = '#6c6a5a'; g.fillRect(0, 0, cv.width, cv.height);
  let fails = 0;
  const jobs = [];
  for (let j = 0; j < tiles; j++) for (let i = 0; i < tiles; i++) {
    jobs.push((usgs ? loadImg(USGS_URL(z, x0 + i, y0 + j)).catch(() => loadImg(TILE_URL(z, x0 + i, y0 + j))) : loadImg(TILE_URL(z, x0 + i, y0 + j))).then(im => { g.drawImage(im, i * 256, j * 256); onTile(); }).catch(() => { fails++; onTile(); }));
  }
  await Promise.all(jobs);
  if (fine) for (let j = 0; j < tiles; j++) for (let i = 0; i < tiles; i++) {      // donde no hay imagen a este zoom el servicio manda un cartel gris: se borra y queda el nivel siguiente
    const d = g.getImageData(i * 256 + 8, j * 256 + 8, 48, 48).data; let gray = 0; for (let k = 0; k < d.length; k += 4) if (Math.abs(d[k] - d[k + 1]) < 3 && Math.abs(d[k] - d[k + 2]) < 3 && d[k] > 195 && d[k] < 215) gray++;
    if (gray > 2200) g.clearRect(i * 256, j * 256, 256, 256);
  }
  if (fails > tiles * tiles * 0.5) throw new Error('sin conexión con el servicio de imágenes');
  const [lonW, latN] = tileToLonLat(x0, y0, z), [lonE, latS] = tileToLonLat(x0 + tiles, y0 + tiles, z);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  return { z, cv, tex, px: fine ? null : g.getImageData(0, 0, cv.width, cv.height).data, size: cv.width,
    eMin: (lonW - SAT.lon0) * M_LON(), eMax: (lonE - SAT.lon0) * M_LON(), nMin: (latS - SAT.lat0) * M_LAT, nMax: (latN - SAT.lat0) * M_LAT };
}
// iguala el tono de la ortofoto con el de la foto nueva: compara la arena que se ve en las dos, al este del recinto
function matchFine() {
  const F = SAT.fine, L = SAT.levels[0], g = F.cv.getContext('2d'), a = [0, 0, 0], b = [0, 0, 0]; let n = 0; const lin = v => Math.pow(v / 255, 2.2);
  for (let e = 60; e < 300; e += 6) for (let m = -210; m < -60; m += 6) {
    const c = samplePx(L, e, m), u = (e - F.eMin) / (F.eMax - F.eMin) * F.size, v = (F.nMax - m) / (F.nMax - F.nMin) * F.size; if (!c || u < 0 || v < 0 || u >= F.size || v >= F.size) continue;
    const d = g.getImageData(u | 0, v | 0, 1, 1).data; if (d[3] < 250) continue; for (let k = 0; k < 3; k++) { a[k] += lin(d[k]); b[k] += lin(c[k]); } n++;
  }
  if (n > 200) satU.uMatch.value.set(...[0, 1, 2].map(k => clamp(a[k] / b[k], 0.75, 1.6)));
}
// mundo (x, z) → coordenadas de mapa (este, norte) en metros respecto del OLM-A
function worldToMap(x, z) {
  const rx = x - SITE.x - SAT.offE, rz = z - SITE.z + SAT.offN, c = Math.cos(SAT.rot * DEG), s = Math.sin(SAT.rot * DEG);
  return [rx * c - rz * s, -(rx * s + rz * c)];
}
function samplePx(L, e, n) {
  const u = (e - L.eMin) / (L.eMax - L.eMin), v = (L.nMax - n) / (L.nMax - L.nMin);
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return null;
  const i = ((Math.floor(v * L.size) * L.size + Math.floor(u * L.size)) * 4);
  return [L.px[i], L.px[i + 1], L.px[i + 2]];
}
// agua en la foto: azul/verde azulado, o muy oscura y sin dominante verde (el mar abierto en Esri suele verse casi negro)
function isWaterPx(c) { const [r, g, b] = c, lum = (r + g + b) / 3; return ((b - r) > 12 && (g - r) > -4) || (lum < 70 && b >= r - 2 && b >= g - 8); }
// mar abierto (1), franja de playa y rompiente (0) o decidir por color (-1)
function seaByCoast(x, z) { if (Math.abs(z) > 9400) return -1; const d = x - coastX(z); return d > 62 ? 1 : d > -160 ? 0 : -1; }
// relieve con foto: playa en pendiente, cordón de médanos y llanura casi plana
function satLandH(x, z) {
  const d = coastX(z) - x; let h = 0.45 + fbm(x * 0.02, z * 0.02, 2) * 0.18;
  if (Math.abs(z) < 9400) {
    if (d < 62) h = Math.max(-1.12, -1.12 + d * 0.0255);
    else if (d < 300) { const t = (d - 62) / 238, dn = fbm(x * 0.013, z * 0.013, 3) * 0.5 + 0.5; h += Math.pow(Math.sin(t * Math.PI), 1.3) * (0.5 + 4.2 * dn * dn) + fbm(x * 0.05, z * 0.05, 2) * 0.35 * Math.sin(t * Math.PI); }
  }
  h = lerp(h, 0, siteMask(x, z)); const rm = 1 - sstep(9, 26, Math.abs(z - ROAD_Z)); return d > 40 ? lerp(h, 0.45, rm) : h;
}
function sampleBest(x, z) { const [e, n] = worldToMap(x, z); for (const L of SAT.levels) { const c = samplePx(L, e, n); if (c) return c; } return null; }
// uniforms compartidos por el terreno y la tierra lejana
// detalle del suelo de cerca, todo procedural y repetible sin costuras. Color: R arena fina, G matas, B grietas de barro seco, A piedras. Normales: RG del relieve fino.
const DET = (() => {
  const N = MOVIL ? 256 : 512, c = new Uint8Array(N * N * 4), nm = new Uint8Array(N * N * 4), H = new Float32Array(N * N);
  const T = new Float32Array(65536); for (let i = 0; i < 65536; i++) T[i] = Math.random();
  const hs = (i, j, s) => T[(Math.imul(i, 7919) + Math.imul(j, 24593) + Math.imul(s, 40503)) & 65535];
  const vn = (x, y, P, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), m = q => ((q % P) + P) % P;
    return (hs(m(i), m(j), s) * (1 - a) + hs(m(i + 1), m(j), s) * a) * (1 - b) + (hs(m(i), m(j + 1), s) * (1 - a) + hs(m(i + 1), m(j + 1), s) * a) * b; };
  const worley = (x, y, P, s) => { let d1 = 9, d2 = 9; const i = Math.floor(x), j = Math.floor(y), m = q => ((q % P) + P) % P;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = m(i + a), q = m(j + b), ex = i + a + hs(p, q, s) - x, ey = j + b + hs(p, q, s + 5) - y, d = ex * ex + ey * ey; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return [Math.sqrt(d1), Math.sqrt(d2)]; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, k = y * N + x;
    const gr = 0.45 * vn(u * 128, v * 128, 128, 1) + 0.3 * vn(u * 48, v * 48, 48, 2) + 0.25 * hs(x, y, 3);
    const cl = 0.5 * vn(u * 9, v * 9, 9, 4) + 0.3 * vn(u * 23, v * 23, 23, 5) + 0.2 * vn(u * 61, v * 61, 61, 6);
    const [a1, a2] = worley(u * 9 + 0.35 * vn(u * 18, v * 18, 18, 7), v * 9 + 0.35 * vn(u * 18, v * 18, 18, 8), 9, 9), cr = 1 - sstep(0.02, 0.09, a2 - a1);
    const [p1] = worley(u * 34, v * 34, 34, 11), pb = hs(Math.floor(u * 34), Math.floor(v * 34), 12) > 0.35 ? 1 - sstep(0.12, 0.34, p1) : 0;
    c[k * 4] = gr * 255; c[k * 4 + 1] = clamp((cl - 0.5) * 1.9 + 0.5, 0, 1) * 255; c[k * 4 + 2] = cr * 255; c[k * 4 + 3] = pb * 255;
    H[k] = gr * 0.35 + cl * 0.9 + pb * 0.55 - cr * 0.35;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, dx = H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N], dy = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x];
    nm[k * 4] = clamp(128 - dx * 260, 0, 255); nm[k * 4 + 1] = clamp(128 - dy * 260, 0, 255); nm[k * 4 + 2] = H[k] * 120; nm[k * 4 + 3] = 255; }
  const mk = d => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return { c: mk(c), n: mk(nm) };
})();
const DET_GLSL = `
vec2 gN = vec2(0.0);
if (uDetL > 0.5 && uMatOn < 0.5) {
  float gd = distance(vec3(vSatW.x, vSatY, vSatW.y), cameraPosition);
  float nearW = 1.0 - smoothstep(70.0, 380.0, gd), midW = 1.0 - smoothstep(900.0, 4500.0, gd);
  if (midW > 0.0) {
    vec3 b = diffuseColor.rgb; float L = dot(b, vec3(0.3, 0.59, 0.11));
    if (uSat > 0.5) L /= uGain;
    float veg = smoothstep(-0.02, 0.05, (b.g - b.r) / max(L, 0.02) + 0.03);            // verdoso → matas
    float wet = (1.0 - smoothstep(0.07, 0.17, L)) * (1.0 - veg);                         // oscuro → barro
    vec2 r2 = vec2(vSatW.x * 0.8 - vSatW.y * 0.6, vSatW.x * 0.6 + vSatW.y * 0.8);
    float m = (texture2D(uDetT, r2 / 143.0).g - 0.5) * 0.55 + (texture2D(uDetT, vSatW / 31.0).g - 0.5) * 0.5;
    m *= mix(1.0, 0.22, step(0.5, uSat));                                               // con foto, la variación grande ya viene en la imagen
    b *= 1.0 + m * midW * 0.75;
    b = mix(b, b * vec3(1.07, 1.0, 0.9), clamp(m, 0.0, 0.5) * midW);
    if (nearW > 0.0) {
      // dos escalas giradas con proporción irracional: la repetición de una tapa la de la otra, y el dibujo se apaga antes de que se note la grilla
      float nf = 1.0 - smoothstep(22.0, 95.0, gd); vec4 f = mix(texture2D(uDetT, r2 / 11.9), texture2D(uDetT, vSatW / 3.7), 0.35 + 0.25 * nf);
      float g1 = f.r - 0.5; if (uDetL > 1.5) g1 = 0.6 * g1 + 0.7 * (texture2D(uDetT, r2 / 0.83).r - 0.5) * (1.0 - smoothstep(8.0, 45.0, gd));
      float sand = g1 * 0.7 + f.a * 0.2 - 0.04, mud = g1 * 0.4 - f.b * 0.3 * nf, scr = (f.g - 0.5) * 0.8 + g1 * 0.45;
      b *= 1.0 + mix(mix(sand, mud, wet), scr, veg) * nearW * (0.35 + 0.65 * nf);
      if (uDetL > 1.5) gN = (texture2D(uDetN, vSatW / 3.7).rg * 2.0 - 1.0) * 0.5 * nf + (texture2D(uDetN, r2 / 19.0).rg * 2.0 - 1.0) * 0.4 * nearW;
    }
    diffuseColor.rgb = max(b, vec3(0.0));
  }
}`;
// ---------------------------------------------------------------- materiales de suelo modelados y renderizados en Blender (assets/suelos.py)
// 4 capas de 4 × 4 m: 0 arena, 1 matorral, 2 barro agrietado, 3 grava. Color = proporción respecto del promedio de cada material (el color final lo pone la foto) y alfa = altura; aparte, las normales.
const MATS = { c: { value: null }, n: { value: null }, on: { value: 0 } };
(async () => {
  const S = MOVIL ? 512 : 1024, px = async (b64) => { const im = new Image(); im.src = 'data:image/webp;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = S * 2; c.height = S * 2; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, S * 2, S * 2); return g; };
  try {
    const gc = await px(window.SUELO_COL_B64), gn = await px(window.SUELO_NOR_B64), C = new Uint8Array(S * S * 16), N = new Uint8Array(S * S * 16);
    for (let k = 0; k < 4; k++) { const a = gc.getImageData((k % 2) * S, (k >> 1) * S, S, S).data, b = gn.getImageData((k % 2) * S, (k >> 1) * S, S, S).data, o = k * S * S * 4;
      for (let i = 0; i < a.length; i += 4) { C[o + i] = a[i]; C[o + i + 1] = a[i + 1]; C[o + i + 2] = a[i + 2]; C[o + i + 3] = b[i + 2]; N[o + i] = b[i]; N[o + i + 1] = b[i + 1]; N[o + i + 3] = 255; } }
    const mk = (d) => { const t = new THREE.DataArrayTexture(d, S, S, 4); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = MOVIL ? 2 : 8; t.needsUpdate = true; return t; };
    MATS.c.value = mk(C); MATS.n.value = mk(N); MATS.on.value = 1;
  } catch (e) { console.warn('materiales de suelo', e); }
  window.SUELO_COL_B64 = window.SUELO_NOR_B64 = null;
})();
const MAT_PARS = `precision highp sampler2DArray; uniform sampler2DArray uMatC, uMatN; uniform float uMatOn;
// la foto se parte en materiales: x arena, y matorral, z barro, w grava. e = metros desde la costa (positivo tierra adentro)
vec4 soilW(vec3 b, float e, float site){ float L = dot(b, vec3(0.3, 0.59, 0.11)), mx = max(b.r, max(b.g, b.b)), sat = (mx - min(b.r, min(b.g, b.b))) / max(mx, 0.01), gr = (b.g - b.r) / max(L, 0.02);
  float veg = clamp(smoothstep(0.30, 0.17, L) + smoothstep(-0.10, 0.10, gr) * smoothstep(0.42, 0.26, L), 0.0, 1.0) * smoothstep(40.0, 95.0, e) * smoothstep(0.10, 0.2, sat);
  float mud = (1.0 - veg) * smoothstep(0.44, 0.33, L) * smoothstep(230.0, 420.0, e);
  float road = smoothstep(0.16, 0.08, sat) * smoothstep(120.0, 200.0, e); vec4 w = vec4(max(0.0, 1.0 - veg - mud), veg, mud, 0.0);
  w = mix(w, vec4(0.0, veg * 0.25, 0.0, 1.0 - veg * 0.25), max(site, road)); return w / (w.x + w.y + w.z + w.w); }
// repetición sin dibujo reconocible: cada zona usa un corrimiento distinto del mismo parche y se funden por altura
void soilTex(int i, vec2 uv, vec2 dx, vec2 dy, float k, out vec4 c, out vec2 n){ float l = k * 8.0, f = fract(l), a = floor(l); vec2 oa = sin(vec2(3.0, 7.0) * a) * 5.0, ob = sin(vec2(3.0, 7.0) * (a + 1.0)) * 5.0; float z = float(i);
  vec4 c1 = textureGrad(uMatC, vec3(uv + oa, z), dx, dy), c2 = textureGrad(uMatC, vec3(uv + ob, z), dx, dy); float t = smoothstep(0.25, 0.75, f + 0.5 * (c2.a - c1.a));
  c = mix(c1, c2, t); n = mix(textureGrad(uMatN, vec3(uv + oa, z), dx, dy).rg, textureGrad(uMatN, vec3(uv + ob, z), dx, dy).rg, t); }
vec3 soilRatio(vec3 c){ return pow(c, vec3(2.2)) * 3.0; }`;
const MAT_GLSL = `
{ float gd = distance(vec3(vSatW.x, vSatY, vSatW.y), cameraPosition), e = coastF(vSatW.y) - vSatW.x;
  float site = 1.0 - smoothstep(0.0, 45.0, length(max(abs(vSatW - vec2(-165.0, ${SITE.z}.0 - 62.0)) - vec2(270.0, 112.0), 0.0)));
  site = max(site, 1.0 - smoothstep(30.0, 60.0, length(vSatW)));
  vec3 b = diffuseColor.rgb, bp = uSat > 0.5 ? b / uGain : b * 0.62; vec4 w = soilW(bp, e, site);
  vec2 uv = vSatW / 4.0, dx = dFdx(uv), dy = dFdy(uv); float k = texture2D(uDetT, vSatW / 97.0).g; float nearS = 1.0 - smoothstep(110.0, 420.0, gd);
  vec4 mc[4]; vec2 mn[4]; float tot = 0.0; vec3 rat = vec3(0.0); vec2 nn = vec2(0.0); float hm = 0.0;
  if (nearS > 0.0) {
    float mxh = 0.0;
    for (int i = 0; i < 4; i++) { mc[i] = vec4(0.0); mn[i] = vec2(0.5); if (w[i] > 0.03) { soilTex(i, uv, dx, dy, k, mc[i], mn[i]); mxh = max(mxh, w[i] + mc[i].a * 0.5); } }      // borde entre materiales según su altura: el pasto asoma sobre la arena
    for (int i = 0; i < 4; i++) if (w[i] > 0.03) { float q = max(0.0, w[i] + mc[i].a * 0.5 - mxh + 0.22); rat += soilRatio(mc[i].rgb) * q; nn += (mn[i] * 2.0 - 1.0) * q; tot += q; }
    rat /= max(tot, 1e-4); nn /= max(tot, 1e-4);
    b *= mix(vec3(1.0), rat, nearS * (site > 0.5 && uFine > 0.5 ? 0.6 : 1.0)); gN = vec2(nn.x, -nn.y) * nearS * 1.1;
  }
  // octavas mayores del mismo material: dan detalle de 0,1 a 1 m a media distancia y manchones naturales a lo lejos
  { int im = w.y > 0.5 ? 1 : 0; float f1 = smoothstep(18.0, 70.0, gd) * (1.0 - smoothstep(700.0, 1900.0, gd)), f2 = smoothstep(150.0, 600.0, gd) * (1.0 - smoothstep(6000.0, 14000.0, gd));
    vec2 q = vec2(vSatW.x * 0.8 - vSatW.y * 0.6, vSatW.x * 0.6 + vSatW.y * 0.8);
    vec3 r1 = soilRatio(texture(uMatC, vec3(q / 27.0, float(im))).rgb), r2 = soilRatio(texture(uMatC, vec3(vSatW.yx / 171.0, float(im))).rgb);
    b *= mix(vec3(1.0), r1, f1 * (1.0 - site) * (im == 1 ? 0.55 : 0.8)) * mix(vec3(1.0), r2, f2 * (1.0 - site) * (im == 1 ? 0.3 : 0.6)); }
  // arena mojada y lámina de agua que sube y baja en la playa
  { float n1 = texture2D(uDetT, vSatW / 41.0).g - 0.5, run = 5.0 * sin(uT * 0.42 + vSatW.y * 0.011 + 6.0 * n1) + 2.5 * sin(uT * 0.67 + vSatW.y * 0.031), o = -e + 14.0 * n1, wet = smoothstep(-26.0, -8.0, o);
    b *= mix(vec3(1.0), vec3(0.56, 0.55, 0.53), wet); gN *= 1.0 - 0.8 * wet;
    float ed = o - run - 2.0, lace = texture2D(uFoam, vSatW / 7.0 + vec2(0.01 * sin(uT * 0.42), 0.0)).r; float sheet = smoothstep(-0.6, 0.6, ed);
    b = mix(b, b * vec3(0.72, 0.8, 0.82) + uGain * 0.02, sheet * step(-60.0, -e)); b = mix(b, vec3(0.82) * (uSat > 0.5 ? 1.35 : 1.0), clamp(smoothstep(-0.5, 0.3, ed) * exp(-max(ed, 0.0) * 0.55) * (0.35 + lace) + sheet * smoothstep(0.5, 0.95, lace) * 0.55, 0.0, 0.9) * step(-60.0, -e)); }
  diffuseColor.rgb = max(b, vec3(0.0)); }`;
const satU = { uMatC: MATS.c, uMatN: MATS.n, uMatOn: MATS.on, uT: OCEAN.uT, uFoam: OCEAN.uFoam, uSat: { value: 0 }, uSatOrigin: { value: new THREE.Vector2() }, uSatRot: { value: 0 },
  uLf: { value: null }, uBf: { value: new THREE.Vector4(0, 1, 0, 1) }, uFine: { value: 0 }, uMatch: { value: new THREE.Vector3(1.25, 1.1, 1.0) }, uGain: { value: 3.0 }, uDetT: { value: DET.c }, uDetN: { value: DET.n }, uDetL: { value: 1 }, uCsTex: { value: null }, uCsK: { value: 0 }, uL0: { value: null }, uL1: { value: null }, uL2: { value: null }, uL3: { value: null }, uL4: { value: null }, uB0: { value: new THREE.Vector4() }, uB1: { value: new THREE.Vector4() }, uB2: { value: new THREE.Vector4() }, uB3: { value: new THREE.Vector4() }, uB4: { value: new THREE.Vector4() } };
function patchSatMaterial(mat, extra = '', after = '', far = false) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, satU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSatW; varying float vSatY;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSatW = (modelMatrix * vec4(transformed, 1.0)).xz; vSatY = (modelMatrix * vec4(transformed, 1.0)).y;' + (far ? '\nvSea = aSea;' : ''));
    if (far) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSea; varying float vSea;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vSatW; varying float vSatY; uniform float uSat, uSatRot; uniform vec2 uSatOrigin; uniform sampler2D uL0, uL1, uL2, uL3, uL4, uWMask, uCsTex, uDetT, uDetN${far ? '' : ', uLf'}; uniform vec4 uBf; uniform vec3 uMatch; uniform float uCsK, uDetL, uFine, uGain;
${far ? '' : COAST_GLSL + '\n' + MAT_PARS + '\nuniform float uT; uniform sampler2D uFoam;'} uniform vec4 uB0, uB1, uB2, uB3, uB4;${far ? ' varying float vSea;' : ''}
float satW(vec2 uv){ vec2 d = min(uv, 1.0 - uv); return smoothstep(0.0, 0.08, min(d.x, d.y)); }
vec2 satUV(vec2 en, vec4 B){ return vec2((en.x - B.x) / (B.y - B.x), (en.y - B.z) / (B.w - B.z)); }`)
      .replace('#include <map_fragment>', `${extra}
#include <map_fragment>
if (uSat > 0.5) {
  vec2 r = vSatW - uSatOrigin; float c = cos(uSatRot), s = sin(uSatRot);
  vec2 en = vec2(r.x * c - r.y * s, -(r.x * s + r.y * c));
  vec2 u4 = satUV(en, uB4), u3 = satUV(en, uB3), u2 = satUV(en, uB2), u1 = satUV(en, uB1), u0 = satUV(en, uB0);
  // fuera de la foto se mantiene la tierra procedural; el nivel más amplio (≈840 km) llega al horizonte aun desde 25 km de altura
  float w2 = satW(u4) * step(0.0, u4.x) * step(u4.x, 1.0) * step(0.0, u4.y) * step(u4.y, 1.0);
  vec3 col = texture2D(uL4, clamp(u4, 0.0, 1.0)).rgb;
  col = mix(col, texture2D(uL3, clamp(u3, 0.0, 1.0)).rgb, satW(u3));
  col = mix(col, texture2D(uL2, clamp(u2, 0.0, 1.0)).rgb, satW(u2));
  col = mix(col, texture2D(uL1, clamp(u1, 0.0, 1.0)).rgb, satW(u1));
  col = mix(col, texture2D(uL0, clamp(u0, 0.0, 1.0)).rgb, satW(u0));
  col *= mix(vec3(1.0), uMatch, satW(u1));
  ${far ? '' : `if (uFine > 0.5) { vec2 uf = satUV(en, uBf); vec4 cf = texture2D(uLf, clamp(uf, 0.0, 1.0)); col = mix(col, cf.rgb / max(cf.a, 0.01), satW(uf) * step(0.99, cf.a)
    * (1.0 - smoothstep(0.0, 70.0, length(max(abs(en - vec2(-165.0, 62.0)) - vec2(275.0, 118.0), 0.0))))); }`}   // la foto nueva solo se usa en el recinto de lanzamiento: afuera tiene bruma
  ${far ? '' : `{ float off = vSatW.x - coastF(vSatW.y), p = smoothstep(4.0, 46.0, off);      // la rompiente de la foto se deshace en el mar simulado
    if (p > 0.0 && abs(vSatW.y) < 9300.0 && texture2D(uDetT, vSatW / 83.0).g * 0.55 + texture2D(uDetT, vSatW / 19.0).g * 0.3 + texture2D(uDetT, vSatW / 5.0).r * 0.15 < p * 0.95 + 0.02) discard; }`}
  diffuseColor.rgb = mix(diffuseColor.rgb, col * uGain, w2);
  ${after}
}
${far ? '' : DET_GLSL + '\nif (uMatOn > 0.5) ' + MAT_GLSL}
if (uCsK > 0.0) { vec2 cq = (vSatW - vec2(${0}.0, ${SITE.z}.0)) / ${2 * CSH.half}.0 + 0.5;
  if (cq.x > 0.0 && cq.x < 1.0 && cq.y > 0.0 && cq.y < 1.0) diffuseColor.rgb *= 1.0 - uCsK * texture2D(uCsTex, cq).r; }`);
    if (!far) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (uSat > 0.5) normal = normalize(mix((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, normal, smoothstep(0.15, 0.6, vSatY)));\nnormal = normalize(normal + (viewMatrix * vec4(gN.x, 0.0, gN.y, 0.0)).xyz);');
  };
  mat.needsUpdate = true;
}
// con foto: donde la máscara dice agua, el terreno no se dibuja (queda solo el mar; sin peleas de profundidad con el plano de agua)
satU.uWMask = { value: WMASK.tex }; applySuelo();
patchSatMaterial(terrain.material, `if (uSat > 0.5) { vec2 mq = vec2((vSatW.x - (${WMASK.X0}.0)) / ${WMASK.X1 - WMASK.X0}.0, (vSatW.y - (${WMASK.Z0}.0)) / ${WMASK.Z1 - WMASK.Z0}.0);
  if (mq.x > 0.0 && mq.x < 1.0 && mq.y > 0.0 && mq.y < 1.0 && texture2D(uWMask, mq).r < 0.5) discard; }
else if (vSatY < -1.2) discard;   // fondo marino: no se dibuja (el mar ya está pintado debajo)`);
// la parte mar adentro de la tierra lejana no existe sin foto
if (farStrips[0]) patchSatMaterial(farStrips[0].material, 'if (abs(vSatW.x - 450.0) < 8900.0 && abs(vSatW.y + 150.0) < 8900.0) discard;\nif (uSat < 0.5 && vSea > 0.001) discard;',
  // tierra lejana: donde la foto muestra agua, se descarta y se ve el mar de abajo
  `{ vec3 sc = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2)) * 255.0; float lum = (sc.r + sc.g + sc.b) / 3.0;
     bool wat = ((sc.b - sc.r) > 12.0 && (sc.g - sc.r) > -4.0) || (lum < 70.0 && sc.b >= sc.r - 2.0 && sc.b >= sc.g - 8.0);
     if (wat && w2 > 0.5) discard;
     if (vSea > 0.001) {   // mar adentro: solo tierra clara y extensa (islas), decidida sobre la foto suavizada para que el oleaje no deje puntitos
       vec3 c3 = pow(max(mix(texture2D(uL4, clamp(u4, 0.0, 1.0), 1.0).rgb, texture2D(uL3, clamp(u3, 0.0, 1.0), 3.0).rgb, satW(u3)), vec3(0.0)), vec3(1.0 / 2.2)) * 255.0; float l3 = (c3.r + c3.g + c3.b) / 3.0;
       bool w3 = ((c3.b - c3.r) > 12.0 && (c3.g - c3.r) > -4.0) || l3 < 85.0;
       if (w2 < 0.5 || wat || w3) discard; } }`, true);
function updateSatUniforms() {
  satU.uSat.value = SAT.on && SAT.ok ? 1 : 0;
  satU.uSatOrigin.value.set(SITE.x + SAT.offE, SITE.z - SAT.offN);
  satU.uSatRot.value = SAT.rot * DEG;
  if (SAT.fine) { const L = SAT.fine; satU.uLf.value = L.tex; satU.uBf.value.set(L.eMin, L.eMax, L.nMin, L.nMax); satU.uFine.value = 1; }
  SAT.levels.forEach((L, i) => { satU['uL' + i].value = L.tex; satU['uB' + i].value.set(L.eMin, L.eMax, L.nMin, L.nMax); });
}
// alturas y máscara de agua a partir de la foto
function rebuildTerrainFromSat() {
  const geo = terrain.geometry, pos = geo.attributes.position.array, col = geo.attributes.color.array, o = terrain.userData.orig;
  const n = pos.length / 3, N = Math.round(Math.sqrt(n)), wet = new Float32Array(n);
  for (let k = 0; k < n; k++) { const c = sampleBest(o.pos[k * 3], o.pos[k * 3 + 2]); const sc = seaByCoast(o.pos[k * 3], o.pos[k * 3 + 2]); wet[k] = sc >= 0 ? sc : c ? (isWaterPx(c) ? 1 : 0) : (o.pos[k * 3 + 1] < -1.2 ? 1 : 0); }
  // suavizado 3×3 (dos pasadas) para que la costa no quede escalonada
  let a = wet, b = new Float32Array(n);
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      let sum = 0, c = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const jj = j + dj, ii = i + di; if (jj < 0 || ii < 0 || jj >= N || ii >= N) continue; sum += a[jj * N + ii]; c++; }
      b[j * N + i] = sum / c;
    }
    [a, b] = [b, a];
  }
  for (let k = 0; k < n; k++) {
    const x = o.pos[k * 3], z = o.pos[k * 3 + 2];
    // agua aunque sea parcial (oleaje y espuma en la foto) → bien por debajo del mar, para que nunca quede a la misma altura que el agua
    const h = lerp(satLandH(x, z), -4.5, sstep(0.18, 0.32, a[k]) * (1 - siteMask(x, z)));
    pos[k * 3 + 1] = h; col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = 1;
  }
  geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  // máscara del plano de agua
  const W = WMASK;
  for (let j = 0; j < W.N; j++) for (let i = 0; i < W.N; i++) {
    const x = W.X0 + (i + 0.5) / W.N * (W.X1 - W.X0), z = W.Z0 + (j + 0.5) / W.N * (W.Z1 - W.Z0);
    const c = sampleBest(x, z);
    let wet = 0, cnt = 0;
    for (const [ox, oz] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12], [9, 9], [-9, -9], [9, -9], [-9, 9]]) { const cc = sampleBest(x + ox, z + oz); if (cc) { cnt++; if (isWaterPx(cc)) wet++; } }
    W.data[j * W.N + i] = cnt ? (wet / cnt > 0.2 ? 0 : 255) : W.orig[j * W.N + i];
    { const sc = seaByCoast(x, z); if (sc >= 0) W.data[j * W.N + i] = sc ? 0 : 255; }
    if (siteMask(x, z) > 0.5) W.data[j * W.N + i] = 255;
  }
  // limpieza: un píxel de 'tierra' rodeado de agua es espuma u oleaje → agua (dos pasadas)
  for (let pass = 0; pass < 2; pass++) {
    const src = W.data.slice();
    for (let j = 1; j < W.N - 1; j++) for (let i = 1; i < W.N - 1; i++) {
      if (src[j * W.N + i] === 0) continue;
      let wn = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) if ((di || dj) && src[(j + dj) * W.N + i + di] === 0) wn++;
      if (wn >= 5) W.data[j * W.N + i] = 0;
    }
  }
  W.tex.needsUpdate = true;
}
function restoreProceduralTerrain() {
  const geo = terrain.geometry, o = terrain.userData.orig;
  geo.attributes.position.array.set(o.pos); geo.attributes.color.array.set(o.col);
  geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  WMASK.data.set(WMASK.orig); WMASK.tex.needsUpdate = true;
}
async function setSatellite(on) {
  SAT.on = on;
  if (on && !SAT.ok && !SAT.loading) {
    SAT.loading = true; let done = 0; const FT = MOVIL ? 8 : 12, NT = MOVIL ? 8 : 12, MF = MOVIL ? 6 : 12, total = NT * NT + 64 + MF * MF + 36 + 36 + FT * FT;
    const prog = () => { done++; if (done % 10 === 0 || done === total) toast(`Descargando foto satelital… ${Math.round(done / total * 100)} %`); };
    try {
      SAT.levels = [await loadLevel(16, NT, prog, 0, false, true), await loadLevel(14, 8, prog, 0, false, true), await loadLevel(13, MF, prog), await loadLevel(10, 6, prog), await loadLevel(8, 6, prog)];
      try { SAT.fine = await loadLevel(19, FT, prog, 60, true, false); matchFine(); } catch (e) { SAT.fine = null; }      // zoom 19: 0,27 m por píxel alrededor de las plataformas
      SAT.ok = true; toast('Foto satelital lista');
    } catch (e) { SAT.on = false; toast('No se pudo bajar la foto satelital (' + e.message + '). Sigue el terreno procedural.'); }
    SAT.loading = false;
  }
  applySat(); refreshUI(); vrMenuDirty = true;
}
function applySat() {
  const active = SAT.on && SAT.ok;
  updateSatUniforms();
  if (active) rebuildTerrainFromSat(); else restoreProceduralTerrain();
  if (scrubMesh) scrubMesh.visible = !active;
  for (const o of WMASK.slabs || []) o.visible = !active;          // con foto, el piso real ya se ve en la imagen
  if (WMASK.apron) WMASK.apron.material.opacity = active ? 0.28 : 1;
  $('satCredit').style.display = active ? '' : 'none';
  WMASK.uSat.value = active ? 1 : 0; if (WMASK.foam) WMASK.foam.visible = !active;
}
let satTimer = 0;
function satAdjusted() { updateSatUniforms(); clearTimeout(satTimer); satTimer = setTimeout(() => { if (SAT.on && SAT.ok) rebuildTerrainFromSat(); }, 350); }
$('tSatOff').onclick = () => setSatellite(false);
$('tSatOn').onclick = () => setSatellite(true);
slider('satE', 'satEV', v => { SAT.offE = v; satAdjusted(); }, v => v + ' m');
slider('satN', 'satNV', v => { SAT.offN = v; satAdjusted(); }, v => v + ' m');
slider('satR', 'satRV', v => { SAT.rot = v; satAdjusted(); }, v => fmt(v, 1) + '°');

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
    if (vrMenu.visible) { const hit = menuHit(c); if (hit) { hit.act(); vrMenuDirty = true; return; } }
    setView(viewIdx + (c.userData.hand === 'left' ? -1 : 1));
  });
  const grip = renderer.xr.getControllerGrip(i); grip.add(ctrlFactory.createControllerModel(grip)); rig.add(grip);
  controllers.push(c);
}
renderer.xr.addEventListener('sessionstart', () => { initAudio(); $('start').style.display = 'none'; setView(viewIdx); infoPanel.visible = true; telePanel.visible = false; vrDock = null; vrDockUntil = tWall + 1.5; vrPrev = { pip: pipOn, ob: obOn }; setPip(false); setOb(false); toggleVrMenu(false); });
renderer.xr.addEventListener('sessionend', () => { rig.rotation.y = 0; vrMenu.visible = false; if (vrPrev) { setPip(vrPrev.pip); setOb(vrPrev.ob); vrPrev = null; } setView(viewIdx); });
// --- menú VR completo: siempre visible, acompaña al usuario (se queda adelante-abajo y sigue el giro del cuerpo)
const MW = 1600, MH = 1130;
const menuCanvas = document.createElement('canvas'); menuCanvas.width = MW; menuCanvas.height = MH;
const menuTex = new THREE.CanvasTexture(menuCanvas); menuTex.colorSpace = THREE.SRGBColorSpace;
const MENU_W = 0.92;
const vrMenu = new THREE.Mesh(new THREE.PlaneGeometry(MENU_W, MENU_W * MH / MW), new THREE.MeshBasicMaterial({ map: menuTex, transparent: true, depthTest: false }));
vrMenu.renderOrder = 20; vrMenu.visible = false; rig.add(vrMenu);
let vrMenuDirty = true, menuButtons = [], menuHover = null, vrMenuAnchor = null, vrDock = null, vrDockUntil = 0, vrPrev = null;
const cyc = (arr, cur, d) => arr[(arr.indexOf(cur) + d + arr.length) % arr.length];
const nudge = (id, d) => { const el = $(id); el.value = +el.value + d * +(el.step || 1); el.dispatchEvent(new Event('input')); el.dispatchEvent(new Event('change')); };
function layoutMenu() {
  const btns = []; let yParam = 0;
  const col = (x0, w, y0, build) => {
    let y = y0;
    const sec = (t) => { btns.push({ title: t, x: x0, y }); y += 40; yParam = y; };
    const row = (items, cols, h = 54) => {
      const gap = 8, bw = (w - gap * (cols - 1)) / cols;
      items.forEach((it, i) => { const c = i % cols, r = Math.floor(i / cols); btns.push({ ...it, x: x0 + c * (bw + gap), y: y + r * (h + gap), w: it.span ? bw * it.span + gap * (it.span - 1) : bw, h }); });
      y += Math.ceil(items.length / cols) * (h + gap) + 6;
    };
    build(sec, row);
  };
  const L = 24, W1 = 760, R = 812, W2 = 764;
  col(L, W1, 88, (sec, row) => {
    sec('Misión');
    row([...MISSIONS.map(([k, l]) => ({ label: l, on: () => mission === k, act: () => setMission(k) })),
      { label: '⟲ Reiniciar', act: () => restart(false) }, { label: '⏭ Cerca encendido', act: () => restart(true) }, { label: paused ? '▶ Seguir' : '⏸ Pausa', on: () => paused, act: () => setPause(!paused) }], 3);
    sec('Punto de vista');
    row(VIEWS.map((v, i) => ({ label: v.name, on: () => viewIdx === i, act: () => setView(i), small: true })), 2, 50);
    sec('Tiempo');
    row(SPEEDS.map(sp => ({ label: '×' + String(sp).replace('.', ','), on: () => timeScale === sp, act: () => setSpeed(sp) })), 6, 50);
    sec('Seguir con la mirada (PC) / persecución');
    row(FOLLOWS.map(([k, l]) => ({ label: l, on: () => followMode === k, act: () => setFollow(k) })), 4, 50);
    sec('Ventanas');
    row([{ label: 'Persecución', on: () => pipOn, act: () => setPip(!pipOn) }, { label: 'Onboard', on: () => obOn, act: () => setOb(!obOn) }, { label: 'Mensajes', on: () => capsOn, act: () => $('tCaps').click() }, { label: 'Voz', on: () => ttsOn, act: () => setVoice(!ttsOn) }, { label: 'Radio', on: () => radioOn, act: () => setRadio(!radioOn) }], 5, 50);
    sec('Teleobjetivo (panel izquierdo)');
    row([0, 5, 10, 25, 50, 80].map(z => ({ label: z ? '×' + z : 'Apagado', on: () => z ? telePanel.visible && Math.abs(teleZoom - z) < 0.5 : !telePanel.visible, act: () => { if (!z) telePanel.visible = false; else { telePanel.visible = true; $('tele').value = sliderOf(z); $('tele').oninput(); } } })), 6, 50);
  });
  col(R, W2, 88, (sec, row) => {
    sec('Hora del día');
    row(Object.entries(TODS).map(([k, t]) => ({ label: t.name, on: () => todKey === k, act: () => setTOD(k), small: true })), 6, 50);
    sec('Escenario');
    row([{ label: 'Procedural', on: () => !(SAT.on && SAT.ok), act: () => setSatellite(false) }, { label: SAT.loading ? 'Descargando…' : 'Foto satelital', on: () => SAT.on && SAT.ok, act: () => setSatellite(true) },
      { label: `Viento ${windSpeed} m/s −`, act: () => nudge('wind', -1), small: true }, { label: 'Viento +', act: () => nudge('wind', 1) }], 4, 50);
    row([['0', 'Sin nubes'], ['1', 'Pocas nubes'], ['2', 'Muchas nubes']].map(([k, l]) => ({ label: l, on: () => CLOUDS.amount === +k, act: () => buildClouds(+k), small: true })), 3, 46);
    sec('Efectos');
    row([{ label: 'Polvo/humo', on: () => fxDust, act: () => $('tDust').click() }, { label: 'Venteo', on: () => fxVent, act: () => $('tVent').click() },
      { label: 'Patas nave', on: () => showLegs, act: () => $('tLegs').click() }, { label: 'Sombras', on: () => shadowsOn, act: () => $('tShadows').click() },
      { label: 'Personas', on: () => people.visible, act: () => $('tPeople').click() }, { label: 'Telemetría', on: () => infoPanel.visible, act: () => infoPanel.visible = !infoPanel.visible }], 3, 50);
    row([{ label: `Luz motores −  (${Math.round(engLightK * 100)} %)`, act: () => { $('engL').value = Math.max(0, +$('engL').value - 50); $('engL').oninput(); vrMenuDirty = true; }, small: true }, { label: 'Luz motores +', act: () => { $('engL').value = Math.min(400, +$('engL').value + 50); $('engL').oninput(); vrMenuDirty = true; } }], 2, 50);
    sec('Sonido');
    row([{ label: 'Sonido', on: () => audio.on, act: () => $('tSound').click() }, { label: 'Retardo físico', on: () => audio.delayOn, act: () => $('tDelay').click() },
      { label: `Vol −  (${$('vol').value} %)`, act: () => nudge('vol', -1), small: true }, { label: 'Vol +', act: () => nudge('vol', 1) }, { label: '💥 Estampido', act: () => $('bBoom').click() }, { label: `Voz −  (${Math.round(voiceVol * 100)} %)`, act: () => { $('vVoice').value = Math.max(0, +$('vVoice').value - 10); $('vVoice').oninput(); vrMenuDirty = true; }, small: true }, { label: 'Voz +', act: () => { $('vVoice').value = Math.min(100, +$('vVoice').value + 10); $('vVoice').oninput(); vrMenuDirty = true; } }], 4, 50);
    sec('Parámetros de las naves (reinicia)');
    const P = [['Masa nave', 'pShipM'], ['Encendido', 'pShipH'], ['Masa booster', 'pBoostM'], ['Alt. nave', 'hShip'], ['Alt. booster', 'hBooster'], ['Ambos', 'delay']];
    const items = [];
    for (const [lbl, id] of P) items.push({ label: '−', act: () => nudge(id, -1), tag: 'm' }, { label: `${lbl}: ${$(id + 'V').textContent}`, info: true, small: true }, { label: '+', act: () => nudge(id, 1), tag: 'p' });
    // 2 parámetros por fila: [−][texto][+]  [−][texto][+]
    const bw = 52, gap = 8, half = (W2 - gap) / 2, tw = half - 2 * bw - 2 * gap;
    P.forEach((_, i) => {
      const x0 = R + (i % 2) * (half + gap), yy = yParam + Math.floor(i / 2) * 54;
      btns.push({ ...items[i * 3], x: x0, y: yy, w: bw, h: 46 }, { ...items[i * 3 + 1], x: x0 + bw + gap, y: yy, w: tw, h: 46 }, { ...items[i * 3 + 2], x: x0 + bw + gap + tw + gap, y: yy, w: bw, h: 46 });
    });
  });
  btns.push({ label: '✕ Ocultar menú (X)', x: MW - 330, y: 22, w: 306, h: 48, act: () => toggleVrMenu(), small: true });
  btns.push({ label: '⌖ Reubicar paneles', x: MW - 330 - 290, y: 22, w: 274, h: 48, act: () => { vrDock = null; }, small: true });
  return btns;
}
function drawMenu() {
  menuButtons = layoutMenu();
  const g = menuCanvas.getContext('2d');
  g.clearRect(0, 0, MW, MH);
  g.fillStyle = 'rgba(12,15,20,.9)'; g.beginPath(); g.roundRect(0, 0, MW, MH, 30); g.fill();
  g.fillStyle = '#ff7a2f'; g.font = '600 42px system-ui'; g.fillText('Starship VR — menú', 26, 60);
  g.fillStyle = '#8a94a3'; g.font = '24px system-ui'; g.fillText('Apuntá y apretá el gatillo', 440, 58);
  for (const b of menuButtons) {
    if (b.title) { g.fillStyle = '#8a94a3'; g.font = '600 23px system-ui'; g.fillText(b.title.toUpperCase(), b.x + 2, b.y + 28); continue; }
    const on = b.on?.(), hov = menuHover === `${b.x},${b.y}`;
    g.fillStyle = b.info ? '#10141a' : on ? '#3a2414' : hov ? '#28313f' : '#181d25';
    g.strokeStyle = on ? '#ff7a2f' : hov ? '#8090a8' : '#2f3744'; g.lineWidth = 3;
    g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 11); g.fill(); g.stroke();
    g.fillStyle = '#e8ecf1'; g.font = (b.small ? '23px' : '26px') + ' system-ui'; g.textBaseline = 'middle';
    let txt = b.label; while (g.measureText(txt).width > b.w - 22 && txt.length > 4) txt = txt.slice(0, -2) + '…';
    g.fillText(txt, b.x + 12, b.y + b.h / 2 + 1); g.textBaseline = 'alphabetic';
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
  return menuButtons.find(b => !b.title && !b.info && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) || null;
}
function toggleVrMenu(force) {
  vrMenu.visible = force ?? !vrMenu.visible;
  vrMenuAnchor = null;                       // al abrirlo se vuelve a colocar frente al usuario y queda quieto
  for (const c of controllers) c.userData.ray.visible = vrMenu.visible;
  vrMenuDirty = true;
}
// paneles en VR: todo queda en un costado (a la izquierda), fijo respecto del cuerpo y NO acompaña la mirada. Al entrar solo se ve la telemetría;
// cámaras y teleobjetivo se activan desde el menú, y los mensajes aparecen unos segundos. "Reubicar" en el menú los vuelve a colocar donde se mira.
const _hq = new THREE.Euler(0, 0, 0, 'YXZ');
function placeVrPanels(dt) {
  _hq.setFromQuaternion(camera.quaternion, 'YXZ');
  const yaw = _hq.y, head = camera.position;
  if (tWall < vrDockUntil) vrDock = null;                          // el primer segundo todavía se está asentando el seguimiento de la cabeza
  if (!vrDock) vrDock = { a: yaw, x: head.x, y: head.y, z: head.z };
  const put = (mesh, yawOff, dist, dy, tilt) => {
    const a = vrDock.a + yawOff;
    mesh.position.set(vrDock.x - Math.sin(a) * dist, vrDock.y + dy, vrDock.z - Math.cos(a) * dist);
    mesh.rotation.set(0, 0, 0); mesh.rotation.order = 'YXZ'; mesh.rotation.y = a; mesh.rotation.x = tilt;
  };
  infoPanel.scale.setScalar(0.7); capPanel.scale.setScalar(0.7);
  put(infoPanel, 0.95, 1.2, -0.05, -0.1);
  put(capPanel, 0.95, 1.2, 0.17, -0.05);
  put(telePanel, 1.55, 1.2, 0.3, -0.05);
  put(pipPanel, 1.55, 1.2, -0.02, -0.05);
  put(obPanel, 1.55, 1.2, -0.32, -0.05);
  // el menú queda fijo respecto del cuerpo (no gira con la mirada): se coloca cerca, adelante y abajo, al abrirlo; si el usuario se aleja más de 1,6 m se vuelve a acercar
  if (vrMenu.visible) {
    if (vrMenuAnchor && Math.hypot(vrMenuAnchor.x - head.x, vrMenuAnchor.z - head.z) > 1.6) vrMenuAnchor = null;
    if (!vrMenuAnchor) { const a = yaw; vrMenuAnchor = { a, x: head.x - Math.sin(a) * 0.72, y: head.y - 0.5, z: head.z - Math.cos(a) * 0.72 }; }
    vrMenu.position.set(vrMenuAnchor.x, vrMenuAnchor.y, vrMenuAnchor.z);
    vrMenu.rotation.set(0, 0, 0); vrMenu.rotation.order = 'YXZ'; vrMenu.rotation.y = vrMenuAnchor.a; vrMenu.rotation.x = -0.7;
  }
}
// --- panel de telemetría en VR
const panelCanvas = document.getElementById('sx');   // la misma telemetría estilo SpaceX
const panelTex = new THREE.CanvasTexture(panelCanvas); panelTex.colorSpace = THREE.SRGBColorSpace;
const infoPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0 * 240 / 1600), new THREE.MeshBasicMaterial({ map: panelTex, transparent: true, depthTest: false }));
infoPanel.renderOrder = 10; infoPanel.visible = false; rig.add(infoPanel);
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
  placeVrPanels(dt);
  if (vrMenu.visible) {
    let hov = null;
    for (const c of controllers) { const b = menuHit(c); if (b) hov = `${b.x},${b.y}`; else c.userData.ray.scale.z = 3; }
    if (hov !== menuHover) { menuHover = hov; vrMenuDirty = true; }
    if (vrMenuDirty) drawMenu();
  }
}

// --- teleobjetivo en VR: una segunda cámara que sigue al vehículo con aumento y se ve en un panel
const teleRT = new THREE.WebGLRenderTarget(720, 540, { samples: 2 });
teleRT.texture.colorSpace = THREE.SRGBColorSpace;
const teleCam = new THREE.PerspectiveCamera(7, 720 / 540, 1, 420000);
const telePanel = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.36), new THREE.MeshBasicMaterial({ map: teleRT.texture, depthTest: false }));
telePanel.renderOrder = 12; telePanel.visible = false; rig.add(telePanel);
{ // marco y retícula
  const c = document.createElement('canvas'); c.width = 720; c.height = 540; const g = c.getContext('2d');
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6; g.strokeRect(3, 3, 714, 534);
  g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.5)'; for (const [x, y, dx, dy] of [[360, 250, 0, -30], [360, 290, 0, 30], [340, 270, -30, 0], [380, 270, 30, 0]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke(); }
  const ov = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.36), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  ov.renderOrder = 13; ov.position.z = 0.001; telePanel.add(ov);
  const lc = document.createElement('canvas'); lc.width = 512; lc.height = 64; telePanel.userData.label = lc;
  const lt = new THREE.CanvasTexture(lc); const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.06), new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthTest: false }));
  lab.renderOrder = 13; lab.position.y = -0.215; telePanel.add(lab); telePanel.userData.labelTex = lt;
}
let teleFrame = 0, teleLabel = '';
function renderTele() {
  if (!telePanel.visible || !renderer.xr.isPresenting) return;
  if ((teleFrame++ & 1) === 1) return;                       // a media frecuencia, para no cargar la Quest
  const fv = focusVeh();
  const tgt = fv === 'ship' ? new THREE.Vector3(S.x, S.y + 25, S.z) : new THREE.Vector3(booster.position.x, booster.position.y + 34, booster.position.z);
  renderer.xr.getCamera().getWorldPosition(camW);
  teleCam.position.copy(camW); teleCam.fov = BASE_FOV / teleZoom; teleCam.updateProjectionMatrix(); teleCam.lookAt(tgt);
  const lbl = `${fv === 'ship' ? 'STARSHIP' : 'SUPER HEAVY'}  ${fmtZ(teleZoom)}  ${fmt(camW.distanceTo(tgt) / 1000, 1)} km`;
  if (lbl !== teleLabel) { teleLabel = lbl; const g = telePanel.userData.label.getContext('2d'); g.clearRect(0, 0, 512, 64); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#fff'; g.font = '600 30px system-ui'; g.textAlign = 'center'; g.fillText(lbl, 256, 43); telePanel.userData.labelTex.needsUpdate = true; }
  const sc = pMat.uniforms.uScale.value;
  pMat.uniforms.uScale.value = 540 * 0.5 / Math.tan(teleCam.fov * DEG / 2);
  const xr = renderer.xr.enabled, rt0 = renderer.getRenderTarget(); renderer.xr.enabled = false;
  const vis = [vrMenu.visible, infoPanel.visible, telePanel.visible]; vrMenu.visible = infoPanel.visible = telePanel.visible = false;
  renderer.setRenderTarget(teleRT); renderer.render(scene, teleCam);
  [vrMenu.visible, infoPanel.visible, telePanel.visible] = vis;
  renderer.xr.enabled = xr; renderer.setRenderTarget(rt0); pMat.uniforms.uScale.value = sc;   // en VR el destino actual es el framebuffer del visor: hay que devolverlo, no poner null
}

// ================================================================ VENTANA DE PERSECUCIÓN (cámara fija al vehículo)
let pipOn = true, pipTarget = 'auto';
const pipCam = new THREE.PerspectiveCamera(38, 16 / 9, 0.5, 420000);
const pipEl = $('pip'), pipLab = $('pipL');
const pipRT = new THREE.WebGLRenderTarget(640, 360, { samples: 2 }); pipRT.texture.colorSpace = THREE.SRGBColorSpace;
const pipPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.27), new THREE.MeshBasicMaterial({ map: pipRT.texture, depthTest: false }));
pipPanel.renderOrder = 12; pipPanel.visible = false; rig.add(pipPanel);
const pipLc = document.createElement('canvas'); pipLc.width = 512; pipLc.height = 56; const pipLt = new THREE.CanvasTexture(pipLc);
{ const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.0525), new THREE.MeshBasicMaterial({ map: pipLt, transparent: true, depthTest: false })); lab.renderOrder = 13; lab.position.set(0, -0.162, 0.001); pipPanel.add(lab); }
let pipLabel = '', pipFrame = 0;
function pipVeh() {
  const both = hasShip() && shipStarted && B;
  if (pipTarget === 'ship' && hasShip() && shipStarted) return 'ship';
  if (pipTarget === 'booster' && B) return 'booster';
  return both ? focusVeh() : (B && !(hasShip() && shipStarted) ? 'booster' : 'ship');
}
function setPip(on) { pipOn = on; $('tPip').classList.toggle('on', on); vrMenuDirty = true; }
pipEl.onclick = (e) => { if (e.target.id === 'pipX') { setPip(false); return; } pipTarget = pipVeh() === 'ship' ? 'booster' : 'ship'; };
function placePipCam() {
  const k = pipVeh();
  // centro del vehículo y cámara fija detrás-arriba (no se retrasa: queda "atada" al objetivo)
  const c = k === 'ship' ? _pv.set(S.x, S.y + 25, S.z) : _pv.set(booster.position.x, booster.position.y + 34, booster.position.z);
  const dist = k === 'ship' ? 135 : 190;
  pipCam.position.set(c.x - 0.62 * dist, c.y + 0.16 * dist, c.z + 0.77 * dist);
  pipCam.position.y = Math.max(pipCam.position.y, groundAt(pipCam.position.x, pipCam.position.z) + 4);
  pipCam.lookAt(c);
  const sk = Math.min(audio.shake || 0, 2) * 0.003; pipCam.rotation.z += (Math.random() - 0.5) * sk;
  const st = k === 'ship' ? S : B, v = Math.hypot(st.vx, st.vy, st.vz), h = k === 'ship' ? S.y : booster.position.y - groundAt(booster.position.x, booster.position.z);
  return `${k === 'ship' ? 'STARSHIP' : 'SUPER HEAVY'} · ${fmt(v * 3.6)} km/h · ${h >= 1000 ? fmt(h / 1000, 1) + ' km' : fmt(h) + ' m'}`;
}
const _pv = new THREE.Vector3(), _skyP = new THREE.Vector3();
// ---- cámara onboard: montada al costado del vehículo, mirando hacia la cola a lo largo del casco (como en las transmisiones)
let obOn = true, obLabel = '', obFrame = 0;
const obCam = new THREE.PerspectiveCamera(72, 16 / 9, 0.3, 420000);
const obEl = $('obw'), obLab = $('obL');
const obRT = new THREE.WebGLRenderTarget(640, 360, { samples: 2 }); obRT.texture.colorSpace = THREE.SRGBColorSpace;
const obPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.27), new THREE.MeshBasicMaterial({ map: obRT.texture, depthTest: false }));
obPanel.renderOrder = 12; obPanel.visible = false; rig.add(obPanel);
const obLc = document.createElement('canvas'); obLc.width = 512; obLc.height = 56; const obLt = new THREE.CanvasTexture(obLc);
{ const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.0525), new THREE.MeshBasicMaterial({ map: obLt, transparent: true, depthTest: false })); lab.renderOrder = 13; lab.position.set(0, -0.162, 0.001); obPanel.add(lab); }
const OB_C = Math.cos(Math.PI * 0.75), OB_S = Math.sin(Math.PI * 0.75);   // del lado de acero, cerca del borde de las placas y con la punta del flap a la vista
const OB_MOUNT = { ship: { p: [5 * OB_C, SHIP_Y_OFF + 40, 5 * OB_S], t: [8.6 * OB_C, SHIP_Y_OFF - 6, 8.6 * OB_S], out: [OB_C, 0, OB_S] }, booster: { p: [0, 61, 4.95], t: [0, -8, 8.6], out: [0, 0, 1] } };
const _ob1 = new THREE.Vector3(), _ob2 = new THREE.Vector3(), _ob3 = new THREE.Vector3();
function setOb(on) { obOn = on; $('tObw').classList.toggle('on', on); vrMenuDirty = true; }
obEl.onclick = (e) => { if (e.target.id === 'obX') { setOb(false); return; } pipTarget = pipVeh() === 'ship' ? 'booster' : 'ship'; };
function placeObCam() {
  const k = pipVeh(), obj = k === 'ship' ? ship : booster, m = OB_MOUNT[k];
  obj.updateMatrixWorld();
  const ff = k === 'ship' ? flaps.find(f => f.fwd && f.sign > 0) : null;
  if (ff) {
    // nave: cámara montada sobre el alerón delantero (se mueve con él), mirando hacia popa a lo largo del casco, como la del vuelo 15
    obCam.position.copy(ff.piv.localToWorld(_ob1.set(-1.3, 1.0, ff.sign * 2.6)));
    var tgt = obj.localToWorld(_ob2.set(1.5, SHIP_Y_OFF + 2, ff.sign * 11));
    _ob3.set(-1, 0, 0.35).normalize().transformDirection(obj.matrixWorld); obCam.up.copy(_ob3);
  } else {
    obCam.position.copy(obj.localToWorld(_ob1.set(...m.p)));
    var tgt = obj.localToWorld(_ob2.set(...m.t));
    _ob3.set(...m.out).transformDirection(obj.matrixWorld); obCam.up.copy(_ob3);           // el casco queda abajo del cuadro
  }
  obCam.lookAt(tgt);
  const st = k === 'ship' ? S : B, eng = st ? (st.nEng || 0) : 0;
  const vib = (eng > 0 ? 0.004 + eng * 0.0008 : 0.0015) + Math.min(audio.shake || 0, 2) * 0.004;   // vibración: más con motores encendidos
  obCam.rotation.x += (Math.random() - 0.5) * vib; obCam.rotation.y += (Math.random() - 0.5) * vib; obCam.rotation.z += (Math.random() - 0.5) * vib;
  return `${k === 'ship' ? 'STARSHIP' : 'SUPER HEAVY'} · T+${fmt(simT, 0)} s`;
}
// las naves van en una capa propia (5): las ventanas pueden dibujar el paisaje con un plano cercano lejano
// (sin parpadeo por falta de precisión) y después el vehículo encima, con un plano cercano chico
const VEH_LAYER = 5;
trailPts.layers.enable(VEH_LAYER); particles.layers.enable(VEH_LAYER);   // estela y vapor también en la pasada precisa (cerca del vehículo)
let structTagged = false; const _siteC = new THREE.Vector3(0, 60, -130);
function tagVehicleLayers() {
  for (const o of [ship, booster]) o.traverse(c => { if (c.isLight) c.layers.enable(VEH_LAYER); else c.layers.set(VEH_LAYER); });
  scene.traverse(c => { if (c.isLight) c.layers.enable(VEH_LAYER); });
  // torre, brazos, mesa y pad: también en la pasada precisa, para que tapen bien al booster en la captura
  if (!structTagged && window.__ready) {
    structTagged = true;
    const _p = new THREE.Vector3(), sph = new THREE.Sphere();
    scene.traverse(c => {
      if (!c.isMesh || c.isPoints || c.isSprite || c === water || c === terrain) return;
      let inVeh = false; for (let q = c; q; q = q.parent) if (q === ship || q === booster) { inVeh = true; break; } if (inVeh) return;
      if (c.isInstancedMesh) { c.computeBoundingSphere(); sph.copy(c.boundingSphere).applyMatrix4(c.matrixWorld); }
      else { if (!c.geometry.boundingSphere) c.geometry.computeBoundingSphere(); sph.copy(c.geometry.boundingSphere).applyMatrix4(c.matrixWorld); }
      if (sph.radius < 250 && Math.hypot(sph.center.x, sph.center.z + 130) < 330) c.layers.enable(VEH_LAYER);
    });
  }
}
camera.layers.enable(VEH_LAYER); teleCam.layers.enable(VEH_LAYER); pipCam.layers.enable(VEH_LAYER);
teleCam.near = 30; teleCam.updateProjectionMatrix();
function camNear(cam, lo, hi) { const h = cam.position.y - Math.max(groundAt(cam.position.x, cam.position.z), -1.2); return clamp(h * 0.006, lo, hi); }
function renderPipTo(w, h, cam = pipCam) {
  const sc = pMat.uniforms.uScale.value; pMat.uniforms.uScale.value = h * 0.5 / Math.tan(cam.fov * DEG / 2);
  _skyP.copy(sky.position); sky.position.copy(cam.position);
  const tdV = towerLOD.detail && towerLOD.detail.visible; if (tdV) { towerLOD.detail.visible = false; towerLOD.basic.visible = true; }      // en las ventanas chicas alcanza la torre simple
  const su = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;     // reutiliza las sombras del cuadro principal
  if (cam === obCam) {
    // 1) paisaje sin el vehículo, plano cercano según la altura  2) vehículo encima con plano cercano de 0,3 m
    cam.near = camNear(cam, 0.5, 150); cam.far = 420000; cam.layers.set(0); cam.updateProjectionMatrix();
    renderer.render(scene, cam);
    const ac = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth();
    cam.near = 0.3; cam.far = 600; cam.layers.set(VEH_LAYER); cam.updateProjectionMatrix();
    renderer.render(scene, cam);
    renderer.autoClear = ac; cam.layers.set(0);
  } else {
    cam.near = camNear(cam, 0.5, 40); cam.updateProjectionMatrix();
    renderer.render(scene, cam);
  }
  renderer.shadowMap.autoUpdate = su;
  if (tdV) { towerLOD.detail.visible = true; towerLOD.basic.visible = false; }
  sky.position.copy(_skyP); pMat.uniforms.uScale.value = sc;
}
function renderPip() {
  const active0 = $('start').style.display === 'none' && (hasShip() && shipStarted || B), active = active0 && (pipOn || obOn);
  if (renderer.xr.isPresenting) {
    pipEl.style.display = 'none'; obEl.style.display = 'none'; pipPanel.visible = active && pipOn; obPanel.visible = active0 && obOn;
    const fr = pipFrame++ % 3;
    if (fr === 2 && obPanel.visible) {                       // onboard en otro cuadro, también a un tercio de la frecuencia
      const lb = placeObCam(); obCam.aspect = 16 / 9; obCam.updateProjectionMatrix();
      if (lb !== obLabel) { obLabel = lb; const g = obLc.getContext('2d'); g.clearRect(0, 0, 512, 56); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, 512, 56); g.fillStyle = '#fff'; g.font = '600 22px system-ui'; g.textAlign = 'center'; g.fillText('ONBOARD · ' + lb, 256, 36); obLt.needsUpdate = true; }
      const xr2 = renderer.xr.enabled, rt2 = renderer.getRenderTarget(); renderer.xr.enabled = false;
      const vis2 = [vrMenu.visible, infoPanel.visible, telePanel.visible, pipPanel.visible, capPanel.visible, obPanel.visible];
      vrMenu.visible = infoPanel.visible = telePanel.visible = pipPanel.visible = capPanel.visible = obPanel.visible = false;
      renderer.setRenderTarget(obRT); renderPipTo(640, 360, obCam);
      [vrMenu.visible, infoPanel.visible, telePanel.visible, pipPanel.visible, capPanel.visible, obPanel.visible] = vis2;
      renderer.xr.enabled = xr2; renderer.setRenderTarget(rt2); return;
    }
    if (!pipPanel.visible || fr !== 1) return;          // a un tercio de la frecuencia (Quest)
    const lbl = placePipCam(); pipCam.aspect = 16 / 9; pipCam.updateProjectionMatrix();
    if (lbl !== pipLabel) { pipLabel = lbl; const g = pipLc.getContext('2d'); g.clearRect(0, 0, 512, 56); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, 512, 56); g.fillStyle = '#fff'; g.font = '600 22px system-ui'; g.textAlign = 'center'; g.fillText('PERSECUCIÓN · ' + lbl, 256, 36); pipLt.needsUpdate = true; }
    const xr = renderer.xr.enabled, rt1 = renderer.getRenderTarget(); renderer.xr.enabled = false;
    const vis = [vrMenu.visible, infoPanel.visible, telePanel.visible, pipPanel.visible, capPanel.visible, obPanel.visible];
    vrMenu.visible = infoPanel.visible = telePanel.visible = pipPanel.visible = capPanel.visible = obPanel.visible = false;
    renderer.setRenderTarget(pipRT); renderPipTo(640, 360);
    [vrMenu.visible, infoPanel.visible, telePanel.visible, pipPanel.visible, capPanel.visible, obPanel.visible] = vis;
    renderer.xr.enabled = xr; renderer.setRenderTarget(rt1); return;
  }
  pipPanel.visible = false; obPanel.visible = false;
}
function renderPipDesktop() {
  const live = $('start').style.display === 'none' && (hasShip() && shipStarted || B);
  const showP = live && pipOn, showO = live && obOn, n = (showP ? 1 : 0) + (showO ? 1 : 0);
  const compact = document.body.classList.contains('compact');
  const W = compact ? Math.round(clamp(innerWidth * 0.2, 130, 190)) : innerWidth < 900 ? 220 : 340, H = Math.round(W * 9 / 16), GAP = compact ? 6 : 8;
  { const sxH0 = $('sx').style.display === 'none' ? 0 : $('sx').getBoundingClientRect().height;   // la telemetría detallada no tapa las ventanas
    const floor = sxH0 + 10 + n * (H + GAP) + 2;
    $('hud').style.maxHeight = Math.max(120, innerHeight - floor - 24) + 'px';
    const mb = $('missionBar'); mb.style.bottom = Math.round(sxH0 + 8) + 'px'; mb.style.display = renderer.xr.isPresenting ? 'none' : '';
    // íconos de misión: bloque aparte, justo debajo de los íconos de cámaras (sigue a las cámaras si se abre el menú)
    { const vr = $('views').getBoundingClientRect(); mb.style.bottom = 'auto'; mb.style.left = 'auto'; mb.style.transform = 'none';
      mb.style.top = Math.round(vr.bottom + (compact ? 6 : 10)) + 'px'; mb.style.right = Math.round(innerWidth - vr.right) + 'px'; }
    // mensajes arriba a la izquierda: debajo de la telemetría (o del botón VR) y por encima de las ventanas de cámara
    if (!compact) {
      const cp = $('caps'), vb = document.getElementById('VRButton');
      const top = Math.max($('hud').getBoundingClientRect().bottom, vb ? vb.getBoundingClientRect().bottom : 0) + 8;
      const pipTop = innerHeight - floor + 2;
      const room = n ? pipTop - 8 - top : innerHeight - sxH0 - 20 - top;
      if (room >= 110) { cp.style.left = '12px'; cp.style.top = Math.round(top) + 'px'; cp.style.maxHeight = room + 'px'; cp.style.width = W + 'px'; }
      else { cp.style.left = (12 + W + 12) + 'px'; cp.style.top = Math.round(pipTop) + 'px'; cp.style.maxHeight = Math.max(110, innerHeight - sxH0 - 20 - pipTop) + 'px'; cp.style.width = Math.min(W, 340) + 'px'; }   // pantalla baja: al costado de las ventanas
    } }
  const sxH = $('sx').getBoundingClientRect().height, PX = compact ? 6 : 12;
  // persecución arriba y onboard debajo (en celular, desde arriba hacia abajo)
  let slot = 0;
  const place = (el, cam, placeFn, labEl, key) => {
    const bottom = compact ? Math.round(innerHeight - 40 - H - slot * (H + GAP)) : Math.round(sxH + 10 + (n - 1 - slot) * (H + GAP));
    slot++;
    el.style.display = 'block'; el.style.width = W + 'px'; el.style.height = H + 'px'; el.style.bottom = bottom + 'px';
    const lbl = placeFn(); if (labEl.textContent !== lbl) labEl.textContent = lbl;
    cam.aspect = W / H; cam.updateProjectionMatrix();
    renderer.setScissorTest(true); renderer.setScissor(PX, bottom, W, H); renderer.setViewport(PX, bottom, W, H);
    renderPipTo(W, H, cam);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
  };
  if (showP) place(pipEl, pipCam, placePipCam, pipLab); else pipEl.style.display = 'none';
  if (showO) place(obEl, obCam, placeObCam, obLab); else obEl.style.display = 'none';
}
// mensajes de eventos en VR: cartel sobre la telemetría
const capCv = document.createElement('canvas'); capCv.width = 1600; capCv.height = 520;
const capTex = new THREE.CanvasTexture(capCv); capTex.colorSpace = THREE.SRGBColorSpace;
const capPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0 * 520 / 1600), new THREE.MeshBasicMaterial({ map: capTex, transparent: true, depthTest: false, opacity: 1 }));
capPanel.renderOrder = 11; capPanel.visible = false; rig.add(capPanel);
function drawVrCaps() {
  const g = capCv.getContext('2d'); g.clearRect(0, 0, 1600, 520);
  const list = capList.slice(-3); let y = 520;
  const wrap = (txt, maxW) => { const words = txt.split(' '), lines = []; let l = ''; for (const w of words) { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > maxW && l) { lines.push(l); l = w; } else l = t; } if (l) lines.push(l); return lines; };
  for (let i = list.length - 1; i >= 0; i--) {
    const c = list[i]; g.font = '30px system-ui'; const lines = wrap(c.text, 1480).slice(0, 2);
    const h = 58 + lines.length * 38 + 14; y -= h + 8; if (y < 0) break;
    g.fillStyle = 'rgba(8,10,14,.86)'; g.beginPath(); g.roundRect(0, y, 1600, h, 14); g.fill();
    g.fillStyle = c.kind === 'b' ? '#4fb3ff' : c.kind === 'snd' ? '#f2d14b' : c.kind === 'info' ? '#9aa4b2' : '#ff7a2f'; g.fillRect(0, y, 10, h);
    g.fillStyle = '#fff'; g.font = '600 32px system-ui'; g.fillText(c.title.toUpperCase(), 34, y + 44);
    g.fillStyle = '#dfe5ec'; g.font = '30px system-ui'; lines.forEach((ln, k) => g.fillText(ln, 34, y + 90 + k * 38));
  }
  capTex.needsUpdate = true;
}

// ================================================================ MOTORES VECTORIZABLES (gimbal)
// Nave: los 3 Raptor de nivel del mar giran sobre su cardán; los de vacío son fijos. Booster: los 13 centrales giran, los 20 exteriores son fijos.
const shipGim = [], boosterGim = []; let chkS = false, chkB = false;
// Raptor del booster: el modelo original traía toberas de 3 caras. Campana con doble pared y perfil parabólico, cámara, turbobombas, colector y cañerías.
const RAPTOR_GEO = (() => {
  const P = [], v = (x, y) => new THREE.Vector2(x, y), add = (g, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); P.push(g); };
  const prof = []; for (let i = 0; i <= 12; i++) { const t = i / 12; prof.push(v(0.13 + 0.52 * Math.pow(1 - t, 0.62), 1.32 * t)); }      // salida 1,3 m de diámetro → garganta
  const outer = [...prof.map(p => v(p.x + 0.025, p.y)), v(0.2, 1.42), v(0.23, 1.55), v(0.23, 1.86), v(0.28, 1.9), v(0.28, 2.0)];
  add(new THREE.LatheGeometry([...prof].reverse(), 32)); add(new THREE.LatheGeometry(outer, 32));
  add(new THREE.TorusGeometry(0.662, 0.022, 6, 32), 0, 0, 0, Math.PI / 2);
  for (const y of [0.35, 0.7, 1.0]) add(new THREE.TorusGeometry(0.13 + 0.52 * Math.pow(1 - y / 1.32, 0.62) + 0.03, 0.014, 5, 28), 0, y, 0, Math.PI / 2);
  add(new THREE.TorusGeometry(0.27, 0.06, 8, 24), 0, 1.45, 0, Math.PI / 2);                                             // colector de metano de refrigeración
  add(new THREE.CylinderGeometry(0.2, 0.24, 0.55, 18), 0.33, 2.25, 0.05); add(new THREE.CylinderGeometry(0.17, 0.2, 0.62, 18), -0.32, 2.2, -0.08);   // turbobombas
  add(new THREE.SphereGeometry(0.21, 14, 10), 0.33, 2.55, 0.05); add(new THREE.SphereGeometry(0.18, 14, 10), -0.32, 2.53, -0.08);
  add(new THREE.CylinderGeometry(0.24, 0.3, 0.7, 20), 0, 2.35, 0); add(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 12), 0, 2.85, 0);
  for (const [x, z, r, h, y] of [[0.42, 0.3, 0.05, 1.1, 2.0], [-0.42, 0.22, 0.045, 1.2, 2.05], [0.1, -0.4, 0.05, 1.3, 2.1], [-0.12, 0.42, 0.035, 1.2, 2.0], [0.5, -0.12, 0.035, 0.9, 2.1]]) add(new THREE.CylinderGeometry(r, r, h, 8), x, y, z, 0.05, 0.06);
  return mergeGeometries(P);
})();
function setupEngines(root, kind) {
  geoFix(root);
  root.traverse(o => {
    if (!o.isMesh) return;
    if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    const n = o.name || o.parent?.name || '';
    const mesh = new THREE.Mesh(o.geometry, shipMats.engine); mesh.castShadow = true;
    let m = n.match(/^(ship|booster)_engine_(\d+)$/);
    if (kind === 'booster') mesh.geometry = RAPTOR_GEO;
    if (!m && kind === 'booster') {        // los 20 exteriores, fijos, a 4,2 m del eje
      const im = new THREE.InstancedMesh(RAPTOR_GEO, shipMats.engine, 20), mt = new THREE.Matrix4(); im.castShadow = true;
      for (let i = 0; i < 20; i++) { const a = (10 + i * 18) * DEG; im.setMatrixAt(i, mt.makeRotationY(-a).setPosition(Math.cos(a) * 4.2, 0.05, Math.sin(a) * 4.2)); }
      im.frustumCulled = false; boosterModel.add(im); return;
    }
    if (!m) { (kind === 'ship' ? shipModel : boosterModel).add(mesh); return; }
    const k = +m[2];
    const [x, z] = kind === 'ship' ? NOZZLES[k] : (k < 3 ? B_CENTER[k] : B_MID[k - 3]);
    const pivY = kind === 'ship' ? 3.9 : 2.8, exitY = kind === 'ship' ? 1.07 : 0.05;
    const piv = new THREE.Group(); piv.position.set(x, pivY, z); piv.rotation.order = 'XZY';
    if (kind === 'booster') { mesh.position.set(0, exitY - pivY, 0); mesh.rotation.y = k * 2.1; } else mesh.position.set(-x, -pivY, -z); piv.add(mesh);
    (kind === 'ship' ? shipModel : boosterModel).add(piv);
    const pl = (kind === 'ship' ? shipPlumes : boosterPlumes)[k];
    pl.g.parent?.remove(pl.g); pl.g.position.set(0, exitY - pivY, 0); piv.add(pl.g);      // el chorro sigue al motor
    (kind === 'ship' ? shipGim : boosterGim)[k] = { piv, p: 0, s: 0, seed: k * 1.7 + (kind === 'ship' ? 0 : 9) };
  });
}
const gnoise = (t, sd) => Math.sin(t * 1.9 + sd) * 0.6 + Math.sin(t * 3.7 + sd * 2.3) * 0.3 + Math.sin(t * 7.1 + sd * 0.7) * 0.1;
function setGimbals(list, tp, ts, dt, t, jitter) {
  for (const g of list) {
    if (!g) continue;
    const wp = tp + jitter * gnoise(t, g.seed), ws = ts + jitter * gnoise(t * 1.13, g.seed + 4);
    const r = Math.min(1, dt * 7);                                   // actuadores con respuesta rápida pero no instantánea
    g.p += (clamp(wp, -15, 15) - g.p) * r; g.s += (clamp(ws, -15, 15) - g.s) * r;
    g.piv.rotation.z = g.p * DEG; g.piv.rotation.x = g.s * DEG;
  }
}
function updateGimbals(dt) {
  if (dt <= 0) return;
  const t = simT;
  // nave
  let tp = 0, ts = 0, jit = 0;
  if (S.phase === 0 && shipStarted) {
    const t2 = (S.y - SIM_CFG.hIgn) / Math.max(-S.vy, 1);
    if (t2 < 5) { jit = 3.5 * sstep(5, 3.5, t2); tp = 2.5 * Math.sin(t * 2.4) * sstep(5, 2, t2); if (!chkS) { chkS = true; explain('s_check', 's'); } }   // chequeo de cardanes antes del encendido
  } else if (S.phase === 1) {
    // los cardanes se inclinan apenas encienden los motores (antes de que la nave empiece a rotar) y después siguen el par
    // necesario: empujan la cola para iniciar el giro y la frenan al final
    const ft = S.flipT, lead = 12 * sstep(0, 0.8, ft) * (1 - sstep(0.8, 2.0, ft));
    // signo verificado con el par real (r × F respecto del CG): para levantar la nariz (pitch bajando) la tobera se inclina hacia -x local
    tp = clamp(-lead + (S.pAcc || 0) * 0.5, -14, 14);
    ts = 1.2 * Math.sin(ft * 2.6); jit = 1.0;
  } else if (S.phase === 2) { tp = clamp((S.pErr || 0) * 1.4, -9, 9); ts = clamp(-(S.sErr || 0) * 1.4, -9, 9); jit = 1.3; }
  setGimbals(shipGim, tp, ts, dt, t, jit);
  // booster
  tp = 0; ts = 0; jit = 0;
  if (B && B.phase === 0) {
    const t2 = (B.y - B.ty - 1900) / Math.max(-B.vy, 1);
    if (t2 < 5) { jit = 3 * sstep(5, 3, t2); if (!chkB) { chkB = true; explain('b_check', 'b'); } }
  } else if (B && B.phase < 3) { tp = clamp((B.pErr || 0) * 1.3, -10, 10); ts = clamp(-(B.sErr || 0) * 1.3, -10, 10); jit = 1.5; }
  setGimbals(boosterGim, tp, ts, dt, t, jit);
}

// ================================================================ CARGA DE MODELOS
const loadMsg = $('loadmsg');
function b64ToBuf(b64) { const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
let loaded = 0;
const loader = new GLTFLoader();
// reticulado real de la torre (modelo del usuario): 1 módulo de 5,6 m repetido 23 veces + el remate; AO bakeada en los vértices
const TOWER_Y0 = 61.4551, TOWER_P = 5.60433, TOWER_N = 23;
function setupTowerDetail(sc) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x6f7479, metalness: 0.5, roughness: 0.52, vertexColors: true, flatShading: true });
  const grp = new THREE.Group(); grp.name = 'towerDetail';
  sc.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry; if (!g.attributes.normal) g.computeVertexNormals();   // el GLB va sin normales (sombreado plano); estas sirven para el desplazamiento de la sombra
    if (/tower_mod/.test(o.name)) {
      const im = new THREE.InstancedMesh(g, mat, TOWER_N), m4 = new THREE.Matrix4();
      for (let k = 0; k < TOWER_N; k++) { m4.makeTranslation(0, TOWER_Y0 + (k - 9) * TOWER_P, 0); im.setMatrixAt(k, m4); }
      im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); grp.add(im);
    } else if (/tower_cap/.test(o.name)) {
      const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; grp.add(m);
    }
  });
  site.add(grp); towerLOD.detail = grp; applyTorre();
}
const onLoaded = () => { if (++loaded === 5) { loadMsg.textContent = 'Modelos listos. Elegí una misión.'; window.__ready = true; } };
loader.parse(b64ToBuf(window.STARBASE_GLB_B64), '', g => { setupStarbaseGLTF(g.scene); onLoaded(); }, err => loadMsg.textContent = 'Error: ' + err);
loader.parse(b64ToBuf(window.TOWER_GLB_B64), '', g => { setupTowerDetail(g.scene); onLoaded(); }, err => loadMsg.textContent = 'Error: ' + err);
loader.parse(b64ToBuf(window.BOOSTER_GLB_B64), '', g => { setupBoosterGLTF(g.scene); onLoaded(); }, err => loadMsg.textContent = 'Error: ' + err);
loader.parse(b64ToBuf(window.SHIP_ENG_B64), '', g => { setupEngines(g.scene, 'ship'); onLoaded(); }, err => loadMsg.textContent = 'Error: ' + err);
loader.parse(b64ToBuf(window.BOOSTER_ENG_B64), '', g => { setupEngines(g.scene, 'booster'); onLoaded(); }, err => loadMsg.textContent = 'Error: ' + err);

// ================================================================ SIMULACIÓN
function logEvents(st, map, already) {
  while (st.events.length > already.n) { const [k, t] = st.events[already.n++]; if (map[k]) { eventsLog.push([simT - (st.t - t), map[k]]); explain(k, map === BOOST_EV ? 'b' : 's', simT - (st.t - t)); } }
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
          if (chop.car.position.y <= CHOP_REST + 1e-3) { boosterSub = 2; eventsLog.push([simT, 'Booster: apoyado en la mesa OLM']); explain('b_olm', 'b'); }
        }
      }
    }
    if (hasShip()) {
      const start = mission === 'both' ? shipDelay : 0;
      if (simT >= start || shipStarted) {
        if (!shipStarted) { shipStarted = true; ship.visible = true; if (mission === 'both' && simT > 1) eventsLog.push([simT, 'Nave: inicia el descenso']); explain('s_start', 's'); }
        SIM.step(S, h);
      }
    }
    updateHullWear(h);                            // hollín del casco: integra motor·s de nave y booster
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
  const autoCam = camMode === 'auto' && camPost() && !renderer.xr.isPresenting, autoTor = torreMode === 'auto' && towerLOD.detail && towerLOD.detail.visible;
  if ((autoCam || autoTor) && window.__ready && $('start').style.display === 'none') {   // si no llega a ~40 cuadros/s con el detalle alto, baja sola a la torre básica
    perfT += dtw; perfEMA += (dtw - perfEMA) * 0.05;
    if (perfT > 8) { perfBad = perfEMA > 1 / 38 ? perfBad + dtw : Math.max(0, perfBad - dtw * 2); if (perfBad > 4) { perfBad = 0; if (autoCam) camDown = true; else { torreDown = true; applyTorre(); applySuelo(); } } }   // primero se apagan los efectos de cámara; si no alcanza, baja la torre y el suelo
  }
  const dt = paused ? 0 : dtw * timeScale;
  if (dt > 0 && window.__ready && $('start').style.display === 'none') stepSim(dt);

  // ---------------- nave
  ship.position.set(S.x, S.y, S.z); attitude(ship, S.pitch, S.side);
  flapTime += dt;
  for (const f of flaps) {
    let a;
    if (S.phase === 0) {
      // correcciones suaves y espaciadas: poca amplitud y movimiento lento (antes oscilaban rápido)
      const tgtA = (f.fwd ? 12 : 4) + (Math.sin(flapTime * (f.fwd ? 0.42 : 0.53) + (f.sign > 0 ? 0 : 1.3)) * 2 + Math.sin(flapTime * 0.17 + (f.fwd ? 0.7 : 2.1)) * 1.5) * sstep(0.2, 0.8, Math.sin(flapTime * 0.11 + f.sign) * 0.5 + 0.5) + (f.fwd ? -S.flap : S.flap) * 2.5;
      f.sm = f.sm === undefined ? tgtA : f.sm + (tgtA - f.sm) * Math.min(1, dt * 0.8); a = f.sm;
    }
    else if (S.phase === 1) a = lerp(f.sm ?? (f.fwd ? 12 : 4), 60, sstep(1.3, 4.6, S.flipT));
    else a = 60;
    f.piv.rotation.y = -f.sign * a * DEG;
  }
  const wantLegs = (S.phase === 2 && S.y < 220) || S.phase === 3 ? 1 : 0;
  legExt = clamp(legExt + (wantLegs - legExt) * Math.min(1, dt * 1.6), 0, 1); setLegs(legExt);
  let thrS = 0;
  const fk = window.__fireK;      // solo para pruebas: fuerza todos los motores a ese empuje
  shipPlumes.forEach((p, i) => thrS += updatePlume(p, ship.visible && (fk != null || i < S.nEng) ? (fk ?? S.thr) : 0, dt, tWall));
  shipLight.intensity = (thrS * 55000 * (0.85 + Math.random() * 0.3) + fireLightS * 2 + ignFlashS * 150000) * engLightK;
  // el brillo del chorro se concentra en su primer tercio: el destello va ahí (no pegado a la tobera) para coincidir con lo que se ve del fuego
  shipHalo.position.y = NOZZLE_Y - Math.max(2, 0.3 * (16 + 60 * Math.max(...shipPlumes.map(q => q.on))));
  updateHalo(shipHalo, clamp(thrS / 2.5, 0, 1) * (ship.visible ? 1 : 0), 18);
  setSmokeLight(pMat.uniforms.uEng0, ship, shipHalo.position.y, clamp(thrS / 2.5, 0, 1));
  {
    const nozH = S.y + NOZZLE_Y * Math.cos(S.pitch * DEG), reach = 18 + 60 * thrS / Math.max(S.nEng, 1);
    const imp = thrS > 0.05 ? clamp(1 - (nozH - 4) / (reach + 25), 0, 1) : 0;
    shipSplash.position.set(S.x, groundAt(S.x, S.z) + 0.25, S.z); shipSplash.scale.setScalar(8 + 40 * imp); shipSplash.material.uniforms.uA.value = imp * thrS / 3 * 2.4;
    if (dt > 0 && imp > 0) {
      scorch = Math.min(1, scorch + dt * imp * thrS * 0.08 * (Math.hypot(S.x, S.z) < 25 ? 1 : 0));
      if (fxDust) emitGround(S.x, S.z, groundAt(S.x, S.z) + 0.8, imp, Math.floor(imp * thrS * 160 * dt * 3 + Math.random()), false);
    }
  }
  scorchMat.opacity = scorch * 0.85;
  if (S.phase === 3 && dt > 0 && fxVent && ship.visible) {
    ventS += dt; let n = Math.floor(Math.max(0, 1 - ventS / 90) * 40 * dt + Math.random());
    while (n-- > 0) {
      // el venteo sale por la zona de los motores (faldón), hacia los costados
      const y = S.y + SHIP_Y_OFF + 0.5 + Math.random() * 2.5, a = Math.random() * 6.283, r = 2.5 + Math.random() * 1.8;
      spawn(S.x + Math.cos(a) * r, y, S.z + Math.sin(a) * r, Math.cos(a) * (5 + Math.random() * 5), -0.5 + Math.random() * 1.5, Math.sin(a) * (5 + Math.random() * 5), 3 + Math.random() * 3, 0.9, 6 + Math.random() * 4, 0.95, 0.96, 0.98, 1);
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
    // estampido sónico: se produce cuando el vehículo pasa de supersónico a subsónico, y llega con el retardo real
    if (B.phase < 3) { const m = machOf(Math.hypot(B.vx, B.vy, B.vz), B.y); if (!boomDone && prevMachB >= 1 && m < 1) { boomDone = true; playBoom(booster.position.clone(), 'Booster', booster.position.y); triggerShock(shockB, booster.position.y); } prevMachB = m; }
  }
  // 13 = centrales + anillo intermedio; 5 = 3 centrales + 2 opuestos del anillo; 3 = centrales
  const bOn = !B || !B.nEng ? null : B.nEng === 13 ? null : B.nEng === 5 ? B_SET5 : B_SET3;
  boosterPlumes.forEach((p, i) => thrB += updatePlume(p, B && B.nEng && (bOn ? bOn.has(i) : true) ? B.thr : 0, dt, tWall, 1.25));
  boosterLight.intensity = (thrB * 30000 * (0.85 + Math.random() * 0.3) + fireLightB * 2 + ignFlashB * 300000) * engLightK;
  boosterHalo.position.y = -Math.max(2, 0.3 * 1.25 * (16 + 60 * Math.max(...boosterPlumes.map(q => q.on))));
  updateHalo(boosterHalo, clamp(thrB / 5, 0, 1) * (booster.visible ? 1 : 0), 29);
  setSmokeLight(pMat.uniforms.uEng1, booster, boosterHalo.position.y, clamp(thrB / 5, 0, 1));
  {
    const bx = booster.position.x, bz = booster.position.z, nozH = booster.position.y;
    const reach = 120 * Math.min(1, thrB / 3);
    const imp = thrB > 0.05 ? clamp(1 - (nozH - 5) / (reach + 30), 0, 1) : 0;
    const gy = groundAt(bx, bz);
    boosterSplash.position.set(bx, gy + 0.3, bz); boosterSplash.scale.setScalar(14 + 46 * imp); boosterSplash.material.uniforms.uA.value = imp * Math.min(1, thrB / 3) * 2.4;
    if (dt > 0 && imp > 0 && fxDust) {
      const nearOLM = Math.hypot(bx - SITE.x, bz - SITE.z) < 25;
      emitGround(bx, bz, gy + 0.8, imp, Math.floor(imp * Math.min(thrB, 6) * 120 * dt * 3 + Math.random()), nearOLM);  // diluvio: vapor blanco
      if (nearOLM) for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28; spawn(SITE.x + Math.cos(a) * 9, 22, SITE.z + Math.sin(a) * 9, Math.cos(a) * 12, 4 + Math.random() * 4, Math.sin(a) * 12, 4, 4, 18, 0.95, 0.95, 0.97, 1); }
    }
  }
  updateGimbals(dt);
  // ---------------- explosión de encendido (cuando los motores pasan de apagados a encendidos)
  if (dt > 0) {
    if (ship.visible && S.nEng > 0 && prevEngS === 0) { playIgnition(audio.ship || {}, new THREE.Vector3(S.x, S.y + 2, S.z), 1.2, 'Encendido de los Raptor de la nave'); ignitionFlash(ship, NOZZLE_Y, 2.5, 90); ignFlashS = 1; }
    if (B && B.nEng > 0 && prevEngB === 0) { playIgnition(audio.booster || {}, booster.position.clone(), 1.8, 'Encendido de los 13 motores del booster'); ignitionFlash(booster, 0, 4.2, 180); ignFlashB = 1; }
    prevEngS = ship.visible ? S.nEng : 0; prevEngB = B ? B.nEng : 0;
    ignFlashS = Math.max(0, ignFlashS - dt * 2.5); ignFlashB = Math.max(0, ignFlashB - dt * 2.5);
  }
  // ---------------- llamaradas por los costados y humo de los chorros
  if (dt > 0) {
    const shipBurn = ship.visible && S.nEng > 0, shipAfter = S.phase === 3 && ventS < 12;
    fireLightS = updateFlares(flS, ship, shipBurn ? 1 : shipAfter ? Math.max(0, 1 - ventS / 12) * 0.6 : 0, 4.7, SHIP_Y_OFF + 2.5, [S.vx, S.vy, S.vz], dt);
    const bBurn = B && B.nEng > 0, bAfter = B && B.phase >= 3 && B.catchT < 10;
    fireLightB = updateFlares(flB, booster, bBurn ? 1.3 : bAfter ? Math.max(0, 1 - B.catchT / 10) * 0.7 : 0, 4.95, 2.5, B && B.phase < 3 ? [B.vx, B.vy, B.vz] : [0, 0, 0], dt);
    if (fxDust) {
      plumeSmoke(ship, shipPlumes, thrS, NOZZLE_Y, dt);
      plumeSmoke(booster, boosterPlumes, thrB, 0.05, dt);
    }
    updateFire(dt);
    updateVapor(vapS, ship, S.nEng === 0 && S.phase < 3 && shipStarted, [S.vx, S.vy, S.vz], tipPointsShip, 52, dt);
    if (B && B.phase < 3) updateVapor(vapB, booster, B.nEng === 0, [B.vx, B.vy, B.vz], tipPointsBooster, 68, dt);
    // estela larga y brillo del booster a alta velocidad
    { const mB = B && B.phase < 3 && booster.visible ? machOf(Math.hypot(B.vx, B.vy, B.vz), B.y) : 0;
      if (mB > 0 && B.nEng === 0) emitBoosterTrail([B.vx, B.vy, B.vz], mB, dt);
      heatGlow.material.opacity = B && B.nEng === 0 && B.phase < 3 ? 0.9 * sstep(1.7, 2.8, mB) * (0.85 + 0.15 * Math.random()) : 0; }
  }
  updateShock(shockS, dt); updateShock(shockB, dt);
  if (dt > 0) { updateParticles(dt); updateTrail(dt); }

  // ---------------- cámara
  const v = VIEWS[viewIdx];
  if (v.chase) rig.position.lerp(chaseTarget(v.chase), Math.min(1, dtw * 6));
  if (v.chop) rig.position.copy(chopTipWorld());
  const fv = focusVeh();
  if (!renderer.xr.isPresenting) {
    if (followMode !== 'off' && !drag && tWall > manualLookUntil) {
      camera.getWorldPosition(camW);
      // centro real del vehículo (sigue su actitud: acostado o vertical) y anticipo según su velocidad para que no quede atrasado
      const st = fv === 'ship' ? S : B, kGain = clamp(4 * Math.sqrt(zoom), 4, 30);
      const tp = vehCenter(fv);
      // anticipo exacto del filtro cuadro a cuadro (a = fracción que corrige por cuadro): atraso = dt·(1−a)/a
      const a0 = Math.min(1, dtw * kGain), lead = a0 >= 1 ? 0 : dtw * (1 - a0) / a0;
      if (st && !(paused || timeScale === 0)) tp.add(_vc2.set(st.vx || 0, st.vy || 0, st.vz || 0).multiplyScalar(lead * timeScale));
      const tx = tp.x - camW.x, ty = tp.y - camW.y, tz = tp.z - camW.z;
      const yaw = Math.atan2(-tx, -tz), pit = Math.atan2(ty, Math.hypot(tx, tz));
      let dy = yaw - lookYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const a = a0;
      lookYaw += dy * a; lookPitch += (pit - lookPitch) * a;
    }
    const sk = Math.min(audio.shake, 2) * 0.006 / Math.sqrt(zoom);
    camera.rotation.set(lookPitch + (Math.random() - 0.5) * sk, lookYaw + (Math.random() - 0.5) * sk, (Math.random() - 0.5) * sk * 0.5);
    const sp = (keys['shift'] ? 15 : 3) * dtw;
    const f = (keys['w'] ? 1 : 0) - (keys['s'] ? 1 : 0), r = (keys['d'] ? 1 : 0) - (keys['a'] ? 1 : 0), u = (keys['e'] ? 1 : 0) - (keys['q'] ? 1 : 0);
    if ((f || r || u) && !v.chase && !v.chop) {
      rig.position.x += (-Math.sin(lookYaw) * f + Math.cos(lookYaw) * r) * sp;
      rig.position.z += (-Math.cos(lookYaw) * f - Math.sin(lookYaw) * r) * sp;
      rig.position.y += u * sp;
      if (v.ground && !u) rig.position.y = groundAt(rig.position.x, rig.position.z);
    }
  } else pollGamepads(dtw);
  updateAutoZoom(dtw);
  OCEAN.uT.value = simOceanT = (simOceanT + dtw) % 7200; water.position.x = camW.x; water.position.z = camW.z; updateGrass();
  // plano cercano según la altura de la cámara: más precisión de profundidad cuando se mira desde lo alto
  {
    camera.getWorldPosition(camW);
    const hag = camW.y - Math.max(groundAt(camW.x, camW.z), -1.2); mainHag = hag;
    const nearWant = clamp(hag * 0.006, 0.25, 60);
    sky.position.copy(camW);                       // el cielo acompaña a la cámara (nunca se sale de la cúpula)
    if (Math.abs(nearWant - camera.near) / camera.near > 0.15) { camera.near = nearWant; camera.updateProjectionMatrix(); }
    // en VR no hay dos pasadas de profundidad: cerca del suelo se acorta el plano lejano (la niebla ya borra todo más allá de ~100 km) para que el z-buffer no tiemble
    { const farWant = renderer.xr.isPresenting && hag < 2500 ? 100000 : 420000; if (camera.far !== farWant) { camera.far = farWant; camera.updateProjectionMatrix(); } }
    scene.fog.density = 0.000042 / (1 + Math.max(0, hag) / 3500);   // más alto, menos aire encima: se ve más lejos
    // dentro de una nube: se pierde la visibilidad y todo se vuelve gris-blanco (la densidad se suaviza para que entrar y salir no sea un golpe)
    const cdCam = CLOUDS.mesh ? cloudDensityAt(camW) : 0;
    CLOUDS.inside += (cdCam - CLOUDS.inside) * Math.min(1, dtw * 2.2);
    const ci = CLOUDS.inside < 0.01 ? 0 : sstep(0.04, 0.7, CLOUDS.inside);
    if (ci > 0 || CLOUDS.wasIn) {
      scene.fog.density += ci * 0.011;
      scene.fog.color.copy(CLOUDS.fogBase).lerp(CLOUDS.veilCol, ci);
      cloudVeil.material.uniforms.uCol.value.copy(CLOUDS.veilCol); cloudVeil.userData.op = ci * 0.82; cloudVeil.visible = ci > 0;
    }
    CLOUDS.wasIn = ci > 0;
  }

  // ---------------- sonido
  camera.getWorldPosition(camW);
  const dShip = camW.distanceTo(new THREE.Vector3(S.x, S.y + 2, S.z));
  const dBoost = camW.distanceTo(booster.position);
  const shipSrc = new THREE.Vector3(S.x, S.y + 2, S.z);
  updateVoice(audio.ship, thrS, dShip, shipSrc, 1.5);
  updateVoice(audio.booster, thrB, dBoost, booster.position, 2.3);
  // estampido de la reentrada de la nave (se genera arriba y llega con retardo)
  if (shipStarted && hasShip() && S.phase < 3) { const m = machOf(Math.hypot(S.vx, S.vy, S.vz), S.y); if (!shipBoomDone && prevMachS >= 1 && m < 1) { shipBoomDone = true; playBoom(shipSrc, 'Nave', S.y); triggerShock(shockS, S.y); } prevMachS = m; }
  // sacudón de cámara y vibración de los controles
  let shake = Math.max(0, (audio.ship?.level ?? 0) + (audio.booster?.level ?? 0) - 0.6) * 0.5;
  for (let i = pendingBooms.length - 1; i >= 0; i--) {
    const b = pendingBooms[i], dtb = tWall - b.at;
    if (dtb >= 0) { shake += b.amp * (2.5 * Math.exp(-dtb * 4) + 0.35 * Math.exp(-dtb * 0.7)); if (dtb > 6) pendingBooms.splice(i, 1); }
  }
  audio.shake = shake;
  if (renderer.xr.isPresenting && shake > 0.05) {
    for (const src of renderer.xr.getSession()?.inputSources ?? []) src.gamepad?.hapticActuators?.[0]?.pulse?.(Math.min(1, shake * 0.5), 60);
  }
  if (audio.wg) audio.wg.gain.value = 0.02 + windSpeed * 0.008;

  // ---------------- HUD
  pMat.uniforms.uScale.value = (renderer.xr.isPresenting ? 1600 : innerHeight) * 0.5 / Math.tan(camera.fov * DEG / 2);
  histT += dt;
  if (histT > 0.25) { histT = 0; if (hasShip() && shipStarted) histS.push([simT, S.y, S.x, S.z]); if (B) histB.push([simT, Math.max(booster.position.y, 0), booster.position.x, booster.position.z]); if (histS.length > 2000) histS.shift(); if (histB.length > 2000) histB.shift(); }
  hudT += dtw;
  if (hudT > 0.12) {
    hudT = 0;
    const blocks = [], vr = [];
    const tag = (paused ? ' · pausa' : '') + (timeScale !== 1 ? ` · ×${String(timeScale).replace('.', ',')}` : '');
    const mach = (v, h) => v / Math.sqrt(1.4 * 287 * Math.max(288.15 - 0.0065 * Math.max(h, 0), 216.65));
    if (hasShip()) {
      const vh = Math.hypot(S.vx, S.vz), vt = Math.hypot(S.vx, S.vy, S.vz), m = S.m;
      const waiting = !shipStarted ? `En espera (sale en ${fmt(Math.max(shipDelay - simT, 0))} s)` : SHIP_PH[S.phase];
      const fAvg = (fw) => { const f = flaps.filter(x => x.fwd === fw); return f.length ? f.reduce((a, x) => a + Math.abs(x.piv.rotation.y), 0) / f.length / DEG : 0; };
      const rows = !shipStarted ? [] : [
        ['Altitud', fmt(Math.max(S.y - 0.15, 0)) + ' m'],
        ['Vel. vert. / horiz.', fmt(S.vy, 1) + ' / ' + fmt(vh, 1) + ' m/s'],
        ['Mach · presión dinámica', `${fmt(mach(vt, S.y), 2)} · ${fmt((S.q || 0) / 1000, 1)} kPa`],
        ['Actitud · flaps del./tras.', `${fmt(S.pitch, 0)}° · ${fmt(fAvg(true), 0)}° / ${fmt(fAvg(false), 0)}°`],
        ['Raptor nivel del mar', S.nEng ? `${S.nEng} de 3 × ${fmt(S.thr * 100)} %` : 'apagados'],
        ['Empuje · T/W', S.nEng ? `${fmt((S.T || 0) / 1e6, 2)} MN · ${fmt((S.T || 0) / (m * 9.81), 2)}` : '—'],
        ['Carga g (actual / máx.)', `${fmt(S.gLoad || 0, 2)} / ${fmt(S.maxG || 0, 2)} g`],
        ['Masa · propelente usado', `${fmt(m / 1000)} t · ${fmt((S.prop || 0) / 1000, 2)} t`],
        ['Distancia al pad (horiz.)', fmt(Math.hypot(S.x, S.z), 1) + ' m'],
        ['Tiempo estimado al toque', S.phase < 3 && S.vy < -0.5 ? fmt(S.y / -S.vy, 1) + ' s' : '—'],
        ['Distancia · sonido', `${fmt(dShip)} m · ${fmt(dShip / 343, 1)} s`]];
      if (S.phase === 3) rows.push(['Toque', `${fmt(S.tdV, 1)} m/s a ${fmt(Math.hypot(S.x, S.z), 1)} m`]);
      blocks.push({ cls: 'ship', title: 'NAVE — ' + waiting, rows });
      vr.push({ head: 'Nave: ' + waiting, color: '#ff7a2f' }, ...rows.slice(0, 10));
    }
    if (B || mission === 'ship') {
      const ph = B && B.phase === 1 ? `Quemado de aterrizaje — ${B.nEng} motores` : BOOST_PH[boosterPhaseIdx()];
      let rows = [];
      if (B) {
        const fl = B.phase < 3, vh = fl ? Math.hypot(B.vx, B.vz) : 0, vt = fl ? Math.hypot(B.vx, B.vy, B.vz) : 0, m = B.m;
        rows = [
          ['Altura (toberas)', fmt(Math.max(booster.position.y, 0)) + ' m'],
          ['Vel. vert. / horiz.', `${fmt(fl ? B.vy : 0, 1)} / ${fmt(vh, 1)} m/s`],
          ['Mach · presión dinámica', `${fmt(mach(vt, B.y), 2)} · ${fmt(fl ? (B.q || 0) / 1000 : 0, 1)} kPa`],
          ['Inclinación', fmt(Math.hypot(B.pitch, B.side / DEG), 1) + '°'],
          ['Raptor', B.nEng ? `${B.nEng} de 33 × ${fmt(B.thr * 100)} %` : '—'],
          ['Empuje · T/W', B.nEng ? `${fmt((B.T || 0) / 1e6, 1)} MN · ${fmt((B.T || 0) / (m * 9.81), 2)}` : '—'],
          ['Carga g (actual / máx.)', `${fmt(fl ? B.gLoad || 0 : 1, 2)} / ${fmt(B.maxG || 0, 2)} g`],
          ['Masa · propelente usado', `${fmt(m / 1000)} t · ${fmt((B.prop || 0) / 1000, 1)} t`],
          ['Distancia a la torre (horiz.)', fmt(Math.hypot(booster.position.x - B.tx, booster.position.z - B.tz), 1) + ' m'],
          ['Chopsticks · carro', `${fmt(chop.angle, 1)}° · ${fmt(chop.car.position.y, 1)} m`],
          ['Distancia · sonido', `${fmt(dBoost)} m · ${fmt(dBoost / 343, 1)} s`]];
        if (B.phase >= 3) rows.push(['Captura', `${fmt(B.catchV, 1)} m/s · error ${fmt(B.catchErr * 100)} cm`]);
      }
      blocks.push({ cls: 'booster', title: 'BOOSTER — ' + ph, rows });
      if (B) vr.push({ head: 'Booster: ' + ph, color: '#4fb3ff' }, ...rows.slice(0, 10));
    }
    if (hudOpen) {
      const sec = (k, cls, title) => `<div class="hs ${cls}" data-k="${k}">${hudClosed.has(k) ? '▸' : '▾'} ${title}</div>`;
      hudEl.innerHTML = `<div class="row"><span>Misión: ${MISSION_NAMES[mission]}${tag}</span><span>T+${fmt(simT, 1)} s</span></div>` +
        blocks.map(b => `<div class="veh">${sec(b.cls, b.cls, b.title)}` + (hudClosed.has(b.cls) ? '' : b.rows.map(([a, c]) => `<div class="row"><span>${a}</span><span>${c}</span></div>`).join('')) + '</div>').join('') +
        (eventsLog.length ? sec('log', '', `Eventos (${eventsLog.length})`) + (hudClosed.has('log') ? '' : '<div class="log">' + eventsLog.slice(-8).map(([t, e]) => `T+${fmt(t, 1)} ${e}`).join('<br>') + '</div>') : '');
      if (!hudClosed.has('graph')) drawGraph();
    }
    drawSpaceX();
    if (infoPanel.visible) panelTex.needsUpdate = true;
  }
  updateCaps();
  if ((frameN = (frameN || 0) + 1) % 30 === 1) tagVehicleLayers();
  if (renderer.xr.isPresenting) { capPanel.visible = capsOn && capList.length > 0 && tWall - capList[capList.length - 1].born < 9; if (vrCapsDirty && capPanel.visible) { vrCapsDirty = false; drawVrCaps(); } } else capPanel.visible = false;
  renderTele();
  renderPip();
  let dVeh = Infinity; { camera.getWorldPosition(camW); for (const o of [ship, booster]) if (o.visible) dVeh = Math.min(dVeh, camW.distanceTo(o.position)); }
  if (!renderer.xr.isPresenting && (mainHag > 400 || (dVeh > 700 && dVeh < Infinity))) {
    // desde lo alto el plano cercano es grande (precisión de profundidad): el paisaje va primero y las naves encima,
    // con su propio plano cercano, así no se recortan aunque estén cerca (persecución a gran altura)
    camera.getWorldPosition(camW);
    let dMin = Infinity, dMax = 0;
    for (const o of [ship, booster]) if (o.visible) { const d = camW.distanceTo(o.position); dMin = Math.min(dMin, d); dMax = Math.max(dMax, d); }
    if (structTagged) { const dS = camW.distanceTo(_siteC); dMin = Math.min(dMin, dS); dMax = Math.max(dMax, dS); }
    const n0 = camera.near, f0 = camera.far;
    camera.layers.set(0); renderer.render(scene, camera);
    if (dMax > 0) {
      const ac = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth();
      camera.layers.set(VEH_LAYER); camera.near = clamp(dMin - 350, 0.25, 1e5); camera.far = dMax + 400; camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      renderer.autoClear = ac;
    }
    camera.layers.set(0); camera.layers.enable(VEH_LAYER); camera.near = n0; camera.far = f0; camera.updateProjectionMatrix();
  } else renderer.render(scene, camera);
  if (!renderer.xr.isPresenting) { if (camPost()) renderCamFX(); renderPipDesktop(); }
}
// ---------------------------------------------------------------- efectos de cámara (solo en pantalla)
// Trabajan sobre la imagen ya terminada: se copia el cuadro, se extrae lo muy brillante, se difumina en dos tamaños y se recompone.
const CFX = { w: 0, h: 0 };
function renderCamFX() {
  const sz = renderer.getDrawingBufferSize(new THREE.Vector2()), w = sz.x | 0, h = sz.y | 0;
  if (!CFX.sc) {
    CFX.sc = new THREE.Scene(); CFX.cam = new THREE.Camera(); CFX.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); CFX.q.frustumCulled = false; CFX.sc.add(CFX.q);
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const mat = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'varying vec2 vUv;\n' + fs, depthTest: false, depthWrite: false, toneMapped: false });
    CFX.bright = mat({ t: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 px;
      vec3 b(vec2 o){ vec3 c = texture2D(t, vUv + o * px).rgb; float l = max(c.r, max(c.g, c.b)); float m = min(c.r, min(c.g, c.b)); return c * smoothstep(0.86, 1.0, l) * (0.35 + 0.65 * smoothstep(0.02, 0.3, l - m) + 0.65 * smoothstep(0.96, 1.0, m)); }
      void main(){ gl_FragColor = vec4((b(vec2(-1.0)) + b(vec2(1.0, -1.0)) + b(vec2(-1.0, 1.0)) + b(vec2(1.0))) * 0.25, 1.0); }`);
    CFX.blur = mat({ t: { value: null }, d: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 d;
      void main(){ vec3 c = texture2D(t, vUv).rgb * 0.196; c += (texture2D(t, vUv + d * 1.41).rgb + texture2D(t, vUv - d * 1.41).rgb) * 0.297; c += (texture2D(t, vUv + d * 3.29).rgb + texture2D(t, vUv - d * 3.29).rgb) * 0.0945; c += (texture2D(t, vUv + d * 5.18).rgb + texture2D(t, vUv - d * 5.18).rgb) * 0.0104; gl_FragColor = vec4(c, 1.0); }`);
    CFX.fin = mat({ t: { value: null }, b1: { value: null }, b2: { value: null }, uT: { value: 0 }, asp: { value: 1 }, px: { value: new THREE.Vector2() }, h0: { value: new THREE.Vector4() }, h1: { value: new THREE.Vector4() } }, `uniform sampler2D t, b1, b2; uniform float uT, asp; uniform vec2 px; uniform vec4 h0, h1;
      float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float heat(vec4 h){ if (h.w < 0.01) return 0.0; vec2 d = (vUv - h.xy) * vec2(asp, 1.0) / h.z; return h.w * exp(-dot(d, d) * 1.6); }   // aire caliente alrededor del chorro
      void main(){
        vec2 uv = vUv, c = uv - 0.5; float r2 = dot(c * vec2(asp, 1.0), c * vec2(asp, 1.0));
        float k = heat(h0) + heat(h1);
        if (k > 0.004) uv += k * 0.0035 * vec2(sin(uv.y * 210.0 + uT * 17.0) + sin(uv.y * 97.0 - uT * 11.0 + uv.x * 60.0), sin(uv.x * 170.0 + uT * 13.0) * 0.6);
        vec2 ca = c * r2 * 0.0014;                                                            // aberración cromática: solo en las esquinas
        vec3 o = vec3(texture2D(t, uv + ca).r, texture2D(t, uv).g, texture2D(t, uv - ca).b);
        o += texture2D(b1, uv).rgb * 0.2 + texture2D(b2, uv).rgb * 0.34;                      // resplandor corto y largo
        o = mix(o, o * o * (3.0 - 2.0 * o), 0.16);                                             // contraste suave
        o *= 1.0 - 0.2 * smoothstep(0.12, 0.95, r2);                                         // viñeta
        float l = dot(o, vec3(0.3, 0.59, 0.11)), n = hash(gl_FragCoord.xy + fract(uT) * 917.0) + hash(gl_FragCoord.xy + fract(uT * 1.37) * 613.0) - 1.0;
        o += n * 0.028 * (1.0 - 0.65 * l);                                                    // grano: más visible en las sombras
        gl_FragColor = vec4(o, 1.0); }`);
  }
  if (CFX.w !== w || CFX.h !== h) {
    CFX.w = w; CFX.h = h; for (const k of ['src', 'a', 'b', 'c', 'd']) if (CFX[k]) CFX[k].dispose();
    CFX.src = new THREE.FramebufferTexture(w, h); CFX.src.minFilter = CFX.src.magFilter = THREE.LinearFilter;
    const rt = f => new THREE.WebGLRenderTarget(Math.max(2, Math.round(w / f)), Math.max(2, Math.round(h / f)), { depthBuffer: false });
    CFX.a = rt(4); CFX.b = rt(4); CFX.c = rt(16); CFX.d = rt(16);
  }
  const pass = (m, to) => { CFX.q.material = m; renderer.setRenderTarget(to); renderer.render(CFX.sc, CFX.cam); };
  const blur = (from, tmp, to, s) => { const u = CFX.blur.uniforms; u.t.value = from.texture; u.d.value.set(s / to.width, 0); pass(CFX.blur, tmp); u.t.value = tmp.texture; u.d.value.set(0, s / to.height); pass(CFX.blur, to); };
  renderer.copyFramebufferToTexture(CFX.src);
  CFX.bright.uniforms.t.value = CFX.src; CFX.bright.uniforms.px.value.set(1 / w, 1 / h); pass(CFX.bright, CFX.a);
  blur(CFX.a, CFX.b, CFX.a, 1); blur(CFX.a, CFX.d, CFX.c, 1); blur(CFX.c, CFX.d, CFX.c, 1.6);
  const F = CFX.fin.uniforms; F.t.value = CFX.src; F.b1.value = CFX.a.texture; F.b2.value = CFX.c.texture; F.uT.value = tWall % 100; F.asp.value = w / h;
  for (const [u, hl, R] of [[F.h0, shipHalo, 26], [F.h1, boosterHalo, 38]]) {
    u.value.w = 0; if (!hl.visible || !hl.parent.visible) continue;
    hl.getWorldPosition(_fxP); const d = _fxP.distanceTo(camera.getWorldPosition(_fxC)); _fxP.project(camera);
    if (_fxP.z < 1 && Math.abs(_fxP.x) < 1.6 && Math.abs(_fxP.y) < 1.6) u.value.set(_fxP.x * 0.5 + 0.5, _fxP.y * 0.5 + 0.5, Math.max(0.01, R / d / Math.tan(camera.fov * DEG / 2) * 0.5), clamp(hl.userData.op, 0, 1) * clamp(R * 14 / d, 0.15, 1));
  }
  pass(CFX.fin, null);
}
const _fxP = new THREE.Vector3(), _fxC = new THREE.Vector3();
function drawGraph() {
  const W = graph.width, H = graph.height; gctx.clearRect(0, 0, W, H);
  const tMax = Math.max(simT, 30), hMax = Math.max(hasBooster() ? hBooster0 : 0, hasShip() ? hShip0 : 0);
  gctx.strokeStyle = 'rgba(255,255,255,.08)'; gctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) { gctx.beginPath(); gctx.moveTo(0, H * i / 4); gctx.lineTo(W, H * i / 4); gctx.stroke(); }
  const plot = (hist, col) => { if (hist.length < 2) return; gctx.strokeStyle = col; gctx.lineWidth = 3; gctx.beginPath(); hist.forEach(([t, h], i) => { const x = t / tMax * W, y = H - Math.sqrt(Math.max(h, 0) / hMax) * (H - 10) - 4; i ? gctx.lineTo(x, y) : gctx.moveTo(x, y); }); gctx.stroke(); };
  plot(histB, '#4fb3ff'); plot(histS, '#ff7a2f');
  gctx.fillStyle = '#8a94a3'; gctx.font = '20px system-ui'; gctx.fillText(`Altura (escala √) — máx. ${fmt(hMax / 1000, 1)} km`, 10, 24);
}

// ================================================================ TELEMETRÍA ESTILO SPACEX (escritorio y VR) + MINIMAPA
const sx = $('sx'), sxg = sx.getContext('2d');
const SXF = '"D-DIN", "DIN Alternate", "Barlow Semi Condensed", "Roboto Condensed", "Arial Narrow", system-ui, sans-serif';
const B_OUTER = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2 + 0.16; return [Math.cos(a) * 4.0, Math.sin(a) * 4.0]; });
const SHIP_RVAC = [90, 210, 330].map(d => [Math.cos(d * DEG) * 2.9, Math.sin(d * DEG) * 2.9]);
function sxGauge(cx, cy, r, frac, value, unit, label) {
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  sxg.lineCap = 'round';
  sxg.strokeStyle = 'rgba(255,255,255,.18)'; sxg.lineWidth = 5; sxg.beginPath(); sxg.arc(cx, cy, r, a0, a1); sxg.stroke();
  sxg.strokeStyle = '#ffffff'; sxg.lineWidth = 6; sxg.beginPath(); sxg.arc(cx, cy, r, a0, a0 + (a1 - a0) * clamp(frac, 0, 1)); sxg.stroke();
  sxg.fillStyle = '#fff'; sxg.textAlign = 'center';
  sxg.font = `600 34px ${SXF}`; sxg.fillText(value, cx, cy + 8);
  sxg.font = `500 14px ${SXF}`; sxg.fillStyle = 'rgba(255,255,255,.75)'; sxg.fillText(unit, cx, cy + 30);
  sxg.font = `600 14px ${SXF}`; sxg.fillStyle = 'rgba(255,255,255,.9)'; sxg.fillText(label, cx, cy + r + 24);
}
function sxEngines(cx, cy, r, list, lit, scale) {
  sxg.strokeStyle = 'rgba(255,255,255,.35)'; sxg.lineWidth = 2; sxg.beginPath(); sxg.arc(cx, cy, r, 0, Math.PI * 2); sxg.stroke();
  list.forEach(([x, z, rr], i) => {
    sxg.beginPath(); sxg.arc(cx + x * scale, cy + z * scale, rr, 0, Math.PI * 2);
    if (lit(i)) { sxg.fillStyle = '#fff'; sxg.fill(); } else { sxg.strokeStyle = 'rgba(255,255,255,.4)'; sxg.lineWidth = 1.5; sxg.stroke(); }
  });
}
function sxVehicle(side, name, active, spd, alt, altMax, engines) {
  const L = side === 'L';
  const ex = L ? 112 : 1488, g1 = L ? 290 : 1130, g2 = L ? 450 : 1290, cy = 128;
  sxg.globalAlpha = active ? 1 : 0.45;
  sxg.fillStyle = '#fff'; sxg.font = `600 17px ${SXF}`; sxg.textAlign = L ? 'left' : 'right';
  sxg.fillText(name, L ? 40 : 1560, 34);
  engines();
  const altTxt = alt >= 1000 ? fmt(alt / 1000, alt >= 10000 ? 0 : 1) : fmt(alt);
  sxGauge(g1, cy, 58, spd / 3000, fmt(spd), 'KM/H', 'SPEED');
  sxGauge(g2, cy, 58, alt / altMax, altTxt, alt >= 1000 ? 'KM' : 'M', 'ALTITUDE');
  sxg.globalAlpha = 1;
}
function sxMinimap(cx, cy, r) {
  const pts = [];
  if (hasShip() && shipStarted) pts.push([S.x, S.z]);
  if (B) pts.push([booster.position.x, booster.position.z]);
  const c0 = [0, -130];
  let R = 1600; for (const [x, z] of pts) R = Math.max(R, Math.hypot(x - c0[0], z - c0[1]) * 1.25);
  R = Math.min(R, 40000);
  const sc = r / R, P = (x, z) => [cx + (x - c0[0]) * sc, cy + (z - c0[1]) * sc];
  sxg.save(); sxg.beginPath(); sxg.arc(cx, cy, r, 0, Math.PI * 2); sxg.clip();
  sxg.fillStyle = 'rgba(16,40,58,.85)'; sxg.fillRect(cx - r, cy - r, 2 * r, 2 * r);              // mar
  sxg.fillStyle = 'rgba(70,66,52,.9)'; sxg.beginPath();                                          // tierra (oeste de la costa)
  for (let i = 0; i <= 40; i++) { const z = c0[1] - R + 2 * R * i / 40; const [px, py] = P(coastX(z), z); i ? sxg.lineTo(px, py) : sxg.moveTo(px, py); }
  sxg.lineTo(cx - r, cy + r); sxg.lineTo(cx - r, cy - r); sxg.closePath(); sxg.fill();
  sxg.strokeStyle = 'rgba(255,255,255,.12)'; sxg.lineWidth = 1;                                  // anillos de distancia
  for (const d of [1000, 5000, 10000, 20000]) if (d < R) { sxg.beginPath(); sxg.arc(...P(...c0), d * sc, 0, Math.PI * 2); sxg.stroke(); }
  const trail = (h, col) => { if (h.length < 2) return; sxg.strokeStyle = col; sxg.lineWidth = 1.5; sxg.beginPath(); h.forEach(([, , x, z], i) => { const [px, py] = P(x, z); i ? sxg.lineTo(px, py) : sxg.moveTo(px, py); }); sxg.stroke(); };
  trail(histB, 'rgba(79,179,255,.7)'); trail(histS, 'rgba(255,122,47,.7)');
  const [tx, ty] = P(TOWER_X, SITE.z), [px, py] = P(0, 0);
  sxg.fillStyle = '#fff'; sxg.fillRect(tx - 2, ty - 2, 4, 4); sxg.strokeStyle = '#fff'; sxg.lineWidth = 1.2; sxg.beginPath(); sxg.arc(px, py, 3, 0, Math.PI * 2); sxg.stroke();
  // espectador (vos) con la dirección de la mirada
  camera.getWorldPosition(camW); camera.getWorldDirection(camFwd);
  const [vx, vy] = P(camW.x, camW.z), ang = Math.atan2(camFwd.z, camFwd.x);
  sxg.fillStyle = 'rgba(255,255,255,.9)'; sxg.beginPath(); sxg.moveTo(vx + Math.cos(ang) * 7, vy + Math.sin(ang) * 7); sxg.lineTo(vx + Math.cos(ang + 2.5) * 5, vy + Math.sin(ang + 2.5) * 5); sxg.lineTo(vx + Math.cos(ang - 2.5) * 5, vy + Math.sin(ang - 2.5) * 5); sxg.fill();
  const dot = (x, z, col) => { const [qx, qy] = P(x, z); sxg.fillStyle = col; sxg.beginPath(); sxg.arc(qx, qy, 5, 0, Math.PI * 2); sxg.fill(); sxg.strokeStyle = '#fff'; sxg.lineWidth = 1.5; sxg.stroke(); };
  if (B) dot(booster.position.x, booster.position.z, '#4fb3ff');
  if (hasShip() && shipStarted) dot(S.x, S.z, '#ff7a2f');
  sxg.restore();
  sxg.strokeStyle = 'rgba(255,255,255,.5)'; sxg.lineWidth = 1.5; sxg.beginPath(); sxg.arc(cx, cy, r, 0, Math.PI * 2); sxg.stroke();
  sxg.fillStyle = 'rgba(255,255,255,.7)'; sxg.font = `600 11px ${SXF}`; sxg.textAlign = 'center'; sxg.fillText('N', cx, cy - r + 12);
  sxg.fillText(R >= 2000 ? `${fmt(R / 1000, 0)} KM` : `${fmt(R)} M`, cx, cy + r - 6);
}
function drawSpaceX() {
  const W = sx.width, H = sx.height;
  sxg.clearRect(0, 0, W, H);
  const gr = sxg.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.45, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,.72)');
  if (renderer.xr.isPresenting) { sxg.fillStyle = gr; sxg.fillRect(0, 0, W, H); }   // en PC el degradé va de borde a borde (#sxbg), no solo en el ancho del lienzo
  { const bg = $('sxbg'), sx = $('sx'); bg.style.height = (sx.style.display === 'none' ? 0 : sx.getBoundingClientRect().height) + 'px'; }
  // booster (izquierda)
  const bOnSet = !B || !B.nEng ? null : B.nEng === 13 ? null : B.nEng === 5 ? B_SET5 : B_SET3;
  const bList = [...B_CENTER.map(([x, z]) => [x, z, 4.2]), ...B_MID.map(([x, z]) => [x, z, 4.2]), ...B_OUTER.map(([x, z]) => [x, z, 4.2])];
  const bfl = B && B.phase < 3;
  sxVehicle('L', 'SUPER HEAVY', !!B, bfl ? Math.hypot(B.vx, B.vy, B.vz) * 3.6 : 0, B ? Math.max(booster.position.y, 0) : 0, Math.max(hBooster0, 1000),
    () => sxEngines(112, 128, 62, bList, i => B && B.nEng > 0 && i < 13 && (bOnSet ? bOnSet.has(i) : true), 12.5));
  // nave (derecha)
  const sList = [...NOZZLES.map(([x, z]) => [x, z, 7]), ...SHIP_RVAC.map(([x, z]) => [x, z, 11])];
  sxVehicle('R', 'STARSHIP', hasShip() && shipStarted, hasShip() ? Math.hypot(S.vx, S.vy, S.vz) * 3.6 : 0, hasShip() ? Math.max(S.y - 0.15, 0) : 0, Math.max(hShip0, 1000),
    () => sxEngines(1488, 128, 62, sList, i => i < 3 && i < S.nEng && ship.visible, 13));
  // centro: reloj, evento y minimapa
  const t = Math.floor(simT), hh = String(Math.floor(t / 3600)).padStart(2, '0'), mm = String(Math.floor(t / 60) % 60).padStart(2, '0'), ss = String(t % 60).padStart(2, '0');
  sxg.fillStyle = '#fff'; sxg.textAlign = 'center'; sxg.font = `600 30px ${SXF}`; sxg.fillText(`T+ ${hh}:${mm}:${ss}`, 800, 222);
  const lastEv = eventsLog.length ? eventsLog[eventsLog.length - 1][1].toUpperCase() : (mission === 'ship' ? 'STARSHIP — DESCENSO' : 'SUPER HEAVY — REGRESO');
  sxg.font = `500 13px ${SXF}`; sxg.fillStyle = 'rgba(255,255,255,.8)'; sxg.fillText(lastEv, 800, 186);
  sxMinimap(800, 96, 78);
}
$('tSx').onclick = () => { const b = $('tSx'); b.classList.toggle('on'); sx.style.display = $('sxbg').style.display = b.classList.contains('on') ? '' : 'none'; };
mkBtns('cloudsSel', [['0', 'Ninguna'], ['1', 'Pocas'], ['2', 'Muchas']], k => { buildClouds(+k); refreshUI(); vrMenuDirty = true; });

// ================================================================ ARRANQUE
buildClouds(1);
setTOD('tarde');
restart(false);
setView(8);
renderer.setAnimationLoop(frame);
window.__dbg = { grass: () => GRASS.im.count, mats: () => MATS.on.value, OCEAN, satU, sat: () => SAT, fx: k => { camMode = k; }, suelo: k => { sueloMode = k; applySuelo(); }, halo: () => [shipHalo.visible, +shipHalo.userData.op.toFixed(2), +shipHalo.scale.x.toFixed(1), shipHalo.userData.streak.visible, shipHalo.userData.streak.material.opacity, shipHalo.material.opacity], place: () => { vrDock = null; vrDockUntil = 0; vrMenu.visible = true; vrMenuAnchor = null; placeVrPanels(0.016); return [infoPanel, capPanel, telePanel, pipPanel, obPanel, vrMenu].map(m => m.position.toArray().map(v => +v.toFixed(2)).join(",")); }, hull: () => [hullBurnS, hullBurnB, HULL_U.sootS.value, HULL_U.sootB.value], hullBase: (sb, bb) => { HULL_SOOT.s0 = sb; HULL_SOOT.b0 = bb; resetHullWear(); }, clouds: () => ({ CLOUDS, deckMask, DECK, CSH, cloudVeil, cloudDensityAt }), views: () => VIEWS, torre: () => ({ mode: torreMode, detail: !!towerLOD.detail?.visible, basic: !!towerLOD.basic?.visible, down: torreDown, dev: DEV, tris: { basic: towerLOD.basic ? towerLOD.basic.count * 12 : 0, detail: towerLOD.detail ? towerLOD.detail.children.reduce((s, c) => s + (c.geometry.index.count / 3) * (c.count || 1), 0) : 0 } }), setTorre: k => { torreMode = k; torreDown = false; applyTorre(); }, tp: () => trailPts, spawnT: (...a) => spawnT(...a), trailP: () => { const o = []; for (let i = 0; i < TN && o.length < 4; i += 37) if (tMax[i] > 0) o.push([tPos[i*3]|0, tPos[i*3+1]|0, tPos[i*3+2]|0, +tSize[i].toFixed(1), +tAlpha[i].toFixed(2)]); return [booster.position.toArray().map(v => v|0), o, particles.visible, trailPts.visible]; }, cam: () => camera, trailN: () => [tMax.filter(x => x > 0).length, heatGlow.material.opacity, B ? B.nEng : -1, B ? machOf(Math.hypot(B.vx, B.vy, B.vz), B.y) : 0], veh: () => ({ THREE, ship, booster, env: scene.environment }), gim: () => [shipGim[0] ? +shipGim[0].p.toFixed(1) : null, +S.pitch.toFixed(1), S.phase, +(S.flipT||0).toFixed(2)],
  get S() { return S; }, get B() { return B; }, setView, restart, setMission: m => { mission = m; restart(false); }, setTOD, setSpeed, setPause, toggleVrMenu, drawMenu, setPip, setOb, OB_MOUNT, caption, aimErr: () => { const k = focusVeh(), c = vehCenter(k); camera.getWorldPosition(camW); const d = c.clone().sub(camW).normalize(), f = new THREE.Vector3(); camera.getWorldDirection(f); return { k, errDeg: (Math.acos(Math.min(1, d.dot(f))) / DEG).toFixed(3), fov: camera.fov.toFixed(3), zoom: zoom.toFixed(1), follow: followMode, manual: (manualLookUntil - tWall).toFixed(1) }; }, shock: () => { triggerShock(shockS); triggerShock(shockB, booster.position.y); }, shockS, shockB, radioStart, radioStop, voiceCheck: async () => { const ks = Object.keys(window.VOICE_CLIPS); let ok = 0; for (const k of ks) { const b = await voiceBuf(k); if (b && b.duration > 1) ok++; } return ok + '/' + ks.length; }, get voicePlaying() { return !!voicePlaying; }, initAudio: () => initAudio(), audio, pendingCaps, capList, get tWall() { return tWall; }, vrMenu,
  start: m => { $('start').style.display = 'none'; mission = m; restart(false); },
  step: (t) => stepSim(t), rig, camera, scene, setZoom, telePanel, WMASK, terrain, sampleBest, isWaterPx, look: (y, p) => { followMode = 'off'; lookYaw = y; lookPitch = p; }, setSatellite, SAT,
};
