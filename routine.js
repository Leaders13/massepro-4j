/* FORGE — Module Routine & Forme universel (v22) :
   - Bloc adaptatif : Chrono Jeûne 16h / 20h / 23h OMAD / 24h / 36h / 48h / 72h OU Jauge Forme du jour (3–4 repas)
   - Sélecteur Date + Heure exacte du dernier repas (avant ou pendant le jeûne en cas d'oubli) + raccourcis Hier 20h / 21h
   - État du corps en direct (7 stades : Digestion → Glycogène → Plein Brûlage → Cétose → Autophagie → HGH → Régénération 72h)
   - Alerte Hydratation intelligente (« Pense à boire ! ») avec suivi du dernier verre, bip & notification + bouton 1 clic « +250 ml bu ✓ »
   - Pack Jeûne Long (24h+) : checklist Électrolytes 0 kcal + guide Reprise alimentaire douce en fin de jeûne
   - Séances Express (Tapis 15 %, Abdos 5 min 3D, Chrono HIIT / Tabata), Sommeil & Énergie, Habitudes & Bibliothèque 47 démos 3D */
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
    { hours: 20, label: '20/4' },
    { hours: 23, label: '⚡ 23h OMAD' },
    { hours: 24, label: '24h' },
    { hours: 36, label: '36h' },
    { hours: 48, label: '🔥 48h' },
    { hours: 72, label: '🧬 72h' }
  ];

  const BODY_STAGES = [
    {
      id: 'digestion', minH: 0, maxH: 4,
      icon: '🍽️', short: 'Digestion', title: 'Digestion & Insuline',
      liveLabel: 'En phase de digestion',
      desc: 'Ton corps digère ton dernier repas, le glucose passe dans le sang et l’insuline stocke l’énergie.',
      tip: 'Bois un grand verre d’eau pour faciliter la digestion.',
      color: '#38bdf8'
    },
    {
      id: 'glycogen', minH: 4, maxH: 12,
      icon: '🔋', short: 'Glycogène', title: 'Vidange du Glycogène',
      liveLabel: 'Vidange des réserves de sucre',
      desc: 'L’insuline redescend progressivement : ton foie utilise ses réserves de sucre (glycogène) comme carburant.',
      tip: 'Si un petit creux arrive, bois 250 ml d’eau ou un thé vert sans sucre.',
      color: '#a78bfa'
    },
    {
      id: 'fatburn', minH: 12, maxH: 18,
      icon: '🔥', short: 'Brûlage', title: 'Plein Brûlage des Graisses',
      liveLabel: 'En plein brûlage des graisses !',
      desc: 'Les réserves de sucre sont basses : ton corps bascule sur la lipolyse et puise directement dans tes graisses !',
      tip: 'Moment idéal pour une marche inclinée douce (4 km/h) tout en restant bien hydraté.',
      color: '#f59e0b'
    },
    {
      id: 'ketosis', minH: 18, maxH: 24,
      icon: '⚡', short: 'Cétose', title: 'Cétose & Clarté Mentale',
      liveLabel: 'En cétose — fonte accélérée',
      desc: 'Ton foie produit des corps cétoniques : énergie stable, faim apaisée et excellente concentration.',
      tip: 'Pense à bien boire (objectif 3 L) et ajoute une pincée de sel si tu te sens léger.',
      color: '#22c55e'
    },
    {
      id: 'autophagy', minH: 24, maxH: 36,
      icon: '🧬', short: 'Autophagie', title: 'Autophagie Active',
      liveLabel: 'En pleine autophagie cellulaire',
      desc: 'Grand nettoyage interne : tes cellules recyclent les protéines abîmées et se renouvellent en profondeur.',
      tip: 'Jeûne long actif : électrolytes 0 kcal recommandés (pincée de sel + magnésium).',
      color: '#ec4899'
    },
    {
      id: 'hgh', minH: 36, maxH: 48,
      icon: '🛡️', short: 'Hormone HGH', title: 'Pic d’Hormone de Croissance',
      liveLabel: 'Pic d’HGH — protection musculaire',
      desc: 'Ton corps augmente naturellement l’hormone de croissance pour préserver tes muscles pendant la perte de gras.',
      tip: 'Évite les séances trop intenses ; privilégie la marche, la mobilité et l’eau minérale.',
      color: '#14b8a6'
    },
    {
      id: 'regen', minH: 48, maxH: 72,
      icon: '✨', short: 'Régénération', title: 'Régénération Profonde (48–72h)',
      liveLabel: 'Régénération profonde (jeûne long)',
      desc: 'Stade avancé : renouvellement cellulaire & immunitaire maximal. Écoute toujours ton corps.',
      tip: 'Prépare ta reprise alimentaire douce (bouillon / protéines légères) pour la fin du jeûne.',
      color: '#fde047'
    }
  ];

  const ELECTROLYTES_CHECK = [
    { id: 'el_salt', icon: '🧂', label: '1 pincée de sel (sodium) dans un grand verre d’eau' },
    { id: 'el_mag', icon: '💊', label: 'Magnésium (anti-crampes & anti-fatigue)' },
    { id: 'el_hot', icon: '🍵', label: 'Thé, infusion ou café noir (0 sucre, 0 lait)' }
  ];

  const WATER_REMINDER_OPTIONS = [
    { min: 0, label: 'Off' },
    { min: 60, label: '1h' },
    { min: 90, label: '1h30' },
    { min: 120, label: '2h' }
  ];

  const HIIT_PRESETS = [
    { id: 'tabata', label: 'Tabata 20/10', workSec: 20, restSec: 10, rounds: 8 },
    { id: 'hiit30', label: 'HIIT 30/30', workSec: 30, restSec: 30, rounds: 10 },
    { id: 'burn40', label: 'Brûle 40/20', workSec: 40, restSec: 20, rounds: 8 }
  ];

  // Ephemeral UI & timer state
  let fastingTickTimer = null;
  let startEditorOpen = false;
  let inspectedStageId = null; // If user taps a specific stage in the 7-stage timeline
  let refeedGuideHours = null; // Shows gentle refeed card right after ending a >= 20h fast
  let lastWaterAlertStamp = 0;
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
    if (typeof r.fasting.goalHours !== 'number' || r.fasting.goalHours < 12 || r.fasting.goalHours > 96) {
      r.fasting.goalHours = rhythm === 'omad' ? 23 : 16;
    }
    if (typeof r.fasting.completedCount !== 'number') r.fasting.completedCount = 0;
    if (!Array.isArray(r.fasting.history)) r.fasting.history = [];
    if (typeof r.showFastingOverride !== 'boolean') r.showFastingOverride = false;

    // Smart water reminder state
    if (![0, 60, 90, 120].includes(r.waterReminderMin)) r.waterReminderMin = 90;
    if (typeof r.lastWaterAt !== 'number' || Number.isNaN(r.lastWaterAt)) r.lastWaterAt = null;
    if (typeof r.waterNotifEnabled !== 'boolean') {
      r.waterNotifEnabled = (typeof Notification !== 'undefined' && Notification.permission === 'granted');
    }
    if (!r.electrolytesByDate || typeof r.electrolytesByDate !== 'object') r.electrolytesByDate = {};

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
    if (window.FORGE_EXTRAS && window.FORGE_EXTRAS.stopBreathTimer) {
      window.FORGE_EXTRAS.stopBreathTimer();
    }
  }

  function computeWaterGoalMl(appState) {
    const w = Math.max(40, Number(appState.profile && appState.profile.weightKg) || 75);
    const rhythm = appState.nutrition && appState.nutrition.mealRhythm;
    const f = appState.routine && appState.routine.fasting;
    const isLongFast = Boolean(f && f.active && f.goalHours >= 24);
    const bonus = isLongFast ? 600 : (rhythm === 'omad' || rhythm === 'if16' || (f && f.active)) ? 300 : 100;
    const raw = w * 33 + bonus;
    return Math.min(4200, Math.max(1800, Math.round(raw / 100) * 100));
  }

  function getBodyStageInfo(elapsedHours) {
    const h = Math.max(0, Number(elapsedHours) || 0);
    let idx = BODY_STAGES.findIndex(st => h >= st.minH && h < st.maxH);
    if (idx === -1) idx = BODY_STAGES.length - 1;
    const stage = BODY_STAGES[idx];
    const nextStage = idx < BODY_STAGES.length - 1 ? BODY_STAGES[idx + 1] : null;
    const span = Math.max(1, stage.maxH - stage.minH);
    const stagePct = Math.min(100, Math.max(0, Math.round(((h - stage.minH) / span) * 100)));
    const nextInMs = nextStage ? Math.max(0, (nextStage.minH - h) * 3600000) : 0;
    return { idx, stage, nextStage, stagePct, nextInMs };
  }

  // Backward-compatible helper name
  function getFastingPhase(elapsedHours) {
    const { stage } = getBodyStageInfo(elapsedHours);
    return { icon: stage.icon, label: stage.short, desc: stage.desc, color: stage.color, title: stage.title, liveLabel: stage.liveLabel };
  }

  function formatHms(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function formatShortDuration(ms) {
    const totalMin = Math.max(0, Math.round(ms / 60000));
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    if (h === 0) return `${m} min`;
    return m === 0 ? `${h}h` : `${h}h ${String(m).padStart(2, '0')}m`;
  }

  function formatDateTimeShort(ts) {
    const d = new Date(ts);
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    const hm = `${String(d.getHours()).padStart(2, '0')}h${String(d.getMinutes()).padStart(2, '0')}`;
    if (sameDay) return hm;
    const days = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    return `${days[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} · ${hm}`;
  }

  function toDatetimeLocalValue(ts) {
    const d = new Date(ts || Date.now());
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function getWaterAlertStatus(r, waterMl, waterGoalMl) {
    if (!r.waterReminderMin || r.waterReminderMin <= 0) {
      return { enabled: false, overdue: false, text: 'Rappel eau désactivé — active 1h / 1h30 / 2h pour ne pas oublier de boire.' };
    }
    if (waterMl >= waterGoalMl) {
      return { enabled: true, overdue: false, text: '🎉 Objectif hydratation atteint aujourd’hui ! Continue par petites gorgées si tu jeûnes.' };
    }
    const intervalMs = r.waterReminderMin * 60000;
    const refTs = r.lastWaterAt || (r.fasting && r.fasting.active && r.fasting.startedAt ? r.fasting.startedAt : null);
    if (!refTs) {
      return {
        enabled: true,
        overdue: Boolean(r.fasting && r.fasting.active),
        text: r.fasting && r.fasting.active
          ? '💧 Aucun verre enregistré depuis le début du jeûne — bois 250 ml maintenant !'
          : '💧 Appuie sur +250 ml dès ton premier verre pour lancer le rappel.'
      };
    }
    const sinceMs = Math.max(0, Date.now() - refTs);
    if (sinceMs >= intervalMs) {
      return {
        enabled: true,
        overdue: true,
        sinceMs,
        text: `💧 ALERTE EAU : tu n’as pas bu depuis ${formatShortDuration(sinceMs)} — bois 250 ml maintenant !`
      };
    }
    const leftMs = intervalMs - sinceMs;
    return {
      enabled: true,
      overdue: false,
      sinceMs,
      text: `💧 Dernier verre il y a ${formatShortDuration(sinceMs)} · Prochain rappel dans ${formatShortDuration(leftMs)}`
    };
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
    score += Math.min(1, (Number(daily.waterMl) || 0) / Math.max(1000, waterGoalMl));
    score += Math.min(1, steps / Math.max(2000, r.stepsGoal));
    score += (sleepObj && Number(sleepObj.hours) >= 7) ? 1 : (sleepObj && Number(sleepObj.hours) > 0 ? 0.5 : 0);
    const habTotal = r.customHabits.length || 1;
    const habChecked = r.customHabits.filter(h => Boolean(habitsDone[h.id])).length;
    score += habChecked / habTotal;
    return Math.round((score / totalParts) * 100);
  }

  /* ============================================================
     LIVE FASTING & HYDRATION ALERT TICK (1s)
     ============================================================ */
  function updateFastingLiveDom(ctx, r, daily, waterGoalMl) {
    if (r.fasting.active && r.fasting.startedAt) {
      const elapsedMs = Math.max(0, Date.now() - r.fasting.startedAt);
      const goalMs = r.fasting.goalHours * 3600 * 1000;
      const pct = Math.min(100, (elapsedMs / goalMs) * 100);
      const elapsedH = elapsedMs / 3600000;
      const remainMs = Math.max(0, goalMs - elapsedMs);
      const info = getBodyStageInfo(elapsedH);
      const st = info.stage;

      const timeEl = document.getElementById('fasting-elapsed-text');
      const subEl = document.getElementById('fasting-remain-text');
      const ringEl = document.getElementById('fasting-ring-prog');
      const phaseEl = document.getElementById('fasting-phase-pill');
      const bodyStateTitleEl = document.getElementById('body-state-live-title');
      const bodyStateNextEl = document.getElementById('body-state-live-next');
      const bodyStateBarEl = document.getElementById('body-state-live-bar');

      if (timeEl) timeEl.textContent = formatHms(elapsedMs);
      if (subEl) {
        subEl.textContent = remainMs > 0
          ? `Reste ${formatHms(remainMs)} · Fin ${formatDateTimeShort(r.fasting.startedAt + goalMs)}`
          : `🎉 Objectif ${r.fasting.goalHours}h atteint !`;
      }
      if (ringEl) {
        const circ = 502.65;
        ringEl.style.strokeDashoffset = String((circ * (1 - pct / 100)).toFixed(2));
        ringEl.style.stroke = remainMs === 0 ? '#22c55e' : st.color;
      }
      if (phaseEl) {
        phaseEl.textContent = `${st.icon} ${st.short}`;
        phaseEl.style.color = st.color;
      }
      if (bodyStateTitleEl) {
        bodyStateTitleEl.textContent = `${st.icon} ${st.liveLabel}`;
        bodyStateTitleEl.style.color = st.color;
      }
      if (bodyStateNextEl) {
        bodyStateNextEl.textContent = info.nextStage
          ? `Prochaine étape : ${info.nextStage.icon} ${info.nextStage.short} (${info.nextStage.minH}h) dans ${formatShortDuration(info.nextInMs)}`
          : '🏆 Stade maximal atteint (48–72h+) · Écoute bien ton corps';
      }
      if (bodyStateBarEl) {
        bodyStateBarEl.style.width = `${info.stagePct}%`;
        bodyStateBarEl.style.background = st.color;
      }
    }

    // Live water reminder check (once per interval so no spam)
    const waterMl = Number(daily.waterMl) || 0;
    const wStatus = getWaterAlertStatus(r, waterMl, waterGoalMl);
    const wLineEl = document.getElementById('water-reminder-line');
    if (wLineEl) wLineEl.textContent = wStatus.text;

    if (wStatus.overdue && (Date.now() - lastWaterAlertStamp) > Math.max(30 * 60000, r.waterReminderMin * 60000)) {
      lastWaterAlertStamp = Date.now();
      if (ctx.soundSetDone) ctx.soundSetDone();
      if (r.waterNotifEnabled && window.FORGE_EXTRAS && window.FORGE_EXTRAS.sendNativeNotification) {
        window.FORGE_EXTRAS.sendNativeNotification('FORGE — Pense à boire 💧', wStatus.text, {
          tag: 'forge-water-reminder'
        });
      }
    }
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

    if (!r.fasting.active && rhythm === 'omad' && r.fasting.goalHours === 16) {
      r.fasting.goalHours = 23;
    }

    const usesFasting = rhythm === 'omad' || rhythm === 'if16' || r.fasting.active || r.showFastingOverride;
    const waterGoalMl = computeWaterGoalMl(ctx.appState);
    const waterMl = Number(daily.waterMl) || 0;
    const waterPct = Math.min(100, Math.round((waterMl / waterGoalMl) * 100));
    const waterStatus = getWaterAlertStatus(r, waterMl, waterGoalMl);
    const steps = Number(r.stepsByDate[todayIso]) || 0;
    const stepsPct = Math.min(100, Math.round((steps / r.stepsGoal) * 100));
    const sleepObj = r.sleepByDate[todayIso] || { hours: null, energy: null };
    const sleepAdvice = getSleepAdvice(sleepObj);
    const habitsDone = r.habitsDoneByDate[todayIso] || {};
    const electroDone = r.electrolytesByDate[todayIso] || {};
    const dailyScore = computeDailyScore(ctx, r, daily, waterGoalMl, steps, sleepObj, habitsDone);

    ctx.headerTitleEl.textContent = 'Routine';
    ctx.headerSubtitleEl.textContent = usesFasting
      ? (r.fasting.active ? `Jeûne ${r.fasting.goalHours}h en cours` : `Jeûne ${r.fasting.goalHours}h · Forme ${dailyScore}%`)
      : `Forme du jour · ${dailyScore}% · ${goalShort}`;
    ctx.setNavState('routine', true);

    // Build Start Date/Time Editor Subpanel (usable BEFORE start OR WHILE fasting!)
    const defaultStartTs = r.fasting.active && r.fasting.startedAt ? r.fasting.startedAt : Date.now();
    const startEditorHtml = startEditorOpen ? `
      <div class="subpanel stack-sm fast-date-editor">
        <div class="row-between">
          <span class="eyebrow" style="font-size:10px; color:#7dd3fc;">📅 Date & heure de ton dernier repas</span>
          <button id="btn-close-start-editor" type="button" class="text-xs muted" style="font-weight:800;">✕</button>
        </div>
        <input id="input-fast-start-dt" type="datetime-local" class="form-input tabular"
          style="padding:8px 10px; font-size:12.5px;"
          value="${toDatetimeLocalValue(defaultStartTs)}"
          max="${toDatetimeLocalValue(Date.now())}" />
        <div style="display:flex; flex-wrap:wrap; gap:5px;">
          <button type="button" class="chip fast-quick-start-btn" data-qstart="y20" style="padding:4px 8px; font-size:10.5px;">Hier 20h</button>
          <button type="button" class="chip fast-quick-start-btn" data-qstart="y21" style="padding:4px 8px; font-size:10.5px;">Hier 21h</button>
          <button type="button" class="chip fast-quick-start-btn" data-qstart="t08" style="padding:4px 8px; font-size:10.5px;">Ce matin 8h</button>
          <button type="button" class="chip fast-quick-start-btn" data-qstart="now" style="padding:4px 8px; font-size:10.5px;">Maintenant</button>
        </div>
        <button id="btn-apply-fast-start" type="button" class="btn btn-primary" style="padding:9px; font-size:12px;">
          ${r.fasting.active ? '✓ Recaler mon jeûne sur cette heure' : '▶ Démarrer le jeûne depuis cette heure'}
        </button>
      </div>
    ` : '';

    // Gentle Refeed Guide Card (shown right after finishing a >= 20h fast)
    const refeedHtml = refeedGuideHours ? `
      <section class="card card-compact stack-sm refeed-guide-card">
        <div class="row-between">
          <span class="eyebrow" style="color:#4ade80;">🍲 Reprise alimentaire en douceur (${String(refeedGuideHours).replace('.', ',')}h)</span>
          <button id="btn-close-refeed" type="button" class="text-xs muted" style="font-weight:800;">✕</button>
        </div>
        <div class="text-xs muted" style="line-height:1.45;">
          Après un jeûne long, évite de casser directement avec un énorme plat sucré ou gras :
        </div>
        <ol class="meal-steps-list" style="color:var(--fg);">
          <li><strong>Étape 1 (T+0) :</strong> 1 grand verre d’eau + bouillon léger, ou 1–2 dattes / yaourt nature.</li>
          <li><strong>Étape 2 (+30 min) :</strong> Protéines digestes (œufs, poisson blanc, poulet) + légumes cuits.</li>
          <li><strong>Étape 3 (+1h) :</strong> Reprends ton repas normal tranquillement en mâchant bien.</li>
        </ol>
      </section>
    ` : '';

    // Build Adaptive Hero Card HTML
    let heroHtml = '';
    if (usesFasting) {
      const active = Boolean(r.fasting.active && r.fasting.startedAt);
      const elapsedMs = active ? Math.max(0, Date.now() - r.fasting.startedAt) : 0;
      const elapsedH = elapsedMs / 3600000;
      const goalMs = r.fasting.goalHours * 3600 * 1000;
      const pct = active ? Math.min(100, (elapsedMs / goalMs) * 100) : 0;
      const remainMs = active ? Math.max(0, goalMs - elapsedMs) : goalMs;
      const stageInfo = getBodyStageInfo(elapsedH);
      const curStage = stageInfo.stage;
      const shownStage = (inspectedStageId && BODY_STAGES.find(s => s.id === inspectedStageId)) || curStage;
      const showLongFastPack = r.fasting.goalHours >= 24 || elapsedH >= 18;
      const circ = 502.65;
      const dashOffset = (circ * (1 - pct / 100)).toFixed(2);

      heroHtml = `
        <section class="card stack-sm routine-fast-card">
          <div class="row-between">
            <div>
              <div class="eyebrow" style="color:#c4b5fd;">⏳ Jeûne · ${r.fasting.goalHours === 23 ? 'OMAD (23h/1h)' : `${r.fasting.goalHours}h`}</div>
              <div class="text-xs muted" style="font-size:11px;">
                ${r.fasting.completedCount > 0 ? `🏆 ${r.fasting.completedCount} jeûne(s) validé(s)` : 'Choisis ton palier (16h → 72h)'}
              </div>
            </div>
            <button id="btn-toggle-hero-mode" type="button" class="btn-ghost" style="padding:5px 8px; font-size:10.5px;">
              🔥 Score ${dailyScore}%
            </button>
          </div>

          ${active && waterStatus.overdue ? `
            <div class="water-alert-banner">
              <div class="min-w-0" style="flex:1; font-size:11.5px; font-weight:800; line-height:1.3;">
                ${escapeHtml(waterStatus.text)}
              </div>
              <button type="button" class="btn btn-primary quick-water-alert-btn" style="width:auto; flex-shrink:0; padding:6px 10px; font-size:11px; white-space:nowrap;">
                +250 ml ✓
              </button>
            </div>
          ` : ''}

          <div class="fasting-ring-box">
            <svg class="fasting-ring-svg" viewBox="0 0 180 180">
              <circle cx="90" cy="90" r="80" fill="none" stroke="var(--border)" stroke-width="10"></circle>
              <circle id="fasting-ring-prog" cx="90" cy="90" r="80" fill="none"
                stroke="${active ? (remainMs === 0 ? '#22c55e' : curStage.color) : 'var(--primary)'}"
                stroke-width="10" stroke-linecap="round"
                stroke-dasharray="${circ}" stroke-dashoffset="${dashOffset}"
                class="ring-progress"></circle>
            </svg>
            <div class="fasting-ring-center">
              <div id="fasting-phase-pill" class="text-xs" style="font-weight:800; color:${active ? curStage.color : 'var(--muted)'};">
                ${active ? `${curStage.icon} ${curStage.short}` : '⏱ Prêt à jeûner'}
              </div>
              <div id="fasting-elapsed-text" class="tabular" style="font-size:25px; font-weight:900; letter-spacing:-0.02em; margin:3px 0;">
                ${active ? formatHms(elapsedMs) : `${r.fasting.goalHours}:00:00`}
              </div>
              <div id="fasting-remain-text" class="text-xs muted tabular" style="font-size:10px; max-width:142px; line-height:1.25;">
                ${active
                  ? (remainMs > 0 ? `Reste ${formatHms(remainMs)} · Fin ${formatDateTimeShort(r.fasting.startedAt + goalMs)}` : `🎉 Objectif ${r.fasting.goalHours}h atteint !`)
                  : `Objectif : ${r.fasting.goalHours}h (sans manger · eau OK)`
                }
              </div>
            </div>
          </div>

          <!-- PALIERS DE JEÛNE (16h -> 72h) -->
          <div style="display:flex; flex-wrap:wrap; gap:5px; justify-content:center;">
            ${FAST_PRESETS.map(fp => `
              <button type="button" class="chip fast-preset-btn ${r.fasting.goalHours === fp.hours ? 'active' : ''}" data-fhours="${fp.hours}" style="padding:5px 8px; font-size:11px;">
                ${fp.label}
              </button>
            `).join('')}
          </div>

          <!-- CONTRÔLES DÉMARRER / MODIFIER DATE & HEURE DE DÉBUT / TERMINER -->
          ${active ? `
            <div class="row-between" style="gap:6px; padding-top:2px;">
              <span class="text-xs muted tabular" style="font-size:11px;">Début : <strong style="color:var(--fg);">${formatDateTimeShort(r.fasting.startedAt)}</strong></span>
              <button id="btn-open-start-editor" type="button" class="btn-ghost" style="padding:5px 9px; font-size:11px; border-color:rgba(56,189,248,0.45); color:#7dd3fc;">
                ✏️ Modifier date / heure
              </button>
            </div>
            ${startEditorHtml}
            <button id="btn-fast-stop" type="button" class="btn btn-success" style="padding:11px; font-size:13px;">
              🍽️ Terminer le jeûne & manger
            </button>
          ` : `
            <button id="btn-fast-start" type="button" class="btn btn-primary" style="padding:12px; font-size:13px;">
              ▶ Fin de mon repas · Démarrer (${r.fasting.goalHours}h)
            </button>
            <button id="btn-open-start-editor" type="button" class="btn-ghost" style="padding:8px; font-size:11.5px; width:100%;">
              📅 J’ai oublié de lancer ? Régler la date & l’heure du début
            </button>
            ${startEditorHtml}
          `}

          <!-- ÉTAT DU CORPS EN DIRECT + FRISE DES 7 STADES (0h -> 72h) -->
          <div class="body-state-panel stack-sm">
            <div class="row-between" style="gap:6px;">
              <span class="eyebrow" style="font-size:10px;">🧠 Ce que fait ton corps</span>
              ${active ? `<span class="badge badge-success" style="font-size:9.5px;">● EN DIRECT</span>` : `<span class="text-xs muted" style="font-size:10px;">Touche un stade</span>`}
            </div>

            ${active ? `
              <div>
                <div id="body-state-live-title" class="text-sm" style="font-weight:900; color:${curStage.color};">
                  ${curStage.icon} ${escapeHtml(curStage.liveLabel)}
                </div>
                <div id="body-state-live-next" class="text-xs muted tabular" style="font-size:11px; margin-top:2px;">
                  ${stageInfo.nextStage
                    ? `Prochaine étape : ${stageInfo.nextStage.icon} ${stageInfo.nextStage.short} (${stageInfo.nextStage.minH}h) dans ${formatShortDuration(stageInfo.nextInMs)}`
                    : '🏆 Stade maximal atteint (48–72h+) · Écoute bien ton corps'
                  }
                </div>
                <div class="macro-mini-track" style="height:6px; margin-top:6px;">
                  <div id="body-state-live-bar" class="macro-mini-fill" style="width:${stageInfo.stagePct}%; background:${curStage.color};"></div>
                </div>
              </div>
            ` : ''}

            <!-- FRISE INTERACTIVE DES 7 PHASES -->
            <div class="body-stages-strip no-scrollbar">
              ${BODY_STAGES.map((st, idx) => {
                const passed = active && elapsedH >= st.maxH;
                const current = active && idx === stageInfo.idx;
                const selected = shownStage.id === st.id;
                return `
                  <button type="button" class="body-stage-chip ${passed ? 'passed' : ''} ${current ? 'current' : ''} ${selected ? 'selected' : ''}" data-stageid="${st.id}" style="--st-col:${st.color};">
                    <span class="body-stage-ico">${passed ? '✓' : st.icon}</span>
                    <span class="body-stage-hrs tabular">${st.minH}h</span>
                    <span class="body-stage-lbl">${st.short}</span>
                  </button>
                `;
              }).join('')}
            </div>

            <!-- EXPLICATION DÉTAILLÉE DU STADE ACTIF OU SÉLECTIONNÉ -->
            <div class="body-stage-detail" style="border-left:3px solid ${shownStage.color};">
              <div class="row-between" style="gap:6px;">
                <strong class="text-xs" style="color:${shownStage.color};">${shownStage.icon} ${escapeHtml(shownStage.title)}</strong>
                <span class="text-xs muted tabular" style="font-size:10.5px;">${shownStage.minH}h – ${shownStage.maxH}h</span>
              </div>
              <div class="text-xs" style="margin-top:3px; line-height:1.4;">${escapeHtml(shownStage.desc)}</div>
              <div class="text-xs muted" style="margin-top:4px; font-size:11px;">💡 ${escapeHtml(shownStage.tip)}</div>
            </div>
          </div>

          <!-- PACK JEÛNE LONG (24h / 36h / 48h / 72h) : ÉLECTROLYTES 0 KCAL + SÉCURITÉ -->
          ${showLongFastPack ? `
            <div class="subpanel stack-sm" style="border-color:rgba(251,191,36,0.38);">
              <div class="row-between">
                <span class="eyebrow" style="font-size:10px; color:#fde047;">🧂 Essentiels Jeûne Long (0 kcal)</span>
                <span class="text-xs muted" style="font-size:10px;">Anti-fatigue</span>
              </div>
              <div class="stack-sm" style="gap:5px;">
                ${ELECTROLYTES_CHECK.map(el => {
                  const ok = Boolean(electroDone[el.id]);
                  return `
                    <button type="button" class="grocery-row-shell electro-check-btn ${ok ? 'checked' : ''}" data-elid="${el.id}" style="width:100%; padding:6px 8px;">
                      <span class="grocery-box">${ok ? '✓' : ''}</span>
                      <span class="text-xs" style="flex:1; text-align:left; font-weight:700;">${el.icon} ${escapeHtml(el.label)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              <div class="text-xs muted" style="font-size:10.5px; line-height:1.35;">
                ⚠️ <strong>Sécurité :</strong> le jeûne prolongé (48h/72h) est réservé aux adultes en bonne santé. Arrête immédiatement en cas de vertige ou malaise (déconseillé si grossesse, diabète ou traitement médical).
              </div>
            </div>
          ` : ''}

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
            <span class="text-xs muted" style="font-size:11px;">Tu fais du jeûne (16/8, OMAD, 24h–72h) ?</span>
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
        ${refeedHtml}
        ${heroHtml}

        <!-- 2. HYDRATATION + ALERTE « PENSE À BOIRE » & PAS DU JOUR -->
        <section class="card card-compact stack-sm">
          <div class="row-between">
            <div>
              <div class="eyebrow">💧 Hydratation · Objectif perso${r.fasting.active && r.fasting.goalHours >= 24 ? ' (Jeûne long)' : ''}</div>
              <div class="h3 tabular" style="margin-top:2px;">
                ${(waterMl / 1000).toFixed(2).replace('.', ',')} L <span class="muted text-xs" style="font-weight:700;">/ ${(waterGoalMl / 1000).toFixed(1).replace('.', ',')} L</span>
              </div>
            </div>
            <span class="badge ${waterPct >= 100 ? 'badge-success' : ''} tabular">${waterPct}%</span>
          </div>

          <div class="macro-mini-track" style="height:8px;">
            <div class="macro-mini-fill" style="width:${waterPct}%; background:${waterPct >= 100 ? 'var(--success)' : '#38bdf8'};"></div>
          </div>

          ${waterStatus.overdue ? `
            <div class="water-alert-banner">
              <div id="water-reminder-line" class="min-w-0" style="flex:1; font-size:11.5px; font-weight:800; line-height:1.3;">
                ${escapeHtml(waterStatus.text)}
              </div>
              <button type="button" class="btn btn-primary quick-water-alert-btn" style="width:auto; flex-shrink:0; padding:6px 10px; font-size:11px; white-space:nowrap;">
                +250 ml ✓
              </button>
            </div>
          ` : `
            <div id="water-reminder-line" class="text-xs muted" style="font-size:11px;">
              ${escapeHtml(waterStatus.text)}
            </div>
          `}

          <div style="display:flex; gap:6px;">
            <button id="btn-r-water-250" type="button" class="btn btn-primary" style="flex:1; padding:9px; font-size:12px;">+250 ml 🥛</button>
            <button id="btn-r-water-500" type="button" class="btn-ghost" style="flex:1; padding:9px; font-size:12px; border-color:rgba(56,189,248,0.45); color:#7dd3fc;">+500 ml 💧</button>
            <button id="btn-r-water-minus" type="button" class="btn-ghost" style="padding:9px 11px; font-size:12px;" title="Retirer 250 ml">−</button>
          </div>

          <!-- RÉGLAGE ALERTE HYDRATATION -->
          <div class="stack-sm" style="gap:6px; padding-top:6px; border-top:1px dashed var(--border);">
            <div class="row-between" style="gap:6px; flex-wrap:wrap;">
              <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
                <span class="text-xs muted" style="font-size:10.5px; font-weight:700;">⏰ Rappel eau :</span>
                ${WATER_REMINDER_OPTIONS.map(opt => `
                  <button type="button" class="chip water-rem-btn ${r.waterReminderMin === opt.min ? 'active' : ''}" data-wmin="${opt.min}" style="padding:3px 7px; font-size:10.5px;">
                    ${opt.label}
                  </button>
                `).join('')}
              </div>
              <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
                <button id="btn-water-notif-toggle" type="button" class="badge ${r.waterNotifEnabled ? 'badge-success' : ''}" style="cursor:pointer; font-size:10px; flex-shrink:0;">
                  ${r.waterNotifEnabled ? '🔔 Notif ON' : '🔔 Activer'}
                </button>
                <button id="btn-water-notif-test" type="button" class="btn-ghost" style="width:auto; flex-shrink:0; padding:3px 7px; font-size:10px;">
                  Tester
                </button>
              </div>
            </div>
            <div id="water-notif-status" class="text-xs muted hidden" style="font-size:10.5px; line-height:1.35;"></div>
            <div class="row-between" style="gap:6px;">
              <span class="text-xs muted" style="font-size:10px; line-height:1.3;">
                📱 Appli ouverte/en fond : notif Android directe · Appli fermée :
              </span>
              <button id="btn-water-ics" type="button" class="btn-ghost" style="width:auto; flex-shrink:0; padding:3px 8px; font-size:10px; white-space:nowrap;">
                📅 Rappels Agenda
              </button>
            </div>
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

        <!-- 2a. PONT MONTRE / GARMIN (FC BLUETOOTH LIVE + SAISIE 2 s) -->
        ${window.FORGE_EXTRAS
          ? window.FORGE_EXTRAS.renderWatchSyncCard(ctx.appState, todayIso)
          : ''}

        <!-- 2b. SOS COURBATURES & MOBILITÉ CIBLÉE -->
        ${window.FORGE_RECOVERY
          ? window.FORGE_RECOVERY.renderRoutineRecoveryCard(
              ctx.appState,
              todayIso,
              waterMl,
              waterGoalMl,
              ctx.getActiveWeekPlan ? ctx.getActiveWeekPlan() : [],
              ctx.EXERCISES || {}
            )
          : ''}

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

        <!-- 4B. RESPIRATION ANTI-STRESS & SOMMEIL (v27) -->
        ${window.FORGE_EXTRAS && window.FORGE_EXTRAS.renderBreathCard ? window.FORGE_EXTRAS.renderBreathCard() : ''}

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

    bindRoutineEvents(ctx, r, todayIso, daily, waterGoalMl);

    if (usesFasting || r.waterReminderMin > 0) {
      updateFastingLiveDom(ctx, r, daily, waterGoalMl);
      fastingTickTimer = setInterval(() => updateFastingLiveDom(ctx, r, daily, waterGoalMl), 1000);
    }
    if (hiitOpen) updateHiitLiveDom();
  }

  function bindRoutineEvents(ctx, r, todayIso, daily, waterGoalMl) {
    const closeRefeedBtn = document.getElementById('btn-close-refeed');
    if (closeRefeedBtn) {
      closeRefeedBtn.addEventListener('click', () => {
        refeedGuideHours = null;
        renderRoutineView(ctx);
      });
    }

    // Switch between Fasting hero and Daily Score hero
    const toggleHeroBtn = document.getElementById('btn-toggle-hero-mode');
    if (toggleHeroBtn) {
      toggleHeroBtn.addEventListener('click', () => {
        if (!r.fasting.active) {
          r.showFastingOverride = false;
          const rhythm = (ctx.appState.nutrition && ctx.appState.nutrition.mealRhythm) || '4meals';
          if (rhythm === 'omad' || rhythm === 'if16') {
            lastRoutineToast = '🔥 Ton score du jour suit ton eau, tes pas, ton sommeil et tes habitudes en direct !';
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

    // Fasting goal presets (16h -> 72h)
    document.querySelectorAll('.fast-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        r.fasting.goalHours = Number(btn.dataset.fhours) || 16;
        lastRoutineToast = r.fasting.goalHours >= 24
          ? `⏳ Objectif réglé sur ${r.fasting.goalHours}h · Pack Hydratation + Électrolytes activé !`
          : '';
        ctx.saveState();
        renderRoutineView(ctx);
      });
    });

    // Interactive 7 body stages
    document.querySelectorAll('.body-stage-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        inspectedStageId = btn.dataset.stageid;
        renderRoutineView(ctx);
      });
    });

    // Electrolytes checklist
    document.querySelectorAll('.electro-check-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.elid;
        if (!r.electrolytesByDate[todayIso]) r.electrolytesByDate[todayIso] = {};
        r.electrolytesByDate[todayIso][id] = !r.electrolytesByDate[todayIso][id];
        ctx.saveState();
        renderRoutineView(ctx);
      });
    });

    // Start date/time editor (before start OR while fasting)
    const openEditorBtn = document.getElementById('btn-open-start-editor');
    if (openEditorBtn) {
      openEditorBtn.addEventListener('click', () => {
        startEditorOpen = !startEditorOpen;
        renderRoutineView(ctx);
      });
    }
    const closeEditorBtn = document.getElementById('btn-close-start-editor');
    if (closeEditorBtn) {
      closeEditorBtn.addEventListener('click', () => {
        startEditorOpen = false;
        renderRoutineView(ctx);
      });
    }
    document.querySelectorAll('.fast-quick-start-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const inp = document.getElementById('input-fast-start-dt');
        if (!inp) return;
        const d = new Date();
        const code = btn.dataset.qstart;
        if (code === 'y20') { d.setDate(d.getDate() - 1); d.setHours(20, 0, 0, 0); }
        else if (code === 'y21') { d.setDate(d.getDate() - 1); d.setHours(21, 0, 0, 0); }
        else if (code === 't08') {
          d.setHours(8, 0, 0, 0);
          if (d.getTime() > Date.now()) d.setDate(d.getDate() - 1);
        }
        inp.value = toDatetimeLocalValue(d.getTime());
      });
    });

    const applyStartBtn = document.getElementById('btn-apply-fast-start');
    if (applyStartBtn) {
      applyStartBtn.addEventListener('click', () => {
        const val = document.getElementById('input-fast-start-dt')?.value;
        if (!val) return;
        const parsedTs = new Date(val).getTime();
        if (Number.isNaN(parsedTs)) return;
        const safeTs = Math.min(Date.now(), parsedTs);
        r.fasting.active = true;
        r.fasting.startedAt = safeTs;
        startEditorOpen = false;
        inspectedStageId = null;
        const hrsNow = (Date.now() - safeTs) / 3600000;
        const st = getBodyStageInfo(hrsNow).stage;
        lastRoutineToast = `✅ Jeûne recalé depuis ${formatDateTimeShort(safeTs)} · État actuel : ${st.icon} ${st.short} !`;
        if (ctx.soundSetDone) ctx.soundSetDone();
        if (ctx.markTodayActive) ctx.markTodayActive();
        ctx.saveState();
        renderRoutineView(ctx);
      });
    }

    const startFastBtn = document.getElementById('btn-fast-start');
    if (startFastBtn) {
      startFastBtn.addEventListener('click', () => {
        r.fasting.active = true;
        r.fasting.startedAt = Date.now();
        startEditorOpen = false;
        inspectedStageId = null;
        refeedGuideHours = null;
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
        if (hours >= 20 || r.fasting.goalHours >= 24) {
          refeedGuideHours = Math.max(hours, 0.1);
        }
        r.fasting.active = false;
        r.fasting.startedAt = null;
        startEditorOpen = false;
        if (ctx.soundTimerDone) ctx.soundTimerDone();
        ctx.saveState();
        renderRoutineView(ctx);
      });
    }

    // Water controls + lastWaterAt tracking
    const addWater = (delta) => {
      daily.waterMl = Math.max(0, Math.min(5500, (Number(daily.waterMl) || 0) + delta));
      if (delta > 0) {
        r.lastWaterAt = Date.now();
        lastWaterAlertStamp = 0;
        if (ctx.markTodayActive) ctx.markTodayActive();
      }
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
    document.querySelectorAll('.quick-water-alert-btn').forEach(btn => {
      btn.addEventListener('click', () => addWater(250));
    });

    // Water reminder interval & Notification permission
    document.querySelectorAll('.water-rem-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        r.waterReminderMin = Number(btn.dataset.wmin) || 0;
        if (r.waterReminderMin > 0 && !r.lastWaterAt) r.lastWaterAt = Date.now();
        ctx.saveState();
        renderRoutineView(ctx);
      });
    });

    const notifStatusEl = document.getElementById('water-notif-status');
    const showNotifStatus = (text, isOk = false) => {
      if (!notifStatusEl) return;
      notifStatusEl.textContent = text;
      notifStatusEl.style.color = isOk ? '#4ade80' : '#fbbf24';
      notifStatusEl.classList.remove('hidden');
    };

    const notifBtn = document.getElementById('btn-water-notif-toggle');
    if (notifBtn) {
      notifBtn.addEventListener('click', async () => {
        if (!window.FORGE_EXTRAS || !window.FORGE_EXTRAS.requestNativeNotificationPermission) return;
        if (!r.waterNotifEnabled || (typeof Notification !== 'undefined' && Notification.permission !== 'granted')) {
          const permRes = await window.FORGE_EXTRAS.requestNativeNotificationPermission();
          r.waterNotifEnabled = Boolean(permRes.granted);
          ctx.saveState();
          if (permRes.granted) {
            const sendRes = await window.FORGE_EXTRAS.sendNativeNotification(
              'FORGE — Notifications activées ✓',
              `Rappels d’eau, fin de repos et étapes de jeûne prêts !`,
              { tag: 'forge-notif-enabled' }
            );
            renderRoutineView(ctx);
            const el = document.getElementById('water-notif-status');
            if (el) {
              el.textContent = sendRes.ok
                ? '✓ Notification système envoyée dans la barre Android !'
                : (sendRes.msg || 'Permission accordée.');
              el.style.color = sendRes.ok ? '#4ade80' : '#fbbf24';
              el.classList.remove('hidden');
            }
          } else {
            showNotifStatus(`⚠️ ${permRes.msg}`, false);
          }
        } else {
          r.waterNotifEnabled = false;
          ctx.saveState();
          renderRoutineView(ctx);
        }
      });
    }

    const notifTestBtn = document.getElementById('btn-water-notif-test');
    if (notifTestBtn) {
      notifTestBtn.addEventListener('click', async () => {
        if (!window.FORGE_EXTRAS) return;
        if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
          const permRes = await window.FORGE_EXTRAS.requestNativeNotificationPermission();
          r.waterNotifEnabled = Boolean(permRes.granted);
          ctx.saveState();
          if (!permRes.granted) {
            showNotifStatus(`⚠️ ${permRes.msg}`, false);
            return;
          }
        }
        const res = await window.FORGE_EXTRAS.sendNativeNotification(
          'FORGE — Test Notification 💧🔥',
          'Si tu vois cette alerte dans ta barre Android, tout fonctionne parfaitement !',
          { tag: `forge-test-${Date.now()}` }
        );
        if (res.ok) {
          showNotifStatus('✓ Notification système envoyée (regarde en haut de ton écran) !', true);
        } else {
          showNotifStatus(`⚠️ ${res.msg || 'Notification bloquée sur l’appareil.'}`, false);
        }
      });
    }

    const icsBtn = document.getElementById('btn-water-ics');
    if (icsBtn) {
      icsBtn.addEventListener('click', () => {
        if (window.FORGE_EXTRAS && window.FORGE_EXTRAS.downloadHydrationCalendarIcs) {
          window.FORGE_EXTRAS.downloadHydrationCalendarIcs(r.waterReminderMin || 90);
          showNotifStatus('📅 Fichier FORGE-rappels-eau.ics téléchargé : ouvre-le pour ajouter les rappels quotidiens dans ton Agenda Android (sonne même appli fermée).', true);
        }
      });
    }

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

    // Pont Montre / Garmin + Respiration Anti-Stress & Sommeil
    if (window.FORGE_EXTRAS) {
      window.FORGE_EXTRAS.bindWatchSyncEvents({
        appState: ctx.appState,
        saveState: ctx.saveState,
        markTodayActive: ctx.markTodayActive,
        rerenderRoutine: () => renderRoutineView(ctx)
      }, todayIso);
      if (window.FORGE_EXTRAS.bindBreathEvents) {
        window.FORGE_EXTRAS.bindBreathEvents();
      }
    }

    // SOS Courbatures & Mobilité
    if (window.FORGE_RECOVERY) {
      window.FORGE_RECOVERY.bindRoutineRecoveryEvents({
        appState: ctx.appState,
        saveState: ctx.saveState,
        markTodayActive: ctx.markTodayActive,
        rerenderRoutine: () => renderRoutineView(ctx),
        startGuidedRecovery: (mode, zones, returnTab) => {
          stopTimers();
          if (ctx.startGuidedRecovery) ctx.startGuidedRecovery(mode, zones, returnTab);
        }
      }, todayIso);
    }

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
    getBodyStageInfo,
    getFastingPhase,
    getWaterAlertStatus,
    BODY_STAGES,
    renderRoutineView,
    stopTimers
  };
})();
