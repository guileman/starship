// ===== SIM-CORE (física del descenso de Starship) =====
// Ejes: x = este, y = arriba, z = sur. Pad en el origen. Unidades SI.
const SIM_AIM = { x: -145, v: -19 };
const SIM_CFG = { M: 115000, hIgn: 700 };   // parámetros editables desde el menú
const SIM = (() => {
  const G = 9.81, TMAX = 2.3e6, TMIN = 0.40, ISP_G0 = 327 * 9.80665;
  let M = SIM_CFG.M;
  const D = 9, L = 50.3, DEG = Math.PI / 180;
  const PAD = { x: 0, z: 0, y: 0.15 };
  let H_IGN = SIM_CFG.hIgn;   // altura de encendido (base de la nave)
  // giro: primero encienden los motores y se mueven los cardanes; recién después rota la nave (suave, sin tirones)
  const F_LEAD = 0.8, F_ROT = 4.0, F_SET = 2.2, FLIP_T = F_LEAD + F_ROT + F_SET, F_OV = -6;
  const CD_BELLY = 0.85;   // arrastre de panza ajustado a la transmisión real del vuelo 15 (≈540 km/h a 10,4 km)
  const rho = h => 1.225 * Math.exp(-Math.max(h, 0) / 8500);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const s5 = t => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };          // aceleración angular nula al empezar y al terminar
  const s5a = t => (t <= 0 || t >= 1) ? 0 : 60 * t * (2 * t * t - 3 * t + 1);              // su derivada segunda

  function create(h0 = 6000) {
    const k = Math.min(h0 / 6000, 1.4);
    return {
      t: 0, phase: 0, x: SIM_AIM.x + (2000 - SIM_AIM.x) * k, y: h0, z: -120 * k, vx: -40, vy: -Math.max(128, 0.95 * Math.sqrt(2 * SIM_CFG.M * G / (rho(h0) * CD_BELLY * D * L * 0.85))), vz: 3,
      pitch: 90, side: 0, nEng: 0, thr: 0, flipT: 0, landedT: 0,
      flap: 0, tdV: 0, ign: [0, 0, 0], maxQ: 0, events: []
    };
  }
  // Salta al tramo final de caída (≈ 20 s antes del giro)
  // Avanza la simulación completa hasta 2400 m (≈ 20 s antes del giro)
  function nearFlip(S, hTarget = 2400, h0 = 6000) {
    Object.assign(S, create(h0));
    while (S.y > hTarget) step(S, 1 / 60);
    S.events.length = 0;
    return S;
  }
  function bodyAxis(S) {
    const p = S.pitch * DEG, s = S.side;
    return [Math.sin(p), Math.cos(p) * Math.cos(s), Math.cos(p) * Math.sin(s)];
  }
  function step(S, dt) {
    M = SIM_CFG.M; H_IGN = SIM_CFG.hIgn;
    if (S.phase === 3) { S.landedT += dt; S.t += dt; S.thr = 0; S.nEng = 0; return; }
    S.t += dt;
    const h = S.y - PAD.y;
    let [bx, by, bz] = bodyAxis(S);
    // --- aerodinámica
    const v = Math.hypot(S.vx, S.vy, S.vz);
    let fx = 0, fy = -M * G, fz = 0;
    if (v > 0.01) {
      const cosA = (S.vx * bx + S.vy * by + S.vz * bz) / v;
      const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
      const CdA = CD_BELLY * D * L * 0.85 * sinA + 0.6 * Math.PI * (D / 2) ** 2 * Math.abs(cosA);
      const q = 0.5 * rho(S.y) * v * v;
      S.maxQ = Math.max(S.maxQ, q); S.q = q;
      fx -= q * CdA * S.vx / v; fy -= q * CdA * S.vy / v; fz -= q * CdA * S.vz / v;
    }
    let T = 0;
    if (S.phase === 0) {
      // Caída panza abajo; los flaps dan sustentación lateral limitada
      // punto de mira: el giro empuja hacia +x, así que se llega con velocidad hacia el pad
      const aim = SIM_AIM.x, vAim = SIM_AIM.v;
      const tgo = Math.max((h - H_IGN) / Math.max(-S.vy, 20), 3);
      // lejos: ir al punto de mira; en los últimos segundos: llegar con la velocidad lateral nominal (-19 m/s) para que el giro la anule
      const vPos = clamp((PAD.x + aim - S.x) / tgo, -70, 20);
      const vxDes = lerp(vAim, vPos, clamp((tgo - 4) / 10, 0, 1));
      const vzDes = clamp((PAD.z - S.z) / tgo, -30, 30);
      let ax = 0.6 * (vxDes - S.vx) - fx / M;
      let az = 0.6 * (vzDes - S.vz) - fz / M;
      const am = Math.hypot(ax, az), lim = 6.0;
      if (am > lim) { ax *= lim / am; az *= lim / am; }
      fx += M * ax; fz += M * az;
      S.pitch += (90 - ax * 2.5 - S.pitch) * Math.min(1, dt * 1.5);
      S.side += (-az * 0.02 - S.side) * Math.min(1, dt * 1.5);
      S.flap = ax;
      if (h <= H_IGN) { S.phase = 1; S.flipT = 0; S.p0 = S.pitch; S.events.push(['ign', S.t]); }
    } else if (S.phase === 1 || S.phase === 2) {
      const hh = Math.max(h, 0);
      // perfil de velocidad vertical deseada (quemado de aterrizaje)
      const AP = 2.4, sq = Math.sqrt(2 * AP * hh);
      const vdes = -(0.7 + sq);
      const ff = Math.min(AP * Math.max(-S.vy, 0) / Math.max(sq, 1.2), 12);
      const ay = Math.max(G + ff + 2.6 * (vdes - S.vy), 0.3);
      let ax = 0, az = 0;
      if (S.phase === 1) {
        // Giro: los Raptor encienden y la nave rota de panza a vertical con sobrepaso
        S.flipT += dt;
        const ft = S.flipT, p0 = S.p0 ?? 90, u = (ft - F_LEAD) / F_ROT, u2 = (ft - F_LEAD - F_ROT) / F_SET;
        if (ft < F_LEAD) { S.pitch = p0; S.pAcc = 0; }
        else if (u < 1) { S.pitch = p0 + (F_OV - p0) * s5(u); S.pAcc = (F_OV - p0) * s5a(u) / (F_ROT * F_ROT); }
        else { S.pitch = F_OV * (1 - s5(u2)); S.pAcc = -F_OV * s5a(u2) / (F_SET * F_SET); }
        S.side *= (1 - dt);
        const byNow = Math.max(Math.cos(S.pitch * DEG), 0.25);
        let Treq = M * ay / byNow;
        if (ft < 1.2) { S.nEng = 3; Treq = 3 * TMIN * TMAX; }
        else {
          let n = clamp(Math.ceil(Treq / (0.95 * TMAX)), 1, 3);
          if (n < S.nEng) { S.events.push(['eng' + n, S.t]); S.nEng = n; }
        }
        // el empuje no debe acelerar la nave lateralmente más de lo necesario para frenar su deriva
        const sp = Math.abs(Math.sin(S.pitch * DEG));
        const hvAlong = S.vx;                       // el empuje empuja hacia +x mientras está inclinada
        const aHmax = Math.max(0, -hvAlong) * 0.9 + 2.5;
        if (sp > 0.05) Treq = Math.min(Treq, M * aHmax / sp);
        S.thr = clamp(Treq / (S.nEng * TMAX), TMIN, 1);
        if (ft < F_LEAD) S.thr = TMIN * (0.15 + 0.85 * ss(ft / F_LEAD)); // arranque progresivo de los Raptor (todavía acostada)
        T = S.nEng * S.thr * TMAX;
        if (ft >= FLIP_T) { S.phase = 2; S.events.push(['flipEnd', S.t]); }
      } else {
        const kp = 0.12, kd = 0.8;
        ax = kp * (PAD.x - S.x) - kd * S.vx;
        az = kp * (PAD.z - S.z) - kd * S.vz;
        const hlim = hh < 6 ? 0.5 : 3.5;
        const am = Math.hypot(ax, az);
        if (am > hlim) { ax *= hlim / am; az *= hlim / am; }
        const axN = ax - fx / M, ayN = ay - (fy / M + G), azN = az - fz / M;
        const tmax = (3 + 17 * Math.min(1, hh / 130)) * DEG;  // casi vertical cerca del suelo
        const tilt = Math.atan2(Math.hypot(axN, azN), Math.max(ayN, 0.3));
        const k = tilt > tmax ? Math.tan(tmax) / Math.tan(tilt) : 1;
        const dX = axN * k, dZ = azN * k, dY = Math.max(ayN, 0.3);
        const pDes = Math.atan2(dX, Math.hypot(dY, dZ)) / DEG;
        const sDes = Math.atan2(dZ, dY);
      S.pErr = pDes - S.pitch; S.sErr = (sDes - S.side) / DEG;   // para el vectorizado de los motores
        const rl = 14 * dt, kk = Math.min(1, dt * 3);        // suave: primer orden y tope de 14°/s
        S.pitch += clamp((pDes - S.pitch) * kk, -rl, rl);
        S.side += clamp((sDes - S.side) * kk, -rl * DEG, rl * DEG);
        const Treq = M * Math.hypot(dX, dY, dZ);
        let n = clamp(Math.ceil(Treq / (0.95 * TMAX)), 1, 3);
        if (n < S.nEng) { S.events.push(['eng' + n, S.t]); S.nEng = n; }
        else if (n > S.nEng && Treq > S.nEng * TMAX) S.nEng = n;
        S.thr = clamp(Treq / (S.nEng * TMAX), TMIN, 1);
        T = S.nEng * S.thr * TMAX;
      }
    }
    // telemetría: empuje, carga g (fuerzas no gravitatorias), propelente consumido
    S.T = T; S.prop = (S.prop || 0) + T / ISP_G0 * dt;
    if (T > 0) {
      [bx, by, bz] = bodyAxis(S);
      fx += T * bx; fy += T * by; fz += T * bz;
    }
    S.gLoad = Math.hypot(fx, fy + M * G, fz) / (M * G); S.maxG = Math.max(S.maxG || 0, S.gLoad);
    S.vx += fx / M * dt; S.vy += fy / M * dt; S.vz += fz / M * dt;
    S.x += S.vx * dt; S.y += S.vy * dt; S.z += S.vz * dt;
    const gnd = Math.hypot(S.x - PAD.x, S.z - PAD.z) < 26 ? PAD.y : 0;
    if (S.y <= gnd) {
      S.tdV = Math.hypot(S.vx, S.vy, S.vz);
      S.y = gnd; S.vx = S.vy = S.vz = 0; S.phase = 3; S.nEng = 0; S.thr = 0;
      S.pitch = 0; S.side = 0;
      S.events.push(['touchdown', S.t]);
    }
  }
  // reajusta el punto de mira de la caída panza abajo cuando cambian masa o altura de encendido
  function autoTune(h0 = 6000) {
    // busca el punto de mira y la velocidad lateral con que la nave llega al giro (el empuje del giro la compensa)
    const run = (st = 1 / 20) => { const S = create(h0); while (S.phase < 3 && S.t < 900) step(S, st); return Math.hypot(S.x, S.z) + 8 * S.tdV + (S.phase < 3 ? 1e4 : 0); };
    let best = null;
    for (const v of [-22, -32, -42, -50]) { SIM_AIM.v = v;
      for (let x = -600; x <= 400; x += 50) { SIM_AIM.x = x; const e = run(); if (!best || e < best.e) best = { x, v, e }; } }
    SIM_AIM.v = best.v;
    for (let v = best.v - 4; v <= best.v + 4; v += 4) { SIM_AIM.v = v;
      for (let x = best.x - 30; x <= best.x + 30; x += 15) { SIM_AIM.x = x; const e = run(1 / 60); if (e < best.e || (best.fine !== true)) { if (e < best.e || best.fine !== true) best = { x, v, e, fine: true }; } } }
    for (let x = best.x - 8; x <= best.x + 8; x += 4) { SIM_AIM.v = best.v; SIM_AIM.x = x; const e = run(1 / 60); if (e < best.e) best = { x, v: best.v, e, fine: true }; }
    SIM_AIM.x = best.x; SIM_AIM.v = best.v; return best;
  }
  return { create, nearFlip, step, autoTune, bodyAxis, PAD, TMAX, L, D, G, get M() { return SIM_CFG.M; } };
})();
// ===== FIN SIM-CORE =====
if (typeof module !== 'undefined') module.exports = { SIM, SIM_AIM, SIM_CFG };
