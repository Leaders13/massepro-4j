/* FORGE — Moteur 3D Temps Réel Interactif (v21) :
   - Vraie scène 3D temps réel (60 FPS, projection perspective, faces 3D ombrées Z-sorted, caméra orbitale 360° au doigt)
   - 4 monuments 3D procéduraux : Tour Eiffel, Col du Galibier (relief alpin 3D), Butte Montmartre (escaliers + dômes), Burj Khalifa
   - Personnage 3D animé qui marche/grimpe réellement sur le parcours en fonction de ta vitesse & pente + traînée néon
   - Feux d'artifice 3D physiques + ondes de choc 3D à chaque palier franchi (0 dépendance externe, 100 % offline) */
window.FORGE_SUMMIT_3D = (() => {
  'use strict';

  /* ---------- 3D Vector & Projection Math ---------- */
  function rotatePoint(p, yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x1 = p.x * cy - p.z * sy;
    const z1 = p.x * sy + p.z * cy;
    const y2 = p.y * cp - z1 * sp;
    const z2 = p.y * sp + z1 * cp;
    return { x: x1, y: y2, z: z2 };
  }

  function projectPoint(p, yaw, pitch, camY, camDist, cx, cy, fov) {
    const rel = { x: p.x, y: p.y - camY, z: p.z };
    const r = rotatePoint(rel, yaw, pitch);
    const z = r.z + camDist;
    if (z <= 0.35) return null;
    const s = fov / z;
    return { x: cx + r.x * s, y: cy - r.y * s, z, s };
  }

  function shadeColor(rgb, lightIntensity, emissive = 0) {
    const k = Math.max(0.18, Math.min(1.35, lightIntensity + emissive));
    const r = Math.min(255, Math.round(rgb[0] * k));
    const g = Math.min(255, Math.round(rgb[1] * k));
    const b = Math.min(255, Math.round(rgb[2] * k));
    return `rgb(${r},${g},${b})`;
  }

  function computeFaceLight(a, b, c) {
    const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
    const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    // Key light from upper-right-front
    const dot = Math.abs(nx * 0.48 + ny * 0.72 + nz * 0.50);
    return 0.34 + dot * 0.72;
  }

  function addBoxFaces(faces, cx, cy, cz, sx, sy, sz, rgb, stroke = 'rgba(255,255,255,0.12)', emissive = 0) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const v = [
      { x: cx - hx, y: cy - hy, z: cz - hz },
      { x: cx + hx, y: cy - hy, z: cz - hz },
      { x: cx + hx, y: cy + hy, z: cz - hz },
      { x: cx - hx, y: cy + hy, z: cz - hz },
      { x: cx - hx, y: cy - hy, z: cz + hz },
      { x: cx + hx, y: cy - hy, z: cz + hz },
      { x: cx + hx, y: cy + hy, z: cz + hz },
      { x: cx - hx, y: cy + hy, z: cz + hz }
    ];
    const quads = [
      [0, 1, 2, 3], [5, 4, 7, 6],
      [4, 0, 3, 7], [1, 5, 6, 2],
      [3, 2, 6, 7]
    ];
    quads.forEach(q => {
      faces.push({
        pts: [v[q[0]], v[q[1]], v[q[2]], v[q[3]]],
        rgb, stroke, emissive
      });
    });
  }

  function addTaperedPrism(faces, y0, y1, r0, r1, sides, rgb, stroke, emissive = 0, rotOffset = 0) {
    const bot = [], top = [];
    for (let i = 0; i < sides; i++) {
      const a = rotOffset + (i / sides) * Math.PI * 2;
      bot.push({ x: Math.cos(a) * r0, y: y0, z: Math.sin(a) * r0 });
      top.push({ x: Math.cos(a) * r1, y: y1, z: Math.sin(a) * r1 });
    }
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      faces.push({ pts: [bot[i], bot[j], top[j], top[i]], rgb, stroke, emissive });
    }
    if (r1 > 0.05) {
      faces.push({ pts: top, rgb: [Math.min(255, rgb[0] + 22), Math.min(255, rgb[1] + 22), Math.min(255, rgb[2] + 22)], stroke, emissive });
    }
  }

  function addDome(faces, cx, baseY, cz, radius, height, rgb, stroke) {
    const rings = 4, segs = 10;
    for (let r = 0; r < rings; r++) {
      const t0 = (r / rings) * (Math.PI / 2);
      const t1 = ((r + 1) / rings) * (Math.PI / 2);
      const y0 = baseY + Math.sin(t0) * height;
      const y1 = baseY + Math.sin(t1) * height;
      const rad0 = Math.cos(t0) * radius;
      const rad1 = Math.cos(t1) * radius;
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2;
        const a1 = ((s + 1) / segs) * Math.PI * 2;
        faces.push({
          pts: [
            { x: cx + Math.cos(a0) * rad0, y: y0, z: cz + Math.sin(a0) * rad0 },
            { x: cx + Math.cos(a1) * rad0, y: y0, z: cz + Math.sin(a1) * rad0 },
            { x: cx + Math.cos(a1) * rad1, y: y1, z: cz + Math.sin(a1) * rad1 },
            { x: cx + Math.cos(a0) * rad1, y: y1, z: cz + Math.sin(a0) * rad1 }
          ],
          rgb, stroke, emissive: 0.06
        });
      }
    }
  }

  /* ============================================================
     PROCEDURAL 3D MONUMENT BUILDERS (GEOMETRY + CLIMB PATH)
     ============================================================ */
  function buildSummitScene(summitId) {
    const faces = [];
    const struts = []; // 3D structural glowing lines
    const path = [];   // 3D climb path points [{x,y,z}] from t=0..1
    const deckHeights = []; // Normalized 0..1 milestone visual rings
    let maxH = 6.2;

    if (summitId === 'eiffel') {
      maxH = 6.6;
      // Pedestal
      addBoxFaces(faces, 0, -0.18, 0, 4.4, 0.36, 4.4, [24, 30, 42], 'rgba(148,163,184,0.25)');
      // 4 Curved Eiffel Legs (lower -> 1st -> 2nd -> spire)
      const legCorners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      const levels = [
        { y: 0.0, r: 1.75, w: 0.34 },
        { y: 1.35, r: 1.18, w: 0.28 },
        { y: 2.55, r: 0.72, w: 0.22 },
        { y: 4.55, r: 0.34, w: 0.14 },
        { y: 6.25, r: 0.14, w: 0.09 }
      ];
      for (let li = 0; li < levels.length - 1; li++) {
        const L0 = levels[li], L1 = levels[li + 1];
        legCorners.forEach(([sx, sz]) => {
          const p0 = { x: sx * L0.r, y: L0.y, z: sz * L0.r };
          const p1 = { x: sx * L1.r, y: L1.y, z: sz * L1.r };
          const w0 = L0.w, w1 = L1.w;
          const col = li < 2 ? [178, 138, 86] : [206, 166, 108];
          faces.push({
            pts: [
              { x: p0.x - w0, y: p0.y, z: p0.z },
              { x: p0.x + w0, y: p0.y, z: p0.z },
              { x: p1.x + w1, y: p1.y, z: p1.z },
              { x: p1.x - w1, y: p1.y, z: p1.z }
            ],
            rgb: col, stroke: 'rgba(253,224,71,0.32)', emissive: 0.12
          });
          faces.push({
            pts: [
              { x: p0.x, y: p0.y, z: p0.z - w0 },
              { x: p0.x, y: p0.y, z: p0.z + w0 },
              { x: p1.x, y: p1.y, z: p1.z + w1 },
              { x: p1.x, y: p1.y, z: p1.z - w1 }
            ],
            rgb: [col[0] - 18, col[1] - 16, col[2] - 12], stroke: 'rgba(253,224,71,0.28)', emissive: 0.1
          });
        });
        // Cross lattice struts between legs
        for (let c = 0; c < 4; c++) {
          const a = legCorners[c], b = legCorners[(c + 1) % 4];
          struts.push({
            a: { x: a[0] * L0.r, y: L0.y, z: a[1] * L0.r },
            b: { x: b[0] * L1.r, y: L1.y, z: b[1] * L1.r },
            color: 'rgba(251,191,36,0.34)'
          });
          struts.push({
            a: { x: b[0] * L0.r, y: L0.y, z: b[1] * L0.r },
            b: { x: a[0] * L1.r, y: L1.y, z: a[1] * L1.r },
            color: 'rgba(251,191,36,0.34)'
          });
        }
      }
      // 3 Observation Decks (1st, 2nd, Summit)
      addBoxFaces(faces, 0, 1.35, 0, 2.75, 0.22, 2.75, [212, 168, 92], 'rgba(254,240,138,0.55)', 0.18);
      addBoxFaces(faces, 0, 2.55, 0, 1.78, 0.20, 1.78, [224, 178, 98], 'rgba(254,240,138,0.6)', 0.22);
      addBoxFaces(faces, 0, 6.22, 0, 0.56, 0.26, 0.56, [245, 200, 110], 'rgba(254,240,138,0.75)', 0.35);
      // Spire antenna
      struts.push({ a: { x: 0, y: 6.35, z: 0 }, b: { x: 0, y: 7.05, z: 0 }, color: '#fde047', width: 2.5 });
      deckHeights.push(1.35 / maxH, 2.55 / maxH, 4.65 / maxH, 6.25 / maxH);

      // Spiral 3D Climb Path hugging the Eiffel silhouette
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const y = t * 6.25;
        const rad = 1.9 * Math.pow(1 - t * 0.84, 1.35) + 0.18;
        const ang = t * Math.PI * 5.2;
        path.push({ x: Math.cos(ang) * rad, y, z: Math.sin(ang) * rad });
      }
    } else if (summitId === 'galibier') {
      maxH = 4.6;
      // 3D Sculpted Alpine Mountain Heightfield (12x12 triangulated mesh)
      const N = 12;
      const size = 6.2;
      const grid = [];
      const heightAt = (nx, nz) => {
        const d = Math.hypot(nx, nz);
        const mainPeak = Math.max(0, 4.35 * Math.exp(-d * d * 2.15));
        const ridge1 = Math.max(0, 1.65 * Math.exp(-((nx - 0.42) ** 2 * 5 + (nz + 0.28) ** 2 * 4)));
        const ridge2 = Math.max(0, 1.45 * Math.exp(-((nx + 0.46) ** 2 * 4.5 + (nz - 0.3) ** 2 * 5)));
        const crag = 0.22 * Math.sin(nx * 9.5) * Math.cos(nz * 8.5) * Math.max(0, 1 - d);
        return Math.max(0, mainPeak + ridge1 + ridge2 + crag);
      };
      for (let r = 0; r <= N; r++) {
        const row = [];
        for (let c = 0; c <= N; c++) {
          const nx = (c / N - 0.5) * 2;
          const nz = (r / N - 0.5) * 2;
          row.push({ x: nx * (size / 2), y: heightAt(nx, nz), z: nz * (size / 2) });
        }
        grid.push(row);
      }
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const p00 = grid[r][c], p10 = grid[r][c + 1], p01 = grid[r + 1][c], p11 = grid[r + 1][c + 1];
          const addTri = (a, b, cPt) => {
            const avgY = (a.y + b.y + cPt.y) / 3;
            let rgb;
            if (avgY > 2.85) rgb = [226, 236, 248];        // Snow peak
            else if (avgY > 1.75) rgb = [108, 122, 146];   // High alpine rock
            else if (avgY > 0.65) rgb = [62, 78, 96];      // Mid slate
            else rgb = [38, 58, 54];                        // Valley pine base
            faces.push({ pts: [a, b, cPt], rgb, stroke: 'rgba(255,255,255,0.09)', emissive: avgY > 3.1 ? 0.1 : 0 });
          };
          addTri(p00, p10, p11);
          addTri(p00, p11, p01);
        }
      }
      // Winding switchback road climbing the 3D alpine terrain up to the peak
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const rad = (1 - t) * 0.85;
        const ang = t * Math.PI * 3.8 + Math.sin(t * Math.PI * 7) * 0.35;
        const nx = Math.cos(ang) * rad;
        const nz = Math.sin(ang) * rad;
        const y = heightAt(nx, nz) + 0.12;
        path.push({ x: nx * (size / 2), y, z: nz * (size / 2) });
      }
      deckHeights.push(0.25, 0.5, 0.76, 1.0);
    } else if (summitId === 'burj') {
      maxH = 7.0;
      addBoxFaces(faces, 0, -0.15, 0, 4.6, 0.3, 4.6, [18, 26, 38], 'rgba(56,189,248,0.28)');
      // Stepped iconic Burj Khalifa setbacks (7 cascading hexagonal tiers + glowing spire)
      const tiers = [
        { y0: 0.0, y1: 1.0, r0: 1.55, r1: 1.42, rgb: [56, 86, 114] },
        { y0: 1.0, y1: 2.0, r0: 1.24, r1: 1.14, rgb: [70, 106, 138] },
        { y0: 2.0, y1: 3.05, r0: 0.98, r1: 0.90, rgb: [86, 128, 164] },
        { y0: 3.05, y1: 4.05, r0: 0.74, r1: 0.67, rgb: [108, 152, 188] },
        { y0: 4.05, y1: 4.95, r0: 0.52, r1: 0.46, rgb: [132, 178, 212] },
        { y0: 4.95, y1: 5.75, r0: 0.34, r1: 0.28, rgb: [164, 206, 236] },
        { y0: 5.75, y1: 6.45, r0: 0.18, r1: 0.08, rgb: [210, 236, 255] }
      ];
      tiers.forEach((tr, idx) => {
        addTaperedPrism(faces, tr.y0, tr.y1, tr.r0, tr.r1, 6, tr.rgb, 'rgba(125,211,252,0.4)', 0.1 + idx * 0.03, idx * 0.35);
      });
      struts.push({ a: { x: 0, y: 6.45, z: 0 }, b: { x: 0, y: 7.25, z: 0 }, color: '#7dd3fc', width: 2.6 });
      deckHeights.push(0.24, 0.55, 0.78, 0.96);

      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const y = t * 6.55;
        const rad = 1.65 * Math.pow(1 - t * 0.88, 1.15) + 0.14;
        const ang = t * Math.PI * 5.8;
        path.push({ x: Math.cos(ang) * rad, y, z: Math.sin(ang) * rad });
      }
    } else {
      // Butte Montmartre & Sacré-Cœur 3D
      maxH = 4.9;
      // Terraced green-slate hillside
      addTaperedPrism(faces, 0.0, 0.85, 2.9, 2.35, 8, [44, 72, 62], 'rgba(134,239,172,0.18)', 0.02, Math.PI / 8);
      addTaperedPrism(faces, 0.85, 1.75, 2.28, 1.78, 8, [52, 86, 72], 'rgba(134,239,172,0.22)', 0.03, Math.PI / 8);
      addTaperedPrism(faces, 1.75, 2.35, 1.7, 1.48, 8, [88, 92, 102], 'rgba(253,224,71,0.22)', 0.05, Math.PI / 8);
      // Sacré-Cœur Basilica body + central dome + 2 side domes + bell tower
      addBoxFaces(faces, 0, 2.75, 0, 1.55, 0.85, 1.25, [224, 214, 196], 'rgba(254,243,199,0.45)', 0.14);
      addDome(faces, 0, 3.16, 0, 0.48, 0.95, [242, 232, 212], 'rgba(254,243,199,0.5)');
      addDome(faces, -0.58, 3.16, 0.18, 0.24, 0.52, [232, 222, 202], 'rgba(254,243,199,0.4)');
      addDome(faces, 0.58, 3.16, 0.18, 0.24, 0.52, [232, 222, 202], 'rgba(254,243,199,0.4)');
      addBoxFaces(faces, 0, 3.35, -0.68, 0.36, 1.25, 0.36, [234, 224, 205], 'rgba(254,243,199,0.45)', 0.16);
      addDome(faces, 0, 3.96, -0.68, 0.19, 0.42, [248, 238, 218], 'rgba(254,243,199,0.5)');
      deckHeights.push(0.31, 0.65, 1.0);

      // Zigzagging illuminated staircases climbing the hill to the Basilica parvis
      const steps = 56;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const y = t * 2.55 + (t > 0.78 ? (t - 0.78) * 6.5 : 0);
        const rad = t < 0.78 ? (2.75 - t * 1.65) : Math.max(0.25, 1.46 * (1 - (t - 0.78) / 0.25));
        const ang = -Math.PI * 0.2 + t * Math.PI * 3.1;
        path.push({ x: Math.cos(ang) * rad, y: Math.min(4.25, y), z: Math.sin(ang) * rad });
      }
    }

    return { faces, struts, path, deckHeights, maxH };
  }

  /* ============================================================
     INTERACTIVE 3D CANVAS CONTROLLER
     ============================================================ */
  function createController(canvas, initialSummitId) {
    const ctx2d = canvas.getContext('2d');
    let summitId = initialSummitId || 'eiffel';
    let scene = buildSummitScene(summitId);
    let progress = 0;     // 0..1
    let speedKmh = 4.0;
    let paused = false;
    let destroyed = false;
    let rafId = null;

    // Camera state (auto-orbit + user drag)
    let yaw = 0.65;
    let pitch = 0.34;
    let dragging = false;
    let lastPtrX = 0, lastPtrY = 0;
    let yawVel = 0;
    let userTouchedUntil = 0;

    // 3D Starfield + Drifting Clouds + Milestone Fireworks/Shockwaves
    const stars = Array.from({ length: 42 }, () => ({
      x: Math.random(), y: Math.random() * 0.68,
      r: 0.7 + Math.random() * 1.4,
      tw: Math.random() * Math.PI * 2
    }));
    const clouds = Array.from({ length: 6 }, (_, i) => ({
      ang: (i / 6) * Math.PI * 2,
      rad: 2.3 + (i % 3) * 0.75,
      y: 1.4 + (i % 4) * 1.15,
      size: 20 + (i % 3) * 10
    }));
    const particles3d = []; // { x, y, z, vx, vy, vz, life, maxLife, color, size }
    const shockwaves3d = []; // { y, r, maxR, life, color }

    function samplePath(t) {
      const pts = scene.path;
      if (!pts.length) return { x: 0, y: 0, z: 0 };
      const clamped = Math.max(0, Math.min(1, t));
      const f = clamped * (pts.length - 1);
      const i0 = Math.floor(f);
      const i1 = Math.min(pts.length - 1, i0 + 1);
      const a = f - i0;
      return {
        x: pts[i0].x + (pts[i1].x - pts[i0].x) * a,
        y: pts[i0].y + (pts[i1].y - pts[i0].y) * a,
        z: pts[i0].z + (pts[i1].z - pts[i0].z) * a
      };
    }

    function spawnFireworks(isFinal = false) {
      const origin = samplePath(Math.max(0.08, progress));
      const count = isFinal ? 75 : 48;
      const palette = isFinal
        ? ['#fde047', '#fbbf24', '#4ade80', '#f87171', '#38bdf8', '#ffffff']
        : ['#4ade80', '#fde047', '#38bdf8', '#c084fc', '#fb923c'];
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (isFinal ? 2.6 : 1.9) * (0.45 + Math.random() * 0.85);
        particles3d.push({
          x: origin.x,
          y: origin.y + 0.35,
          z: origin.z,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.abs(Math.cos(phi)) * spd + 1.1,
          vz: Math.sin(phi) * Math.sin(theta) * spd,
          life: 1,
          maxLife: 1.4 + Math.random() * 0.9,
          color: palette[i % palette.length],
          size: 2.2 + Math.random() * 2.6
        });
      }
      shockwaves3d.push({
        y: origin.y + 0.1,
        r: 0.25,
        maxR: isFinal ? 4.4 : 3.2,
        life: 1,
        color: isFinal ? '#fde047' : '#4ade80'
      });
    }

    // Touch / Mouse 360° Orbit Drag
    const onDown = (e) => {
      dragging = true;
      const pt = e.touches ? e.touches[0] : e;
      lastPtrX = pt.clientX;
      lastPtrY = pt.clientY;
      userTouchedUntil = performance.now() + 4500;
    };
    const onMove = (e) => {
      if (!dragging) return;
      const pt = e.touches ? e.touches[0] : e;
      const dx = pt.clientX - lastPtrX;
      const dy = pt.clientY - lastPtrY;
      lastPtrX = pt.clientX;
      lastPtrY = pt.clientY;
      yaw += dx * 0.011;
      pitch = Math.max(0.08, Math.min(0.88, pitch + dy * 0.007));
      yawVel = dx * 0.006;
      userTouchedUntil = performance.now() + 4500;
    };
    const onUp = () => { dragging = false; };

    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    canvas.addEventListener('touchstart', onDown, { passive: true });
    canvas.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);

    let lastFrameTs = performance.now();

    function drawAnimated3DClimber(pos, prevPos, nowSec, projFn) {
      const pBase = projFn(pos);
      if (!pBase) return;
      const scale = Math.max(0.55, Math.min(1.65, pBase.s / 55));
      const cadence = paused ? 0 : (speedKmh * 2.15);
      const stride = Math.sin(nowSec * cadence) * 6.5 * scale;
      const bob = Math.abs(Math.cos(nowSec * cadence)) * 2.2 * scale;
      const x = pBase.x;
      const y = pBase.y - bob;

      // Glowing ground halo beneath climber
      ctx2d.save();
      const grad = ctx2d.createRadialGradient(x, pBase.y + 2, 1, x, pBase.y + 2, 18 * scale);
      grad.addColorStop(0, 'rgba(74,222,128,0.85)');
      grad.addColorStop(1, 'rgba(74,222,128,0)');
      ctx2d.fillStyle = grad;
      ctx2d.beginPath();
      ctx2d.arc(x, pBase.y + 2, 18 * scale, 0, Math.PI * 2);
      ctx2d.fill();

      // Animated neon runner/climber silhouette
      ctx2d.strokeStyle = '#ffffff';
      ctx2d.lineWidth = Math.max(2, 2.6 * scale);
      ctx2d.lineCap = 'round';
      ctx2d.shadowColor = '#4ade80';
      ctx2d.shadowBlur = 10;

      const hipY = y - 10 * scale;
      const shY = y - 20 * scale;
      const headY = y - 25 * scale;
      // Legs
      ctx2d.beginPath();
      ctx2d.moveTo(x, hipY);
      ctx2d.lineTo(x + stride, y);
      ctx2d.moveTo(x, hipY);
      ctx2d.lineTo(x - stride, y);
      // Torso (slight forward incline lean!)
      ctx2d.moveTo(x, hipY);
      ctx2d.lineTo(x + 2 * scale, shY);
      // Arms
      ctx2d.moveTo(x + 2 * scale, shY + 1 * scale);
      ctx2d.lineTo(x + 2 * scale - stride * 0.8, shY + 8 * scale);
      ctx2d.moveTo(x + 2 * scale, shY + 1 * scale);
      ctx2d.lineTo(x + 2 * scale + stride * 0.8, shY + 8 * scale);
      ctx2d.stroke();

      // Head
      ctx2d.fillStyle = '#4ade80';
      ctx2d.beginPath();
      ctx2d.arc(x + 2.5 * scale, headY, 3.6 * scale, 0, Math.PI * 2);
      ctx2d.fill();
      ctx2d.restore();
    }

    function renderFrame(ts) {
      if (destroyed) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastFrameTs) / 1000));
      lastFrameTs = ts;
      const nowSec = ts / 1000;

      // Resize canvas cleanly to crisp devicePixelRatio
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const rectW = Math.max(280, canvas.clientWidth || 320);
      const rectH = Math.max(210, canvas.clientHeight || 240);
      if (canvas.width !== Math.round(rectW * dpr) || canvas.height !== Math.round(rectH * dpr)) {
        canvas.width = Math.round(rectW * dpr);
        canvas.height = Math.round(rectH * dpr);
      }
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Camera smooth auto-orbit & altitude tracking
      if (!dragging) {
        if (ts > userTouchedUntil) {
          yaw += dt * 0.32;
        } else {
          yaw += yawVel;
          yawVel *= 0.92;
        }
      }

      const climberPos = samplePath(progress);
      const targetCamY = Math.max(1.5, Math.min(scene.maxH * 0.62, scene.maxH * 0.34 + climberPos.y * 0.42));
      const camDist = scene.maxH > 5.8 ? 9.6 : 7.8;
      const cx = rectW / 2;
      const cy = rectH * 0.57;
      const fov = Math.min(rectW, rectH) * 1.48;
      const proj = (pt) => projectPoint(pt, yaw, pitch, targetCamY, camDist, cx, cy, fov);

      // 1. Night Studio Sky Gradient + Subtle Stars
      const bg = ctx2d.createRadialGradient(cx, rectH * 0.35, 10, cx, rectH * 0.5, rectW * 0.85);
      bg.addColorStop(0, '#162033');
      bg.addColorStop(0.55, '#0b1019');
      bg.addColorStop(1, '#06080c');
      ctx2d.fillStyle = bg;
      ctx2d.fillRect(0, 0, rectW, rectH);

      stars.forEach(st => {
        const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(nowSec * 1.7 + st.tw));
        ctx2d.fillStyle = `rgba(226,232,240,${a.toFixed(2)})`;
        ctx2d.beginPath();
        ctx2d.arc(st.x * rectW, st.y * rectH, st.r, 0, Math.PI * 2);
        ctx2d.fill();
      });

      // 2. 3D Floor Radar Grid
      ctx2d.strokeStyle = 'rgba(56,189,248,0.12)';
      ctx2d.lineWidth = 1;
      for (let g = -3; g <= 3; g++) {
        const a = proj({ x: g, y: -0.02, z: -3 });
        const b = proj({ x: g, y: -0.02, z: 3 });
        if (a && b) { ctx2d.beginPath(); ctx2d.moveTo(a.x, a.y); ctx2d.lineTo(b.x, b.y); ctx2d.stroke(); }
        const c = proj({ x: -3, y: -0.02, z: g });
        const d = proj({ x: 3, y: -0.02, z: g });
        if (c && d) { ctx2d.beginPath(); ctx2d.moveTo(c.x, c.y); ctx2d.lineTo(d.x, d.y); ctx2d.stroke(); }
      }

      // 3. Drifting 3D Soft Clouds
      clouds.forEach(cl => {
        const a = cl.ang + nowSec * 0.08;
        const cp = proj({ x: Math.cos(a) * cl.rad, y: cl.y, z: Math.sin(a) * cl.rad });
        if (!cp) return;
        const r = cl.size * (cp.s / 55);
        const cg = ctx2d.createRadialGradient(cp.x, cp.y, 1, cp.x, cp.y, r);
        cg.addColorStop(0, 'rgba(148,163,184,0.14)');
        cg.addColorStop(1, 'rgba(148,163,184,0)');
        ctx2d.fillStyle = cg;
        ctx2d.beginPath();
        ctx2d.arc(cp.x, cp.y, r, 0, Math.PI * 2);
        ctx2d.fill();
      });

      // 4. Depth-Sorted Shaded 3D Monument Faces
      const drawList = [];
      for (let i = 0; i < scene.faces.length; i++) {
        const f = scene.faces[i];
        const pPts = [];
        let zSum = 0;
        let ok = true;
        for (let k = 0; k < f.pts.length; k++) {
          const pp = proj(f.pts[k]);
          if (!pp) { ok = false; break; }
          pPts.push(pp);
          zSum += pp.z;
        }
        if (!ok) continue;
        const light = computeFaceLight(f.pts[0], f.pts[1], f.pts[2]);
        // Boost glow if climber has already reached this altitude!
        const avgY = f.pts.reduce((s, p) => s + p.y, 0) / f.pts.length;
        const litBoost = avgY <= climberPos.y + 0.15 ? 0.18 : 0;
        drawList.push({
          z: zSum / pPts.length,
          pts: pPts,
          fill: shadeColor(f.rgb, light, (f.emissive || 0) + litBoost),
          stroke: f.stroke
        });
      }
      drawList.sort((a, b) => b.z - a.z);

      for (let i = 0; i < drawList.length; i++) {
        const df = drawList[i];
        ctx2d.beginPath();
        ctx2d.moveTo(df.pts[0].x, df.pts[0].y);
        for (let k = 1; k < df.pts.length; k++) ctx2d.lineTo(df.pts[k].x, df.pts[k].y);
        ctx2d.closePath();
        ctx2d.fillStyle = df.fill;
        ctx2d.fill();
        if (df.stroke) {
          ctx2d.strokeStyle = df.stroke;
          ctx2d.lineWidth = 0.75;
          ctx2d.stroke();
        }
      }

      // 5. 3D Structural Struts & Searchlight Beacon (Eiffel / Burj)
      scene.struts.forEach(st => {
        const a = proj(st.a), b = proj(st.b);
        if (!a || !b) return;
        ctx2d.strokeStyle = st.color;
        ctx2d.lineWidth = st.width || 1.1;
        ctx2d.beginPath();
        ctx2d.moveTo(a.x, a.y);
        ctx2d.lineTo(b.x, b.y);
        ctx2d.stroke();
      });

      if (summitId === 'eiffel' || summitId === 'burj') {
        const tip = proj({ x: 0, y: summitId === 'eiffel' ? 6.45 : 6.95, z: 0 });
        if (tip) {
          ctx2d.save();
          ctx2d.translate(tip.x, tip.y);
          ctx2d.rotate(nowSec * 1.1);
          const beam = ctx2d.createLinearGradient(0, 0, 95, 0);
          beam.addColorStop(0, summitId === 'eiffel' ? 'rgba(253,224,71,0.45)' : 'rgba(125,211,252,0.45)');
          beam.addColorStop(1, 'rgba(253,224,71,0)');
          ctx2d.fillStyle = beam;
          ctx2d.beginPath();
          ctx2d.moveTo(0, 0);
          ctx2d.lineTo(95, -14);
          ctx2d.lineTo(95, 14);
          ctx2d.closePath();
          ctx2d.fill();
          ctx2d.restore();
        }
      }

      // 6. 3D Climb Path (Future dashed white + Completed glowing emerald-gold trail!)
      const pCount = scene.path.length;
      const doneIdx = Math.floor(progress * (pCount - 1));
      ctx2d.save();
      ctx2d.lineCap = 'round';
      // Remaining path
      ctx2d.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx2d.lineWidth = 2;
      ctx2d.setLineDash([4, 5]);
      ctx2d.beginPath();
      let started = false;
      for (let i = Math.max(0, doneIdx); i < pCount; i++) {
        const pp = proj(scene.path[i]);
        if (!pp) continue;
        if (!started) { ctx2d.moveTo(pp.x, pp.y); started = true; }
        else ctx2d.lineTo(pp.x, pp.y);
      }
      ctx2d.stroke();
      ctx2d.setLineDash([]);

      // Climbed glowing neon trail
      if (doneIdx > 0) {
        ctx2d.strokeStyle = '#4ade80';
        ctx2d.shadowColor = '#22c55e';
        ctx2d.shadowBlur = 10;
        ctx2d.lineWidth = 3.2;
        ctx2d.beginPath();
        let s2 = false;
        for (let i = 0; i <= doneIdx; i++) {
          const pp = proj(scene.path[i]);
          if (!pp) continue;
          if (!s2) { ctx2d.moveTo(pp.x, pp.y); s2 = true; }
          else ctx2d.lineTo(pp.x, pp.y);
        }
        const curP = proj(climberPos);
        if (curP && s2) ctx2d.lineTo(curP.x, curP.y);
        ctx2d.stroke();
      }
      ctx2d.restore();

      // 7. Milestone 3D Rings (light up in gold/green when passed!)
      scene.deckHeights.forEach((hNorm) => {
        const reached = progress >= hNorm - 0.005;
        const mPos = samplePath(hNorm);
        const mp = proj(mPos);
        if (!mp) return;
        ctx2d.save();
        ctx2d.fillStyle = reached ? '#fde047' : 'rgba(255,255,255,0.45)';
        ctx2d.shadowColor = reached ? '#fbbf24' : 'transparent';
        ctx2d.shadowBlur = reached ? 12 : 0;
        ctx2d.beginPath();
        ctx2d.arc(mp.x, mp.y, reached ? 4.5 : 3, 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.restore();
      });

      // 8. Animated 3D Climber Walking Up the Monument!
      drawAnimated3DClimber(climberPos, samplePath(Math.max(0, progress - 0.02)), nowSec, proj);

      // 9. 3D Milestone Shockwave Rings
      for (let i = shockwaves3d.length - 1; i >= 0; i--) {
        const sw = shockwaves3d[i];
        sw.life -= dt * 0.9;
        sw.r += dt * (sw.maxR * 0.95);
        if (sw.life <= 0) { shockwaves3d.splice(i, 1); continue; }
        ctx2d.save();
        ctx2d.strokeStyle = sw.color;
        ctx2d.globalAlpha = Math.max(0, sw.life);
        ctx2d.lineWidth = 2.6;
        ctx2d.beginPath();
        const segs = 28;
        let swStart = false;
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          const pt = proj({ x: Math.cos(a) * sw.r, y: sw.y, z: Math.sin(a) * sw.r });
          if (!pt) continue;
          if (!swStart) { ctx2d.moveTo(pt.x, pt.y); swStart = true; }
          else ctx2d.lineTo(pt.x, pt.y);
        }
        ctx2d.stroke();
        ctx2d.restore();
      }

      // 10. 3D Physics Fireworks Particles!
      for (let i = particles3d.length - 1; i >= 0; i--) {
        const p = particles3d[i];
        p.life -= dt / p.maxLife;
        if (p.life <= 0) { particles3d.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= 3.2 * dt; // Gravity
        const pp = proj(p);
        if (!pp) continue;
        ctx2d.save();
        ctx2d.globalAlpha = Math.max(0, p.life);
        ctx2d.fillStyle = p.color;
        ctx2d.shadowColor = p.color;
        ctx2d.shadowBlur = 8;
        ctx2d.beginPath();
        ctx2d.arc(pp.x, pp.y, p.size * Math.max(0.5, pp.s / 55), 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.restore();
      }

      rafId = requestAnimationFrame(renderFrame);
    }

    rafId = requestAnimationFrame(renderFrame);

    return {
      setSummit(id) {
        if (id !== summitId) {
          summitId = id;
          scene = buildSummitScene(id);
        }
      },
      setProgress(pct01, spd, isPaused) {
        progress = Math.max(0, Math.min(1, Number(pct01) || 0));
        speedKmh = Number(spd) || 4.0;
        paused = Boolean(isPaused);
      },
      celebrate(isFinal = false) {
        spawnFireworks(isFinal);
      },
      destroy() {
        destroyed = true;
        if (rafId) cancelAnimationFrame(rafId);
        canvas.removeEventListener('mousedown', onDown);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        canvas.removeEventListener('touchstart', onDown);
        canvas.removeEventListener('touchmove', onMove);
        window.removeEventListener('touchend', onUp);
      }
    };
  }

  return { createController };
})();
