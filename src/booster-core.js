// ===== BOOSTER-CORE (regreso y captura del Super Heavy) =====
// Ejes: x = este, y = arriba, z = sur. El objetivo es el punto de captura entre los chopsticks.
const BSIM_AIM = { x: 40, a13: 26, a5: 16 };
const BSIM_CFG = { M: 260000 };              // masa de aterrizaje editable
const BSIM = (() => {
  const G = 9.81, TMAX = 2.3e6, DEG = Math.PI / 180, ISP_G0 = 327 * 9.80665;
  let M = BSIM_CFG.M;
  const D = 9, L = 68, A = Math.PI * 20.25;
  const rho = h => 1.225 * Math.exp(-Math.max(h, 0) / 8500);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const H1 = 220, AF = 1.6;
  // perfiles de velocidad vertical deseada vs altura sobre el punto de captura
  const prof = (hh, ah) => -(0.4 + Math.sqrt(2 * AF * clamp(hh, 0, H1)) + Math.sqrt(2 * ah * Math.max(hh - H1, 0)));
  const vprof13 = hh => prof(hh, BSIM_AIM.a13), vprof5 = hh => prof(hh, BSIM_AIM.a5), vprof3 = hh => prof(hh, 11);
  // tiempo restante siguiendo el perfil final (tabla precalculada)
  const TG = []; { let t = 0; for (let h = 0; h <= 4000; h += 5) { TG.push(t); t += 5 / Math.max(-prof(h + 2.5, 11), 0.4); } }
  const tgoProf = hh => { const i = clamp(hh / 5, 0, TG.length - 1.001), k = Math.floor(i); return TG[k] + (TG[k + 1] - TG[k]) * (i - k); };

  function create(target, h0 = 7000) {
    return {
      t: 0, phase: 0, tx: target.x, ty: target.y, tz: target.z,
      x: target.x + BSIM_AIM.x + (1300 - BSIM_AIM.x) * Math.min(h0 / 7000, 1.3), y: h0, z: target.z - 120 * Math.min(h0 / 7000, 1.3), vx: -30, vy: -clamp(0.9 * Math.sqrt(2 * BSIM_CFG.M * G / (rho(h0) * 0.85 * A)), 330, 420), vz: 3,
      pitch: 0, side: 0, nEng: 0, thr: 0, catchT: 0, catchErr: 0, catchV: 0, events: [],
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
    M = BSIM_CFG.M;
    if (S.phase >= 3) { S.nEng = 0; S.thr = 0; S.catchT += dt; return; }
    const hh = S.y - S.ty;
    const v = Math.hypot(S.vx, S.vy, S.vz);
    let fx = 0, fy = -M * G, fz = 0;
    if (v > 0.01) {
      const [bx, by, bz] = bodyAxis(S);
      const cosA = Math.abs((S.vx * bx + S.vy * by + S.vz * bz) / v);
      const CdA = 0.85 * A * cosA + 0.7 * D * L * Math.sqrt(Math.max(0, 1 - cosA * cosA));
      const q = 0.5 * rho(S.y) * v * v; S.q = q;
      fx -= q * CdA * S.vx / v; fy -= q * CdA * S.vy / v; fz -= q * CdA * S.vz / v;
    }
    let T = 0;
    if (S.phase === 0) {
      // caída con los motores adelante; las aletas de rejilla dan control lateral
      const tgo = Math.max(hh / Math.max(-S.vy, 30), 2);
      const vxD = clamp((S.tx + BSIM_AIM.x - S.x) / tgo, -80, 80), vzD = clamp((S.tz - S.z) / tgo, -40, 40);
      let ax = 0.5 * (vxD - S.vx) - fx / M, az = 0.5 * (vzD - S.vz) - fz / M;
      const am = Math.hypot(ax, az), lim = 6;
      if (am > lim) { ax *= lim / am; az *= lim / am; }
      fx += M * ax; fz += M * az;
      // actitud: la punta queda detrás de la velocidad
      const pDes = clamp(Math.atan2(-S.vx, -S.vy) / DEG, -15, 15), sDes = clamp(Math.atan2(-S.vz, -S.vy), -15 * DEG, 15 * DEG);
      S.pitch += (pDes - S.pitch) * Math.min(1, dt * 2); S.side += (sDes - S.side) * Math.min(1, dt * 2);
      S.finStir = ax;
      if (S.vy < vprof13(hh) && hh < 3500) { S.phase = 1; S.ignited = true; S.events.push(['ign13', S.t]); S.nEng = 13; }
    } else {
      // quemado de aterrizaje: perfil + feed-forward + guiado horizontal hacia la torre
      // perfil según la cantidad de motores: 13 (frenado fuerte) → 5 (intermedio) → 3 (control fino y captura)
      const vp = S.phase === 2 ? vprof3 : S.nEng === 13 ? vprof13 : vprof5;
      const vd = vp(hh);
      const dvdh = (vp(hh + 0.5) - vp(hh - 0.5));
      const ff = clamp(dvdh * S.vy, 0, 60);
      const ay = Math.max(G + ff + 2.2 * (vd - S.vy), 0.3);
      // guiado terminal de energía mínima: llegar al punto con velocidad horizontal nula
      const ex = S.tx - S.x, ez = S.tz - S.z;
      const tgo = Math.max(tgoProf(hh), 2.0);
      let ax = 6 * ex / (tgo * tgo) - 4 * S.vx / tgo, az = 6 * ez / (tgo * tgo) - 4 * S.vz / tgo;
      const hlim = 4.0;
      const am = Math.hypot(ax, az);
      if (am > hlim) { ax *= hlim / am; az *= hlim / am; }
      const axN = ax - fx / M, ayN = ay - (fy / M + G), azN = az - fz / M;
      const tmax = (5 + 10 * Math.min(1, hh / 150)) * DEG;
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
      S.pErr = aP / AMAX * 7; S.sErr = aS / AMAX * 7;
      const Treq = M * Math.hypot(dX, dY, dZ);
      if (S.phase === 1 && S.nEng === 13 && S.vy > vprof5(hh) - 3) { S.nEng = 5; S.events.push(['eng5', S.t]); }
      if (S.phase === 1 && S.nEng === 5 && S.vy > vprof3(hh) - 3) { S.phase = 2; S.nEng = 3; S.events.push(['eng3', S.t]); }
      const tmin = S.nEng === 3 ? 0.3 : 0.4;
      S.thr = clamp(Treq / (S.nEng * TMAX), tmin, 1);
      T = S.nEng * S.thr * TMAX;
      // captura: llega al punto con poca velocidad
      if (S.phase === 2 && hh <= 0.3) {
        S.catchErr = Math.hypot(S.x - S.tx, S.z - S.tz); S.catchV = Math.hypot(S.vx, S.vy, S.vz);
        S.phase = 3; S.catchT = 0; S.nEng = 0; S.thr = 0; S.vx = S.vy = S.vz = 0;
        S.events.push(['catch', S.t]); return;
      }
    }
    // telemetría: empuje, carga g (fuerzas no gravitatorias), propelente consumido
    S.T = T; S.prop = (S.prop || 0) + T / ISP_G0 * dt;
    if (T > 0) { const [bx, by, bz] = bodyAxis(S); fx += T * bx; fy += T * by; fz += T * bz; }
    S.gLoad = Math.hypot(fx, fy + M * G, fz) / (M * G); S.maxG = Math.max(S.maxG || 0, S.gLoad);
    S.vx += fx / M * dt; S.vy += fy / M * dt; S.vz += fz / M * dt;
    S.x += S.vx * dt; S.y += S.vy * dt; S.z += S.vz * dt;
  }
  function autoTune(target, h0 = 7000) {
    let best = null;
    const run = () => { const S = create(target, h0); while (S.phase < 3 && S.t < 900) step(S, 1 / 60); return S.phase < 3 ? 1e4 : S.catchErr * 3 + S.catchV * 5; };
    for (let x = -300; x <= 700; x += 20) { BSIM_AIM.x = x; const e = run(); if (!best || e < best.e) best = { x, e }; }
    for (let x = best.x - 15; x <= best.x + 15; x += 5) { BSIM_AIM.x = x; const e = run(); if (e < best.e) best = { x, e }; }
    BSIM_AIM.x = best.x; return best;
  }
  return { create, nearBurn, step, autoTune, bodyAxis, TMAX, L, get M() { return BSIM_CFG.M; } };
})();
// ===== FIN BOOSTER-CORE =====
if (typeof module !== 'undefined') module.exports = { BSIM, BSIM_AIM, BSIM_CFG };
