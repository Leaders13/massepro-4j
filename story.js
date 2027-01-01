/* FORGE — Story Share Pro Studio (v25) :
   - 3 styles HD (1080 × 1920) sélectionnables en 1 clic :
     1. 🔥 Poster 3D : visuel anatomique 3D plein cadre en fond cinématique + typo magazine Nike/Whoop
     2. 📸 Ma Photo : overlay Strava / Nike transparent sur ta propre photo salle / miroir / tapis
     3. ✨ Sticker PNG : fond 100 % transparent à coller directement sur tes Stories / Reels Insta
   - Titres sportifs pro automatiques (EN: LEG DAY / UPPER BODY ou FR: JAMBES / HAUT DU CORPS) — fini "Bas 1 — Force" !
   - Métriques dynamiques propres (zéro texte figé, top perf du jour, records 1RM, progression semaine) */
window.FORGE_STORY = (() => {
  'use strict';

  const FONT_STACK = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif';

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function loadImageSafe(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  /** Map internal planId/title into pro athletic headline, tag, muscles & flagship 3D studio image */
  function resolveStoryMeta(entry, lang = 'en', EXERCISES = {}) {
    const pid = String(entry.planId || '').toLowerCase();
    const rawTitle = String(entry.title || '').toLowerCase();
    const isFr = lang === 'fr';

    let headline = isFr ? 'ENTRAÎNEMENT' : 'WORKOUT';
    let tag = 'PRO';
    let muscles = 'MUSCULATION · PERFORMANCE';
    let heroImg = 'assets/img/exo_bench_barbell.webp';

    if (pid === 'bas_1' || rawTitle.includes('bas 1')) {
      headline = isFr ? 'JAMBES' : 'LEG DAY';
      tag = 'FORCE';
      muscles = 'QUADRICEPS · ISCHIOS · MOLLETS';
      heroImg = 'assets/img/exo_squat.webp';
    } else if (pid === 'bas_2' || rawTitle.includes('bas 2')) {
      headline = isFr ? 'JAMBES' : 'LEG DAY';
      tag = 'VOLUME';
      muscles = 'QUADRICEPS · FESSIERS · MOLLETS';
      heroImg = 'assets/img/exo_leg_press.webp';
    } else if (pid === 'haut_1' || rawTitle.includes('haut 1')) {
      headline = isFr ? 'HAUT DU CORPS' : 'UPPER BODY';
      tag = 'FORCE';
      muscles = 'PECTORAUX · DOS · ÉPAULES';
      heroImg = 'assets/img/exo_bench_barbell.webp';
    } else if (pid === 'haut_2' || rawTitle.includes('haut 2')) {
      headline = isFr ? 'HAUT DU CORPS' : 'UPPER BODY';
      tag = 'VOLUME';
      muscles = 'PECTORAUX · DOS · BRAS';
      heroImg = 'assets/img/exo_incline_db_press.webp';
    } else if (pid === 'ppl_push' || rawTitle.includes('push')) {
      headline = isFr ? 'PECS & ÉPAULES' : 'PUSH DAY';
      tag = 'FORCE';
      muscles = 'PECTORAUX · DELTOÏDES · TRICEPS';
      heroImg = 'assets/img/exo_bench_barbell.webp';
    } else if (pid === 'ppl_pull' || rawTitle.includes('pull')) {
      headline = isFr ? 'DOS & BRAS' : 'PULL DAY';
      tag = 'FORCE';
      muscles = 'GRAND DORSAL · TRAPÈZES · BICEPS';
      heroImg = 'assets/img/exo_weighted_pullup.webp';
    } else if (pid === 'ppl_legs' || pid === 'ppl_lower' || rawTitle.includes('legs')) {
      headline = isFr ? 'JAMBES' : 'LEG DAY';
      tag = pid === 'ppl_lower' ? 'SCULPT' : 'FORCE';
      muscles = 'QUADRICEPS · ISCHIOS · MOLLETS';
      heroImg = 'assets/img/exo_squat.webp';
    } else if (pid === 'ppl_upper') {
      headline = isFr ? 'HAUT DU CORPS' : 'UPPER BODY';
      tag = 'VOLUME';
      muscles = 'PECS · DOS · BRAS';
      heroImg = 'assets/img/exo_incline_db_press.webp';
    } else if (pid === 'fem_1' || rawTitle.includes('fessiers')) {
      headline = isFr ? 'FESSIERS & JAMBES' : 'GLUTES & LEGS';
      tag = 'SCULPT';
      muscles = 'FESSIERS · ISCHIOS · QUADRICEPS';
      heroImg = 'assets/img/exo_romanian_deadlift.webp';
    } else if (pid === 'fem_2') {
      headline = isFr ? 'POSTURE & TONUS' : 'UPPER SCULPT';
      tag = 'TONUS';
      muscles = 'DOS · ÉPAULES · BRAS FERMES';
      heroImg = 'assets/img/exo_lat_pulldown.webp';
    } else if (pid === 'fem_3' || pid.startsWith('fb_') || rawTitle.includes('full body')) {
      headline = isFr ? 'CORPS COMPLET' : 'FULL BODY';
      tag = rawTitle.includes('force') ? 'FORCE' : 'SCULPT';
      muscles = 'JAMBES · PECS · DOS · BRAS';
      heroImg = 'assets/img/exo_squat.webp';
    } else if (rawTitle.includes('abdos')) {
      headline = isFr ? 'ABDOS EXPRESS' : 'CORE & ABS';
      tag = '5 MIN';
      muscles = 'SANGLE ABDOMINALE · GAINAGE';
      heroImg = 'assets/img/exo_abs_plank.webp';
    } else if (rawTitle.includes('tapis') || rawTitle.includes('cardio') || rawTitle.includes('vélo') || rawTitle.includes('elliptique') || rawTitle.includes('rameur')) {
      headline = isFr ? 'CARDIO BURN' : 'CARDIO BURN';
      tag = 'ENDURANCE';
      muscles = 'BRÛLAGE GRAISSES · SOUFFLE';
      heroImg = 'assets/img/exo_treadmill_incline.webp';
    }

    // Refine hero image from actual top exercise if available in EXERCISES
    if (Array.isArray(entry.exercisesSummary) && entry.exercisesSummary.length > 0 && EXERCISES) {
      const firstEx = Object.values(EXERCISES).find(e => e.name === entry.exercisesSummary[0].name);
      if (firstEx && firstEx.variants && firstEx.variants[0] && firstEx.variants[0].img) {
        heroImg = firstEx.variants[0].img;
      }
    }

    // Top lift highlight
    let topLift = null;
    if (Array.isArray(entry.exercisesSummary) && entry.exercisesSummary.length > 0) {
      const sorted = entry.exercisesSummary.slice().sort((a, b) => (b.maxWeight || 0) - (a.maxWeight || 0));
      if (sorted[0] && sorted[0].maxWeight > 0) {
        topLift = { name: sorted[0].name, kg: sorted[0].maxWeight, sets: sorted[0].sets };
      }
    }

    return { headline, tag, muscles, heroImg, topLift };
  }

  function drawForgeMark(ctx, x, y, size) {
    roundRect(ctx, x, y, size, size, size * 0.26);
    const g = ctx.createLinearGradient(x, y, x + size, y + size);
    g.addColorStop(0, '#1e2430');
    g.addColorStop(1, '#0c0f15');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(229, 57, 53, 0.72)';
    ctx.lineWidth = Math.max(2, size * 0.032);
    ctx.stroke();

    // Stylized red/white F
    const s = size / 100;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x + 28 * s, y + 79 * s);
    ctx.lineTo(x + 41 * s, y + 21 * s);
    ctx.lineTo(x + 58 * s, y + 21 * s);
    ctx.lineTo(x + 45 * s, y + 79 * s);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(x + 45 * s, y + 21 * s);
    ctx.lineTo(x + 81 * s, y + 21 * s);
    ctx.lineTo(x + 74 * s, y + 37 * s);
    ctx.lineTo(x + 42 * s, y + 37 * s);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x + 41 * s, y + 48 * s);
    ctx.lineTo(x + 73 * s, y + 48 * s);
    ctx.lineTo(x + 66 * s, y + 63 * s);
    ctx.lineTo(x + 38 * s, y + 63 * s);
    ctx.closePath();
    ctx.fill();
  }

  function drawCoverImage(ctx, img, dx, dy, dw, dh, sx, sy, sw, sh) {
    const srcW = sw || img.width;
    const srcH = sh || img.height;
    const srcX = sx || 0;
    const srcY = sy || 0;
    const srcRatio = srcW / srcH;
    const dstRatio = dw / dh;
    let cx = srcX;
    let cy = srcY;
    let cw = srcW;
    let ch = srcH;
    if (srcRatio > dstRatio) {
      cw = srcH * dstRatio;
      cx = srcX + (srcW - cw) / 2;
    } else {
      ch = srcW / dstRatio;
      cy = srcY + (srcH - ch) / 2;
    }
    ctx.drawImage(img, cx, cy, cw, ch, dx, dy, dw, dh);
  }

  function formatCleanCardio(label) {
    if (!label) return '';
    return String(label)
      .replace(/^🧘\s*/u, '')
      .replace(/\s*·\s*3D guidé/i, '')
      .trim();
  }

  async function renderStoryCanvas({ entry, style = 'poster', lang = 'en', userPhotoImg = null, appState = {}, EXERCISES = {}, weekTotal = 4, weekDone = 1 }) {
    const W = 1080;
    const H = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const meta = resolveStoryMeta(entry, lang, EXERCISES);
    const durMin = Math.max(1, Math.round((entry.durationSec || 60) / 60));
    const kcalNum = Number(entry.totalKcal) || 0;
    const volKg = Number(entry.volumeKg) || 0;
    const setsDone = Number(entry.setsDone) || 0;
    const athlete = (appState.profile && appState.profile.name ? appState.profile.name.trim() : '').toUpperCase();
    const dateTxt = String(entry.date || '').toUpperCase();
    const cleanCardio = formatCleanCardio(entry.cardioLabel);

    /* ============================================================
       STYLE 3: TRANSPARENT STICKER (PNG OVERLAY FOR INSTA STORIES)
       ============================================================ */
    if (style === 'sticker') {
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;

      // Top brand pill
      const topY = 390;
      drawForgeMark(ctx, 92, topY, 82);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 44px ${FONT_STACK}`;
      ctx.fillText('FORGE', 194, topY + 42);
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.font = `700 24px ${FONT_STACK}`;
      ctx.fillText(athlete ? `${athlete}  ·  ${dateTxt}` : dateTxt, 194, topY + 76);

      // Eyebrow + Headline
      ctx.fillStyle = '#ff4d4f';
      ctx.font = `900 32px ${FONT_STACK}`;
      ctx.fillText(`WORKOUT COMPLETE  ·  ${meta.tag}`, 92, 560);

      ctx.fillStyle = '#ffffff';
      ctx.font = `900 116px ${FONT_STACK}`;
      ctx.fillText(meta.headline, 88, 682, W - 176);

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = `700 28px ${FONT_STACK}`;
      ctx.fillText(meta.muscles, 92, 740, W - 184);

      // Red signature bar
      roundRect(ctx, 92, 782, 160, 8, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fill();

      // Giant Kcal Hero
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 205px ${FONT_STACK}`;
      const kStr = `${kcalNum}`;
      ctx.fillText(kStr, 86, 1015);
      const kw = ctx.measureText(kStr).width;
      ctx.fillStyle = '#ff4d4f';
      ctx.font = `900 54px ${FONT_STACK}`;
      ctx.fillText('KCAL', 86 + kw + 22, 1005);

      // 3 clean horizontal metrics
      const cols = [
        { val: `${durMin} min`, lbl: 'DURÉE' },
        { val: volKg > 0 ? `${volKg.toLocaleString('fr-FR')} kg` : `${setsDone}`, lbl: volKg > 0 ? 'VOLUME' : 'SÉRIES' },
        { val: setsDone > 0 ? `${setsDone}` : '✓', lbl: setsDone > 0 ? 'SÉRIES' : 'VALIDÉ' }
      ];
      const colY = 1155;
      const colW = (W - 184) / 3;
      cols.forEach((c, i) => {
        const cx = 92 + i * colW;
        if (i > 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(cx - 22, colY - 58, 2, 106);
        }
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 54px ${FONT_STACK}`;
        ctx.fillText(c.val, cx, colY);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.font = `800 24px ${FONT_STACK}`;
        ctx.fillText(c.lbl, cx, colY + 42);
      });

      // Bottom highlight line
      let footY = 1310;
      if (meta.topLift) {
        ctx.fillStyle = '#fde047';
        ctx.font = `800 32px ${FONT_STACK}`;
        ctx.fillText(`🔥 TOP PERF  ·  ${meta.topLift.name} ${meta.topLift.kg} kg`, 92, footY, W - 184);
        footY += 54;
      }
      if (entry.prsCount > 0) {
        ctx.fillStyle = '#4ade80';
        ctx.font = `800 32px ${FONT_STACK}`;
        ctx.fillText(`🏆 ${entry.prsCount} RECORD${entry.prsCount > 1 ? 'S' : ''} PERSONNEL${entry.prsCount > 1 ? 'S' : ''}`, 92, footY, W - 184);
        footY += 54;
      }
      if (cleanCardio) {
        ctx.fillStyle = '#7dd3fc';
        ctx.font = `800 30px ${FONT_STACK}`;
        ctx.fillText(`⚡ ${cleanCardio}`, 92, footY, W - 184);
      }

      ctx.restore();
      return canvas;
    }

    /* ============================================================
       STYLE 2: MA PHOTO (STRAVA / NIKE GYM SELFIE OVERLAY)
       ============================================================ */
    if (style === 'photo') {
      if (userPhotoImg) {
        drawCoverImage(ctx, userPhotoImg, 0, 0, W, H);
      } else {
        // Sleek studio dark gradient placeholder if no photo chosen yet
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#12161f');
        bg.addColorStop(0.5, '#090b10');
        bg.addColorStop(1, '#1a0c10');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Subtle camera hint in center
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.font = `800 34px ${FONT_STACK}`;
        ctx.fillText('📸 AJOUTE TA PHOTO SALLE ICI', W / 2, H * 0.44);
        ctx.font = `600 24px ${FONT_STACK}`;
        ctx.fillText('Tes stats FORGE s’affichent en overlay pro par-dessus', W / 2, H * 0.44 + 48);
        ctx.textAlign = 'left';
      }

      // Cinema-grade top & bottom readability scrims (leaves center of photo crystal clear)
      const topScrim = ctx.createLinearGradient(0, 0, 0, 420);
      topScrim.addColorStop(0, 'rgba(5, 7, 11, 0.78)');
      topScrim.addColorStop(1, 'rgba(5, 7, 11, 0)');
      ctx.fillStyle = topScrim;
      ctx.fillRect(0, 0, W, 420);

      const botScrim = ctx.createLinearGradient(0, 960, 0, H);
      botScrim.addColorStop(0, 'rgba(5, 7, 11, 0)');
      botScrim.addColorStop(0.32, 'rgba(5, 7, 11, 0.65)');
      botScrim.addColorStop(0.7, 'rgba(5, 7, 11, 0.90)');
      botScrim.addColorStop(1, 'rgba(5, 7, 11, 0.96)');
      ctx.fillStyle = botScrim;
      ctx.fillRect(0, 960, W, H - 960);

      // Top bar (Instagram Stories Safe Zone — sous le pseudo/avatar natif)
      drawForgeMark(ctx, 76, 216, 86);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 44px ${FONT_STACK}`;
      ctx.fillText('FORGE', 182, 260);
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = `700 24px ${FONT_STACK}`;
      ctx.fillText(athlete || 'ATHLETE MODE', 182, 292);

      // Date pill top right
      ctx.font = `800 24px ${FONT_STACK}`;
      const dpW = Math.max(180, ctx.measureText(dateTxt).width + 52);
      roundRect(ctx, W - 76 - dpW, 232, dpW, 56, 28);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(dateTxt, W - 76 - dpW / 2, 268);
      ctx.textAlign = 'left';

      // Bottom Strava/Nike Editorial Block
      ctx.fillStyle = '#ff4d4f';
      ctx.font = `900 30px ${FONT_STACK}`;
      ctx.fillText(`${meta.tag}  ·  ${meta.muscles}`, 76, 1235, W - 152);

      ctx.fillStyle = '#ffffff';
      ctx.font = `900 108px ${FONT_STACK}`;
      ctx.fillText(meta.headline, 72, 1348, W - 144);

      // Giant kcal + horizontal hairline
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 162px ${FONT_STACK}`;
      const kStr = `${kcalNum}`;
      ctx.fillText(kStr, 72, 1528);
      const kw = ctx.measureText(kStr).width;
      ctx.fillStyle = '#ff4d4f';
      ctx.font = `900 46px ${FONT_STACK}`;
      ctx.fillText('KCAL', 72 + kw + 18, 1518);

      // Clean divider
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(76, 1572, W - 152, 2);

      // 3 crisp columns
      const pCols = [
        { val: `${durMin} min`, lbl: 'DURÉE' },
        { val: volKg > 0 ? `${volKg.toLocaleString('fr-FR')} kg` : 'CARDIO', lbl: 'VOLUME' },
        { val: setsDone > 0 ? `${setsDone}` : `${weekDone}/${weekTotal}`, lbl: setsDone > 0 ? 'SÉRIES' : 'SEMAINE' }
      ];
      const cw = (W - 152) / 3;
      pCols.forEach((c, i) => {
        const cx = 76 + i * cw;
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 50px ${FONT_STACK}`;
        ctx.fillText(c.val, cx, 1650);
        ctx.fillStyle = 'rgba(255,255,255,0.68)';
        ctx.font = `800 22px ${FONT_STACK}`;
        ctx.fillText(c.lbl, cx, 1688);
      });

      // Highlight badges row
      const pills = [];
      if (meta.topLift) pills.push({ txt: `🔥 ${meta.topLift.name} · ${meta.topLift.kg} kg`, col: '#fde047' });
      if (entry.prsCount > 0) pills.push({ txt: `🏆 ${entry.prsCount} PR`, col: '#4ade80' });
      if (cleanCardio) pills.push({ txt: `⚡ ${cleanCardio.slice(0, 26)}`, col: '#7dd3fc' });

      let px = 76;
      const py = 1756;
      ctx.font = `800 24px ${FONT_STACK}`;
      pills.slice(0, 3).forEach(p => {
        const pw = ctx.measureText(p.txt).width + 40;
        if (px + pw > W - 76) return;
        roundRect(ctx, px, py, pw, 52, 26);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = p.col;
        ctx.fillText(p.txt, px + 20, py + 34);
        px += pw + 14;
      });

      // Minimal footer line
      ctx.fillStyle = 'rgba(255,255,255,0.52)';
      ctx.font = `800 22px ${FONT_STACK}`;
      ctx.fillText(`FORGE  ·  ${entry.weekBadge || `${weekDone}/${weekTotal} SEMAINE`}`, 76, 1866);
      return canvas;
    }

    /* ============================================================
       STYLE 1 (DEFAULT): POSTER STUDIO 3D — EDITORIAL NIKE / WHOOP
       ============================================================ */
    // 1. Deep Obsidian Base
    const baseBg = ctx.createLinearGradient(0, 0, 0, H);
    baseBg.addColorStop(0, '#0a0d14');
    baseBg.addColorStop(0.45, '#07090e');
    baseBg.addColorStop(1, '#050609');
    ctx.fillStyle = baseBg;
    ctx.fillRect(0, 0, W, H);

    // 2. Dramatic Crimson Studio Spotlight
    const glow1 = ctx.createRadialGradient(W * 0.62, 560, 40, W * 0.62, 560, 760);
    glow1.addColorStop(0, 'rgba(229, 57, 53, 0.34)');
    glow1.addColorStop(0.55, 'rgba(229, 57, 53, 0.08)');
    glow1.addColorStop(1, 'rgba(229, 57, 53, 0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, W, H);

    // 3. Flagship 3D Anatomical Hero Image (Right-half peak contraction frame!)
    const heroImgObj = await loadImageSafe(meta.heroImg);
    if (heroImgObj) {
      ctx.save();
      // Crop the right half of our 16:9 side-by-side 3D studio render (peak phase!)
      const sx = heroImgObj.width * 0.5;
      const sw = heroImgObj.width * 0.5;
      ctx.globalAlpha = 0.92;
      drawCoverImage(ctx, heroImgObj, 0, 220, W, 980, sx, 0, sw, heroImgObj.height);
      ctx.restore();

      // Seamless cinematic vignettes blending the 3D render into the dark poster
      const vTop = ctx.createLinearGradient(0, 200, 0, 420);
      vTop.addColorStop(0, '#090c12');
      vTop.addColorStop(1, 'rgba(9, 12, 18, 0)');
      ctx.fillStyle = vTop;
      ctx.fillRect(0, 200, W, 220);

      const vLeft = ctx.createLinearGradient(0, 0, 420, 0);
      vLeft.addColorStop(0, 'rgba(7, 9, 14, 0.68)');
      vLeft.addColorStop(1, 'rgba(7, 9, 14, 0)');
      ctx.fillStyle = vLeft;
      ctx.fillRect(0, 220, 420, 980);

      const vBot = ctx.createLinearGradient(0, 680, 0, 1220);
      vBot.addColorStop(0, 'rgba(7, 9, 14, 0)');
      vBot.addColorStop(0.58, 'rgba(7, 9, 14, 0.82)');
      vBot.addColorStop(1, '#06080c');
      ctx.fillStyle = vBot;
      ctx.fillRect(0, 680, W, 560);
    }

    // 4. Subtle Architectural Grid Accents (Instagram Safe Zone)
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(84, 336);
    ctx.lineTo(W - 84, 336);
    ctx.stroke();

    // 5. Top Header: FORGE Emblem + Athlete & Date (sous la barre profil Instagram)
    drawForgeMark(ctx, 84, 214, 92);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 46px ${FONT_STACK}`;
    ctx.fillText('FORGE', 198, 262);
    ctx.fillStyle = '#94a3b8';
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.fillText(athlete ? `ATHLETE · ${athlete}` : 'PERFORMANCE STUDIO', 198, 296);

    // Date pill
    ctx.font = `800 24px ${FONT_STACK}`;
    const dpW = Math.max(190, ctx.measureText(dateTxt).width + 52);
    roundRect(ctx, W - 84 - dpW, 232, dpW, 56, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.fillText(dateTxt, W - 84 - dpW / 2, 268);
    ctx.textAlign = 'left';

    // 6. Editorial Headline over Lower-Mid Blend (Magazine Style)
    const headY = 980;
    // Tag pill
    const tagTxt = `●  SÉANCE VALIDÉE  ·  ${meta.tag}`;
    ctx.font = `900 26px ${FONT_STACK}`;
    const tw = ctx.measureText(tagTxt).width + 44;
    roundRect(ctx, 84, headY - 46, tw, 52, 26);
    ctx.fillStyle = 'rgba(229, 57, 53, 0.20)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(229, 57, 53, 0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ff6b6b';
    ctx.fillText(tagTxt, 106, headY - 11);

    // Massive Display Title
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 120px ${FONT_STACK}`;
    ctx.fillText(meta.headline, 80, headY + 118, W - 160);

    // Muscle focus subtitle
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `700 28px ${FONT_STACK}`;
    ctx.fillText(meta.muscles, 84, headY + 168, W - 168);

    // Thin crimson accent bar
    roundRect(ctx, 84, headY + 204, 150, 7, 4);
    ctx.fillStyle = '#e53935';
    ctx.fill();

    // 7. Hero Calories Number (Editorial Floating — NO heavy boxed receipt!)
    const kcalY = 1368;
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 184px ${FONT_STACK}`;
    const kStr = `${kcalNum}`;
    ctx.fillText(kStr, 78, kcalY);
    const kW = ctx.measureText(kStr).width;

    ctx.fillStyle = '#ef4444';
    ctx.font = `900 50px ${FONT_STACK}`;
    ctx.fillText('KCAL', 78 + kW + 22, kcalY - 44);
    ctx.fillStyle = '#94a3b8';
    ctx.font = `700 26px ${FONT_STACK}`;
    ctx.fillText('DÉPENSÉES', 78 + kW + 24, kcalY - 6);

    // Real dynamic kcal split (only when applicable)
    if (entry.strengthKcal > 0 && entry.cardioKcal > 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = `700 26px ${FONT_STACK}`;
      const bonusName = cleanCardio ? cleanCardio.split('(')[0].trim() : 'Bonus';
      ctx.fillText(`Muscu ${entry.strengthKcal} kcal   +   ${bonusName} ${entry.cardioKcal} kcal`, 84, kcalY + 46, W - 168);
    }

    // 8. Hairline Separator + 3 Editorial Columns (Duration / Volume / Sets)
    const metTop = 1456;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(84, metTop, W - 168, 2);

    const kpis = [
      { val: `${durMin} min`, lbl: 'DURÉE', col: '#ffffff' },
      { val: volKg > 0 ? `${volKg.toLocaleString('fr-FR')} kg` : 'CARDIO', lbl: 'VOLUME SOULEVÉ', col: '#4ade80' },
      { val: setsDone > 0 ? `${setsDone}` : '100%', lbl: setsDone > 0 ? 'SÉRIES' : 'OBJECTIF', col: '#ffffff' }
    ];
    const colW = (W - 168) / 3;
    kpis.forEach((k, i) => {
      const cx = 84 + i * colW;
      if (i > 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(cx - 20, metTop + 26, 2, 108);
      }
      ctx.fillStyle = k.col;
      ctx.font = `900 54px ${FONT_STACK}`;
      ctx.fillText(k.val, cx, metTop + 88);
      ctx.fillStyle = '#94a3b8';
      ctx.font = `800 22px ${FONT_STACK}`;
      ctx.fillText(k.lbl, cx, metTop + 126);
    });

    // 9. Sleek Glass Highlights Strip (Top Lift + PRs + Cardio — NOT a receipt!)
    const stripY = 1626;
    const highlights = [];
    if (meta.topLift) {
      highlights.push({ icon: '🔥', label: 'PIC DU JOUR', value: `${meta.topLift.name} · ${meta.topLift.kg} kg`, col: '#ffffff' });
    }
    if (entry.prsCount > 0) {
      highlights.push({ icon: '🏆', label: 'RECORDS 1RM', value: `+${entry.prsCount} record${entry.prsCount > 1 ? 's' : ''} battu${entry.prsCount > 1 ? 's' : ''}`, col: '#fde047' });
    }
    if (cleanCardio && highlights.length < 2) {
      highlights.push({ icon: '⚡', label: 'BONUS', value: cleanCardio.slice(0, 32), col: '#4ade80' });
    }

    if (highlights.length > 0) {
      const cardH = highlights.length === 1 ? 102 : 164;
      roundRect(ctx, 84, stripY, W - 168, cardH, 26);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.lineWidth = 2;
      ctx.stroke();

      highlights.slice(0, 2).forEach((hl, i) => {
        const hy = stripY + (highlights.length === 1 ? 62 : (64 + i * 74));
        if (i === 1) {
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.fillRect(114, stripY + 86, W - 228, 1.5);
        }
        ctx.fillStyle = '#94a3b8';
        ctx.font = `800 22px ${FONT_STACK}`;
        ctx.fillText(`${hl.icon}  ${hl.label}`, 116, hy);

        ctx.textAlign = 'right';
        ctx.fillStyle = hl.col;
        ctx.font = `900 28px ${FONT_STACK}`;
        ctx.fillText(hl.value, W - 116, hy, 560);
        ctx.textAlign = 'left';
      });
    }

    // 10. Minimal Pro Footer + Weekly Progress Dots
    const footY = 1852;
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 30px ${FONT_STACK}`;
    ctx.fillText('FORGE', 84, footY);
    ctx.fillStyle = '#64748b';
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.fillText('·  COACH 3D', 198, footY);

    // Weekly dots on bottom right
    const totalDots = Math.max(1, Math.min(6, Number(weekTotal) || 4));
    const filledDots = Math.max(0, Math.min(totalDots, Number(weekDone) || 1));
    const dotSpacing = 28;
    const dotsStartX = W - 84 - (totalDots - 1) * dotSpacing;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#94a3b8';
    ctx.font = `800 22px ${FONT_STACK}`;
    ctx.fillText(`${filledDots}/${totalDots} SEMAINE`, dotsStartX - 28, footY - 1);
    ctx.textAlign = 'left';
    for (let i = 0; i < totalDots; i++) {
      ctx.beginPath();
      ctx.arc(dotsStartX + i * dotSpacing, footY - 9, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < filledDots ? '#ef4444' : 'rgba(255,255,255,0.18)';
      ctx.fill();
    }

    return canvas;
  }

  function openStoryShareModal(entry, ctx) {
    const {
      appState,
      EXERCISES,
      getActiveWeekPlan,
      todayIsoKey,
      demoModalEl,
      modalExoNameEl,
      modalExoMachineEl,
      modalExoBodyEl
    } = ctx;

    const weekWorkouts = getActiveWeekPlan ? getActiveWeekPlan().filter(d => d.type === 'workout') : [];
    const weekTotal = weekWorkouts.length || 4;
    const weekDone = weekWorkouts.filter(d => appState.completedThisWeek && appState.completedThisWeek[d.id]).length || 1;

    let currentStyle = 'poster'; // 'poster' | 'photo' | 'sticker'
    let currentLang = 'en'; // 'en' (LEG DAY) | 'fr' (JAMBES)
    let userPhotoImg = null;
    let lastCanvas = null;

    modalExoNameEl.textContent = 'Partage Pro · Story HD 📸';
    modalExoMachineEl.textContent = 'Format Story 1080 × 1920 · Poster 3D, Photo ou Sticker';

    modalExoBodyEl.innerHTML = `
      <div class="stack-sm">
        <div class="grid-3" style="gap:6px;">
          <button type="button" data-sstyle="poster" class="chip story-style-btn active" style="padding:8px 4px; font-size:11.5px; text-align:center;">🔥 Poster 3D</button>
          <button type="button" data-sstyle="photo" class="chip story-style-btn" style="padding:8px 4px; font-size:11.5px; text-align:center;">📸 Ma Photo</button>
          <button type="button" data-sstyle="sticker" class="chip story-style-btn" style="padding:8px 4px; font-size:11.5px; text-align:center;">✨ Sticker PNG</button>
        </div>

        <div class="row-between" style="gap:6px;">
          <div style="display:flex; gap:5px;">
            <button type="button" data-slang="en" class="chip story-lang-btn active" style="padding:4px 9px; font-size:10.5px;">LEG DAY / UPPER</button>
            <button type="button" data-slang="fr" class="chip story-lang-btn" style="padding:4px 9px; font-size:10.5px;">JAMBES / HAUT</button>
          </div>
          <label id="story-photo-pick-label" class="btn-ghost hidden" style="padding:5px 10px; font-size:11px; cursor:pointer; border-color:rgba(229,57,53,0.5); color:#fca5a5;">
            📷 Choisir photo
            <input id="story-photo-input" type="file" accept="image/*" style="display:none;" />
          </label>
        </div>

        <div id="story-preview-frame" style="display:flex; justify-content:center; align-items:center; background:#07090d; border-radius:16px; padding:10px; border:1px solid var(--border); min-height:360px;">
          <img id="story-preview-img" alt="Aperçu Story FORGE" style="width:100%; max-width:248px; aspect-ratio:9/16; border-radius:14px; object-fit:contain; box-shadow:0 14px 36px rgba(0,0,0,0.6);" />
        </div>

        <div id="story-style-hint" class="text-xs muted" style="text-align:center; line-height:1.35;">
          Poster studio 3D plein cadre avec tes vraies perfs du jour.
        </div>

        <div class="stack-sm">
          <button id="btn-story-native-share" type="button" class="btn btn-primary" style="background:linear-gradient(135deg, #e53935 0%, #c026d3 100%);">
            <span>📤</span>
            <span>Partager sur Insta / WhatsApp</span>
          </button>
          <button id="btn-story-download" type="button" class="btn btn-secondary">
            ⬇ Enregistrer en PNG HD (1080 × 1920)
          </button>
          <div id="story-share-msg" class="coach-banner badge-success hidden" style="text-align:center;"></div>
        </div>
      </div>
    `;
    demoModalEl.classList.remove('hidden');

    const previewImg = document.getElementById('story-preview-img');
    const previewFrame = document.getElementById('story-preview-frame');
    const photoLabel = document.getElementById('story-photo-pick-label');
    const photoInput = document.getElementById('story-photo-input');
    const hintEl = document.getElementById('story-style-hint');

    async function refreshPreview() {
      const hints = {
        poster: 'Poster studio 3D plein cadre avec ton exercice phare et tes stats.',
        photo: userPhotoImg
          ? 'Overlay Strava / Nike appliqué sur ta photo ✓ (tu peux changer la photo à tout moment).'
          : 'Clique sur « 📷 Choisir photo » pour plaquer tes stats sur ton selfie salle ou ton tapis !',
        sticker: 'PNG 100 % transparent : colle-le dans Instagram Stories par-dessus une photo ou vidéo !'
      };
      if (hintEl) hintEl.textContent = hints[currentStyle] || '';
      if (photoLabel) photoLabel.classList.toggle('hidden', currentStyle !== 'photo');
      if (previewFrame) {
        previewFrame.style.background = currentStyle === 'sticker'
          ? 'repeating-conic-gradient(#1f2430 0% 25%, #12151c 0% 50%) 50% / 18px 18px'
          : '#07090d';
      }
      lastCanvas = await renderStoryCanvas({
        entry,
        style: currentStyle,
        lang: currentLang,
        userPhotoImg,
        appState,
        EXERCISES,
        weekTotal,
        weekDone
      });
      if (previewImg && lastCanvas) {
        previewImg.src = lastCanvas.toDataURL('image/png');
      }
    }

    document.querySelectorAll('.story-style-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        currentStyle = btn.dataset.sstyle;
        document.querySelectorAll('.story-style-btn').forEach(b => b.classList.toggle('active', b === btn));
        refreshPreview();
      });
    });

    document.querySelectorAll('.story-lang-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        currentLang = btn.dataset.slang;
        document.querySelectorAll('.story-lang-btn').forEach(b => b.classList.toggle('active', b === btn));
        refreshPreview();
      });
    });

    if (photoInput) {
      photoInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          userPhotoImg = await loadImageSafe(reader.result);
          refreshPreview();
        };
        reader.readAsDataURL(file);
      });
    }

    const triggerDownload = () => {
      if (!lastCanvas) return;
      const a = document.createElement('a');
      a.href = lastCanvas.toDataURL('image/png');
      const suffix = currentStyle === 'sticker' ? 'sticker' : currentStyle === 'photo' ? 'photo' : 'poster';
      a.download = `forge-${suffix}-${todayIsoKey()}.png`;
      a.click();
      const sm = document.getElementById('story-share-msg');
      if (sm) {
        sm.textContent = currentStyle === 'sticker'
          ? 'Sticker PNG transparent enregistré ✓ Colle-le sur ta Story Insta !'
          : 'Image HD enregistrée ✓ Ouvre Instagram → Story → Galerie !';
        sm.classList.remove('hidden');
      }
    };

    document.getElementById('btn-story-download').addEventListener('click', triggerDownload);
    document.getElementById('btn-story-native-share').addEventListener('click', async () => {
      if (!lastCanvas) return;
      try {
        const blob = await new Promise(res => lastCanvas.toBlob(res, 'image/png'));
        const file = new File([blob], `forge-story-${todayIsoKey()}.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: 'Ma séance FORGE 🔥',
            text: `${entry.totalKcal || 0} kcal brûlées sur FORGE ! 💪🔥`
          });
          return;
        }
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
      triggerDownload();
    });

    refreshPreview();
  }

  async function renderWeeklyStoryCanvas({ recap, appState = {} }) {
    const W = 1080;
    const H = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const athlete = (appState.profile && appState.profile.name ? appState.profile.name.trim() : '').toUpperCase();
    const todayTxt = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();

    // Base obsidian background + crimson halo
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0c1018');
    bg.addColorStop(0.5, '#07090e');
    bg.addColorStop(1, '#040507');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.78, 380, 40, W * 0.78, 380, 740);
    glow.addColorStop(0, 'rgba(229, 57, 53, 0.36)');
    glow.addColorStop(0.6, 'rgba(168, 85, 247, 0.12)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Header (Instagram Stories Safe Zone)
    drawForgeMark(ctx, 84, 200, 92);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 46px ${FONT_STACK}`;
    ctx.fillText('FORGE', 198, 248);
    ctx.fillStyle = '#94a3b8';
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.fillText(athlete ? `BILAN HEBDO · ${athlete}` : 'BILAN DE LA SEMAINE', 198, 282);

    // Date pill
    ctx.font = `800 22px ${FONT_STACK}`;
    const dpW = Math.max(210, ctx.measureText(todayTxt).width + 48);
    roundRect(ctx, W - 84 - dpW, 216, dpW, 54, 27);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.fillText(todayTxt, W - 84 - dpW / 2, 250);
    ctx.textAlign = 'left';

    // Editorial Headline + Grade Badge
    ctx.fillStyle = '#ff5a57';
    ctx.font = `900 30px ${FONT_STACK}`;
    ctx.fillText('●  WEEKLY RECAP  ·  7 DERNIERS JOURS', 84, 330);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 108px ${FONT_STACK}`;
    ctx.fillText('SEMAINE', 80, 448);
    ctx.fillStyle = '#ef4444';
    ctx.fillText('VALIDÉE', 80, 560);

    // Grade badge on right
    roundRect(ctx, W - 84 - 210, 355, 210, 210, 42);
    const grGrad = ctx.createLinearGradient(W - 294, 355, W - 84, 565);
    grGrad.addColorStop(0, 'rgba(229, 57, 53, 0.32)');
    grGrad.addColorStop(1, 'rgba(168, 85, 247, 0.25)');
    ctx.fillStyle = grGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 112px ${FONT_STACK}`;
    ctx.fillText(recap.grade || 'A', W - 84 - 105, 488);
    ctx.fillStyle = '#fca5a5';
    ctx.font = `800 22px ${FONT_STACK}`;
    ctx.fillText('NOTE SEMAINE', W - 84 - 105, 536);
    ctx.textAlign = 'left';

    // Grade subtitle
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `700 30px ${FONT_STACK}`;
    ctx.fillText(recap.gradeLabel || 'Semaine solide 💪', 84, 636);

    roundRect(ctx, 84, 676, 170, 8, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fill();

    // Giant Kcal Hero
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 184px ${FONT_STACK}`;
    const kStr = `${(recap.totalKcal || 0).toLocaleString('fr-FR')}`;
    ctx.fillText(kStr, 78, 896);
    ctx.fillStyle = '#ef4444';
    ctx.font = `900 44px ${FONT_STACK}`;
    ctx.fillText('KCAL BRÛLÉES SUR 7 JOURS', 84, 956);

    // 2x2 Editorial Grid
    const volTonnes = recap.totalVolumeKg >= 1000
      ? `${(recap.totalVolumeKg / 1000).toFixed(1).replace('.', ',')} tonnes`
      : `${recap.totalVolumeKg || 0} kg`;
    const tiles = [
      { lbl: 'SÉANCES VALIDÉES', val: `${recap.donePlanned}/${recap.plannedCount}`, col: '#ffffff' },
      { lbl: 'VOLUME SOULEVÉ', val: volTonnes, col: '#4ade80' },
      { lbl: 'TEMPS CUMULÉ', val: `${recap.totalDurationMin || 0} min`, col: '#38bdf8' },
      { lbl: recap.fastsDone > 0 ? 'JEÛNES VALIDÉS' : 'RECORDS 1RM', val: recap.fastsDone > 0 ? `${recap.fastsDone} jeûne${recap.fastsDone > 1 ? 's' : ''}` : `${recap.totalPrs || 0} PR`, col: '#fde047' }
    ];
    const tw = (W - 168 - 28) / 2;
    const th = 210;
    tiles.forEach((t, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const tx = 84 + col * (tw + 28);
      const ty = 1040 + row * (th + 28);
      roundRect(ctx, tx, ty, tw, th, 32);
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = `800 24px ${FONT_STACK}`;
      ctx.fillText(t.lbl, tx + 34, ty + 68);
      ctx.fillStyle = t.col;
      ctx.font = `900 62px ${FONT_STACK}`;
      ctx.fillText(t.val, tx + 34, ty + 154, tw - 68);
    });

    // Weight evolution pill if available
    if (recap.weightDeltaKg !== null) {
      roundRect(ctx, 84, 1528, W - 168, 108, 28);
      ctx.fillStyle = 'rgba(34, 197, 94, 0.12)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.4)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#bbf7d0';
      ctx.font = `800 28px ${FONT_STACK}`;
      ctx.fillText('⚖️  ÉVOLUTION POIDS', 120, 1592);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#4ade80';
      ctx.font = `900 40px ${FONT_STACK}`;
      ctx.fillText(`${recap.weightDeltaKg > 0 ? '+' : ''}${String(recap.weightDeltaKg).replace('.', ',')} kg`, W - 120, 1596);
      ctx.textAlign = 'left';
    }

    // Minimal Pro Footer
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 32px ${FONT_STACK}`;
    ctx.fillText('FORGE', 84, 1842);
    ctx.fillStyle = '#64748b';
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.fillText('·  COACH MUSCU, CARDIO & JEÛNE', 206, 1842);

    return canvas;
  }

  async function openWeeklyStoryModal(recap, ctx) {
    const { appState, todayIsoKey, demoModalEl, modalExoNameEl, modalExoMachineEl, modalExoBodyEl } = ctx;
    const canvas = await renderWeeklyStoryCanvas({ recap, appState });
    const dataUrl = canvas.toDataURL('image/png');

    modalExoNameEl.textContent = 'Bilan de la Semaine · Story HD 🏆';
    modalExoMachineEl.textContent = 'Format Story 1080 × 1920 prêt pour Insta / WhatsApp';
    modalExoBodyEl.innerHTML = `
      <div class="stack-sm">
        <div style="display:flex; justify-content:center; background:#07090d; border-radius:16px; padding:10px; border:1px solid var(--border);">
          <img src="${dataUrl}" alt="Bilan Hebdo FORGE" style="width:100%; max-width:255px; aspect-ratio:9/16; border-radius:14px; object-fit:contain; box-shadow:0 14px 36px rgba(0,0,0,0.6);" />
        </div>
        <button id="btn-wstory-share" type="button" class="btn btn-primary" style="background:linear-gradient(135deg, #e53935 0%, #c026d3 100%);">
          📤 Partager mon bilan sur Insta / WhatsApp
        </button>
        <button id="btn-wstory-dl" type="button" class="btn btn-secondary">
          ⬇ Enregistrer le Bilan Hebdo (PNG HD)
        </button>
        <div id="wstory-msg" class="coach-banner badge-success hidden" style="text-align:center;"></div>
      </div>
    `;
    demoModalEl.classList.remove('hidden');

    const dl = () => {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `forge-bilan-semaine-${todayIsoKey()}.png`;
      a.click();
      const m = document.getElementById('wstory-msg');
      if (m) { m.textContent = 'Bilan Hebdo HD enregistré ✓'; m.classList.remove('hidden'); }
    };
    document.getElementById('btn-wstory-dl').addEventListener('click', dl);
    document.getElementById('btn-wstory-share').addEventListener('click', async () => {
      try {
        const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
        const file = new File([blob], `forge-bilan-semaine-${todayIsoKey()}.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Mon Bilan de la Semaine FORGE 🏆' });
          return;
        }
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
      dl();
    });
  }

  return {
    resolveStoryMeta,
    renderStoryCanvas,
    openStoryShareModal,
    renderWeeklyStoryCanvas,
    openWeeklyStoryModal
  };
})();
