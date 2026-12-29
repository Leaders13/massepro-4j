/* FORGE — Module Routine & Forme universel (v17) :
   - Bloc adaptatif : Chrono Jeûne en direct (OMAD 23h / 16-8) OU Jauge Forme du jour (pour 3–4 repas)
   - Hydratation personnalisée selon le poids (synchro avec Aujourd'hui) + Pas quotidiens
   - Séances Express (Tapis incliné 15 %, Abdos Express 5 min 3D) + Chrono HIIT / Tabata intégré avec bips
   - Sommeil & Énergie avec conseil du coach + Habitudes / Compléments personnalisables
   - Accès 1 clic à la bibliothèque des 47 démos 3D */
window.FORGE_ROUTINE = (() => {
  'use strict';

  const DEFAULT_HABITS = [
    { id: 'hab_vit', icon: '☀️', label: 'Vitamine D / Oméga-3' },
    { id: 'hab_prot', icon: '💪', label: 'Objectif protéines / Créatine' },
    { id: 'hab_nosugar', icon: '🚫', label: '0 boisson sucrée / grignotage' },
    { id: 'hab_stretch', icon: '🧘', label: '10 min mobilité ou étirements' }
  ];

  const FAST_PRESETS = [
    { hours: 16, label: '16/8' },
    { hours: 18, label: '18/6' },
    { hours: 20, label: '20/4' },
    { hours: 23, label: '⚡ 23h OMAD' }
  ];

  const HIIT_PRESETS = [
    { id: 'tabata', label: 'Tabata 20/10', workSec: 20, restSec: 10, rounds: 8 },
    { id: 'hiit30', label: 'HIIT 30/30', workSec: 30, restSec: 30, rounds: 10 },
    { id: 'burn40', label: 'Brûle 40/20', workSec: 40, restSec: 20, rounds: 8 }
  ];

  // Ephemeral timer state
  let fastingTickTimer = null;
  let hiitOpen = false;
  let hiitInterval = null;
  let hiitState = {
    presetId: 'tabata',
    running: false,
    phase: 'idle', // 'idle' | 'work' | 'rest' | 'done'
    round: 1,
    totalRounds: 8,
    workSec: 20,
    restSec: 10,
    secLeft: 20
  };
  let habitAddOpen = false;
  let lastRoutineToast = '';

  function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function ensureRoutineState(appState) {
    if (!appState.routine || typeof appState.routine !== 'object') {
      appState.routine = {};
    }
    const r = appState.routine;
    const rhythm = appState.nutrition && appState.nutrition.mealRhythm ? appState.nutrition.mealRhythm : '4meals';

    if (!r.fasting || typeof r.fasting !== 'object') {
      r.fasting = {
        active: false,
        startedAt: null,
        goalHours: rhythm === 'omad' ? 23 : 16,
        completedCount: 0,
        history: []
      };
    }
    if (typeof r.fasting.active !== 'boolean') r.fasting.active = false;
    if (typeof r.fasting.goalHours !== 'number' || r.fasting.goalHours < 12 || r.fasting.goalHours > 36) {
      r.fasting.goalHours = rhythm === 'omad' ? 23 : 16;
    }
    if (typeof r.fasting.completedCount !== 'number') r.fasting.completedCount = 0;
    if (!Array.isArray(r.fasting.history)) r.fasting.history = [];
    if (typeof r.showFastingOverride !== 'boolean') r.showFastingOverride = false;

    if (!r.sleepByDate || typeof r.sleepByDate !== 'object') r.sleepByDate = {};
    if (!r.stepsByDate || typeof r.stepsByDate !== 'object') r.stepsByDate = {};
    if (typeof r.stepsGoal !== 'number' || r.stepsGoal < 2000 || r.stepsGoal > 30000) r.stepsGoal = 8000;
    if (!Array.isArray(r.customHabits) || r.customHabits.length === 0) {
      r.customHabits = DEFAULT_HABITS.map(h => ({ ...h }));
    }
    if (!r.habitsDoneByDate || typeof r.habitsDoneByDate !== 'object') r.habitsDoneByDate = {};
    return r;
  }

  function stopTimers() {
    if (fastingTickTimer) {
      clearInterval(fastingTickTimer);
      fastingTickTimer = null;
    }
    if (hiitInterval) {
      clearInterval(hiitInterval);
      hiitInterval = null;
    }
    hiitState.running = false;
  }

  function computeWaterGoalMl(appState) {
    const w = Math.max(40, Number(appState.profile && appState.profile.weightKg) || 75);
    const rhythm = appState.nutrition && appState.nutrition.mealRhythm;
    const bonus = (rhythm === 'omad' || rhythm === 'if16') ? 300 : 100;
    const raw = w * 33 + bonus;
    return Math.min(4000, Math.max(1800, Math.round(raw / 100) * 100));
  }

  function getFastingPhase(elapsedHours) {
    if (elapsedHours < 4) {
      return { icon: '🍽️', label: 'Digestion', desc: 'Assimilation du dernier repas en cours.', color: '#38bdf8' };
    }
    if (elapsedHours < 12) {
      return { icon: '🔋', label: 'Glycogène', desc: 'Ton corps utilise ses réserves de glucose.', color: '#a78bfa' };
    }
    if (elapsedHours < 16) {
      return { icon: '🔥', label: 'Brûlage graisses', desc: 'Lipolyse active : puisage dans les réserves !', color: '#f59e0b' };
    }
    if (elapsedHours < 20) {
      return { icon: '⚡', label: 'Cétose légère', desc: 'Énergie stable, clarté mentale et fonte rapide.', color: '#22c55e' };
    }
    return { icon: '🧬', label: 'Autophagie', desc: 'Renouvellement cellulaire & pic brûle-graisse.', color: '#ec4899' };
  }

  function formatHms(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function formatClockHm(ts) {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}h${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function getSleepAdvice(sleepObj) {
    if (!sleepObj || (!sleepObj.hours && !sleepObj.energy)) {
      return { level: 'neutral', text: 'Note ton sommeil et ton énergie du matin : le coach t’indique comment doser ta journée.' };
    }
    const h = Number(sleepObj.hours) || 0;
    const en = sleepObj.energy || 'ok';
    if ((h > 0 && h < 6.2) || en === 'low') {
      return {
        level: 'warn',
        text: '🌙 Récupération un peu juste : garde 1–2 répétitions de marge sur tes charges lourdes, privilégie l’hydratation et une marche inclinée douce.'
      };
    }
    if (h >= 7.5 && en === 'high') {
      return {
        level: 'ok',
        text: '⚡ Récupération au top ! Super journée pour viser une surcharge progressive ou un nouveau record 1RM.'
      };
    }
    return {
      level: 'ok',
      text: '✅ Bon équilibre forme/sommeil : suis ton programme normalement et reste régulier sur ton eau et tes protéines.'
    };
  }

  function computeDailyScore(ctx, r, daily, waterGoalMl, steps, sleepObj, habitsDone) {
    let score = 0;
    const totalParts = 4;
    const waterRatio = Math.min(1, (Number(daily.waterMl) || 0) / Math.max(1000, waterGoalMl));
    score += waterRatio;
    const stepsRatio = Math.min(1, steps / Math.max(2000, r.stepsGoal));
    score += stepsRatio;
    const sleepDone = (sleepObj && Number(sleepObj.hours) >= 7) ? 1 : (sleepObj && Number(sleepObj.hours) > 0 ? 0.5 : 0);
    score += sleepDone;
    const habTotal = r.customHabits.length || 1;
    const habChecked = r.customHabits.filter(h => Boolean(habitsDone[h.id])).length;
    score += habChecked / habTotal;
    return Math.round((score / totalParts) * 100);
  }

  /* ============================================================
     FASTING RING LIVE UPDATE (NO FULL RE-RENDER EVERY SECOND)
     ============================================================ */
  function updateFastingLiveDom(r) {
    if (!r.fasting.active || !r.fasting.startedAt) return;
    const elapsedMs = Math.max(0, Date.now() - r.fasting.startedAt);
    const goalMs = r.fasting.goalHours * 3600 * 1000;
    const pct = Math.min(100, (elapsedMs / goalMs) * 100);
    const elapsedH = elapsedMs / 3600000;
    const remainMs = Math.max(0, goalMs - elapsedMs);
    const phase = getFastingPhase(elapsedH);

    const timeEl = document.getElementById('fasting-elapsed-text');
    const subEl = document.getElementById('fasting-remain-text');
    const ringEl = document.getElementById('fasting-ring-prog');
    const phaseEl = document.getElementById('fasting-phase-pill');
    const phaseDescEl = document.getElementById('fasting-phase-desc');

    if (timeEl) timeEl.textContent = formatHms(elapsedMs);
    if (subEl) {
      subEl.textContent = remainMs > 0
        ? `Reste ${formatHms(remainMs)} · Repas à ${formatClockHm(r.fasting.startedAt + goalMs)}`
        : `🎉 Objectif ${r.fasting.goalHours}h atteint ! Tu peux manger.`;
    }
    if (ringEl) {
      const circ = 502.65;
      ringEl.style.strokeDashoffset = String((circ * (1 - pct / 100)).toFixed(2));
      ringEl.style.stroke = remainMs === 0 ? '#22c55e' : phase.color;
    }
    if (phaseEl) {
      phaseEl.textContent = `${phase.icon} ${phase.label}`;
      phaseEl.style.color = phase.color;
    }
    if (phaseDescEl) phaseDescEl.textContent = phase.desc;
  }

  /* ============================================================
     HIIT / TABATA LIVE DOM UPDATE
     ============================================================ */
  function updateHiitLiveDom() {
    const box = document.getElementById('hiit-live-box');
    const clockEl = document.getElementById('hiit-clock-val');
    const phaseEl = document.getElementById('hiit-phase-label');
    const roundEl = document.getElementById('hiit-round-label');
    const playBtn = document.getElementById('btn-hiit-start');
    if (!clockEl || !phaseEl) return;

    clockEl.textContent = `00:${String(hiitState.secLeft).padStart(2, '0')}`;
    if (hiitState.phase === 'work') {
      phaseEl.textContent = '🔥 EFFORT À FOND';
      if (box) { box.classList.add('hiit-work'); box.classList.remove('hiit-rest', 'hiit-done'); }
    } else if (hiitState.phase === 'rest') {
      phaseEl.textContent = '💨 RÉCUPÉRATION';
      if (box) { box.classList.add('hiit-rest'); box.classList.remove('hiit-work', 'hiit-done'); }
    } else if (hiitState.phase === 'done') {
      phaseEl.textContent = '🏆 CIRCUIT TERMINÉ !';
      if (box) { box.classList.add('hiit-done'); box.classList.remove('hiit-work', 'hiit-rest'); }
    } else {
      phaseEl.textContent = `PRÊT · ${hiitState.workSec}s effort / ${hiitState.restSec}s repos`;
      if (box) box.classList.remove('hiit-work', 'hiit-rest', 'hiit-done');
    }
    if (roundEl) roundEl.textContent = `Tour ${Math.min(hiitState.round, hiitState.totalRounds)} / ${hiitState.totalRounds}`;
    if (playBtn) playBtn.textContent = hiitState.running ? '⏸ Pause' : (hiitState.phase === 'done' ? '↺ Relancer' : '▶ Démarrer');
  }

  function startHiitLoop(ctx) {
    if (hiitInterval) clearInterval(hiitInterval);
    hiitState.running = true;
    if (hiitState.phase === 'idle' || hiitState.phase === 'done') {
      hiitState.phase = 'work';
      hiitState.round = 1;
      hiitState.secLeft = hiitState.workSec;
      if (ctx.soundSetDone) ctx.soundSetDone();
    }
    updateHiitLiveDom();
    hiitInterval = setInterval(() => {
      hiitState.secLeft--;
      if (hiitState.secLeft > 0) {
        if (hiitState.secLeft <= 3 && ctx.soundTick) ctx.soundTick();
        updateHiitLiveDom();
        return;
      }
      if (hiitState.phase === 'work') {
        if (hiitState.round >= hiitState.totalRounds) {
          hiitState.phase = 'done';
          hiitState.running = false;
          hiitState.secLeft = 0;
          clearInterval(hiitInterval);
          hiitInterval = null;
          if (ctx.soundTimerDone) ctx.soundTimerDone();
          if (ctx.markTodayActive) ctx.markTodayActive();
          ctx.saveState();
          updateHiitLiveDom();
          return;
        }
        hiitState.phase = 'rest';
        hiitState.secLeft = hiitState.restSec;
        if (ctx.soundSetDone) ctx.soundSetDone();
      } else {
        hiitState.round++;
        hiitState.phase = 'work';
        hiitState.secLeft = hiitState.workSec;
        if (ctx.soundTimerDone) ctx.soundTimerDone();
      }
      updateHiitLiveDom();
    }, 1000);
  }

  /* ============================================================
     MAIN RENDER
     ============================================================ */
  function renderRoutineView(ctx) {
    stopTimers();
    const r = ensureRoutineState(ctx.appState);
    const todayIso = ctx.todayIsoKey();
    const daily = ctx.getTodayDailyLog();
    const goal = ctx.getActiveGoal();
    const goalShort = goal.short || goal.label || 'Objectif';
    const rhythm = (ctx.appState.nutrition && ctx.appState.nutrition.mealRhythm) || '4meals';

    // Auto-sync fasting goal when user switched to OMAD and no fast is running
    if (!r.fasting.active && rhythm === 'omad' && r.fasting.goalHours === 16) {
      r.fasting.goalHours = 23;
    }

    const usesFasting = rhythm === 'omad' || rhythm === 'if16' || r.fasting.active || r.showFastingOverride;
    const waterGoalMl = computeWaterGoalMl(ctx.appState);
    const waterMl = Number(daily.waterMl) || 0;
    const waterPct = Math.min(100, Math.round((waterMl / waterGoalMl) * 100));
    const steps = Number(r.stepsByDate[todayIso]) || 0;
    const stepsPct = Math.min(100, Math.round((steps / r.stepsGoal) * 100));
    const sleepObj = r.sleepByDate[todayIso] || { hours: null, energy: null };
    const sleepAdvice = getSleepAdvice(sleepObj);
    const habitsDone = r.habitsDoneByDate[todayIso] || {};
    const dailyScore = computeDailyScore(ctx, r, daily, waterGoalMl, steps, sleepObj, habitsDone);

    ctx.headerTitleEl.textContent = 'Routine';
    ctx.headerSubtitleEl.textContent = usesFasting
      ? (r.fasting.active ? `Jeûne ${r.fasting.goalHours}h en cours` : `Jeûne ${r.fasting.goalHours}h · Forme ${dailyScore}%`)
      : `Forme du jour · ${dailyScore}% · ${goalShort}`;
    ctx.setNavState('routine', true);

    // Build Adaptive Hero Card HTML
    let heroHtml = '';
    if (usesFasting) {
      const active = r.fasting.active && r.fasting.startedAt;
      const elapsedMs = active ? Math.max(0, Date.now() - r.fasting.startedAt) : 0;
      const goalMs = r.fasting.goalHours * 3600 * 1000;
      const pct = active ? Math.min(100, (elapsedMs / goalMs) * 100) : 0;
      const remainMs = active ? Math.max(0, goalMs - elapsedMs) : goalMs;
      const phase = getFastingPhase(elapsedMs / 3600000);
      const circ = 502.65;
      const dashOffset = (circ * (1 - pct / 100)).toFixed(2);

      heroHtml = `
        <section class="card stack-sm routine-fast-card">
          <div class="row-between">
            <div>
              <div class="eyebrow" style="color:#c4b5fd;">⏳ Chrono Jeûne · ${r.fasting.goalHours === 23 ? 'OMAD (23h/1h)' : `${r.fasting.goalHours}h`}</div>
              <div class="text-xs muted" style="font-size:11px;">
                ${r.fasting.completedCount > 0 ? `🏆 ${r.fasting.completedCount} jeûne(s) validé(s)` : 'Lance le chrono dès la fin de ton repas'}
              </div>
            </div>
            <button id="btn-toggle-hero-mode" type="button" class="btn-ghost" style="padding:5px 8px; font-size:10.5px;">
              🔥 Score ${dailyScore}%
            </button>
          </div>

          <div class="fasting-ring-box">
            <svg class="fasting-ring-svg" viewBox="0 0 180 180">
              <circle cx="90" cy="90" r="80" fill="none" stroke="var(--border)" stroke-width="10"></circle>
              <circle id="fasting-ring-prog" cx="90" cy="90" r="80" fill="none"
                stroke="${active ? (remainMs === 0 ? '#22c55e' : phase.color) : 'var(--primary)'}"
                stroke-width="10" stroke-linecap="round"
                stroke-dasharray="${circ}" stroke-dashoffset="${dashOffset}"
                class="ring-progress"></circle>
            </svg>
            <div class="fasting-ring-center">
              <div id="fasting-phase-pill" class="text-xs" style="font-weight:800; color:${active ? phase.color : 'var(--muted)'};">
                ${active ? `${phase.icon} ${phase.label}` : '⏱ Prêt à jeûner'}
              </div>
              <div id="fasting-elapsed-text" class="tabular" style="font-size:26px; font-weight:900; letter-spacing:-0.02em; margin:3px 0;">
                ${active ? formatHms(elapsedMs) : `${r.fasting.goalHours}:00:00`}
              </div>
              <div id="fasting-remain-text" class="text-xs muted tabular" style="font-size:10.5px; max-width:138px; line-height:1.25;">
                ${active
                  ? (remainMs > 0 ? `Reste ${formatHms(remainMs)} · Repas à ${formatClockHm(r.fasting.startedAt + goalMs)}` : `🎉 Objectif ${r.fasting.goalHours}h atteint !`)
                  : `Objectif : ${r.fasting.goalHours}h de jeûne`
                }
              </div>
            </div>
          </div>

          ${active ? `
            <div id="fasting-phase-desc" class="text-xs muted" style="text-align:center; font-size:11.5px;">
              ${escapeHtml(phase.desc)}
            </div>
            <div class="row-between" style="gap:6px;">
              <button id="btn-fast-shift-minus" type="button" class="btn-ghost" style="padding:7px 9px; font-size:11px;">−1h début</button>
              <span class="text-xs muted tabular">Début : <strong>${formatClockHm(r.fasting.startedAt)}</strong></span>
              <button id="btn-fast-shift-plus" type="button" class="btn-ghost" style="padding:7px 9px; font-size:11px;">+1h début</button>
            </div>
            <button id="btn-fast-stop" type="button" class="btn btn-success" style="padding:11px; font-size:13px;">
              🍽️ Terminer le jeûne & manger
            </button>
          ` : `
            <div style="display:flex; flex-wrap:wrap; gap:5px; justify-content:center;">
              ${FAST_PRESETS.map(fp => `
                <button type="button" class="chip fast-preset-btn ${r.fasting.goalHours === fp.hours ? 'active' : ''}" data-fhours="${fp.hours}" style="padding:5px 9px; font-size:11px;">
                  ${fp.label}
                </button>
              `).join('')}
            </div>
            <button id="btn-fast-start" type="button" class="btn btn-primary" style="padding:12px; font-size:13px;">
              ▶ Fin de mon repas · Démarrer le jeûne
            </button>
          `}

          ${lastRoutineToast ? `<div class="coach-banner badge-success" style="font-size:11.5px;">${escapeHtml(lastRoutineToast)}</div>` : ''}
        </section>
      `;
    } else {
      const circ = 314.16;
      const offset = (circ * (1 - dailyScore / 100)).toFixed(2);
      const scoreColor = dailyScore >= 75 ? '#22c55e' : dailyScore >= 40 ? '#f59e0b' : '#38bdf8';
      const habChecked = r.customHabits.filter(h => Boolean(habitsDone[h.id])).length;

      heroHtml = `
        <section class="card stack-sm">
          <div class="row-between" style="gap:12px;">
            <div class="min-w-0" style="flex:1;">
              <div class="eyebrow">🔥 Forme du jour · ${escapeHtml(goalShort)}</div>
              <div class="h2 tabular" style="margin-top:2px;">${dailyScore}% <span class="muted text-xs" style="font-weight:700;">complété</span></div>
              <div class="text-xs muted" style="margin-top:4px; line-height:1.35;">
                💧 ${(waterMl / 1000).toFixed(2).replace('.', ',')} / ${(waterGoalMl / 1000).toFixed(1).replace('.', ',')} L ·
                👟 ${steps.toLocaleString('fr-FR')} pas ·
                ✅ ${habChecked}/${r.customHabits.length} habitudes
              </div>
            </div>
            <div class="score-ring-mini">
              <svg viewBox="0 0 116 116" style="width:74px; height:74px; transform:rotate(-90deg);">
                <circle cx="58" cy="58" r="50" fill="none" stroke="var(--border)" stroke-width="9"></circle>
                <circle cx="58" cy="58" r="50" fill="none" stroke="${scoreColor}" stroke-width="9" stroke-linecap="round"
                  stroke-dasharray="${circ}" stroke-dashoffset="${offset}"></circle>
              </svg>
              <span class="score-ring-val tabular" style="color:${scoreColor};">${dailyScore}%</span>
            </div>
          </div>

          <div class="row-between" style="padding-top:6px; border-top:1px solid var(--border); gap:6px;">
            <span class="text-xs muted" style="font-size:11px;">Tu fais du jeûne intermittent ou OMAD ?</span>
            <button id="btn-enable-fasting-view" type="button" class="btn-ghost" style="padding:5px 9px; font-size:11px; white-space:nowrap;">
              ⏳ Activer chrono jeûne
            </button>
          </div>
          ${lastRoutineToast ? `<div class="coach-banner badge-success" style="font-size:11.5px;">${escapeHtml(lastRoutineToast)}</div>` : ''}
        </section>
      `;
    }

    ctx.mainEl.innerHTML = `
      <div class="view-enter stack-md">
        ${heroHtml}

        <!-- 2. HYDRATATION & PAS DU JOUR (UNIVERSEL) -->
        <section class="card card-compact stack-sm">
          <div class="row-between">
            <div>
              <div class="eyebrow">💧 Hydratation · Objectif perso</div>
              <div class="h3 tabular" style="margin-top:2px;">
                ${(waterMl / 1000).toFixed(2).replace('.', ',')} L <span class="muted text-xs" style="font-weight:700;">/ ${(waterGoalMl / 1000).toFixed(1).replace('.', ',')} L</span>
              </div>
            </div>
            <span class="badge ${waterPct >= 100 ? 'badge-success' : ''} tabular">${waterPct}%</span>
          </div>
          <div class="macro-mini-track" style="height:8px;">
            <div class="macro-mini-fill" style="width:${waterPct}%; background:${waterPct >= 100 ? 'var(--success)' : '#38bdf8'};"></div>
          </div>
          <div style="display:flex; gap:6px;">
            <button id="btn-r-water-250" type="button" class="btn btn-primary" style="flex:1; padding:9px; font-size:12px;">+250 ml 🥛</button>
            <button id="btn-r-water-500" type="button" class="btn-ghost" style="flex:1; padding:9px; font-size:12px; border-color:rgba(56,189,248,0.45); color:#7dd3fc;">+500 ml 💧</button>
            <button id="btn-r-water-minus" type="button" class="btn-ghost" style="padding:9px 11px; font-size:12px;" title="Retirer 250 ml">−</button>
          </div>

          <div style="padding-top:10px; border-top:1px solid var(--border);" class="stack-sm">
            <div class="row-between">
              <div>
                <div class="eyebrow">👟 Pas du jour</div>
                <div class="text-sm tabular" style="font-weight:800;">${steps.toLocaleString('fr-FR')} <span class="muted text-xs">/ ${r.stepsGoal.toLocaleString('fr-FR')} pas</span></div>
              </div>
              <span class="badge ${stepsPct >= 100 ? 'badge-success' : ''} tabular">${stepsPct}%</span>
            </div>
            <div class="macro-mini-track" style="height:7px;">
              <div class="macro-mini-fill" style="width:${stepsPct}%; background:${stepsPct >= 100 ? 'var(--success)' : '#a78bfa'};"></div>
            </div>
            <div style="display:flex; gap:6px;">
              <button id="btn-steps-1000" type="button" class="btn-ghost" style="flex:1; padding:7px; font-size:11.5px;">+1 000 pas</button>
              <button id="btn-steps-2500" type="button" class="btn-ghost" style="flex:1; padding:7px; font-size:11.5px;">+2 500 pas</button>
              ${steps > 0 ? `<button id="btn-steps-reset" type="button" class="btn-ghost" style="padding:7px 9px; font-size:11px;" title="Remettre à 0">↺</button>` : ''}
            </div>
          </div>
        </section>

        <!-- 3. SÉANCES EXPRESS & CHRONO HIIT / TABATA -->
        <section class="card card-compact stack-sm">
          <div class="row-between">
            <div>
              <div class="eyebrow">⚡ Express · Jours de repos ou bonus</div>
              <div class="h3">Cardio, Abdos & HIIT</div>
            </div>
            <button id="btn-toggle-hiit" type="button" class="chip ${hiitOpen ? 'active' : ''}" style="padding:5px 9px; font-size:11px;">
              ⏱ Chrono HIIT
            </button>
          </div>

          <div class="grid-2" style="gap:7px;">
            <button id="btn-routine-treadmill" type="button" class="btn-ghost" style="padding:10px 8px; font-size:11.5px; text-align:center;">
              ⛰️ Tapis incliné 15%
            </button>
            <button id="btn-routine-abs" type="button" class="btn-ghost" style="padding:10px 8px; font-size:11.5px; text-align:center; border-color:rgba(229,57,53,0.4); color:#ff8080;">
              🔥 Abdos 5 min 3D
            </button>
          </div>

          ${hiitOpen ? `
            <div id="hiit-live-box" class="subpanel stack-sm hiit-box" style="margin-top:4px;">
              <div style="display:flex; flex-wrap:wrap; gap:5px;">
                ${HIIT_PRESETS.map(hp => `
                  <button type="button" class="chip hiit-preset-btn ${hiitState.presetId === hp.id ? 'active' : ''}" data-hid="${hp.id}" style="padding:4px 8px; font-size:10.5px;">
                    ${hp.label}
                  </button>
                `).join('')}
              </div>
              <div style="text-align:center; padding:6px 0;">
                <div id="hiit-phase-label" class="eyebrow" style="font-size:11px;">PRÊT · ${hiitState.workSec}s effort / ${hiitState.restSec}s repos</div>
                <div id="hiit-clock-val" class="tabular" style="font-size:36px; font-weight:900; line-height:1.1; margin:4px 0;">00:${String(hiitState.secLeft).padStart(2, '0')}</div>
                <div id="hiit-round-label" class="text-xs muted tabular">Tour ${hiitState.round} / ${hiitState.totalRounds}</div>
              </div>
              <div class="grid-2" style="gap:6px;">
                <button id="btn-hiit-start" type="button" class="btn btn-primary" style="padding:10px; font-size:12.5px;">
                  ${hiitState.running ? '⏸ Pause' : '▶ Démarrer'}
                </button>
                <button id="btn-hiit-reset" type="button" class="btn-ghost" style="padding:10px; font-size:12.5px;">↺ Réinitialiser</button>
              </div>
            </div>
          ` : ''}
        </section>

        <!-- 4. SOMMEIL & ÉNERGIE DU JOUR -->
        <section class="card card-compact stack-sm">
          <div class="eyebrow">😴 Sommeil & Énergie du matin</div>
          <div style="display:flex; flex-wrap:wrap; gap:5px;">
            ${[
              { v: 5.5, l: '< 6h' },
              { v: 6.5, l: '6h30' },
              { v: 7, l: '7h' },
              { v: 7.5, l: '7h30' },
              { v: 8.5, l: '8h+' }
            ].map(opt => `
              <button type="button" class="chip sleep-hrs-btn ${sleepObj.hours === opt.v ? 'active' : ''}" data-shrs="${opt.v}" style="padding:5px 9px; font-size:11px;">
                ${opt.l}
              </button>
            `).join('')}
          </div>
          <div class="grid-3" style="gap:6px;">
            ${[
              { id: 'low', label: '🪫 Fatigué' },
              { id: 'ok', label: '🙂 Normal' },
              { id: 'high', label: '⚡ Au top' }
            ].map(en => `
              <button type="button" class="chip energy-btn ${sleepObj.energy === en.id ? 'active' : ''}" data-energy="${en.id}" style="padding:7px 4px; font-size:11px; text-align:center;">
                ${en.label}
              </button>
            `).join('')}
          </div>
          <div class="cal-advice-box ${sleepAdvice.level === 'warn' ? 'cal-advice-warn' : sleepAdvice.level === 'ok' ? 'cal-advice-ok' : ''}" style="font-size:11.5px;">
            ${escapeHtml(sleepAdvice.text)}
          </div>
        </section>

        <!-- 5. MES HABITUDES & COMPLÉMENTS -->
        <section class="card card-compact stack-sm">
          <div class="row-between">
            <div class="eyebrow">✅ Mes habitudes & compléments</div>
            <button id="btn-toggle-add-habit" type="button" class="btn-ghost" style="padding:4px 8px; font-size:11px;">
              ${habitAddOpen ? '✕ Fermer' : '+ Ajouter'}
            </button>
          </div>

          ${habitAddOpen ? `
            <div style="display:flex; gap:6px; align-items:center;">
              <input id="input-new-habit" type="text" class="form-input" style="padding:7px 9px; font-size:12px; flex:1; min-width:0;" placeholder="Ex. Magnésium, 10 min lecture, Thé vert…" />
              <button id="btn-save-new-habit" type="button" class="btn btn-primary" style="width:auto; flex-shrink:0; padding:7px 12px; font-size:12px; white-space:nowrap;">+ OK</button>
            </div>
          ` : ''}

          <div class="stack-sm" style="gap:6px;">
            ${r.customHabits.map(h => {
              const done = Boolean(habitsDone[h.id]);
              return `
                <div class="grocery-row-shell ${done ? 'checked' : ''}">
                  <button type="button" class="grocery-check-zone habit-check-btn" data-habid="${escapeHtml(h.id)}">
                    <span class="grocery-box">${done ? '✓' : ''}</span>
                    <span class="text-xs truncate" style="font-weight:700; flex:1; text-align:left;">${escapeHtml(h.icon || '✨')} ${escapeHtml(h.label)}</span>
                  </button>
                  ${r.customHabits.length > 1 ? `
                    <button type="button" class="btn-ghost habit-del-btn" data-habid="${escapeHtml(h.id)}" style="padding:4px 7px; font-size:10.5px; color:#f87171;" title="Supprimer">✕</button>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <!-- 6. ACCÈS DISCRET BIBLIOTHÈQUE DES 47 DÉMOS 3D -->
        <button id="btn-open-catalog-from-routine" type="button" class="card card-compact row-between" style="width:100%; text-align:left; border-color:var(--border-strong);">
          <div class="min-w-0">
            <div class="text-sm" style="font-weight:800;">📚 Bibliothèque des 47 démos 3D</div>
            <div class="text-xs muted">Toutes les machines, variantes haltères & muscles ciblés</div>
          </div>
          <span class="badge" style="flex-shrink:0;">Ouvrir →</span>
        </button>
      </div>
    `;

    bindRoutineEvents(ctx, r, todayIso, daily);

    if (usesFasting && r.fasting.active && r.fasting.startedAt) {
      updateFastingLiveDom(r);
      fastingTickTimer = setInterval(() => updateFastingLiveDom(r), 1000);
    }
    if (hiitOpen) updateHiitLiveDom();
  }

  function bindRoutineEvents(ctx, r, todayIso, daily) {
    // Switch between Fasting hero and Daily Score hero
    const toggleHeroBtn = document.getElementById('btn-toggle-hero-mode');
    if (toggleHeroBtn) {
      toggleHeroBtn.addEventListener('click', () => {
        if (!r.fasting.active) {
          r.showFastingOverride = false;
          // If user is on OMAD/16-8 and taps Score, show quick toast with tip
          const rhythm = (ctx.appState.nutrition && ctx.appState.nutrition.mealRhythm) || '4meals';
          if (rhythm === 'omad' || rhythm === 'if16') {
            lastRoutineToast = '🔥 Ton score du jour est mis à jour en direct selon ton eau, tes pas, ton sommeil et tes habitudes !';
          }
          ctx.saveState();
          renderRoutineView(ctx);
        } else {
          lastRoutineToast = '⏳ Ton jeûne est en cours — termine-le quand tu manges !';
          renderRoutineView(ctx);
        }
      });
    }

    const enableFastBtn = document.getElementById('btn-enable-fasting-view');
    if (enableFastBtn) {
      enableFastBtn.addEventListener('click', () => {
        r.showFastingOverride = true;
        lastRoutineToast = '';
        ctx.saveState();
        renderRoutineView(ctx);
      });
    }

    // Fasting presets & controls
    document.querySelectorAll('.fast-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        r.fasting.goalHours = Number(btn.dataset.fhours) || 16;
        ctx.saveState();
        renderRoutineView(ctx);
      });
    });

    const startFastBtn = document.getElementById('btn-fast-start');
    if (startFastBtn) {
      startFastBtn.addEventListener('click', () => {
        r.fasting.active = true;
        r.fasting.startedAt = Date.now();
        lastRoutineToast = `⏳ Jeûne ${r.fasting.goalHours}h démarré ! Pense à bien boire de l’eau.`;
        if (ctx.soundSetDone) ctx.soundSetDone();
        if (ctx.markTodayActive) ctx.markTodayActive();
        ctx.saveState();
        renderRoutineView(ctx);
      });
    }

    const stopFastBtn = document.getElementById('btn-fast-stop');
    if (stopFastBtn) {
      stopFastBtn.addEventListener('click', () => {
        const hours = r.fasting.startedAt ? +((Date.now() - r.fasting.startedAt) / 3600000).toFixed(1) : 0;
        if (hours >= 12) {
          r.fasting.completedCount = (r.fasting.completedCount || 0) + 1;
          r.fasting.history.unshift({
            startedAt: r.fasting.startedAt,
            endedAt: Date.now(),
            hours,
            goalHours: r.fasting.goalHours
          });
          r.fasting.history = r.fasting.history.slice(0, 14);
          lastRoutineToast = `🏆 Bravo ! Jeûne de ${String(hours).replace('.', ',')}h validé. Bon appétit !`;
        } else {
          lastRoutineToast = `🍽️ Jeûne arrêté (${String(hours).replace('.', ',')}h). Bon appétit !`;
        }
        r.fasting.active = false;
        r.fasting.startedAt = null;
        if (ctx.soundTimerDone) ctx.soundTimerDone();
        ctx.saveState();
        renderRoutineView(ctx);
      });
    }

    const shiftMinus = document.getElementById('btn-fast-shift-minus');
    const shiftPlus = document.getElementById('btn-fast-shift-plus');
    if (shiftMinus && r.fasting.startedAt) {
      shiftMinus.addEventListener('click', () => {
        r.fasting.startedAt -= 3600 * 1000;
        ctx.saveState();
        renderRoutineView(ctx);
      });
    }
    if (shiftPlus && r.fasting.startedAt) {
      shiftPlus.addEventListener('click', () => {
        r.fasting.startedAt = Math.min(Date.now(), r.fasting.startedAt + 3600 * 1000);
        ctx.saveState();
        renderRoutineView(ctx);
      });
    }

    // Water controls (synced with dailyLog.waterMl!)
    const addWater = (delta) => {
      daily.waterMl = Math.max(0, Math.min(5000, (Number(daily.waterMl) || 0) + delta));
      if (delta > 0 && ctx.markTodayActive) ctx.markTodayActive();
      lastRoutineToast = '';
      ctx.saveState();
      renderRoutineView(ctx);
    };
    const w250 = document.getElementById('btn-r-water-250');
    const w500 = document.getElementById('btn-r-water-500');
    const wMin = document.getElementById('btn-r-water-minus');
    if (w250) w250.addEventListener('click', () => addWater(250));
    if (w500) w500.addEventListener('click', () => addWater(500));
    if (wMin) wMin.addEventListener('click', () => addWater(-250));

    // Steps controls
    const addSteps = (delta) => {
      r.stepsByDate[todayIso] = Math.max(0, Math.min(50000, (Number(r.stepsByDate[todayIso]) || 0) + delta));
      if (delta > 0 && ctx.markTodayActive) ctx.markTodayActive();
      ctx.saveState();
      renderRoutineView(ctx);
    };
    const st1k = document.getElementById('btn-steps-1000');
    const st25k = document.getElementById('btn-steps-2500');
    const stReset = document.getElementById('btn-steps-reset');
    if (st1k) st1k.addEventListener('click', () => addSteps(1000));
    if (st25k) st25k.addEventListener('click', () => addSteps(2500));
    if (stReset) stReset.addEventListener('click', () => { r.stepsByDate[todayIso] = 0; ctx.saveState(); renderRoutineView(ctx); });

    // Express cardio & abs launchers
    const treadBtn = document.getElementById('btn-routine-treadmill');
    const absBtn = document.getElementById('btn-routine-abs');
    if (treadBtn) treadBtn.addEventListener('click', () => { stopTimers(); ctx.startStandaloneCardio('treadmill_incline'); });
    if (absBtn) absBtn.addEventListener('click', () => { stopTimers(); ctx.startAbsCircuit(true); });

    // HIIT / Tabata timer
    const toggleHiitBtn = document.getElementById('btn-toggle-hiit');
    if (toggleHiitBtn) {
      toggleHiitBtn.addEventListener('click', () => {
        hiitOpen = !hiitOpen;
        renderRoutineView(ctx);
      });
    }
    document.querySelectorAll('.hiit-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const preset = HIIT_PRESETS.find(p => p.id === btn.dataset.hid);
        if (!preset) return;
        if (hiitInterval) { clearInterval(hiitInterval); hiitInterval = null; }
        hiitState = {
          presetId: preset.id,
          running: false,
          phase: 'idle',
          round: 1,
          totalRounds: preset.rounds,
          workSec: preset.workSec,
          restSec: preset.restSec,
          secLeft: preset.workSec
        };
        renderRoutineView(ctx);
      });
    });
    const hiitStartBtn = document.getElementById('btn-hiit-start');
    const hiitResetBtn = document.getElementById('btn-hiit-reset');
    if (hiitStartBtn) {
      hiitStartBtn.addEventListener('click', () => {
        if (hiitState.running) {
          clearInterval(hiitInterval);
          hiitInterval = null;
          hiitState.running = false;
          updateHiitLiveDom();
        } else {
          startHiitLoop(ctx);
        }
      });
    }
    if (hiitResetBtn) {
      hiitResetBtn.addEventListener('click', () => {
        if (hiitInterval) { clearInterval(hiitInterval); hiitInterval = null; }
        hiitState.running = false;
        hiitState.phase = 'idle';
        hiitState.round = 1;
        hiitState.secLeft = hiitState.workSec;
        updateHiitLiveDom();
      });
    }

    // Sleep & energy
    document.querySelectorAll('.sleep-hrs-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!r.sleepByDate[todayIso]) r.sleepByDate[todayIso] = { hours: null, energy: null };
        r.sleepByDate[todayIso].hours = Number(btn.dataset.shrs);
        ctx.saveState();
        renderRoutineView(ctx);
      });
    });
    document.querySelectorAll('.energy-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!r.sleepByDate[todayIso]) r.sleepByDate[todayIso] = { hours: null, energy: null };
        r.sleepByDate[todayIso].energy = btn.dataset.energy;
        ctx.saveState();
        renderRoutineView(ctx);
      });
    });

    // Custom Habits
    const toggleAddHab = document.getElementById('btn-toggle-add-habit');
    if (toggleAddHab) {
      toggleAddHab.addEventListener('click', () => {
        habitAddOpen = !habitAddOpen;
        renderRoutineView(ctx);
      });
    }
    const saveHabBtn = document.getElementById('btn-save-new-habit');
    if (saveHabBtn) {
      saveHabBtn.addEventListener('click', () => {
        const val = (document.getElementById('input-new-habit')?.value || '').trim();
        if (!val) return;
        r.customHabits.push({ id: `hab_${Date.now()}`, icon: '✨', label: val.slice(0, 48) });
        habitAddOpen = false;
        ctx.saveState();
        renderRoutineView(ctx);
      });
    }
    document.querySelectorAll('.habit-check-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.habid;
        if (!r.habitsDoneByDate[todayIso]) r.habitsDoneByDate[todayIso] = {};
        r.habitsDoneByDate[todayIso][id] = !r.habitsDoneByDate[todayIso][id];
        if (r.habitsDoneByDate[todayIso][id] && ctx.markTodayActive) ctx.markTodayActive();
        ctx.saveState();
        renderRoutineView(ctx);
      });
    });
    document.querySelectorAll('.habit-del-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.habid;
        r.customHabits = r.customHabits.filter(h => h.id !== id);
        ctx.saveState();
        renderRoutineView(ctx);
      });
    });

    // Open 3D Catalog from Routine
    const openCatBtn = document.getElementById('btn-open-catalog-from-routine');
    if (openCatBtn) {
      openCatBtn.addEventListener('click', () => {
        stopTimers();
        ctx.renderCatalogView();
      });
    }
  }

  return {
    ensureRoutineState,
    computeWaterGoalMl,
    getFastingPhase,
    renderRoutineView,
    stopTimers
  };
})();
