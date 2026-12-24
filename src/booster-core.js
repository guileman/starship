// ===== BOOSTER-CORE (regreso y captura del Super Heavy) =====
// Ejes: x = este, y = arriba, z = sur. El objetivo es el punto de captura entre los chopsticks.
const BSIM_AIM = { x: 40, a13: 45, a5: 20 };
const BSIM_CFG = { M: 260000 };              // masa de aterrizaje editable
const BSIM = (() => {
  const G = 9.81, TMAX = 2.3e6, DEG = Math.PI / 180, ISP_G0 = 327 * 9.80665;
  let M = BSIM_CFG.M;                // masa instantánea
  let PROP = 40000;                  // propelente del quemado de aterrizaje: baja con él a bordo y llega a los brazos con BSIM_CFG.M (lo ajusta autoTune)
  const D = 9, L = 68, A = Math.PI * 20.25, CD_AX = 1.65;
  // atmósfera estándar ISA: troposfera con gradiente de 6,5 K/km y estratosfera isotérmica desde los 11 km
  const rho = h => { h = Math.max(h, 0); return h < 11000 ? 1.225 * Math.pow(1 - 2.25577e-5 * h, 4.2559) : 0.36391 * Math.exp(-(h - 11000) / 6341.6); };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const H1 = 220, AF = 1.6;
  // perfiles de velocidad vertical deseada vs altura sobre el punto de captura
  // el tramo de frenado fuerte entra de forma suave sobre el tramo final (sin escalón de aceleración en H1)
  const prof = (hh, ah) => { const x = Math.max(hh - H1, 0); return -(0.4 + Math.sqrt(2 * AF * clamp(hh, 0, H1)) + Math.sqrt(2 * ah * x * x / (x + 150))); };
  const vprof13 = hh => prof(hh, BSIM_AIM.a13), vprof5 = hh => prof(hh, BSIM_AIM.a5), vprof3 = hh => prof(hh, 11);
  // tiempo restante siguiendo el perfil final (tabla precalculada)
  const TG = []; { let t = 0; for (let h = 0; h <= 4000; h += 5) { TG.push(t); t += 5 / Math.max(-prof(h + 2.5, 11), 0.4); } }
  const tgoProf = hh => { const i = clamp(hh / 5, 0, TG.length - 1.001), k = Math.floor(i); return TG[k] + (TG[k + 1] - TG[k]) * (i - k); };

  // trayectoria de referencia del regreso (balística con arrastre, motores adelante, Cd≈1.65 con las aletas de rejilla):
  // ajustada a la transmisión real (vuelo del 13-oct-2025): ~3360 km/h a 12 km, ~1200 km/h a 1 km y ~20 s entre ambas.
  // Da velocidad, inclinación y distancia horizontal que falta recorrer para cualquier altura inicial.
  const mkRef = () => { const pts = []; let x = 0, y = 40000, v0 = 1140, a0 = 40 * DEG, vx = -v0 * Math.sin(a0), vy = -v0 * Math.cos(a0); const dt = 1 / 20;
    while (y > 800) { const v = Math.hypot(vx, vy), Dm = 0.5 * rho(y) * v * v * CD_AX * A / (BSIM_CFG.M + PROP); vx -= Dm * vx / v * dt; vy += (-G - Dm * vy / v) * dt; x += vx * dt; y += vy * dt; pts.push([y, x, vx, vy]); }
    const xEnd = x; return h => { let i = pts.findIndex(p => p[0] <= h); if (i < 0) i = pts.length - 1; const p = pts[i]; return { dx: p[1] - xEnd, vx: p[2], vy: p[3] }; }; };
  let REF = mkRef();
  function create(target, h0 = 7000) {
    const r = REF(h0);
    return {
      m: BSIM_CFG.M + PROP, t: 0, phase: 0, tx: target.x, ty: target.y, tz: target.z,
      x: target.x + BSIM_AIM.x + r.dx, y: h0, z: target.z - 120 * Math.min(h0 / 7000, 1.3), vx: r.vx, vy: r.vy, vz: 3,
      pitch: Math.atan2(-r.vx, -r.vy) / DEG, side: 0, nEng: 0, thr: 0, catchT: 0, catchErr: 0, catchV: 0, events: [],
      ignited: false, finStir: 0
    };
  }
  function nearBurn(S, hTarget = 2600, h0 = 7000) {
    const tgt = { x: S.tx, y: S.ty, z: S.tz };
    Object.assign(S, create(tgt, h0));
    while (S.y > hTarget) step(S, 1 / 60);
    S.events.length = 0;
    return S;
  }
  function bodyAxis(S) {
    const p = S.pitch * DEG, s = S.side;
    return [Math.sin(p), Math.cos(p) * Math.cos(s), Math.cos(p) * Math.sin(s)];
  }
  function step(S, dt) {
    S.t += dt;
    M = S.m;
    if (S.phase >= 3) { S.nEng = 0; S.thr = 0; S.catchT += dt; return; }
    const hh = S.y - S.ty;
    const v = Math.hypot(S.vx, S.vy, S.vz);
    let fx = 0, fy = -M * G, fz = 0;
    if (v > 0.01) {
      const [bx, by, bz] = bodyAxis(S);
      const cosA = Math.abs((S.vx * bx + S.vy * by + S.vz * bz) / v);
      const CdA = CD_AX * A * cosA + 0.7 * D * L * Math.sqrt(Math.max(0, 1 - cosA * cosA));
      const q = 0.5 * rho(S.y) * v * v; S.q = q;
      fx -= q * CdA * S.vx / v; fy -= q * CdA * S.vy / v; fz -= q * CdA * S.vz / v;
    }
    let T = 0;
    if (S.phase === 0) {
      // caída con los motores adelante; las aletas de rejilla dan control lateral
      const tgo = Math.max((hh - 900) / Math.max(-S.vy, 30), 2);   // las aletas apuntan a llegar sobre la torre al momento del encendido
      // guiado de energía mínima hasta el punto de encendido: llegar sobre la torre con poca velocidad horizontal
      const exA = S.tx + BSIM_AIM.x - S.x, ezA = S.tz - S.z;
      let ax = 6 * exA / (tgo * tgo) - 4 * S.vx / tgo - fx / M, az = 6 * ezA / (tgo * tgo) - 4 * S.vz / tgo - fz / M;
      const am = Math.hypot(ax, az), lim = clamp(S.q / 2500, 3, 16);   // autoridad de aletas + sustentación del cuerpo: crece con la presión dinámica
      if (am > lim) { ax *= lim / am; az *= lim / am; }
      fx += M * ax; fz += M * az;
      // actitud: la punta queda detrás de la velocidad
      const pDes = clamp(Math.atan2(-S.vx, -S.vy) / DEG, -45, 45), sDes = clamp(Math.atan2(-S.vz, -S.vy), -20 * DEG, 20 * DEG);
      S.pRate = (pDes - S.pitch) * Math.min(1 / dt, 2); S.sRate = (sDes - S.side) * Math.min(1 / dt, 2) / DEG;   // se guarda la velocidad de giro para que el encendido no la corte de golpe
      S.pitch += S.pRate * dt; S.side += S.sRate * dt * DEG;
      S.finStir = ax;
      if (S.vy < vprof13(hh + 0.55 * S.vy) && hh < 2800) { S.phase = 1; S.ignited = true; S.events.push(['ign13', S.t]); S.nEng = 13; }
    } else {
      // quemado de aterrizaje: perfil + feed-forward + guiado horizontal hacia la torre
      // perfil según la cantidad de motores: 13 (frenado fuerte) → 5 (intermedio) → 3 (control fino y captura)
      const vp = S.phase === 2 ? vprof3 : vprof13;
      const vd = vp(hh);
      const dvdh = (vp(hh + 0.5) - vp(hh - 0.5));
      const ff = clamp(dvdh * S.vy, 0, 60);
      const ay = Math.max(G + ff + 2.2 * (vd - S.vy), 0.3);
      // guiado terminal de energía mínima: llegar al punto con velocidad horizontal nula
      const ex = S.tx - S.x, ez = S.tz - S.z;
      // con 13/5 motores: llegar justo sobre el punto de captura (sin velocidad horizontal) al empezar la aproximación final;
      // ya en la final (3 motores): mantenerse en la vertical del punto y bajar derecho entre los brazos, sin acercarse a la torre de costado
      let ax, az;
      if (S.phase === 1) {
        const tgo = Math.max(2 * Math.max(hh - H1, 0) / (Math.abs(S.vy) + 27), 2.0);
        ax = 6 * ex / (tgo * tgo) - 4 * S.vx / tgo; az = 6 * ez / (tgo * tgo) - 4 * S.vz / tgo;
      } else { ax = 0.35 * ex - 1.2 * S.vx; az = 0.35 * ez - 1.2 * S.vz; }
      const hlim = 4 + 18 * clamp((hh - 150) / 400, 0, 1);   // con 13 motores hay empuje de sobra para matar la velocidad horizontal de la llegada inclinada
      const am = Math.hypot(ax, az);
      if (am > hlim) { ax *= hlim / am; az *= hlim / am; }
      const axN = ax - fx / M, ayN = ay - (fy / M + G), azN = az - fz / M;
      const tmax = (5 + 27 * clamp(hh / 400, 0, 1)) * DEG;
      const dY = Math.max(ayN, 0.3);
      const tilt = Math.atan2(Math.hypot(axN, azN), dY);
      const k = tilt > tmax ? Math.tan(tmax) / Math.tan(tilt) : 1;
      const dX = axN * k, dZ = azN * k;
      const pDes = Math.atan2(dX, Math.hypot(dY, dZ)) / DEG, sDes = Math.atan2(dZ, dY);
      // actitud de segundo orden: el cardán da una aceleración angular acotada (≤ 5°/s²) y la velocidad de giro se limita a 8°/s,
      // así el giro arranca y termina de a poco en vez de saltar (antes la velocidad angular cambiaba de golpe)
      const eP = pDes - S.pitch, eS = (sDes - S.side) / DEG, AMAX = 5, RMAX = 8;
      const wP = clamp(Math.sign(eP) * Math.sqrt(2 * AMAX * 0.7 * Math.abs(eP)), -RMAX, RMAX), wS = clamp(Math.sign(eS) * Math.sqrt(2 * AMAX * 0.7 * Math.abs(eS)), -RMAX, RMAX);
      const aP = clamp((wP - (S.pRate || 0)) * 2.5, -AMAX, AMAX), aS = clamp((wS - (S.sRate || 0)) * 2.5, -AMAX, AMAX);
      S.pRate = (S.pRate || 0) + aP * dt; S.sRate = (S.sRate || 0) + aS * dt;
      S.pitch += S.pRate * dt; S.side += S.sRate * dt * DEG;
      // el cardán se inclina en proporción a la aceleración angular que hace falta
      // el cardán desvía el empuje hasta ±12° respecto del eje: la fuerza lateral responde rápido aunque el cuerpo gire despacio
      { const dl = Math.hypot(dX, dY, dZ) || 1; S.tdir = [dX / dl, dY / dl, dZ / dl]; }
      S.pErr = clamp(eP, -10, 10) * 0.7; S.sErr = clamp(eS, -10, 10) * 0.7;
      const Treq = M * Math.hypot(dX, dY, dZ);
      // 13 motores para el frenado fuerte, 5 cuando ya bajó a ~400 km/h, y los 3 centrales para la aproximación final a los brazos
      if (S.phase === 1 && S.nEng === 13 && S.vy > -110) { S.nEng = 5; S.events.push(['eng5', S.t]); }
      if (S.phase === 1 && S.nEng === 5 && (hh < 130 || (hh < H1 + 25 && S.vy > vprof3(hh) - 10) || S.vy > vprof3(hh) - 2)) { S.phase = 2; S.nEng = 3; S.events.push(['eng3', S.t]); }
      const tmin = S.nEng === 3 ? 0.3 : 0.4;
      S.thr = clamp(Treq / (S.nEng * TMAX), tmin, 1);
      // encendido escalonado: los 13 motores llegan a régimen en ~0,8 s
      S.burnT = (S.burnT || 0) + dt; if (S.burnT < 0.8) S.thr *= 0.1 + 0.9 * S.burnT / 0.8;
      T = S.nEng * S.thr * TMAX;
      // captura: llega al punto con poca velocidad
      if (S.phase === 2 && hh <= 0.3) {
        S.catchErr = Math.hypot(S.x - S.tx, S.z - S.tz); S.catchV = Math.hypot(S.vx, S.vy, S.vz);
        S.phase = 3; S.catchT = 0; S.nEng = 0; S.thr = 0; S.vx = S.vy = S.vz = 0;
        S.events.push(['catch', S.t]); return;
      }
    }
    // telemetría: empuje, carga g (fuerzas no gravitatorias), propelente consumido
    S.T = T; S.prop = (S.prop || 0) + T / ISP_G0 * dt; S.m -= T / ISP_G0 * dt;
    if (T > 0) {
      let [bx, by, bz] = bodyAxis(S);
      if (S.tdir) {
        const [dx, dy, dz] = S.tdir, c = clamp(bx * dx + by * dy + bz * dz, -1, 1), ang = Math.acos(c), GM = 12 * DEG;
        if (ang > 1e-4) { const k = Math.min(1, GM / ang), sa = Math.sin(ang), w1 = Math.sin((1 - k) * ang) / sa, w2 = Math.sin(k * ang) / sa;
          bx = bx * w1 + dx * w2; by = by * w1 + dy * w2; bz = bz * w1 + dz * w2; }
      }
      fx += T * bx; fy += T * by; fz += T * bz;
    }
    S.gLoad = Math.hypot(fx, fy + M * G, fz) / (M * G); S.maxG = Math.max(S.maxG || 0, S.gLoad);
    S.vx += fx / M * dt; S.vy += fy / M * dt; S.vz += fz / M * dt;
    S.x += S.vx * dt; S.y += S.vy * dt; S.z += S.vz * dt;
  }
  function autoTune(target, h0 = 7000) {
    let best = null, used = PROP;
    const run = () => { const S = create(target, h0); while (S.phase < 3 && S.t < 900) step(S, 1 / 60); used = S.prop; return S.phase < 3 ? 1e4 : S.catchErr * 3 + S.catchV * 5; };
    REF = mkRef(); for (let i = 0; i < 3; i++) { run(); PROP = clamp(used, 5000, 90000); REF = mkRef(); }
    for (let x = -600; x <= 2000; x += 40) { BSIM_AIM.x = x; const e = run(); if (!best || e < best.e) best = { x, e }; }
    for (let x = best.x - 30; x <= best.x + 30; x += 5) { BSIM_AIM.x = x; const e = run(); if (e < best.e) best = { x, e }; }
    BSIM_AIM.x = best.x; run(); PROP = clamp(used, 5000, 90000); return best;
  }
  return { create, nearBurn, step, autoTune, bodyAxis, TMAX, L, get M() { return BSIM_CFG.M; } };
})();
// ===== FIN BOOSTER-CORE =====
if (typeof module !== 'undefined') module.exports = { BSIM, BSIM_AIM, BSIM_CFG };
