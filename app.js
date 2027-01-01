(() => {
  'use strict';

  const { EXERCISES, CARDIO_FINISHERS, WEEK_PLAN, SCHEME_LABELS, REST_PRESETS, REST_PACES, ABS_CIRCUIT, GOALS, PROGRAMS } = window.MASSEPRO_DATA;

  /* ============================================================
     1. PERSISTENT STATE (localStorage) + MIGRATIONS
     ============================================================ */
  const STORAGE_KEY = 'massepro_4j_pwa_v1';

  const DEFAULT_PLAYLISTS = [
    { id: 'preset_gym_lofi', name: 'Focus Salle (Beats)', type: 'video', videoId: 'jfKfPfyJRdk', listId: null, builtIn: true },
    { id: 'preset_synth', name: 'Synthwave Training', type: 'video', videoId: '4xDzrJKXOOY', listId: null, builtIn: true },
    { id: 'preset_hiphop', name: 'Hip-Hop Beats 24/7', type: 'video', videoId: '7NOSDKb0HlU', listId: null, builtIn: true }
  ];

  function todayIsoKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function loadState() {
    let st = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) st = JSON.parse(raw);
    } catch (e) {}

    if (!st || typeof st !== 'object') st = {};
    if (typeof st.soundEnabled !== 'boolean') st.soundEnabled = true;
    if (typeof st.voiceEnabled !== 'boolean') st.voiceEnabled = true;
    if (!st.demoViewMode) st.demoViewMode = 'animated';
    if (!st.programId || !PROGRAMS[st.programId]) st.programId = 'fitadium_4j';
    if (!st.goal || !GOALS[st.goal]) st.goal = 'cut';
    if (!st.restPace || !REST_PACES[st.restPace]) st.restPace = 'balanced';
    if (typeof st.expressMode !== 'boolean') st.expressMode = false;
    if (!st.profile) {
      st.profile = { configured: false, name: '', sex: 'M', age: 30, heightCm: 178, weightKg: 82, targetWeightKg: 75, startWeightKg: 82, weighIns: [], waistCm: null, waistLogs: [] };
    }
    if (typeof st.welcomeDismissed !== 'boolean') st.welcomeDismissed = Boolean(st.profile.configured);
    if (!Array.isArray(st.profile.weighIns)) st.profile.weighIns = [];
    if (!Array.isArray(st.profile.waistLogs)) st.profile.waistLogs = [];
    if (typeof st.profile.startWeightKg !== 'number' || st.profile.startWeightKg <= 0) {
      const oldest = st.profile.weighIns.length ? st.profile.weighIns[st.profile.weighIns.length - 1].kg : st.profile.weightKg;
      st.profile.startWeightKg = Number(oldest) || Number(st.profile.weightKg) || 82;
    }
    if (!st.completedThisWeek) st.completedThisWeek = {};
    if (!st.weekDaySwaps || typeof st.weekDaySwaps !== 'object') st.weekDaySwaps = {};
    if (typeof st.groupByStation !== 'boolean') st.groupByStation = true;
    if (!st.customDayOrder || typeof st.customDayOrder !== 'object') st.customDayOrder = {};
    if (!Array.isArray(st.customWorkouts)) st.customWorkouts = [];
    if (!st.exPrefs) st.exPrefs = {};
    if (!st.variantData) st.variantData = {};
    if (!Array.isArray(st.history)) st.history = [];
    if (!Array.isArray(st.deletedHistory)) st.deletedHistory = [];
    if (!st.oneRmHistory) st.oneRmHistory = {};
    if (!Array.isArray(st.playlists)) st.playlists = [];
    if (!st.dailyLog) st.dailyLog = {};
    if (!Array.isArray(st.activeDates)) st.activeDates = [];
    if (!st.activeSessionDraft) st.activeSessionDraft = null;
    if (!st.activeCardioDraft) st.activeCardioDraft = null;
    if (!st.activeAbsDraft) st.activeAbsDraft = null;
    if (typeof st.reminderHour !== 'string') st.reminderHour = '18:00';
    if (window.FORGE_NUTRITION) window.FORGE_NUTRITION.ensureNutritionState(st);
    if (window.FORGE_ROUTINE) window.FORGE_ROUTINE.ensureRoutineState(st);
    if (window.FORGE_RECOVERY) window.FORGE_RECOVERY.ensureRecoveryState(st);
    if (window.FORGE_COACH) {
      window.FORGE_COACH.ensureCoachState(st);
      if (!st.coachV29Applied) {
        st.coach.level = 1;
        st.coach.deloadActive = false;
        window.FORGE_COACH.applyCoachLevelToAllExercises(st, EXERCISES);
        st.coachV29Applied = true;
      }
    }
    return st;
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); } catch (e) {}
  }

  const appState = loadState();

  function persistActiveWorkout() {
    if (!activeWorkout) return;
    appState.activeSessionDraft = {
      planId: activeWorkout.plan.id,
      programId: appState.programId,
      startedAt: activeWorkout.startedAt,
      exoIndex: activeWorkout.exoIndex,
      logs: activeWorkout.logs,
      savedAt: Date.now()
    };
    saveState();
  }

  function clearActiveWorkoutDraft() {
    appState.activeSessionDraft = null;
    saveState();
  }

  function persistActiveCardio() {
    if (!activeCardio) return;
    appState.activeCardioDraft = {
      cardioId: activeCardio.cardio.id,
      standalone: Boolean(activeCardio.standalone),
      incline: activeCardio.incline,
      speedKmh: activeCardio.speedKmh,
      totalSec: activeCardio.totalSec,
      remainingSec: activeCardio.remainingSec,
      elapsedSec: activeCardio.elapsedSec,
      kcalPerMin: activeCardio.kcalPerMin,
      burnedKcal: activeCardio.burnedKcal,
      climbedMeters: activeCardio.climbedMeters,
      hideTime: Boolean(activeCardio.hideTime),
      summitId: activeCardio.summitId,
      reachedMilestones: Array.from(activeCardio.reachedMilestones || []),
      paused: Boolean(activeCardio.paused),
      halfAnnounced: Boolean(activeCardio.halfAnnounced),
      lastMinAnnounced: Boolean(activeCardio.lastMinAnnounced),
      savedAt: Date.now()
    };
    saveState();
  }

  function clearActiveCardioDraft() {
    appState.activeCardioDraft = null;
    saveState();
  }

  function persistActiveAbs() {
    if (!activeAbs) return;
    appState.activeAbsDraft = {
      standalone: Boolean(activeAbs.standalone),
      stepIdx: activeAbs.stepIdx,
      phase: activeAbs.phase,
      phaseTotalSec: activeAbs.phaseTotalSec,
      remainingSec: activeAbs.remainingSec,
      elapsedSec: activeAbs.elapsedSec,
      paused: Boolean(activeAbs.paused),
      tenSecCueDone: Boolean(activeAbs.tenSecCueDone),
      savedAt: Date.now()
    };
    saveState();
  }

  function clearActiveAbsDraft() {
    appState.activeAbsDraft = null;
    saveState();
  }

  function hasAnyActiveSession() {
    return Boolean(
      activeWorkout ||
      activeCardio ||
      activeAbs ||
      (window.FORGE_RECOVERY && typeof window.FORGE_RECOVERY.isPlaying === 'function' && window.FORGE_RECOVERY.isPlaying())
    );
  }

  function deleteHistoryEntry(historyId) {
    const idx = appState.history.findIndex(h => h.id === historyId);
    if (idx === -1) return;
    const [removed] = appState.history.splice(idx, 1);
    if (removed) {
      appState.deletedHistory.unshift({ ...removed, deletedAt: Date.now() });
      appState.deletedHistory = appState.deletedHistory.slice(0, 10);
    }
    if (removed.planId && appState.completedThisWeek[removed.planId]) {
      const stillExists = appState.history.some(h => h.planId === removed.planId && (Date.now() - (h.timestamp || 0)) < 7 * 86400000);
      if (!stillExists) delete appState.completedThisWeek[removed.planId];
    }
    saveState();
  }

  function restoreHistoryEntry(historyId) {
    const idx = appState.deletedHistory.findIndex(h => h.id === historyId);
    if (idx === -1) return false;
    const [restored] = appState.deletedHistory.splice(idx, 1);
    delete restored.deletedAt;
    appState.history.push(restored);
    appState.history.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    if (restored.planId && (Date.now() - (restored.timestamp || 0)) < 7 * 86400000) {
      appState.completedThisWeek[restored.planId] = true;
    }
    markTodayActive();
    saveState();
    return true;
  }

  function quickValidateDayWorkout(dayObj) {
    if (!dayObj || dayObj.type !== 'workout') return;
    const effDurationMin = getEffectiveDurationMin(dayObj);
    let setsDone = 0;
    let volumeKg = 0;
    const exercisesSummary = [];
    dayObj.exercises.forEach(item => {
      const ex = EXERCISES[item.exerciseId];
      const effSets = getEffectiveSets(item);
      const pref = getExPref(item.exerciseId, item.restSec);
      const sets = buildSmartSets(item.exerciseId, pref.variantId, pref.nextSuggestedStart ?? pref.startWeight, effSets, item.reps, pref.mode);
      let maxW = 0;
      sets.forEach(s => {
        setsDone += 1;
        const w = Number(s.weight) || 0;
        if (w > maxW) maxW = w;
        const avgReps = parseInt(String(s.targetReps || item.reps || '10'), 10) || 10;
        volumeKg += Math.round(w * avgReps);
      });
      if (ex) {
        exercisesSummary.push({ name: ex.name, sets: effSets, maxWeight: maxW });
      }
    });
    const durationSec = effDurationMin * 60;
    const strengthKcal = calcStrengthKcal(durationSec, dayObj.metStrength, setsDone);
    const now = Date.now();
    const d = new Date(now);
    const dateStr = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    const entry = {
      id: `hist_quick_${now}`,
      timestamp: now,
      date: dateStr,
      planId: dayObj.id,
      title: `${dayObj.dayName} — ${dayObj.title} (validée)`,
      durationSec,
      setsDone,
      volumeKg,
      strengthKcal,
      cardioKcal: 0,
      totalKcal: strengthKcal,
      cardioLabel: null,
      exercisesSummary,
      prs: []
    };
    appState.history.unshift(entry);
    appState.history = appState.history.slice(0, 60);
    appState.completedThisWeek[dayObj.id] = true;
    markTodayActive();
    saveState();
    soundExerciseDone();
  }

  function resetTestSessions() {
    appState.history = [];
    appState.completedThisWeek = {};
    appState.oneRmHistory = {};
    appState.activeDates = [];
    appState.dailyLog = {};
    appState.activeSessionDraft = null;
    appState.activeCardioDraft = null;
    appState.activeAbsDraft = null;
    Object.keys(appState.variantData).forEach(k => {
      const v = appState.variantData[k];
      if (v) {
        delete v.lastSetsSummary;
        delete v.lastDate;
        delete v.lastMaxWeight;
        delete v.best1RM;
        delete v.nextSuggestedStart;
      }
    });
    saveState();
  }

  function downloadCalendarIcs(hourStr = '18:00') {
    const [hh, mm] = (hourStr || '18:00').split(':').map(n => Math.max(0, Number(n) || 0));
    const prog = getActiveProgram();
    const workouts = prog.days.filter(d => d.type === 'workout');
    const byDayMap = { 0: 'SU', 1: 'MO', 2: 'TU', 3: 'WE', 4: 'TH', 5: 'FR', 6: 'SA' };
    const pad = n => String(n).padStart(2, '0');
    const now = new Date();
    const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;

    const events = workouts.map(w => {
      const d = new Date();
      const diff = (w.dayIndex - d.getDay() + 7) % 7;
      d.setDate(d.getDate() + diff);
      const ymd = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
      const startT = `${ymd}T${pad(hh)}${pad(mm)}00`;
      const endMin = hh * 60 + mm + getEffectiveDurationMin(w);
      const endT = `${ymd}T${pad(Math.floor(endMin / 60) % 24)}${pad(endMin % 60)}00`;
      return [
        'BEGIN:VEVENT',
        `UID:forge-${prog.id}-${w.id}@forge.app`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${startT}`,
        `DTEND:${endT}`,
        `RRULE:FREQ=WEEKLY;BYDAY=${byDayMap[w.dayIndex]}`,
        `SUMMARY:FORGE — ${w.title}`,
        `DESCRIPTION:${w.focus} · Ouvre ton appli FORGE : ${window.location.href.split('#')[0]}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT30M',
        'ACTION:DISPLAY',
        `DESCRIPTION:Séance FORGE dans 30 min : ${w.title}`,
        'END:VALARM',
        'END:VEVENT'
      ].join('\r\n');
    }).join('\r\n');

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//FORGE//Coach Muscu & Cardio 3D//FR',
      'CALSCALE:GREGORIAN',
      events,
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `forge-planning-${prog.id}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function getActiveProgram() {
    return PROGRAMS[appState.programId] || PROGRAMS.fitadium_4j;
  }

  function getActiveWeekPlan() {
    const base = getActiveProgram().days;
    const pid = appState.programId;
    const perm = appState.weekDaySwaps && appState.weekDaySwaps[pid];
    if (!Array.isArray(perm) || perm.length !== base.length) return base;
    return base.map((slotDay, i) => {
      const srcIdx = perm[i];
      const src = base[srcIdx] || slotDay;
      return {
        ...src,
        dayIndex: slotDay.dayIndex,
        dayName: slotDay.dayName,
        shortDay: slotDay.shortDay
      };
    });
  }

  function swapWeekDays(dayIndexA, dayIndexB) {
    if (dayIndexA === dayIndexB) return;
    const base = getActiveProgram().days;
    const pid = appState.programId;
    const posA = base.findIndex(d => d.dayIndex === dayIndexA);
    const posB = base.findIndex(d => d.dayIndex === dayIndexB);
    if (posA === -1 || posB === -1) return;
    let perm = appState.weekDaySwaps[pid];
    if (!Array.isArray(perm) || perm.length !== base.length) {
      perm = base.map((_, i) => i);
    } else {
      perm = perm.slice();
    }
    const tmp = perm[posA];
    perm[posA] = perm[posB];
    perm[posB] = tmp;
    appState.weekDaySwaps[pid] = perm;
    saveState();
  }

  function resetWeekSwaps() {
    delete appState.weekDaySwaps[appState.programId];
    saveState();
  }

  function hasWeekSwaps() {
    const base = getActiveProgram().days;
    const perm = appState.weekDaySwaps && appState.weekDaySwaps[appState.programId];
    return Array.isArray(perm) && perm.length === base.length && perm.some((v, i) => v !== i);
  }

  function getActiveGoal() {
    return GOALS[appState.goal] || GOALS.cut;
  }

  function applyGoalSelection(goalId) {
    const g = GOALS[goalId];
    if (!g) return;
    appState.goal = g.id;
    appState.restPace = g.defaultRestPace;
    const p = appState.profile;
    if (g.id === 'bulk' && p.targetWeightKg <= p.weightKg) {
      p.targetWeightKg = +(p.weightKg + 5).toFixed(1);
      p.startWeightKg = p.weightKg;
    } else if (g.id === 'cut' && p.targetWeightKg >= p.weightKg) {
      p.targetWeightKg = Math.max(45, +(p.weightKg - 5).toFixed(1));
      p.startWeightKg = p.weightKg;
    }
    saveState();
  }

  async function shareApp(feedbackBtnEl) {
    const url = window.location.href.split('#')[0];
    const shareData = {
      title: 'FORGE — Coach Muscu & Cardio 3D',
      text: 'Teste FORGE, une appli gratuite de muscu & perte de poids (47 démos 3D, programmes 3/4/5 jours, calculateur pyramidal et chrono vocal) 💪🔥',
      url
    };
    const origText = feedbackBtnEl ? feedbackBtnEl.textContent : '';
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        if (feedbackBtnEl) {
          feedbackBtnEl.textContent = '✓ Lien copié !';
          setTimeout(() => { feedbackBtnEl.textContent = origText; }, 2200);
        }
        return;
      }
    } catch (e) {}
    if (feedbackBtnEl) {
      feedbackBtnEl.textContent = 'Lien prêt à partager';
      setTimeout(() => { feedbackBtnEl.textContent = origText; }, 2200);
    }
  }

  function getTodayDailyLog() {
    const key = todayIsoKey();
    if (!appState.dailyLog[key]) {
      appState.dailyLog[key] = { waterMl: 0, deficit: false, protein: false, sleep: false };
    }
    return appState.dailyLog[key];
  }

  function markTodayActive() {
    const key = todayIsoKey();
    if (!appState.activeDates.includes(key)) {
      appState.activeDates.push(key);
      appState.activeDates.sort();
      saveState();
    }
  }

  function computeStreak() {
    const dates = appState.activeDates || [];
    if (!dates.length) return { totalDays: 0, currentStreak: 0 };
    const set = new Set(dates);
    let streak = 0;
    const d = new Date();
    // Allow streak to count from today or yesterday
    let k = todayIsoKey();
    if (!set.has(k)) {
      d.setDate(d.getDate() - 1);
      k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    while (set.has(k)) {
      streak++;
      d.setDate(d.getDate() - 1);
      k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    return { totalDays: dates.length, currentStreak: streak };
  }

  /* ============================================================
     2. HELPER MATH: PYRAMID, PLATES, 1RM & CALORIES (ACSM + MET)
     ============================================================ */
  function getVariantObj(exId, variantId) {
    const ex = EXERCISES[exId];
    if (!ex) return null;
    return ex.variants.find(v => v.id === variantId) || ex.variants[0];
  }

  function getExPref(exId, fallbackRestSec = 90) {
    const ex = EXERCISES[exId];
    const saved = appState.exPrefs[exId] || {};
    const variant = getVariantObj(exId, saved.variantId || ex.variants[0].id);
    const vKey = `${exId}::${variant.id}`;
    const vSaved = appState.variantData[vKey] || {};
    return {
      variantId: variant.id,
      variant,
      mode: saved.mode || ex.defaultMode || 'pyramid_up',
      restSec: typeof saved.restSec === 'number' ? saved.restSec : fallbackRestSec,
      startWeight: typeof vSaved.startWeight === 'number' ? vSaved.startWeight : variant.defaultWeight,
      best1RM: vSaved.best1RM || 0,
      nextSuggestedStart: typeof vSaved.nextSuggestedStart === 'number' ? vSaved.nextSuggestedStart : null,
      machineNote: vSaved.machineNote || '',
      lastSetsSummary: vSaved.lastSetsSummary || '',
      lastDate: vSaved.lastDate || '',
      lastMaxWeight: typeof vSaved.lastMaxWeight === 'number' ? vSaved.lastMaxWeight : 0
    };
  }

  function getEffectiveSets(item) {
    let s = appState.expressMode ? Math.min(3, item.sets) : item.sets;
    if (appState.coach && appState.coach.deloadActive && s >= 4) {
      s = s - 1;
    }
    return s;
  }

  function getEffectiveRestSec(plan, item, pref) {
    const coachBonus = (appState.coach && Number(appState.coach.restBonusSec)) || 0;
    if (appState.expressMode) return 60;
    const pace = REST_PACES[appState.restPace] || REST_PACES.balanced;
    const base = pace.id === 'strength'
      ? (pref ? pref.restSec : item.restSec)
      : (plan.tag === 'Force' ? pace.forceSec : pace.volumeSec);
    return Math.min(240, base + coachBonus);
  }

  /* ============================================================
     GROUPEMENT PAR POSTE MATÉRIEL (0 ALLER-RETOUR EN SALLE · v31)
     ============================================================ */
  function getEffectiveVariantForDayItem(item) {
    const ex = EXERCISES[item.exerciseId];
    const pref = getExPref(item.exerciseId, item.restSec);
    const painAd = window.FORGE_COACH ? window.FORGE_COACH.getExercisePainAdaptation(appState, item.exerciseId) : null;
    const effVarId = (painAd && painAd.saferVariantId && ex && ex.variants.some(v => v.id === painAd.saferVariantId))
      ? painAd.saferVariantId
      : pref.variantId;
    return getVariantObj(item.exerciseId, effVarId);
  }

  function getExerciseStationInfo(exId, variantObj) {
    const v = variantObj || {};
    const txt = `${v.machine || ''} ${v.label || ''} ${v.id || ''}`.toLowerCase();
    const eq = v.equipmentType || '';
    if (txt.includes('smith')) {
      return { id: 'smith', icon: '🔩', label: 'Smith Machine' };
    }
    if (txt.includes('poulie') || txt.includes('cable') || txt.includes('tirage') || eq === 'cable') {
      return { id: 'cable', icon: '🔌', label: 'Poulie' };
    }
    if (txt.includes('presse') || txt.includes('leg_press') || txt.includes('press_45') || txt.includes('press_horiz')) {
      return { id: 'leg_press', icon: '🦵', label: 'Presse à cuisses' };
    }
    if (txt.includes('traction') || txt.includes('pullup') || eq === 'bodyweight') {
      return { id: 'pullup', icon: '🧗', label: 'Tractions / Barre fixe' };
    }
    if (eq === 'dumbbell' || txt.includes('haltère') || txt.includes('banc incliné') || txt.includes('banc plat + paire') || txt.includes('goblet')) {
      return { id: 'bench_db', icon: '🛋️', label: 'Banc & Haltères' };
    }
    if (eq === 'barbell' || txt.includes('rack') || txt.includes('barre')) {
      return { id: 'rack_barbell', icon: '🏋️', label: 'Rack / Barre libre' };
    }
    return { id: 'machines', icon: '⚙️', label: 'Machines guidées' };
  }

  function getOrderedDayExercises(dayObj) {
    if (!dayObj || !Array.isArray(dayObj.exercises)) return [];
    const base = dayObj.exercises.slice();
    const customIds = appState.customDayOrder && Array.isArray(appState.customDayOrder[dayObj.id])
      ? appState.customDayOrder[dayObj.id]
      : null;

    if (customIds && customIds.length) {
      const byId = new Map(base.map(it => [it.exerciseId, it]));
      const ordered = [];
      customIds.forEach(id => {
        if (byId.has(id)) {
          ordered.push(byId.get(id));
          byId.delete(id);
        }
      });
      byId.forEach(it => ordered.push(it));
      return ordered;
    }

    if (!appState.groupByStation) return base;

    // Group by real gym station while preserving first-seen station order & compound-first order inside each station
    const stationOrder = [];
    const buckets = new Map();
    base.forEach(item => {
      const v = getEffectiveVariantForDayItem(item);
      const st = getExerciseStationInfo(item.exerciseId, v);
      if (!buckets.has(st.id)) {
        stationOrder.push(st.id);
        buckets.set(st.id, []);
      }
      buckets.get(st.id).push(item);
    });
    const grouped = [];
    stationOrder.forEach(stId => grouped.push(...buckets.get(stId)));
    return grouped;
  }

  function moveDayExercise(dayObj, fromIdx, delta) {
    const ordered = getOrderedDayExercises(dayObj);
    const toIdx = fromIdx + delta;
    if (toIdx < 0 || toIdx >= ordered.length) return;
    const copy = ordered.slice();
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    if (!appState.customDayOrder) appState.customDayOrder = {};
    appState.customDayOrder[dayObj.id] = copy.map(it => it.exerciseId);
    saveState();
  }

  function groupRemainingWorkoutLogsByStation() {
    if (!activeWorkout || !Array.isArray(activeWorkout.logs)) return false;
    const logs = activeWorkout.logs;
    const curLog = logs[activeWorkout.exoIndex];
    const doneLogs = [];
    const todoLogs = [];
    logs.forEach(l => {
      if (l.sets.every(s => s.done)) doneLogs.push(l);
      else todoLogs.push(l);
    });
    if (todoLogs.length <= 1) return false;

    const stationOrder = [];
    const buckets = new Map();
    // Keep current exercise's station first so the user finishes their current bench/machine first!
    if (curLog && !curLog.sets.every(s => s.done)) {
      const curSt = getExerciseStationInfo(curLog.exerciseId, getVariantObj(curLog.exerciseId, curLog.variantId));
      stationOrder.push(curSt.id);
      buckets.set(curSt.id, []);
    }
    todoLogs.forEach(l => {
      const st = getExerciseStationInfo(l.exerciseId, getVariantObj(l.exerciseId, l.variantId));
      if (!buckets.has(st.id)) {
        stationOrder.push(st.id);
        buckets.set(st.id, []);
      }
      buckets.get(st.id).push(l);
    });
    const reorderedTodo = [];
    stationOrder.forEach(stId => reorderedTodo.push(...buckets.get(stId)));
    activeWorkout.logs = [...doneLogs, ...reorderedTodo];
    const newCurIdx = curLog ? activeWorkout.logs.indexOf(curLog) : doneLogs.length;
    activeWorkout.exoIndex = newCurIdx >= 0 ? newCurIdx : Math.min(doneLogs.length, activeWorkout.logs.length - 1);
    persistActiveWorkout();
    return true;
  }

  function getEffectiveDurationMin(plan) {
    if (appState.expressMode) return 30;
    const pace = REST_PACES[appState.restPace] || REST_PACES.balanced;
    return Math.max(30, plan.durationMin + (pace.durationDelta || 0));
  }

  function getEffectiveRestLabel(plan) {
    if (appState.expressMode) return '1 min ⚡';
    const pace = REST_PACES[appState.restPace] || REST_PACES.balanced;
    return plan.tag === 'Force' ? pace.forceLabel : pace.volumeLabel;
  }

  function calcAbsCircuitKcal(durationSec = 310) {
    const w = Math.max(40, Number(appState.profile.weightKg) || 80);
    const sexFactor = appState.profile.sex === 'F' ? 0.92 : 1.0;
    return Math.round(((ABS_CIRCUIT.met * 3.5 * w) / 200) * (durationSec / 60) * sexFactor);
  }

  function calcWeightGoalProgress() {
    const p = appState.profile;
    const goal = getActiveGoal();
    const current = Math.max(35, Number(p.weightKg) || 80);
    const target = Math.max(35, Number(p.targetWeightKg) || 75);
    const isGain = goal.id === 'bulk' || (goal.id !== 'cut' && target > current);
    const isMaintain = goal.id === 'recomp' && Math.abs(current - target) < 0.5;
    const oldestWeighIn = p.weighIns && p.weighIns.length ? Number(p.weighIns[p.weighIns.length - 1].kg) : current;
    const start = isGain
      ? Math.min(Number(p.startWeightKg) || current, oldestWeighIn, current)
      : Math.max(Number(p.startWeightKg) || current, oldestWeighIn, current);

    const totalDelta = isGain ? Math.max(0, +(target - start).toFixed(1)) : Math.max(0, +(start - target).toFixed(1));
    const doneDelta = isGain ? Math.max(0, +(current - start).toFixed(1)) : Math.max(0, +(start - current).toFixed(1));
    const remaining = isGain ? Math.max(0, +(target - current).toFixed(1)) : Math.max(0, +(current - target).toFixed(1));
    const pct = isMaintain
      ? 100
      : (totalDelta > 0 ? Math.min(100, Math.max(0, Math.round((doneDelta / totalDelta) * 100))) : (remaining === 0 ? 100 : 0));

    const weeklyRateKg = goal.weeklyRateKg || 0.5;
    const weeksLeft = remaining > 0 ? Math.ceil(remaining / weeklyRateKg) : 0;
    const etaDate = new Date();
    etaDate.setDate(etaDate.getDate() + weeksLeft * 7);
    const etaLabel = remaining > 0
      ? etaDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
      : 'Objectif atteint ! 🏆';

    return {
      mode: isMaintain ? 'maintain' : (isGain ? 'gain' : 'lose'),
      sign: isGain ? '+' : '−',
      start,
      current,
      target,
      lost: doneDelta,
      doneDelta,
      remaining,
      pct,
      weeksLeft,
      etaLabel,
      weeklyRateKg,
      doneText: isGain ? `Déjà +${doneDelta} kg pris` : `Déjà −${doneDelta} kg perdus`,
      remainText: remaining > 0 ? `Plus que ${isGain ? '+' : '−'}${remaining} kg` : 'Objectif atteint 🏆',
      shortBadge: remaining > 0 ? `${isGain ? '+' : '−'}${remaining} kg · ${pct}%` : 'Atteint 🏆'
    };
  }

  function saveExPref(exId, patch) {
    appState.exPrefs[exId] = { ...(appState.exPrefs[exId] || {}), ...patch };
    saveState();
  }

  function saveVariantData(exId, variantId, patch) {
    const vKey = `${exId}::${variantId}`;
    appState.variantData[vKey] = { ...(appState.variantData[vKey] || {}), ...patch };
    saveState();
  }

  function roundToStep(val, step) {
    if (val <= 0) return 0;
    return Math.max(0, Math.round(val / step) * step);
  }

  function estimate1RM(weight, reps) {
    if (!weight || weight <= 0) return 0;
    const r = Math.max(1, Number(reps) || 1);
    return r === 1 ? Math.round(weight) : Math.round(weight * (1 + r / 30));
  }

  function buildSmartSets(exId, variantId, startWeight, numSets, baseRepsLabel, mode) {
    const variant = getVariantObj(exId, variantId);
    const step = variant?.stepKg || 2.5;
    const w0 = Math.max(0, Number(startWeight) || 0);
    const isVolume = baseRepsLabel.includes('10');

    const sets = [];
    if (mode === 'drop_set') {
      const workSets = Math.max(2, numSets);
      const baseReps = isVolume ? 12 : 10;
      for (let i = 0; i < workSets; i++) {
        sets.push({
          weight: +w0.toFixed(1),
          reps: baseReps,
          targetReps: baseReps,
          role: i === workSets - 1 ? 'Top Set → Drop' : 'Travail',
          done: false,
          rpe: 'ok',
          isDrop: false
        });
      }
      const dropStages = window.FORGE_COACH ? window.FORGE_COACH.getDropStageCount(appState) : 2;
      const drop1W = w0 > 0 ? Math.max(step, roundToStep(w0 * 0.75, step)) : 0;
      const drop2W = w0 > 0 ? Math.max(step, roundToStep(w0 * 0.55, step)) : 0;
      sets.push({
        weight: +(drop1W >= w0 && w0 > step ? +(w0 - step).toFixed(1) : drop1W).toFixed(1),
        reps: baseReps,
        targetReps: baseReps,
        role: '🔥 Drop −25 % (0 s)',
        done: false,
        rpe: 'ok',
        isDrop: true,
        dropPct: 25
      });
      if (dropStages >= 2) {
        sets.push({
          weight: +(drop2W >= sets[sets.length - 1].weight && sets[sets.length - 1].weight > step
            ? +(sets[sets.length - 1].weight - step).toFixed(1)
            : drop2W).toFixed(1),
          reps: baseReps + 2,
          targetReps: baseReps + 2,
          role: '🔥 Drop −45 % (échec)',
          done: false,
          rpe: 'ok',
          isDrop: true,
          dropPct: 45
        });
      }
      return sets;
    }

    for (let i = 0; i < numSets; i++) {
      let targetW = w0;
      let targetReps = isVolume ? 12 : 8;
      let role = 'Travail';

      if (mode === 'pyramid_up') {
        const pctSteps = numSets === 3 ? [1.0, 1.09, 1.18] : [1.0, 1.08, 1.16, 1.25];
        let calcW = roundToStep(w0 * (pctSteps[i] ?? (1 + i * 0.08)), step);
        if (i > 0 && w0 > 0 && calcW <= sets[i - 1].weight) calcW = +(sets[i - 1].weight + step).toFixed(1);
        targetW = calcW;
        const repCurve = isVolume
          ? (numSets === 3 ? [15, 12, 10] : [15, 12, 10, 8])
          : (numSets === 3 ? [10, 8, 6] : [10, 8, 6, 5]);
        targetReps = repCurve[i] ?? 8;
        role = i === 0 ? 'Départ' : i === numSets - 1 ? 'Pic lourd' : 'Montée';
      } else if (mode === 'pyramid_full') {
        const pctSteps = numSets === 3 ? [1.0, 1.15, 1.0] : [1.0, 1.12, 1.22, 0.95];
        let calcW = roundToStep(w0 * (pctSteps[i] ?? 1.0), step);
        if (i > 0 && i < numSets - 1 && w0 > 0 && calcW <= sets[i - 1].weight) calcW = +(sets[i - 1].weight + step).toFixed(1);
        targetW = calcW;
        const repCurve = isVolume
          ? (numSets === 3 ? [14, 10, 15] : [14, 10, 8, 15])
          : (numSets === 3 ? [10, 6, 10] : [10, 8, 6, 12]);
        targetReps = repCurve[i] ?? 10;
        role = i === 0 ? 'Départ' : i === numSets - 1 ? 'Congestion' : (i === numSets - 2 ? 'Pic' : 'Montée');
      } else if (mode === 'reverse_pyramid') {
        const pctSteps = numSets === 3 ? [1.0, 0.91, 0.82] : [1.0, 0.92, 0.85, 0.78];
        let calcW = roundToStep(w0 * (pctSteps[i] ?? 0.8), step);
        if (i > 0 && w0 > step && calcW >= sets[i - 1].weight) calcW = Math.max(0, +(sets[i - 1].weight - step).toFixed(1));
        targetW = calcW;
        const repCurve = isVolume
          ? (numSets === 3 ? [10, 12, 15] : [8, 10, 12, 15])
          : (numSets === 3 ? [6, 8, 10] : [6, 8, 10, 12]);
        targetReps = repCurve[i] ?? 10;
        role = i === 0 ? 'Top Set' : 'Dégressif';
      } else {
        targetW = w0;
        targetReps = isVolume ? 12 : 8;
        role = 'Série fixe';
      }

      sets.push({ weight: +targetW.toFixed(1), reps: targetReps, targetReps, role, done: false, rpe: 'ok', isDrop: false });
    }
    return sets;
  }

  function computeWarmupSets(exId, variantId, workingStartWeight) {
    const variant = getVariantObj(exId, variantId);
    const step = variant?.stepKg || 2.5;
    const minW = variant?.equipmentType === 'barbell' ? (variant.barWeight || 20) : step;
    const w50 = Math.max(minW, roundToStep(workingStartWeight * 0.5, step));
    const w75 = Math.max(minW, roundToStep(workingStartWeight * 0.75, step));
    return [
      { label: 'Série de chauffe 1 (50 %)', weight: Math.min(w50, workingStartWeight), reps: 10, note: 'Amplitude complète, tempo lent' },
      { label: 'Série de chauffe 2 (75 %)', weight: Math.min(w75, workingStartWeight), reps: 5, note: 'Active le système nerveux sans fatiguer' }
    ];
  }

  function computePlatesPerSide(totalWeight, barWeight = 20) {
    if (!barWeight || totalWeight <= barWeight) return null;
    let perSide = (totalWeight - barWeight) / 2;
    const available = [20, 15, 10, 5, 2.5, 1.25];
    const plates = [];
    for (const p of available) {
      while (perSide + 0.001 >= p) {
        plates.push(p);
        perSide = +(perSide - p).toFixed(2);
      }
    }
    return plates.length ? plates : null;
  }

  function calcStrengthKcal(durationSec, met = 5.5, setsDone = 14) {
    const w = Math.max(40, Number(appState.profile.weightKg) || 80);
    const effectiveHours = Math.max(durationSec / 3600, (setsDone * 2.4) / 60);
    const sexFactor = appState.profile.sex === 'F' ? 0.92 : 1.0;
    return Math.round(met * w * effectiveHours * sexFactor);
  }

  function calcCardioKcalPerMin(cardioId, inclinePct = 15, speedKmh = 4.0) {
    const w = Math.max(40, Number(appState.profile.weightKg) || 80);
    const sexFactor = appState.profile.sex === 'F' ? 0.92 : 1.0;
    if (cardioId === 'treadmill_incline') {
      const speedMPerMin = (speedKmh * 1000) / 60;
      const vo2 = 3.5 + 0.1 * speedMPerMin + 1.8 * speedMPerMin * (inclinePct / 100);
      return ((vo2 * w) / 200) * sexFactor;
    }
    const met = CARDIO_FINISHERS[cardioId]?.met || 7.5;
    return ((met * 3.5 * w) / 200) * sexFactor;
  }

  function calcProfileMetrics() {
    const p = appState.profile;
    const g = getActiveGoal();
    const w = Math.max(35, Number(p.weightKg) || 80);
    const h = Math.max(120, Number(p.heightCm) || 175);
    const a = Math.max(14, Number(p.age) || 30);
    const bmi = w / ((h / 100) ** 2);
    const bmr = Math.round(10 * w + 6.25 * h - 5 * a + (p.sex === 'F' ? -161 : 5));
    const tdee = Math.round(bmr * 1.55);
    const targetKcal = Math.max(1400, tdee + g.kcalDelta);
    const proteinG = Math.round(w * g.proteinPerKg);
    return { bmi: bmi.toFixed(1), bmr, tdee, cutTarget: targetKcal, targetKcal, proteinG };
  }

  function formatClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function formatShortRest(sec) {
    if (sec < 60) return `${sec}s`;
    const m = Math.floor(sec / 60);
    const r = sec % 60;
    return r === 0 ? `${m} min` : `${m}m${String(r).padStart(2, '0')}`;
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ============================================================
     3. SVG PROGRESS CHARTS (WEIGHT LOSS, 1RM STRENGTH, CALORIES)
     ============================================================ */
  function renderWeightChartSvg() {
    const pts = [...(appState.profile.weighIns || [])].reverse();
    const target = Number(appState.profile.targetWeightKg) || 75;
    if (pts.length === 0) {
      pts.push({ date: 'Aujourd’hui', kg: Number(appState.profile.weightKg) || 82 });
    }

    const values = pts.map(p => Number(p.kg)).concat([target]);
    const minV = Math.floor(Math.min(...values) - 1.5);
    const maxV = Math.ceil(Math.max(...values) + 1.5);
    const span = Math.max(2, maxV - minV);

    const W = 340, H = 135, padL = 34, padR = 14, padT = 16, padB = 24;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const yFor = v => padT + plotH * (1 - (v - minV) / span);
    const xFor = i => pts.length === 1 ? padL + plotW / 2 : padL + (plotW * i) / (pts.length - 1);

    const targetY = yFor(target);
    const coords = pts.map((p, i) => ({ x: xFor(i), y: yFor(Number(p.kg)), ...p }));
    const poly = coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const area = coords.length > 1
      ? `${coords[0].x.toFixed(1)},${padT + plotH} ${poly} ${coords[coords.length - 1].x.toFixed(1)},${padT + plotH}`
      : '';

    return `
      <div class="chart-box">
        <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Courbe d'évolution du poids">
          <!-- Target dashed line -->
          <line x1="${padL}" y1="${targetY.toFixed(1)}" x2="${W - padR}" y2="${targetY.toFixed(1)}" stroke="#22c55e" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.8"/>
          <text x="${W - padR}" y="${(targetY - 4).toFixed(1)}" text-anchor="end" fill="#4ade80" font-size="11" font-weight="700">Obj. ${target} kg</text>

          <!-- Y labels -->
          <text x="${padL - 5}" y="${padT + 4}" text-anchor="end" fill="#9aa4b2" font-size="11">${maxV}</text>
          <text x="${padL - 5}" y="${padT + plotH}" text-anchor="end" fill="#9aa4b2" font-size="11">${minV}</text>

          ${area ? `<polygon points="${area}" fill="#e53935" opacity="0.12"/>` : ''}
          ${coords.length > 1 ? `<polyline points="${poly}" fill="none" stroke="#e53935" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>` : ''}

          ${coords.map((c, idx) => `
            <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4" fill="#e53935" stroke="#0b0d10" stroke-width="1.5"/>
            ${(idx === 0 || idx === coords.length - 1) ? `
              <text x="${c.x.toFixed(1)}" y="${(c.y - 8).toFixed(1)}" text-anchor="middle" fill="#f3f5f8" font-size="11" font-weight="800">${c.kg}</text>
              <text x="${c.x.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#9aa4b2" font-size="11">${escapeHtml(c.date.slice(0, 7))}</text>
            ` : ''}
          `).join('')}
        </svg>
      </div>
    `;
  }

  function renderOneRmChartSvg(exId) {
    const list = appState.oneRmHistory[exId] || [];
    if (list.length === 0) {
      return `
        <div class="subpanel text-xs muted" style="text-align:center; padding:16px;">
          Valide une séance contenant <strong>${EXERCISES[exId]?.name || ''}</strong> pour tracer ta courbe de force 1RM ici.
        </div>
      `;
    }
    const pts = list.slice(-10);
    const vals = pts.map(p => p.oneRm);
    const minV = Math.max(0, Math.floor(Math.min(...vals) - 5));
    const maxV = Math.ceil(Math.max(...vals) + 5);
    const span = Math.max(4, maxV - minV);

    const W = 340, H = 130, padL = 34, padR = 16, padT = 18, padB = 24;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const yFor = v => padT + plotH * (1 - (v - minV) / span);
    const xFor = i => pts.length === 1 ? padL + plotW / 2 : padL + (plotW * i) / (pts.length - 1);

    const coords = pts.map((p, i) => ({ x: xFor(i), y: yFor(p.oneRm), ...p }));
    const poly = coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const area = coords.length > 1
      ? `${coords[0].x.toFixed(1)},${padT + plotH} ${poly} ${coords[coords.length - 1].x.toFixed(1)},${padT + plotH}`
      : '';

    return `
      <div class="chart-box">
        <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Courbe 1RM estimé">
          <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#262c36" stroke-width="1"/>
          <text x="${padL - 5}" y="${padT + 4}" text-anchor="end" fill="#9aa4b2" font-size="11">${maxV}</text>
          <text x="${padL - 5}" y="${padT + plotH}" text-anchor="end" fill="#9aa4b2" font-size="11">${minV}</text>
          ${area ? `<polygon points="${area}" fill="#22c55e" opacity="0.14"/>` : ''}
          ${coords.length > 1 ? `<polyline points="${poly}" fill="none" stroke="#22c55e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
          ${coords.map((c, idx) => `
            <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4" fill="#22c55e" stroke="#0b0d10" stroke-width="1.5"/>
            ${(idx === 0 || idx === coords.length - 1) ? `
              <text x="${c.x.toFixed(1)}" y="${(c.y - 8).toFixed(1)}" text-anchor="middle" fill="#4ade80" font-size="11" font-weight="800">${c.oneRm} kg</text>
              <text x="${c.x.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#9aa4b2" font-size="11">${escapeHtml(c.date.slice(0, 6))}</text>
            ` : ''}
          `).join('')}
        </svg>
      </div>
    `;
  }

  function renderCaloriesBarChartSvg() {
    const items = [...appState.history.slice(0, 7)].reverse();
    if (items.length === 0) {
      return `
        <div class="subpanel text-xs muted" style="text-align:center; padding:16px;">
          Tes barres de calories brûlées (Muscu + Cardio) s’afficheront ici dès ta 1re séance validée.
        </div>
      `;
    }
    const maxK = Math.max(300, ...items.map(i => i.totalKcal || 0));
    const W = 340, H = 135, padL = 14, padR = 14, padT = 22, padB = 24;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const colW = plotW / items.length;
    const barW = Math.min(30, colW * 0.58);

    return `
      <div class="chart-box">
        <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Calories brûlées par séance">
          <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#262c36" stroke-width="1"/>
          ${items.map((it, idx) => {
            const cx = padL + colW * idx + colW / 2;
            const sH = plotH * ((it.strengthKcal || 0) / maxK);
            const cH = plotH * ((it.cardioKcal || 0) / maxK);
            const totalH = sH + cH;
            const baseY = padT + plotH;
            return `
              ${sH > 0 ? `<rect x="${(cx - barW / 2).toFixed(1)}" y="${(baseY - sH).toFixed(1)}" width="${barW.toFixed(1)}" height="${sH.toFixed(1)}" rx="4" fill="#e53935"/>` : ''}
              ${cH > 0 ? `<rect x="${(cx - barW / 2).toFixed(1)}" y="${(baseY - totalH).toFixed(1)}" width="${barW.toFixed(1)}" height="${cH.toFixed(1)}" rx="4" fill="#22c55e"/>` : ''}
              <text x="${cx.toFixed(1)}" y="${(baseY - totalH - 5).toFixed(1)}" text-anchor="middle" fill="#f3f5f8" font-size="11" font-weight="800">${it.totalKcal || 0}</text>
              <text x="${cx.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#9aa4b2" font-size="11">${escapeHtml((it.dayName || '').slice(0, 3))}</text>
            `;
          }).join('')}
        </svg>
        <div class="row-between text-xs muted" style="padding:4px 4px 0;">
          <span><span class="muscle-dot primary"></span> Muscu</span>
          <span><span style="display:inline-block;width:9px;height:9px;border-radius:99px;background:#22c55e;"></span> Cardio tapis</span>
        </div>
      </div>
    `;
  }

  /* ============================================================
     4. AUDIO, FRENCH VOICE & WAKE LOCK ENGINE
     ============================================================ */
  let audioCtx = null;
  let wakeLockSentinel = null;

  async function requestWakeLock() {
    try {
      if ('wakeLock' in navigator && !wakeLockSentinel) {
        wakeLockSentinel = await navigator.wakeLock.request('screen');
        wakeLockSentinel.addEventListener('release', () => { wakeLockSentinel = null; });
      }
    } catch (e) {}
  }

  function releaseWakeLock() {
    try { if (wakeLockSentinel) wakeLockSentinel.release(); } catch (e) {}
    wakeLockSentinel = null;
  }

  function ensureAudio() {
    if (!appState.soundEnabled) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playTone(freq, durationMs, type = 'sine', gainVal = 0.16, delayMs = 0) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime + delayMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.02);
  }

  const coachBufferCache = new Map();
  let activeCoachSource = null;
  let coachFallbackAudio = null;

  async function loadCoachBuffer(clipKey) {
    if (!clipKey) return null;
    if (coachBufferCache.has(clipKey)) return coachBufferCache.get(clipKey);
    const ctx = ensureAudio();
    if (!ctx) return null;
    try {
      const res = await fetch(`assets/audio/${clipKey}.mp3`);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      const buf = await ctx.decodeAudioData(arr);
      coachBufferCache.set(clipKey, buf);
      return buf;
    } catch (e) {
      return null;
    }
  }

  function preloadCoachClips(keys = []) {
    if (!appState.voiceEnabled) return;
    keys.forEach(k => { loadCoachBuffer(k); });
  }

  async function playCoachClip(clipKey, fallbackText = '') {
    if (!appState.voiceEnabled) return;
    try {
      if (activeCoachSource) {
        try { activeCoachSource.stop(); } catch (e) {}
        activeCoachSource = null;
      }
      if (coachFallbackAudio) {
        try { coachFallbackAudio.pause(); } catch (e) {}
      }
      const ctx = ensureAudio();
      if (ctx) {
        if (ctx.state === 'suspended') await ctx.resume();
        const buf = await loadCoachBuffer(clipKey);
        if (buf) {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const gain = ctx.createGain();
          gain.gain.value = 1.08;
          src.connect(gain);
          gain.connect(ctx.destination);
          activeCoachSource = src;
          src.onended = () => { if (activeCoachSource === src) activeCoachSource = null; };
          src.start(0);
          return;
        }
      }
      if (!coachFallbackAudio) coachFallbackAudio = new Audio();
      coachFallbackAudio.src = `assets/audio/${clipKey}.mp3`;
      coachFallbackAudio.currentTime = 0;
      await coachFallbackAudio.play();
    } catch (e) {
      if (fallbackText) speakFr(fallbackText);
    }
  }

  function speakFr(text) {
    if (!appState.voiceEnabled || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'fr-FR';
      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      const bestFr = voices.find(v => /^fr[-_]/i.test(v.lang) && /natural|neural|google|thomas|am[eé]lie|audrey|remy|henri|enhanced|premium/i.test(v.name))
        || voices.find(v => /^fr[-_]/i.test(v.lang));
      if (bestFr) u.voice = bestFr;
      u.rate = 1.02;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  const DAILY_MOTIVATION = {
    1: '🔥 Lundi Force : on attaque la semaine fort — chaque kilo compte !',
    2: '🦵 Mardi Jambes : c’est la séance qui brûle le plus de calories, lâche rien !',
    3: '🔋 Mercredi Récup : tes muscles grossissent pendant le repos (ou petit cardio tapis 15 % !).',
    4: '💪 Jeudi Volume Haut : congestion maximale, on sculpte le haut du corps !',
    5: '🚀 Vendredi Volume Bas : dernière séance de la semaine, finis comme un champion !',
    6: '🌿 Samedi Repos actif : reste hydraté et garde le cap sur ton objectif.',
    0: '🎯 Dimanche Bilan : prépare tes charges pour démarrer lundi encore plus fort !'
  };

  function getDailyMotivation(dayObj) {
    if (appState.programId === 'fitadium_4j' && DAILY_MOTIVATION[dayObj.dayIndex]) {
      return DAILY_MOTIVATION[dayObj.dayIndex];
    }
    if (dayObj.type === 'rest') {
      return dayObj.dayIndex === 0
        ? '🎯 Dimanche Bilan : enregistre ta pesée et recharge les batteries pour lundi !'
        : '🔋 Jour de récup : tes muscles se construisent aujourd’hui (ou petit bonus Abdos 5 min / Tapis 15 % !).';
    }
    if (dayObj.title.includes('Full Body')) return `🔥 ${dayObj.dayName} Full Body : tout le corps en action, garde un bon rythme !`;
    if (dayObj.title.includes('Push')) return '💪 Séance Push : pectoraux, épaules et triceps — contrôle chaque répétition !';
    if (dayObj.title.includes('Pull')) return '⚡ Séance Pull : dos large et biceps solides — tire propre et fort !';
    if (dayObj.title.includes('Legs') || dayObj.title.includes('Bas')) return '🦵 Séance Jambes : c’est celle qui brûle le plus d’énergie, lâche rien !';
    return `🚀 ${dayObj.dayName} — ${dayObj.title} : donne tout sur chaque série !`;
  }

  function getExerciseMotivation(doneExos, totalExos, exName) {
    const remaining = totalExos - doneExos;
    if (remaining === 1) {
      return {
        text: `🚀 Bravo ! ${exName} validé — plus qu’UN seul exercice, tu y es presque !`,
        clip: 'coach_exo_last',
        voice: `Bravo ! ${exName} terminé ! Plus qu'un seul exercice, tu y es presque !`
      };
    }
    if (doneExos === 1) {
      return {
        text: `🔥 Super départ ! ${exName} plié (${doneExos}/${totalExos}) — continue sur cette lancée !`,
        clip: 'coach_exo_start',
        voice: `Super départ ! ${exName} terminé, continue comme ça !`
      };
    }
    if (doneExos >= Math.ceil(totalExos / 2)) {
      return {
        text: `💪 Déjà plus de la moitié (${doneExos}/${totalExos}) ! Tu gères grave, lâche rien !`,
        clip: 'coach_exo_half',
        voice: `Bravo ! Plus de la moitié de la séance est faite, ne lâche rien !`
      };
    }
    return {
      text: `⚡ Bien joué ! ${exName} validé (${doneExos}/${totalExos}) — on garde le rythme !`,
      clip: 'coach_exo_mid',
      voice: `Bien joué ! ${exName} validé !`
    };
  }

  function soundSetDone() {
    playTone(587.3, 85, 'triangle', 0.14, 0);
    playTone(880, 130, 'triangle', 0.14, 80);
    if (navigator.vibrate) navigator.vibrate(40);
  }
  function soundExerciseDone() {
    playTone(587.3, 95, 'triangle', 0.17, 0);
    playTone(739.9, 95, 'triangle', 0.17, 90);
    playTone(880, 95, 'triangle', 0.17, 180);
    playTone(1174.6, 220, 'triangle', 0.2, 270);
    if (navigator.vibrate) navigator.vibrate([70, 50, 120]);
  }
  function soundCountdownTick() { playTone(720, 75, 'sine', 0.13, 0); }
  function soundRestFinished(nextWeight, nextReps, silentVoice = false) {
    playTone(784, 120, 'triangle', 0.2, 0);
    playTone(1046.5, 120, 'triangle', 0.2, 130);
    playTone(1318.5, 260, 'triangle', 0.22, 260);
    if (navigator.vibrate) navigator.vibrate([120, 60, 180]);
    if (!silentVoice) {
      playCoachClip('coach_rest_done', "Repos terminé ! C'est reparti.");
    }
  }
  function soundCelebration(withCardio, weekComplete = false) {
    playTone(523.25, 110, 'triangle', 0.18, 0);
    playTone(659.25, 110, 'triangle', 0.18, 110);
    playTone(783.99, 110, 'triangle', 0.18, 220);
    playTone(1046.5, 340, 'triangle', 0.22, 330);
    if (navigator.vibrate) navigator.vibrate([100, 60, 100, 60, 220]);
    if (weekComplete) {
      playCoachClip('coach_done_week', "Félicitations ! Tu as bouclé toutes les séances de ta semaine !");
    } else if (withCardio) {
      playCoachClip('coach_done_bonus', "Félicitations ! Musculation et bonus validés !");
    } else {
      playCoachClip('coach_done_session', "Félicitations ! Tu as fini ta séance !");
    }
  }

  /* ============================================================
     5. (Module Musique retiré en v20 pour un en-tête épuré)
     ============================================================ */

  /* ============================================================
     6. 3D STUDIO ANATOMICAL PLAYER
     ============================================================ */
  const activePlayers = new Set();

  function clearPlayers() {
    activePlayers.forEach(p => { if (p.timerId) clearInterval(p.timerId); });
    activePlayers.clear();
    if (window.FORGE_RECOVERY) window.FORGE_RECOVERY.stopPlayer();
  }

  function mountStudioDemo(containerEl, { img, machine, primaryMuscles, secondaryMuscles, phases, tempo = '2-1-1', alt = '' }) {
    if (!containerEl) return;
    let viewMode = appState.demoViewMode || 'animated';
    let paused = false;
    let slowMo = false;
    let isStageB = false;
    const player = { timerId: null };

    function renderShell() {
      if (player.timerId) { clearInterval(player.timerId); player.timerId = null; }
      containerEl.innerHTML = `
        <div class="studio-card">
          <div class="studio-topbar">
            <div style="display:flex; align-items:center; gap:7px; min-width:0;">
              <span class="muscle-dot primary"></span>
              <span class="text-xs truncate" style="font-weight:700;">${machine}</span>
            </div>
            <div class="studio-seg">
              <button type="button" data-vm="animated" class="vm-btn ${viewMode === 'animated' ? 'active' : ''}">Animé</button>
              <button type="button" data-vm="split" class="vm-btn ${viewMode === 'split' ? 'active' : ''}">2 Phases</button>
            </div>
          </div>

          ${viewMode === 'animated' ? `
            <div class="studio-stage mode-animated ${isStageB ? 'show-b' : ''}">
              <div class="stage-crop">
                <div class="stage-frame stage-frame-a" style="background-image:url('${img}')"></div>
                <div class="stage-frame stage-frame-b" style="background-image:url('${img}')"></div>
              </div>
              <div class="stage-overlay-bar">
                <span class="stage-pill stage-label">${isStageB ? `2 · ${phases[1]}` : `1 · ${phases[0]}`}</span>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="stage-pill player-speed">${slowMo ? '0.5×' : '1×'}</button>
                  <button type="button" class="stage-pill player-pause">${paused ? 'Lire' : 'Pause'}</button>
                </div>
              </div>
            </div>
          ` : `
            <div class="studio-stage mode-split">
              <img src="${img}" alt="${alt}" style="width:100%; height:100%; object-fit:cover; display:block;" />
              <div class="stage-overlay-bar">
                <span class="stage-pill">1 · ${phases[0]}</span>
                <span class="stage-pill">2 · ${phases[1]}</span>
              </div>
            </div>
          `}

          <div class="studio-legend">
            <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
              <span style="display:inline-flex; align-items:center; gap:5px; font-weight:700;">
                <span class="muscle-dot primary"></span>
                <span>${primaryMuscles.join(' · ')}</span>
              </span>
              <span class="muted" style="display:inline-flex; align-items:center; gap:5px;">
                <span class="muscle-dot secondary"></span>
                <span>${secondaryMuscles.join(' · ')}</span>
              </span>
            </div>
            ${tempo ? `<span class="muted tabular" style="font-size:11px; font-weight:700;">Tempo ${tempo}</span>` : ''}
          </div>
        </div>
      `;

      containerEl.querySelectorAll('.vm-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          viewMode = btn.dataset.vm;
          appState.demoViewMode = viewMode;
          saveState();
          renderShell();
        });
      });

      if (viewMode === 'animated') {
        const stageEl = containerEl.querySelector('.studio-stage');
        const labelEl = containerEl.querySelector('.stage-label');
        const speedBtn = containerEl.querySelector('.player-speed');
        const pauseBtn = containerEl.querySelector('.player-pause');

        function startCycle() {
          if (player.timerId) clearInterval(player.timerId);
          player.timerId = setInterval(() => {
            if (!document.body.contains(stageEl)) {
              clearInterval(player.timerId);
              activePlayers.delete(player);
              return;
            }
            if (paused) return;
            isStageB = !isStageB;
            stageEl.classList.toggle('show-b', isStageB);
            labelEl.textContent = isStageB ? `2 · ${phases[1]}` : `1 · ${phases[0]}`;
          }, slowMo ? 2300 : 1300);
        }

        stageEl.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          isStageB = !isStageB;
          stageEl.classList.toggle('show-b', isStageB);
          labelEl.textContent = isStageB ? `2 · ${phases[1]}` : `1 · ${phases[0]}`;
        });
        speedBtn.addEventListener('click', () => { slowMo = !slowMo; speedBtn.textContent = slowMo ? '0.5×' : '1×'; startCycle(); });
        pauseBtn.addEventListener('click', () => { paused = !paused; pauseBtn.textContent = paused ? 'Lire' : 'Pause'; });
        startCycle();
      }
    }

    activePlayers.add(player);
    renderShell();
  }

  /* ============================================================
     7. NAVIGATION & HEADER CONTROLS
     ============================================================ */
  const mainEl = document.getElementById('main-content');
  const bottomNavEl = document.getElementById('bottom-nav');
  const headerTitleEl = document.getElementById('header-title');
  const headerSubtitleEl = document.getElementById('header-subtitle');

  let currentTab = 'today';
  let currentView = 'today';
  let selectedDayIndex = new Date().getDay();
  let activeWorkout = null;
  let workoutElapsedInterval = null;
  let activeCardio = null;

  function updateAudioButtons() {
    document.getElementById('sound-icon').textContent = appState.soundEnabled ? '🔊' : '🔇';
    document.getElementById('voice-icon').textContent = appState.voiceEnabled ? '🗣️' : '🔕';
  }

  document.getElementById('btn-sound-toggle').addEventListener('click', () => {
    appState.soundEnabled = !appState.soundEnabled;
    saveState();
    updateAudioButtons();
    if (appState.soundEnabled) playTone(660, 80, 'sine', 0.12);
  });

  document.getElementById('btn-voice-toggle').addEventListener('click', () => {
    appState.voiceEnabled = !appState.voiceEnabled;
    saveState();
    updateAudioButtons();
    if (appState.voiceEnabled) playCoachClip('coach_voice_on', 'Voix du coach activée');
  });

  function setNavState(tab, showNav = true) {
    bottomNavEl.classList.toggle('hidden', !showNav);
    document.body.classList.toggle('in-session', !showNav);
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.tab === tab));
  }

  function renderNutritionView() {
    clearPlayers();
    releaseWakeLock();
    if (window.FORGE_ROUTINE) window.FORGE_ROUTINE.stopTimers();
    currentView = 'nutrition';
    currentTab = 'nutrition';
    if (window.FORGE_NUTRITION) {
      window.FORGE_NUTRITION.renderNutritionView({
        appState,
        saveState,
        calcProfileMetrics,
        getActiveGoal,
        todayIsoKey,
        getTodayDailyLog,
        mainEl,
        headerTitleEl,
        headerSubtitleEl,
        setNavState
      });
    }
  }

  function startGuidedRecovery(mode, zones, returnTarget = 'routine', customOpts = {}) {
    if (!window.FORGE_RECOVERY) return;
    clearPlayers();
    if (window.FORGE_ROUTINE) window.FORGE_ROUTINE.stopTimers();
    if (window.FORGE_NUTRITION) window.FORGE_NUTRITION.stopBarcodeCamera();
    ensureAudio();
    requestWakeLock();
    currentView = 'recovery_active';

    const goBack = () => {
      releaseWakeLock();
      if (typeof customOpts.onExit === 'function') return customOpts.onExit();
      if (returnTarget === 'today') renderTodayView();
      else renderRoutineView();
    };
    const onDone = () => {
      releaseWakeLock();
      if (typeof customOpts.onComplete === 'function') return customOpts.onComplete();
      if (returnTarget === 'today') renderTodayView();
      else renderRoutineView();
    };

    window.FORGE_RECOVERY.startPlayer({
      mode,
      zones,
      title: customOpts.title,
      subtitle: customOpts.subtitle,
      tab: returnTarget === 'today' ? 'today' : 'routine',
      onExit: goBack,
      onComplete: onDone
    }, {
      appState,
      saveState,
      todayIsoKey,
      markTodayActive,
      speakFr,
      soundSetDone,
      soundTimerDone: soundExerciseDone,
      soundTick: soundCountdownTick,
      mountStudioDemo,
      clearStudioPlayers: () => {
        activePlayers.forEach(p => { if (p.timerId) clearInterval(p.timerId); });
        activePlayers.clear();
      },
      mainEl,
      headerTitleEl,
      headerSubtitleEl,
      setNavState
    });
  }

  function renderRoutineView() {
    clearPlayers();
    releaseWakeLock();
    if (window.FORGE_NUTRITION) window.FORGE_NUTRITION.stopBarcodeCamera();
    currentView = 'routine';
    currentTab = 'routine';
    if (window.FORGE_ROUTINE) {
      window.FORGE_ROUTINE.renderRoutineView({
        appState,
        saveState,
        getActiveGoal,
        getActiveWeekPlan,
        EXERCISES,
        todayIsoKey,
        getTodayDailyLog,
        markTodayActive,
        startStandaloneCardio,
        startAbsCircuit,
        startGuidedRecovery,
        renderCatalogView,
        soundSetDone,
        soundTimerDone: soundExerciseDone,
        soundTick: soundCountdownTick,
        mainEl,
        headerTitleEl,
        headerSubtitleEl,
        setNavState
      });
    }
  }

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (currentView === 'workout' || currentView === 'cardio_active' || currentView === 'abs_active' || currentView === 'warmup' || currentView === 'recovery_active') return;
      if (window.FORGE_NUTRITION) window.FORGE_NUTRITION.stopBarcodeCamera();
      if (window.FORGE_ROUTINE) window.FORGE_ROUTINE.stopTimers();
      currentTab = btn.dataset.tab;
      if (currentTab === 'today') renderTodayView();
      else if (currentTab === 'nutrition') renderNutritionView();
      else if (currentTab === 'routine') renderRoutineView();
      else if (currentTab === 'catalog') renderCatalogView();
      else if (currentTab === 'stats') renderStatsView();
      else if (currentTab === 'profile') renderProfileView();
    });
  });

  /* ============================================================
     8. VIEW 1: AUTO-DAY HOME VIEW + DAILY FAT-LOSS TRACKER
     ============================================================ */
  let restPaceDrawerOpen = false;
  let programSwitcherOpen = false;
  let swapModeOpen = false;
  let swapSourceDay = null;

  function renderTodayView() {
    clearPlayers();
    releaseWakeLock();
    currentView = 'today';
    currentTab = 'today';
    setNavState('today', true);

    const todayJsDay = new Date().getDay();
    const prog = getActiveProgram();
    const goal = getActiveGoal();
    const weekPlan = getActiveWeekPlan();
    const dayObj = weekPlan.find(d => d.dayIndex === selectedDayIndex) || weekPlan[0];
    const isRealToday = dayObj.dayIndex === todayJsDay;
    const workouts = weekPlan.filter(d => d.type === 'workout');
    const doneCount = workouts.filter(w => appState.completedThisWeek[w.id]).length;
    const greetingName = appState.profile.name ? `, ${appState.profile.name}` : '';
    const daily = getTodayDailyLog();
    const waterPct = Math.min(100, Math.round((daily.waterMl / 2500) * 100));
    const streak = computeStreak();
    const wg = calcWeightGoalProgress();

    headerTitleEl.textContent = 'FORGE';
    headerSubtitleEl.textContent = `${isRealToday ? 'Aujourd’hui · ' : ''}${dayObj.dayName} · ${doneCount}/${workouts.length} sem.`;

    const estTreadmillKcal = Math.round(calcCardioKcalPerMin('treadmill_incline', 15, 4.0) * 15);
    const estAbsKcal = calcAbsCircuitKcal();

    const draft = appState.activeSessionDraft && (Date.now() - appState.activeSessionDraft.savedAt < 6 * 3600 * 1000)
      ? appState.activeSessionDraft
      : null;
    const draftPlan = draft
      ? ((PROGRAMS[draft.programId]?.days || weekPlan).find(d => d.id === draft.planId) || (appState.customWorkouts || []).find(d => d.id === draft.planId))
      : null;

    const cardioDraft = appState.activeCardioDraft
      && (Date.now() - appState.activeCardioDraft.savedAt < 6 * 3600 * 1000)
      && CARDIO_FINISHERS[appState.activeCardioDraft.cardioId]
      ? appState.activeCardioDraft
      : null;
    const cardioDraftCf = cardioDraft ? CARDIO_FINISHERS[cardioDraft.cardioId] : null;
    const cardioDraftRemSec = cardioDraft
      ? Math.max(0, Math.round((cardioDraft.remainingSec || 0) - (cardioDraft.paused ? 0 : Math.max(0, (Date.now() - cardioDraft.savedAt) / 1000))))
      : 0;

    const absDraft = appState.activeAbsDraft && (Date.now() - appState.activeAbsDraft.savedAt < 6 * 3600 * 1000)
      ? appState.activeAbsDraft
      : null;
    const absTotalBlocks = ABS_CIRCUIT.exercises.length * ABS_CIRCUIT.rounds;

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        ${cardioDraft && cardioDraftCf ? `
          <section class="card card-compact stack-sm" style="border-color:rgba(255,107,43,0.65); background:rgba(255,107,43,0.12);">
            <div class="row-between" style="gap:8px;">
              <div class="min-w-0">
                <div class="text-xs" style="font-weight:800; color:#ffb894;">
                  ${cardioDraftRemSec <= 0 ? '🏆 Cardio terminé (prêt à valider !)' : '🏃 Cardio en cours sauvegardé'}
                </div>
                <div class="text-xs muted truncate">
                  ${cardioDraftCf.name} · ${cardioDraftRemSec > 0 ? `Reste ${formatClock(cardioDraftRemSec)}` : 'Chrono terminé'} · ~${Math.round(cardioDraft.burnedKcal || 0)} kcal
                </div>
              </div>
              <button id="btn-discard-cardio-draft" type="button" class="btn-ghost muted" style="padding:4px 8px; flex-shrink:0;" title="Ignorer ce brouillon">✕</button>
            </div>
            <button id="btn-resume-cardio-draft" type="button" class="btn btn-primary" style="padding:10px; font-size:13px;">
              ${cardioDraftRemSec <= 0 ? '✓ Valider & enregistrer mon cardio' : '▶ Reprendre mon cardio où j’étais'}
            </button>
          </section>
        ` : ''}

        ${absDraft ? `
          <section class="card card-compact stack-sm" style="border-color:rgba(34,197,94,0.55); background:rgba(34,197,94,0.1);">
            <div class="row-between" style="gap:8px;">
              <div class="min-w-0">
                <div class="text-xs text-success" style="font-weight:800;">💪 Abdos Express sauvegardé</div>
                <div class="text-xs muted truncate">
                  Bloc ${Math.min(absTotalBlocks, (absDraft.stepIdx || 0) + 1)}/${absTotalBlocks} · ${absDraft.phase === 'work' ? 'Effort' : 'Récup'} (${Math.max(0, Math.round(absDraft.remainingSec || 0))} s)
                </div>
              </div>
              <button id="btn-discard-abs-draft" type="button" class="btn-ghost muted" style="padding:4px 8px; flex-shrink:0;" title="Ignorer ce brouillon">✕</button>
            </div>
            <button id="btn-resume-abs-draft" type="button" class="btn btn-success" style="padding:10px; font-size:13px;">
              ▶ Reprendre Abdos Express
            </button>
          </section>
        ` : ''}

        ${draft && draftPlan && !(cardioDraft && !cardioDraft.standalone) && !(absDraft && !absDraft.standalone) ? `
          <section class="card card-compact stack-sm" style="border-color:rgba(245,158,11,0.55); background:rgba(245,158,11,0.1);">
            <div class="row-between">
              <div class="min-w-0">
                <div class="text-xs text-warning" style="font-weight:800;">⏸️ Séance en cours sauvegardée</div>
                <div class="text-xs muted truncate">${draftPlan.dayName} — ${draftPlan.title}</div>
              </div>
              <button id="btn-discard-draft" type="button" class="btn-ghost muted" style="padding:4px 8px; flex-shrink:0;">✕</button>
            </div>
            <button id="btn-resume-draft" type="button" class="btn btn-primary" style="padding:10px; font-size:13px;">
              ▶ Reprendre exactement où tu étais
            </button>
          </section>
        ` : ''}

        ${(!appState.welcomeDismissed && !appState.profile.configured) ? `
          <section class="card stack-sm" style="border-color:rgba(229,57,53,0.5); background:linear-gradient(180deg, rgba(229,57,53,0.12), var(--bg-elevated));">
            <div class="row-between">
              <span class="badge badge-primary">Bienvenue 👋</span>
              <button id="btn-dismiss-welcome" type="button" class="text-xs muted" style="font-weight:700;">Fermer ✕</button>
            </div>
            <div>
              <h2 class="h3">Choisis ton objectif & ton rythme</h2>
              <p class="text-xs muted" style="margin:3px 0 0;">Tout s’adapte automatiquement (7 programmes, 30 exercices, démos 3D) et reste sauvegardé sur ton téléphone.</p>
            </div>
            <div class="grid-3">
              ${Object.values(GOALS).map(g => `
                <button type="button" data-pick-goal="${g.id}" class="pace-option-btn ${appState.goal === g.id ? 'active' : ''}">
                  <div class="text-xs" style="font-weight:800;">${g.label}</div>
                </button>
              `).join('')}
            </div>
            <div class="grid-2" style="gap:6px;">
              ${Object.values(PROGRAMS).slice(0, 6).map(pr => `
                <button type="button" data-pick-prog="${pr.id}" class="pace-option-btn ${appState.programId === pr.id ? 'active' : ''}" style="padding:7px 8px;">
                  <div class="text-xs truncate" style="font-weight:800;">${pr.shortName}</div>
                  <div class="text-xs muted truncate" style="font-size:10px; margin-top:2px;">${pr.schedule}</div>
                </button>
              `).join('')}
            </div>
            <div class="grid-2">
              <button id="btn-welcome-go" type="button" class="btn btn-primary" style="padding:10px; font-size:13px;">C’est parti ! 🚀</button>
              <button id="btn-go-profile-banner" type="button" class="btn btn-secondary" style="padding:10px; font-size:12px;">Mon poids →</button>
            </div>
          </section>
        ` : (!appState.profile.configured ? `
          <button id="btn-go-profile-banner" type="button" class="card card-compact row-between" style="text-align:left; border-color:rgba(229,57,53,0.45); background:rgba(229,57,53,0.1);">
            <div class="min-w-0">
              <div class="text-xs" style="font-weight:800; color:#ff6b6b;">Personnalise tes calories 🔥</div>
              <div class="text-xs muted truncate">Entre ton poids et ta taille (${appState.profile.weightKg} kg par défaut)</div>
            </div>
            <span class="badge badge-primary" style="flex-shrink:0;">Profil →</span>
          </button>
        ` : '')}

        <!-- Active Program + Goal Quick Bar & Native Share -->
        <div style="display:flex; align-items:center; gap:6px;">
          <button id="btn-toggle-prog-bar" type="button" class="subpanel row-between" style="flex:1; min-width:0; padding:7px 10px; cursor:pointer; border-color:${programSwitcherOpen ? 'rgba(229,57,53,0.55)' : 'var(--border)'};">
            <span class="text-xs truncate" style="font-weight:800;">${goal.label} · <span class="text-primary">${prog.shortName}</span></span>
            <span class="text-xs muted" style="flex-shrink:0; margin-left:6px;">${programSwitcherOpen ? '▲' : '▼'}</span>
          </button>
          <button id="btn-share-app-top" type="button" class="icon-pill" style="flex-shrink:0;" title="Partager l’appli à un proche">
            <span>📤</span>
            <span>Partager</span>
          </button>
        </div>

        ${programSwitcherOpen ? `
          <div class="pace-drawer stack-sm">
            <div class="text-xs" style="font-weight:800;">1. Ton objectif</div>
            <div class="grid-3">
              ${Object.values(GOALS).map(g => `
                <button type="button" data-pick-goal="${g.id}" class="pace-option-btn ${appState.goal === g.id ? 'active' : ''}">
                  <div class="text-xs" style="font-weight:800;">${g.label}</div>
                  <div class="text-xs muted" style="font-size:10px; margin-top:2px;">${g.short}</div>
                </button>
              `).join('')}
            </div>
            <div class="text-xs muted">${goal.desc}</div>
            <div class="row-between" style="margin-top:4px;">
              <div class="text-xs" style="font-weight:800;">2. Ton programme (${Object.keys(PROGRAMS).length} au choix)</div>
              <button id="btn-open-custom-builder" type="button" class="badge badge-primary" style="cursor:pointer;">🛠️ + Séance perso</button>
            </div>
            <div class="stack-sm" style="gap:6px;">
              ${Object.values(PROGRAMS).map(pr => `
                <button type="button" data-pick-prog="${pr.id}" class="pace-option-btn ${appState.programId === pr.id ? 'active' : ''}" style="text-align:left; padding:8px 10px;">
                  <div class="row-between" style="gap:6px;">
                    <span class="text-xs" style="font-weight:800;">${pr.name}</span>
                    <span class="text-xs muted" style="flex-shrink:0;">${pr.schedule}</span>
                  </div>
                  <div class="text-xs muted" style="font-size:11px; margin-top:2px;">${pr.desc}</div>
                </button>
              `).join('')}
            </div>
            ${appState.customWorkouts.length > 0 ? `
              <div class="text-xs" style="font-weight:800; margin-top:4px;">3. Tes séances sur mesure 🛠️</div>
              <div class="stack-sm" style="gap:6px;">
                ${appState.customWorkouts.map(cw => `
                  <div class="subpanel row-between" style="padding:8px 10px; gap:8px;">
                    <div class="min-w-0" style="flex:1;">
                      <div class="text-xs truncate" style="font-weight:800;">${escapeHtml(cw.title)}</div>
                      <div class="text-xs muted truncate">${cw.exercises.length} exos · ~${cw.durationMin} min</div>
                    </div>
                    <div style="display:flex; gap:5px; flex-shrink:0;">
                      <button type="button" data-launch-custom="${cw.id}" class="btn btn-primary" style="width:auto; padding:6px 10px; font-size:11.5px;">▶ Lancer</button>
                      <button type="button" data-del-custom="${cw.id}" class="btn-ghost muted" style="width:auto; padding:6px 8px; font-size:11px;" title="Retirer">✕</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        ` : ''}

        <!-- 7-Day Real Dates Selector Strip + Décaler un jour -->
        <div class="stack-sm" style="gap:6px;">
          <div class="day-strip">
            ${(() => {
              const nowDate = new Date();
              const jsDow = nowDate.getDay();
              const mondayOffset = jsDow === 0 ? -6 : 1 - jsDow;
              const mondayDate = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() + mondayOffset);
              return weekPlan.map((d, idx) => {
                const pillDate = new Date(mondayDate.getFullYear(), mondayDate.getMonth(), mondayDate.getDate() + idx);
                const sel = d.dayIndex === selectedDayIndex;
                const tod = d.dayIndex === todayJsDay;
                const done = d.type === 'workout' && Boolean(appState.completedThisWeek[d.id]);
                const isSwapSrc = swapModeOpen && swapSourceDay === d.dayIndex;
                return `
                  <button type="button" data-day="${d.dayIndex}" class="day-pill ${sel ? 'is-selected' : ''} ${tod ? 'is-today' : ''} ${done ? 'is-done' : ''} ${d.type === 'rest' ? 'is-rest' : ''} ${isSwapSrc ? 'swap-source' : ''}">
                    <span style="font-size:10px; opacity:${sel ? '0.92' : '0.72'};">${d.shortDay}</span>
                    <span class="day-num">${pillDate.getDate()}</span>
                    <span style="font-size:9px; line-height:1; color:${done ? '#4ade80' : sel ? '#fff' : d.type === 'rest' ? 'rgba(148,158,171,0.45)' : 'var(--ember)'};">${done ? '✓' : d.type === 'rest' ? '·' : '●'}</span>
                  </button>
                `;
              }).join('');
            })()}
          </div>
          <div class="row-between" style="padding:0 2px; gap:6px;">
            <span class="text-xs muted" style="font-size:11px;">
              ${swapModeOpen
                ? (swapSourceDay === null
                    ? '🔀 Touche le <strong>1er jour</strong> à déplacer…'
                    : '🔀 Touche maintenant le <strong>2e jour</strong> pour échanger !')
                : (hasWeekSwaps() ? '📅 Planning de la semaine décalé' : 'Cette semaine')}
            </span>
            <div style="display:flex; gap:5px; flex-shrink:0;">
              ${hasWeekSwaps() ? `<button id="btn-reset-day-swaps" type="button" class="btn-ghost muted" style="padding:3px 7px; font-size:10.5px;">↺ Normal</button>` : ''}
              <button id="btn-toggle-day-swap" type="button" class="chip ${swapModeOpen ? 'active' : ''}" style="padding:3px 8px; font-size:10.5px;">
                ${swapModeOpen ? 'Annuler' : '🔀 Décaler'}
              </button>
            </div>
          </div>
        </div>

        ${dayObj.type === 'workout'
          ? renderWorkoutDayBody(dayObj, isRealToday, estTreadmillKcal, greetingName)
          : renderRestDayBody(dayObj, isRealToday, estTreadmillKcal, estAbsKcal)}

        <!-- COACH ADAPTATIF : NIVEAU + CHECK-IN HEBDO + DOULEURS & SOLUTIONS -->
        ${window.FORGE_COACH ? window.FORGE_COACH.renderCoachHomeCard(appState, dayObj) : ''}

        <!-- 3 EXPRESS ACTIVITY RINGS (Apple Watch / WHOOP style) -->
        ${(() => {
          const rState = window.FORGE_ROUTINE ? window.FORGE_ROUTINE.ensureRoutineState(appState) : null;
          const wGoalMl = window.FORGE_ROUTINE ? window.FORGE_ROUTINE.computeWaterGoalMl(appState) : 2500;
          const wPct = Math.min(100, Math.round(((Number(daily.waterMl) || 0) / wGoalMl) * 100));
          const stepsToday = rState ? (Number(rState.stepsByDate?.[todayIsoKey()]) || 0) : 0;
          const stepsGoal = rState ? (Number(rState.stepsGoal) || 8000) : 8000;
          const sPct = Math.min(100, Math.round((stepsToday / stepsGoal) * 100));
          const fastActive = Boolean(rState && rState.fasting && rState.fasting.active && rState.fasting.startedAt);
          const fastElapsedH = fastActive ? Math.max(0, (Date.now() - rState.fasting.startedAt) / 3600000) : 0;
          const fastGoalH = fastActive ? (Number(rState.fasting.goalHours) || 16) : 16;
          const fastPct = fastActive ? Math.min(100, Math.round((fastElapsedH / fastGoalH) * 100)) : 0;
          const wkWorkouts = weekPlan.filter(d => d.type === 'workout');
          const wkDone = wkWorkouts.filter(w => appState.completedThisWeek[w.id]).length;
          const wkPct = wkWorkouts.length ? Math.min(100, Math.round((wkDone / wkWorkouts.length) * 100)) : 0;
          const C = 113.1;
          const ringSvg = (pct, color, icon) => `
            <div class="forge-ring-svg-wrap">
              <svg viewBox="0 0 44 44">
                <circle cx="22" cy="22" r="18" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="3.6" />
                <circle cx="22" cy="22" r="18" fill="none" stroke="${color}" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${(C * (1 - pct / 100)).toFixed(1)}" />
              </svg>
              <span class="forge-ring-center">${icon}</span>
            </div>`;
          return `
            <section class="forge-rings-card" aria-label="Anneaux express du jour">
              <button id="btn-ring-water" type="button" class="forge-ring-item" title="Ajouter +250 ml d’eau">
                ${ringSvg(wPct, '#38bdf8', '💧')}
                <span class="forge-ring-val tabular">${((Number(daily.waterMl) || 0) / 1000).toFixed(1).replace('.', ',')} L</span>
                <span class="forge-ring-lbl">+250 ml</span>
              </button>
              <button id="btn-ring-steps" type="button" class="forge-ring-item" title="Ouvrir Routine & Pas">
                ${ringSvg(sPct, '#a78bfa', '👟')}
                <span class="forge-ring-val tabular">${stepsToday >= 1000 ? `${(stepsToday / 1000).toFixed(1).replace('.', ',')}k` : stepsToday}</span>
                <span class="forge-ring-lbl">Pas · ${sPct}%</span>
              </button>
              <button id="btn-ring-third" type="button" class="forge-ring-item" title="${fastActive ? 'Suivi Jeûne en direct' : 'Voir Performances'}">
                ${fastActive ? ringSvg(fastPct, '#fbbf24', '⏳') : ringSvg(wkPct, '#ff6b2b', '🔥')}
                <span class="forge-ring-val tabular">${fastActive ? `${Math.floor(fastElapsedH)}h/${fastGoalH}h` : `${wkDone}/${wkWorkouts.length}`}</span>
                <span class="forge-ring-lbl">${fastActive ? 'Jeûne actif' : 'Semaine'}</span>
              </button>
            </section>
          `;
        })()}

        <!-- 3 LUXURY STUDIO PHOTO QUICK-TILES -->
        <section class="forge-tiles-grid" aria-label="Accès rapides FORGE">
          <button id="btn-tile-nutrition" type="button" class="forge-photo-tile">
            <img src="assets/img/tile_nutrition.webp" alt="Repas" loading="lazy" />
            <span class="forge-tile-icon">🍽️</span>
            <div class="forge-tile-meta">
              <div class="forge-tile-title">Repas</div>
              <div class="forge-tile-sub">Menus & budget</div>
            </div>
          </button>
          <button id="btn-tile-routine" type="button" class="forge-photo-tile">
            <img src="assets/img/tile_routine.webp" alt="Jeûne et Récupération" loading="lazy" />
            <span class="forge-tile-icon">⏳</span>
            <div class="forge-tile-meta">
              <div class="forge-tile-title">Routine</div>
              <div class="forge-tile-sub">Jeûne · Récup · Zen</div>
            </div>
          </button>
          <button id="btn-tile-stats" type="button" class="forge-photo-tile">
            <img src="assets/img/tile_stats.webp" alt="Performances" loading="lazy" />
            <span class="forge-tile-icon">📈</span>
            <div class="forge-tile-meta">
              <div class="forge-tile-title">Progrès</div>
              <div class="forge-tile-sub">1RM & Story HD</div>
            </div>
          </button>
        </section>

        <!-- Daily Goal Tracker: Weight Goal Gauge + Hydration + 3 Habits + Streak -->
        <section class="card card-compact stack-sm">
          <div class="row-between">
            <div>
              <span class="eyebrow">Objectifs du jour · ${goal.short}</span>
            </div>
            <span class="badge ${streak.currentStreak > 0 ? 'badge-success' : ''}">🔥 ${streak.currentStreak} j d’affilée</span>
          </div>

          <button id="btn-today-weight-goal" type="button" class="subpanel stack-sm" style="gap:6px; width:100%; text-align:left; cursor:pointer;">
            <div class="row-between text-xs">
              <span style="font-weight:800;">🎯 Objectif poids (${wg.current} → ${wg.target} kg)</span>
              <span class="tabular ${wg.remaining === 0 ? 'text-success' : 'text-primary'}" style="font-weight:800;">
                ${wg.shortBadge}
              </span>
            </div>
            <div class="weight-gauge-track">
              <div class="weight-gauge-fill" style="width:${Math.max(wg.pct, wg.remaining > 0 ? 6 : 100)}%"></div>
            </div>
            <div class="row-between text-xs muted">
              <span>${wg.doneDelta > 0 ? wg.doneText : `Départ ${wg.start} kg`}</span>
              <span>${wg.remaining > 0 ? `Cap estimé : ${wg.etaLabel}` : 'Bravo champion !'}</span>
            </div>
          </button>

          <div class="subpanel stack-sm" style="gap:6px;">
            <div class="row-between text-xs">
              <span style="font-weight:800;">💧 Hydratation</span>
              <span class="tabular" style="font-weight:800;">${(daily.waterMl / 1000).toFixed(2)} L <span class="muted">/ 2,50 L</span></span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${waterPct >= 100 ? 'success' : ''}" style="width:${waterPct}%"></div>
            </div>
            <div class="row-between" style="margin-top:2px;">
              <button id="btn-water-minus" type="button" class="btn-ghost muted" style="padding:5px 10px;">−250 ml</button>
              <button id="btn-water-plus" type="button" class="btn-ghost" style="padding:5px 12px; background:rgba(34,197,94,0.14); border-color:rgba(34,197,94,0.4); color:#4ade80;">+250 ml 💧</button>
            </div>
          </div>

          <div class="grid-3">
            <button type="button" data-habit="deficit" class="habit-pill ${daily.deficit ? 'checked' : ''}">
              ${daily.deficit ? '✓ ' : ''}${goal.habitLabel}
            </button>
            <button type="button" data-habit="protein" class="habit-pill ${daily.protein ? 'checked' : ''}">
              ${daily.protein ? '✓ ' : ''}Protéines
            </button>
            <button type="button" data-habit="sleep" class="habit-pill ${daily.sleep ? 'checked' : ''}">
              ${daily.sleep ? '✓ ' : ''}Sommeil 7h+
            </button>
          </div>
        </section>
      </div>
    `;

    const ringWaterBtn = document.getElementById('btn-ring-water');
    if (ringWaterBtn) {
      ringWaterBtn.addEventListener('click', () => {
        daily.waterMl = Math.min(5000, (Number(daily.waterMl) || 0) + 250);
        if (appState.routine) appState.routine.lastWaterAt = Date.now();
        markTodayActive();
        saveState();
        soundSetDone();
        renderTodayView();
      });
    }
    const ringStepsBtn = document.getElementById('btn-ring-steps');
    if (ringStepsBtn) ringStepsBtn.addEventListener('click', renderRoutineView);
    const ringThirdBtn = document.getElementById('btn-ring-third');
    if (ringThirdBtn) {
      ringThirdBtn.addEventListener('click', () => {
        const fastOn = Boolean(appState.routine && appState.routine.fasting && appState.routine.fasting.active);
        if (fastOn) renderRoutineView();
        else renderStatsView();
      });
    }
    const tileNut = document.getElementById('btn-tile-nutrition');
    if (tileNut) tileNut.addEventListener('click', renderNutritionView);
    const tileRout = document.getElementById('btn-tile-routine');
    if (tileRout) tileRout.addEventListener('click', renderRoutineView);
    const tileStat = document.getElementById('btn-tile-stats');
    if (tileStat) tileStat.addEventListener('click', renderStatsView);

    const resumeCardioBtn = document.getElementById('btn-resume-cardio-draft');
    if (resumeCardioBtn) resumeCardioBtn.addEventListener('click', resumeCardioDraft);
    const discardCardioBtn = document.getElementById('btn-discard-cardio-draft');
    if (discardCardioBtn) discardCardioBtn.addEventListener('click', () => { clearActiveCardioDraft(); renderTodayView(); });

    const resumeAbsBtn = document.getElementById('btn-resume-abs-draft');
    if (resumeAbsBtn) resumeAbsBtn.addEventListener('click', resumeAbsDraft);
    const discardAbsBtn = document.getElementById('btn-discard-abs-draft');
    if (discardAbsBtn) discardAbsBtn.addEventListener('click', () => { clearActiveAbsDraft(); renderTodayView(); });

    const resumeBtn = document.getElementById('btn-resume-draft');
    if (resumeBtn) resumeBtn.addEventListener('click', resumeWorkoutDraft);
    const discardBtn = document.getElementById('btn-discard-draft');
    if (discardBtn) discardBtn.addEventListener('click', () => { clearActiveWorkoutDraft(); renderTodayView(); });

    const profBanner = document.getElementById('btn-go-profile-banner');
    if (profBanner) profBanner.addEventListener('click', () => { appState.welcomeDismissed = true; saveState(); renderProfileView(); });

    const dismissWelcome = document.getElementById('btn-dismiss-welcome');
    if (dismissWelcome) dismissWelcome.addEventListener('click', () => { appState.welcomeDismissed = true; saveState(); renderTodayView(); });

    const welcomeGo = document.getElementById('btn-welcome-go');
    if (welcomeGo) welcomeGo.addEventListener('click', () => { appState.welcomeDismissed = true; saveState(); soundSetDone(); renderTodayView(); });

    const toggleProgBar = document.getElementById('btn-toggle-prog-bar');
    if (toggleProgBar) toggleProgBar.addEventListener('click', () => { programSwitcherOpen = !programSwitcherOpen; renderTodayView(); });

    const shareTopBtn = document.getElementById('btn-share-app-top');
    if (shareTopBtn) shareTopBtn.addEventListener('click', () => shareApp(shareTopBtn));

    document.querySelectorAll('[data-pick-goal]').forEach(btn => {
      btn.addEventListener('click', () => {
        applyGoalSelection(btn.dataset.pickGoal);
        soundSetDone();
        renderTodayView();
      });
    });

    document.querySelectorAll('[data-pick-prog]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (PROGRAMS[btn.dataset.pickProg]) {
          appState.programId = btn.dataset.pickProg;
          swapModeOpen = false;
          swapSourceDay = null;
          saveState();
          soundSetDone();
          renderTodayView();
        }
      });
    });

    const openCustomBtn = document.getElementById('btn-open-custom-builder');
    if (openCustomBtn) {
      openCustomBtn.addEventListener('click', () => openCustomWorkoutBuilder());
    }
    document.querySelectorAll('[data-launch-custom]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cw = appState.customWorkouts.find(x => x.id === btn.dataset.launchCustom);
        if (cw) {
          programSwitcherOpen = false;
          startWorkoutSession(cw.id, cw);
        }
      });
    });
    document.querySelectorAll('[data-del-custom]').forEach(btn => {
      btn.addEventListener('click', () => {
        appState.customWorkouts = appState.customWorkouts.filter(x => x.id !== btn.dataset.delCustom);
        saveState();
        renderTodayView();
      });
    });

    const wgBtn = document.getElementById('btn-today-weight-goal');
    if (wgBtn) wgBtn.addEventListener('click', renderProfileView);

    const toggleSwapBtn = document.getElementById('btn-toggle-day-swap');
    if (toggleSwapBtn) {
      toggleSwapBtn.addEventListener('click', () => {
        swapModeOpen = !swapModeOpen;
        swapSourceDay = null;
        renderTodayView();
      });
    }
    const resetSwapBtn = document.getElementById('btn-reset-day-swaps');
    if (resetSwapBtn) {
      resetSwapBtn.addEventListener('click', () => {
        resetWeekSwaps();
        swapModeOpen = false;
        swapSourceDay = null;
        soundSetDone();
        renderTodayView();
      });
    }

    document.querySelectorAll('.day-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const clickedDay = Number(btn.dataset.day);
        if (swapModeOpen) {
          if (swapSourceDay === null) {
            swapSourceDay = clickedDay;
            renderTodayView();
          } else {
            if (swapSourceDay !== clickedDay) {
              swapWeekDays(swapSourceDay, clickedDay);
              selectedDayIndex = clickedDay;
              soundSetDone();
            }
            swapModeOpen = false;
            swapSourceDay = null;
            renderTodayView();
          }
          return;
        }
        selectedDayIndex = clickedDay;
        renderTodayView();
      });
    });

    if (window.FORGE_EXTRAS) {
      window.FORGE_EXTRAS.bindWeekendBonusEvents({
        appState,
        EXERCISES,
        rerenderToday: () => renderTodayView(),
        startCustomWorkout: (customPlan) => startWorkoutSession(customPlan.id, customPlan)
      });
    }

    if (window.FORGE_COACH) {
      window.FORGE_COACH.bindCoachHomeEvents({
        appState,
        EXERCISES,
        saveState,
        markTodayActive,
        soundSetDone,
        rerenderToday: () => renderTodayView(),
        startGuidedRecovery
      });
    }

    const uncheckDayBtn = document.getElementById('btn-uncheck-day');
    if (uncheckDayBtn) {
      uncheckDayBtn.addEventListener('click', () => {
        if (uncheckDayBtn.dataset.armed !== '1') {
          uncheckDayBtn.dataset.armed = '1';
          uncheckDayBtn.textContent = '⚠️ Retirer la coche ?';
          return;
        }
        delete appState.completedThisWeek[dayObj.id];
        saveState();
        renderTodayView();
      });
    }

    const toggleRestBtn = document.getElementById('btn-toggle-rest-pace');
    if (toggleRestBtn) {
      toggleRestBtn.addEventListener('click', () => {
        restPaceDrawerOpen = !restPaceDrawerOpen;
        renderTodayView();
      });
    }

    document.querySelectorAll('.pace-option-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const paceId = btn.dataset.pace;
        if (REST_PACES[paceId]) {
          appState.restPace = paceId;
          if (appState.expressMode && paceId === 'strength') appState.expressMode = false;
          saveState();
          soundSetDone();
          renderTodayView();
        }
      });
    });

    const expressBtn = document.getElementById('btn-toggle-express');
    if (expressBtn) {
      expressBtn.addEventListener('click', () => {
        appState.expressMode = !appState.expressMode;
        saveState();
        soundSetDone();
        renderTodayView();
      });
    }

    const startBtn = document.getElementById('btn-start-day-workout');
    if (startBtn) startBtn.addEventListener('click', () => openWarmupView(dayObj.id));

    const quickValBtn = document.getElementById('btn-quick-validate-day');
    if (quickValBtn) {
      quickValBtn.addEventListener('click', () => {
        quickValidateDayWorkout(dayObj);
        renderTodayView();
      });
    }

    document.querySelectorAll('.rest-cardio-pick').forEach(btn => {
      btn.addEventListener('click', () => {
        if (CARDIO_FINISHERS[btn.dataset.rcid]) {
          finisherSelection.cardioId = btn.dataset.rcid;
          renderTodayView();
        }
      });
    });
    document.querySelectorAll('.rest-cardio-dur').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = Number(btn.dataset.rdur);
        if (d >= 5 && d <= 60) {
          finisherSelection.durationMin = d;
          renderTodayView();
        }
      });
    });

    const restCardioBtn = document.getElementById('btn-start-rest-cardio');
    if (restCardioBtn) {
      restCardioBtn.addEventListener('click', () => {
        const cid = CARDIO_FINISHERS[finisherSelection.cardioId] ? finisherSelection.cardioId : 'treadmill_incline';
        startStandaloneCardio(cid);
      });
    }
    const restQuickCardioBtn = document.getElementById('btn-quicklog-rest-cardio');
    if (restQuickCardioBtn) {
      restQuickCardioBtn.addEventListener('click', () => {
        const cid = CARDIO_FINISHERS[finisherSelection.cardioId] ? finisherSelection.cardioId : 'treadmill_incline';
        activeWorkout = null;
        const res = buildQuickCardioResult(cid, finisherSelection.durationMin || 15, finisherSelection.incline, finisherSelection.speedKmh, true);
        finishAllAndShowSummary(res);
      });
    }

    const restAbsBtn = document.getElementById('btn-start-rest-abs');
    if (restAbsBtn) restAbsBtn.addEventListener('click', () => startAbsCircuit(true));

    const restMobBtn = document.getElementById('btn-start-rest-mobility');
    if (restMobBtn) {
      restMobBtn.addEventListener('click', () => {
        const rec = window.FORGE_RECOVERY ? window.FORGE_RECOVERY.ensureRecoveryState(appState) : null;
        const zones = rec && rec.soreZones.length ? rec.soreZones.slice() : ['quads', 'glutes_hams', 'back'];
        startGuidedRecovery('recovery', zones, 'today', { title: 'Mobilité Douce · Repos' });
      });
    }

    const soreManageBtn = document.getElementById('btn-today-soreness-manage');
    if (soreManageBtn) soreManageBtn.addEventListener('click', () => renderRoutineView());

    document.querySelectorAll('.today-demo-btn').forEach(btn => {
      btn.addEventListener('click', () => openDemoModal(btn.dataset.exId, btn.dataset.varId));
    });
    document.querySelectorAll('.today-var-btn').forEach(btn => {
      btn.addEventListener('click', () => { saveExPref(btn.dataset.exId, { variantId: btn.dataset.varId }); renderTodayView(); });
    });

    const ordStationBtn = document.getElementById('btn-order-station');
    if (ordStationBtn) {
      ordStationBtn.addEventListener('click', () => {
        appState.groupByStation = true;
        if (appState.customDayOrder) delete appState.customDayOrder[dayObj.id];
        saveState();
        soundSetDone();
        renderTodayView();
      });
    }
    const ordCoachBtn = document.getElementById('btn-order-coach');
    if (ordCoachBtn) {
      ordCoachBtn.addEventListener('click', () => {
        appState.groupByStation = false;
        if (appState.customDayOrder) delete appState.customDayOrder[dayObj.id];
        saveState();
        soundSetDone();
        renderTodayView();
      });
    }
    const resetOrdBtn = document.getElementById('btn-reset-day-order');
    if (resetOrdBtn) {
      resetOrdBtn.addEventListener('click', () => {
        if (appState.customDayOrder) delete appState.customDayOrder[dayObj.id];
        saveState();
        renderTodayView();
      });
    }
    document.querySelectorAll('.today-move-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.moveIdx);
        const dir = Number(btn.dataset.moveDir);
        moveDayExercise(dayObj, idx, dir);
        renderTodayView();
      });
    });

    document.getElementById('btn-water-plus').addEventListener('click', () => {
      daily.waterMl = Math.min(5000, daily.waterMl + 250);
      markTodayActive();
      saveState();
      renderTodayView();
    });
    document.getElementById('btn-water-minus').addEventListener('click', () => {
      daily.waterMl = Math.max(0, daily.waterMl - 250);
      saveState();
      renderTodayView();
    });
    document.querySelectorAll('.habit-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.habit;
        daily[k] = !daily[k];
        if (daily[k]) markTodayActive();
        saveState();
        renderTodayView();
      });
    });
  }

  function renderWorkoutDayBody(dayObj, isRealToday, estTreadmillKcal, greetingName) {
    const isDone = Boolean(appState.completedThisWeek[dayObj.id]);
    const effDuration = getEffectiveDurationMin(dayObj);
    const effRestLabel = getEffectiveRestLabel(dayObj);
    const totalSets = dayObj.exercises.reduce((s, e) => s + getEffectiveSets(e), 0);
    const estStrengthKcal = calcStrengthKcal(effDuration * 60, dayObj.metStrength, totalSets);
    const curPace = REST_PACES[appState.restPace] || REST_PACES.balanced;
    const soreAdvice = window.FORGE_RECOVERY
      ? window.FORGE_RECOVERY.getWorkoutSorenessAdvice(appState, dayObj, EXERCISES)
      : null;

    return `
      <section class="forge-hero-card">
        <img src="assets/img/hero_workout.webp" alt="" class="forge-hero-bg" aria-hidden="true" />
        <div class="forge-hero-scrim" aria-hidden="true"></div>
        <div class="forge-hero-content">
          <div class="row-between" style="gap:6px;">
            <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
              <span class="badge badge-primary" style="backdrop-filter:blur(8px);">${isRealToday ? `Aujourd’hui${escapeHtml(greetingName)}` : dayObj.dayName}</span>
              <span class="badge" style="background:rgba(7,8,11,0.65); backdrop-filter:blur(8px);">${dayObj.tag} · ~${effDuration} min</span>
              ${isDone ? '<button id="btn-uncheck-day" type="button" class="badge badge-success" title="Cliquer pour décocher cette séance">Validée ✓ · ✕</button>' : ''}
            </div>
            <button id="btn-toggle-express" type="button" class="express-toggle-btn ${appState.expressMode ? 'active' : ''}" style="background:rgba(7,8,11,0.68); backdrop-filter:blur(8px);" title="Mode Express 30 min (3 séries · 1 min repos)">
              <span>⚡</span>
              <span>${appState.expressMode ? '30 min' : 'Express'}</span>
            </button>
          </div>

          <div style="margin-top:2px;">
            <h2 class="forge-hero-title">${dayObj.dayName} — ${dayObj.title}</h2>
            <div class="forge-hero-meta" style="margin-top:5px;">
              <span>${dayObj.focus}</span>
              <span>•</span>
              <span class="tabular">${dayObj.exercises.length} exos · ${totalSets} séries</span>
            </div>
          </div>

          <div class="grid-3" style="gap:6px;">
            <div style="padding:7px 8px; border-radius:11px; background:rgba(7,8,11,0.72); border:1px solid rgba(255,255,255,0.09); backdrop-filter:blur(8px);">
              <div class="text-xs muted" style="font-size:10px;">Muscu est.</div>
              <div class="tabular" style="font-weight:900; font-size:14px; margin-top:1px;">~${estStrengthKcal} kcal</div>
            </div>
            <div style="padding:7px 8px; border-radius:11px; background:rgba(7,8,11,0.72); border:1px solid rgba(255,255,255,0.09); backdrop-filter:blur(8px);">
              <div class="text-xs muted" style="font-size:10px;">Bonus tapis</div>
              <div class="tabular text-primary" style="font-weight:900; font-size:14px; margin-top:1px;">+${estTreadmillKcal} kcal</div>
            </div>
            <button id="btn-toggle-rest-pace" type="button" class="rest-tile-btn ${restPaceDrawerOpen ? 'open' : ''}" style="padding:7px 8px; border-radius:11px; background:rgba(7,8,11,0.72); border:1px solid rgba(255,255,255,0.12); backdrop-filter:blur(8px); text-align:left;">
              <div class="row-between" style="gap:4px;">
                <span class="text-xs muted" style="font-size:10px;">Repos</span>
                <span class="text-xs text-primary" style="font-weight:900; font-size:10px;">✎</span>
              </div>
              <div class="tabular" style="font-weight:900; font-size:14px; margin-top:1px;">${effRestLabel}</div>
            </button>
          </div>

          ${restPaceDrawerOpen ? `
            <div class="pace-drawer stack-sm" style="background:rgba(11,13,18,0.94);">
              <div class="row-between">
                <span class="text-xs" style="font-weight:800;">Rythme de repos entre séries</span>
                <span class="text-xs muted">${curPace.label}</span>
              </div>
              <div class="grid-3">
                ${Object.values(REST_PACES).map(p => `
                  <button type="button" data-pace="${p.id}" class="pace-option-btn ${appState.restPace === p.id ? 'active' : ''}">
                    <div class="text-xs" style="font-weight:800;">${p.label}</div>
                    <div class="text-xs muted tabular" style="font-size:11px; margin-top:2px;">${dayObj.tag === 'Force' ? p.forceLabel : p.volumeLabel}</div>
                  </button>
                `).join('')}
              </div>
              <div class="text-xs muted">${curPace.desc}</div>
            </div>
          ` : ''}

          ${soreAdvice ? `
            <div class="soreness-banner ${soreAdvice.level === 'moderate' ? 'is-moderate' : soreAdvice.level === 'mild' ? 'is-mild' : ''} stack-sm" style="gap:5px;">
              <div class="row-between" style="gap:6px;">
                <span class="text-xs" style="font-weight:900;">${escapeHtml(soreAdvice.title)}</span>
                <button id="btn-today-soreness-manage" type="button" class="btn-ghost" style="width:auto; flex-shrink:0; padding:3px 8px; font-size:10.5px;">🩹 Gérer</button>
              </div>
              <div class="text-xs" style="line-height:1.35; opacity:0.92;">${escapeHtml(soreAdvice.text)}</div>
            </div>
          ` : ''}

          <div class="stack-sm" style="gap:7px;">
            <button id="btn-start-day-workout" type="button" class="btn btn-primary" style="padding:13px 14px; font-size:14px; letter-spacing:0.02em; text-transform:uppercase;">
              <span>▶</span>
              <span>${isDone ? 'Refaire cette séance guidée' : (appState.expressMode ? 'Démarrer · Express 30 min' : 'Démarrer la séance')}</span>
            </button>
            ${!isDone ? `
              <button id="btn-quick-validate-day" type="button" class="btn btn-secondary" style="padding:8px; font-size:11.5px; color:#86efac; background:rgba(7,8,11,0.72); border-color:rgba(34,197,94,0.35);">
                ✓ Déjà faite aujourd’hui (valider en 1 clic)
              </button>
            ` : ''}
          </div>
        </div>
      </section>

      <section class="stack-sm">
        ${(() => {
          const orderedExos = getOrderedDayExercises(dayObj);
          const hasCustomOrd = Boolean(appState.customDayOrder && Array.isArray(appState.customDayOrder[dayObj.id]) && appState.customDayOrder[dayObj.id].length);
          // Count consecutive items per station to display clean "Poste 1 · Banc & Haltères (3 d'affilée)" headers
          const enriched = orderedExos.map(item => {
            const ex = EXERCISES[item.exerciseId];
            const pref = getExPref(item.exerciseId, item.restSec);
            const painAd = window.FORGE_COACH ? window.FORGE_COACH.getExercisePainAdaptation(appState, item.exerciseId) : null;
            const effVarId = (painAd && painAd.saferVariantId && ex.variants.some(v => v.id === painAd.saferVariantId))
              ? painAd.saferVariantId
              : pref.variantId;
            const effVar = getVariantObj(item.exerciseId, effVarId);
            const station = getExerciseStationInfo(item.exerciseId, effVar);
            return { item, ex, pref, painAd, effVarId, effVar, station };
          });

          let stationCounter = 0;
          let prevStationId = null;

          return `
            <div class="row-between" style="padding:0 2px; gap:6px; flex-wrap:wrap;">
              <span class="eyebrow">Programme du jour</span>
              <div style="display:flex; align-items:center; gap:4px; flex-shrink:0;">
                ${hasCustomOrd ? `<button id="btn-reset-day-order" type="button" class="btn-ghost muted" style="width:auto; flex-shrink:0; padding:3px 7px; font-size:10px;">↺ Auto</button>` : ''}
                <button id="btn-order-station" type="button" class="chip ${appState.groupByStation && !hasCustomOrd ? 'active' : ''}" style="padding:3px 8px; font-size:10.5px;">
                  🏋️ Par poste
                </button>
                <button id="btn-order-coach" type="button" class="chip ${!appState.groupByStation && !hasCustomOrd ? 'active' : ''}" style="padding:3px 8px; font-size:10.5px;">
                  ⚖️ Alterné
                </button>
              </div>
            </div>

            ${enriched.map((row, idx) => {
              const { item, ex, pref, painAd, effVarId, effVar, station } = row;
              const effSets = getEffectiveSets(item);
              const rawStart = pref.nextSuggestedStart ?? pref.startWeight;
              const effStart = (painAd && painAd.weightFactor < 1 && rawStart > 0)
                ? Math.max(effVar.stepKg, roundToStep(rawStart * painAd.weightFactor, effVar.stepKg))
                : rawStart;
              const sets = buildSmartSets(item.exerciseId, effVarId, effStart, effSets, item.reps, pref.mode);
              const seqStr = sets.map(s => s.isDrop ? `🔥${s.weight}kg` : `${s.weight}kg`).join(' → ');
              const schemeInfo = SCHEME_LABELS[pref.mode] || SCHEME_LABELS.pyramid_up;

              let stationHeaderHtml = '';
              if (station.id !== prevStationId) {
                stationCounter += 1;
                prevStationId = station.id;
                let runLen = 1;
                for (let k = idx + 1; k < enriched.length && enriched[k].station.id === station.id; k++) runLen++;
                stationHeaderHtml = `
                  <div class="row-between" style="padding:4px 4px 0; margin-top:${idx > 0 ? '4px' : '0'};">
                    <span class="text-xs" style="font-weight:800; color:#7dd3fc; letter-spacing:0.02em;">
                      📍 Poste ${stationCounter} · ${station.icon} ${station.label}
                    </span>
                    ${runLen > 1 ? `<span class="badge" style="font-size:9.5px; padding:1px 6px; border-color:rgba(56,189,248,0.4); color:#7dd3fc;">${runLen} exos d’affilée</span>` : ''}
                  </div>
                `;
              }

              return `
                ${stationHeaderHtml}
                <div class="card card-compact stack-sm" ${painAd && painAd.hasPain ? 'style="border-color:rgba(251,191,36,0.4);"' : ''}>
                  <div style="display:flex; align-items:center; gap:8px;">
                    <button type="button" class="today-demo-btn" data-ex-id="${ex.id}" data-var-id="${effVarId}">
                      <img src="${effVar.img}" alt="${ex.name}" class="exo-thumb" loading="lazy" />
                    </button>
                    <div class="min-w-0" style="flex:1;">
                      <div class="text-sm truncate" style="font-weight:800;">${idx + 1}. ${ex.name}</div>
                      <div class="text-xs muted truncate">${effVar.machine}</div>
                      <div class="text-xs tabular" style="font-weight:800; margin-top:3px; color:${pref.mode === 'drop_set' ? '#fbbf24' : 'var(--ember)'};">
                        ${schemeInfo.short} · ${effSets} × ${item.reps} · ${effVar.unitLabel}
                      </div>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:3px; flex-shrink:0;">
                      <div style="display:flex; gap:3px;">
                        <button type="button" class="today-move-btn btn-ghost" data-move-idx="${idx}" data-move-dir="-1" ${idx === 0 ? 'disabled style="opacity:0.28; padding:2px 6px; font-size:10px;"' : 'style="padding:2px 6px; font-size:10px;"'} title="Monter cet exercice">↑</button>
                        <button type="button" class="today-move-btn btn-ghost" data-move-idx="${idx}" data-move-dir="1" ${idx === enriched.length - 1 ? 'disabled style="opacity:0.28; padding:2px 6px; font-size:10px;"' : 'style="padding:2px 6px; font-size:10px;"'} title="Descendre cet exercice">↓</button>
                      </div>
                      <button type="button" class="today-demo-btn btn-ghost" data-ex-id="${ex.id}" data-var-id="${effVarId}" style="padding:3px 8px; font-size:10.5px;">3D</button>
                    </div>
                  </div>

                  ${painAd && painAd.hasPain ? `
                    <div class="text-xs" style="padding:5px 8px; border-radius:8px; background:rgba(245,158,11,0.1); border:1px solid rgba(251,191,36,0.35); color:#fde68a; line-height:1.35;">
                      <strong>🩹 ${painAd.meta.short} :</strong> ${escapeHtml(painAd.primaryTip)}
                    </div>
                  ` : ''}

                  ${pref.lastSetsSummary ? `
                    <div class="text-xs muted truncate" style="padding:4px 8px; border-radius:8px; background:rgba(56,189,248,0.08); border:1px solid rgba(56,189,248,0.22);">
                      🕒 <strong style="color:#7dd3fc;">Dernière fois${pref.lastDate ? ` (${pref.lastDate})` : ''} :</strong> ${escapeHtml(pref.lastSetsSummary)}
                    </div>
                  ` : ''}

                  ${pref.machineNote ? `
                    <div class="text-xs muted" style="padding:4px 8px; border-radius:8px; background:var(--bg); border:1px solid var(--border);">
                      ⚙️ <strong style="color:var(--fg);">Réglage :</strong> ${escapeHtml(pref.machineNote)}
                    </div>
                  ` : ''}

                  <div class="chip-row no-scrollbar">
                    ${ex.variants.map(v => `
                      <button type="button" class="today-var-btn chip ${v.id === pref.variantId ? 'active' : ''}" data-ex-id="${ex.id}" data-var-id="${v.id}">
                        ${v.label}
                      </button>
                    `).join('')}
                  </div>

                  <div class="subpanel text-xs tabular truncate" style="padding:7px 10px; font-family:ui-monospace, monospace; font-weight:700;">
                    ${seqStr}
                  </div>
                </div>
              `;
            }).join('')}
          `;
        })()}
      </section>
    `;
  }

  function renderRestDayBody(dayObj, isRealToday, estTreadmillKcal, estAbsKcal) {
    const selCid = CARDIO_FINISHERS[finisherSelection.cardioId] ? finisherSelection.cardioId : 'treadmill_incline';
    const selCf = CARDIO_FINISHERS[selCid];
    const selDur = finisherSelection.durationMin || 15;
    const selEstKcal = Math.round(calcCardioKcalPerMin(selCf.id, finisherSelection.incline, finisherSelection.speedKmh) * selDur);
    const absFirst = ABS_CIRCUIT.exercises[0];
    return `
      <section class="forge-hero-card is-rest">
        <img src="assets/img/hero_rest.webp" alt="" class="forge-hero-bg" aria-hidden="true" />
        <div class="forge-hero-scrim" aria-hidden="true"></div>
        <div class="forge-hero-content">
          <div class="row-between">
            <span class="badge" style="background:rgba(7,8,11,0.68); backdrop-filter:blur(8px);">${isRealToday ? 'Aujourd’hui · Repos actif' : `${dayObj.dayName} · Repos`}</span>
            <span class="badge badge-success" style="backdrop-filter:blur(8px);">Récupération</span>
          </div>
          <div>
            <h2 class="forge-hero-title">${dayObj.dayName} — ${dayObj.title}</h2>
            <p class="text-xs" style="margin:5px 0 0; color:rgba(245,247,250,0.8); line-height:1.4;">${dayObj.focus}</p>
          </div>
          <div style="padding:9px 11px; border-radius:12px; background:rgba(7,8,11,0.72); border:1px solid rgba(255,255,255,0.09); backdrop-filter:blur(8px);" class="stack-sm">
            ${dayObj.tips.slice(0, 2).map(t => `<div class="text-xs" style="display:flex; gap:7px; color:rgba(245,247,250,0.88);"><span style="color:var(--ember);">•</span><span>${t}</span></div>`).join('')}
          </div>
        </div>
      </section>

      ${window.FORGE_EXTRAS
        ? window.FORGE_EXTRAS.renderWeekendBonusCard(appState, EXERCISES, getExPref)
        : ''}

      <section class="card stack-md" style="border-color:rgba(229,57,53,0.35);">
        <div class="row-between">
          <div>
            <span class="eyebrow text-primary">Option Perte de Poids 🔥</span>
            <h3 class="h3" style="margin-top:4px;">Un peu d’énergie aujourd’hui ?</h3>
          </div>
          <span class="badge badge-primary tabular">+${selEstKcal} kcal</span>
        </div>
        <div class="chip-row no-scrollbar">
          ${Object.values(CARDIO_FINISHERS).map(c => `
            <button type="button" data-rcid="${c.id}" class="rest-cardio-pick chip ${c.id === selCid ? 'active' : ''}">${c.shortName}</button>
          `).join('')}
        </div>
        <div style="display:flex; gap:12px; align-items:center;">
          <img src="${selCf.img}" alt="${escapeHtml(selCf.name)}" class="exo-thumb" style="width:92px; height:58px;" />
          <div class="min-w-0">
            <div class="text-sm" style="font-weight:800;">
              ${selCf.id === 'treadmill_incline' ? `Tapis incliné ${finisherSelection.incline} % · ${finisherSelection.speedKmh.toFixed(1)} km/h` : selCf.name}
            </div>
            <div class="text-xs muted">${selDur} min de cardio brûle-graisse (sauvegardé en continu, 0 perte).</div>
          </div>
        </div>
        <div class="chip-row no-scrollbar">
          ${[15, 20, 25, 30, 45].map(m => `
            <button type="button" data-rdur="${m}" class="rest-cardio-dur chip ${selDur === m ? 'active' : ''}" style="padding:5px 10px; font-size:11.5px;">${m} min</button>
          `).join('')}
        </div>
        <div class="stack-sm">
          <button id="btn-start-rest-cardio" type="button" class="btn btn-primary">
            Lancer ${selCf.shortName} (${selDur} min · +${selEstKcal} kcal)
          </button>
          <button id="btn-quicklog-rest-cardio" type="button" class="btn btn-secondary" style="border-color:rgba(34,197,94,0.45); color:#86efac; padding:10px; font-size:12.5px;">
            ⚡ Déjà fait (${selDur} min) — enregistrer direct
          </button>
        </div>
      </section>

      <section class="card stack-md" style="border-color:rgba(34,197,94,0.35);">
        <div class="row-between">
          <div>
            <span class="eyebrow text-success">Circuit Guidé 3D Animé 💪</span>
            <h3 class="h3" style="margin-top:4px;">Abdos Express · 5 min</h3>
          </div>
          <span class="badge badge-success tabular">+${estAbsKcal} kcal</span>
        </div>
        <div style="display:flex; gap:12px; align-items:center;">
          <img src="${absFirst.img}" alt="Abdos Express 5 min" class="exo-thumb" style="width:92px; height:58px;" />
          <div class="min-w-0">
            <div class="text-sm" style="font-weight:800;">4 exercices · 2 tours · 30 s / 10 s</div>
            <div class="text-xs muted">Planche, Crunch vélo, Relevés de jambes & Mountain Climbers avec animations 3D et voix coach.</div>
          </div>
        </div>
        <button id="btn-start-rest-abs" type="button" class="btn btn-success">
          ▶ Lancer Abdos Express (5 min animé)
        </button>
      </section>

      <section class="card stack-md" style="border-color:rgba(56,189,248,0.4);">
        <div class="row-between">
          <div>
            <span class="eyebrow" style="color:#38bdf8;">Anti-Courbatures & Récupération 🧘</span>
            <h3 class="h3" style="margin-top:4px;">Mobilité Douce · 4 min</h3>
          </div>
          <span class="badge" style="color:#7dd3fc;">Guidé + Voix</span>
        </div>
        <div class="text-xs muted" style="line-height:1.45;">
          Parfait le lendemain d’une grosse séance : relance la circulation sanguine sans forcer sur les fibres pour faire passer les courbatures plus vite.
        </div>
        <button id="btn-start-rest-mobility" type="button" class="btn btn-secondary" style="border-color:rgba(56,189,248,0.45); color:#e0f2fe;">
          🧘 Lancer la mobilité douce anti-courbatures
        </button>
      </section>
    `;
  }

  /* ============================================================
     9. SMART AUTO WARM-UP SCREEN (BEFORE 1ST HEAVY EXERCISE)
     ============================================================ */
  let warmupState = null;

  function openWarmupView(workoutId) {
    const plan = getActiveWeekPlan().find(d => d.id === workoutId);
    if (!plan) return;
    ensureAudio();
    requestWakeLock();

    const firstItem = plan.exercises[0];
    const ex = EXERCISES[firstItem.exerciseId];
    const pref = getExPref(firstItem.exerciseId, firstItem.restSec);
    const workStart = pref.nextSuggestedStart ?? pref.startWeight;
    const rampSets = computeWarmupSets(ex.id, pref.variantId, workStart);
    const planZones = window.FORGE_RECOVERY
      ? window.FORGE_RECOVERY.detectPlanZones(plan, EXERCISES)
      : (plan.id.startsWith('haut') ? ['chest', 'back', 'shoulders'] : ['quads', 'glutes_hams']);
    const hasUpper = planZones.some(z => ['chest', 'back', 'shoulders', 'arms'].includes(z));
    const hasLower = planZones.some(z => ['quads', 'glutes_hams', 'calves'].includes(z));

    const mobilitySteps = (hasUpper && hasLower)
      ? [
          { title: 'Rotations épaules & omoplates (35 s)', note: 'Cercles amples + ouvertures pectoraux pour préparer le haut' },
          { title: 'Hanches + 10 squats lents PDC (35 s)', note: 'Cercles de bassin puis squats contrôlés pour lubrifier les genoux' }
        ]
      : hasUpper
        ? [
            { title: 'Rotations épaules & coudes (35 s)', note: 'Cercles amples vers l’avant puis l’arrière, omoplates mobiles' },
            { title: 'Ouvertures pectoraux & tirages à vide (35 s)', note: 'Réveille les rotateurs et la cage thoracique avant de charger' }
          ]
        : [
            { title: 'Mobilité hanches & chevilles (35 s)', note: 'Cercles de bassin + flexions de chevilles en appui' },
            { title: '10 squats au poids du corps (35 s)', note: 'Descente lente et contrôlée pour lubrifier genoux & hanches' }
          ];

    warmupState = {
      workoutId,
      plan,
      planZones,
      ex,
      pref,
      workStart,
      checks: [false, false, false, false],
      mobilitySteps,
      rampSets
    };

    currentView = 'warmup';
    setNavState('today', false);
    headerTitleEl.textContent = 'Échauffement Express';
    headerSubtitleEl.textContent = `${plan.title} · ~3 min`;
    renderWarmupView();
  }

  function renderWarmupView() {
    if (!warmupState) return renderTodayView();
    const { plan, planZones, ex, pref, workStart, checks, mobilitySteps, rampSets } = warmupState;
    const allChecked = checks.every(Boolean);
    const soreAdvice = window.FORGE_RECOVERY
      ? window.FORGE_RECOVERY.getWorkoutSorenessAdvice(appState, plan, EXERCISES)
      : null;

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        <div class="row-between">
          <button id="btn-warmup-back" type="button" class="btn-ghost muted">← Retour</button>
          <button id="btn-warmup-skip" type="button" class="btn-ghost text-primary">Passer →</button>
        </div>

        <section class="card stack-md">
          <div>
            <span class="badge badge-warning">Anti-courbatures & sécurité · 2–3 min</span>
            <h2 class="h2" style="margin-top:8px;">Échauffement avant ${ex.name}</h2>
            <p class="text-xs muted" style="margin:4px 0 0;">
              Calculé automatiquement pour ta charge de départ (<strong>${workStart} kg</strong> · ${pref.variant.label}).
            </p>
          </div>

          ${soreAdvice ? `
            <div class="soreness-banner ${soreAdvice.level === 'moderate' ? 'is-moderate' : soreAdvice.level === 'mild' ? 'is-mild' : ''} stack-sm" style="gap:4px;">
              <div class="text-xs" style="font-weight:900;">${escapeHtml(soreAdvice.title)}</div>
              <div class="text-xs" style="line-height:1.35; opacity:0.92;">${escapeHtml(soreAdvice.text)}</div>
            </div>
          ` : ''}

          <div class="stack-sm">
            <div class="row-between">
              <span class="eyebrow">1. Mobilité articulaire</span>
              <button id="btn-warmup-guided-mob" type="button" class="chip active" style="padding:4px 9px; font-size:10.5px;">
                ▶ Chrono guidé 2 min
              </button>
            </div>
            ${mobilitySteps.map((m, idx) => `
              <button type="button" data-wchk="${idx}" class="warmup-row ${checks[idx] ? 'checked' : ''}">
                <div class="min-w-0">
                  <div class="text-sm" style="font-weight:800;">${m.title}</div>
                  <div class="text-xs muted">${m.note}</div>
                </div>
                <span class="warmup-check">${checks[idx] ? '✓' : ''}</span>
              </button>
            `).join('')}
          </div>

          <div class="stack-sm">
            <span class="eyebrow">2. Séries de chauffe progressives (${pref.variant.label})</span>
            ${rampSets.map((r, i) => {
              const idx = i + 2;
              const plates = pref.variant.equipmentType === 'barbell' ? computePlatesPerSide(r.weight, pref.variant.barWeight) : null;
              return `
                <button type="button" data-wchk="${idx}" class="warmup-row ${checks[idx] ? 'checked' : ''}">
                  <div class="min-w-0">
                    <div class="text-sm" style="font-weight:800;">${r.label}</div>
                    <div class="text-xs text-primary tabular" style="font-weight:800; margin-top:2px;">
                      ${r.weight} kg × ${r.reps} reps ${plates ? `<span class="muted">(${plates.join('+')} kg/côté)</span>` : ''}
                    </div>
                    <div class="text-xs muted">${r.note}</div>
                  </div>
                  <span class="warmup-check">${checks[idx] ? '✓' : ''}</span>
                </button>
              `;
            }).join('')}
          </div>

          <button id="btn-warmup-go" type="button" class="btn ${allChecked ? 'btn-success' : 'btn-primary'}">
            ${allChecked ? '✓ Échauffé ! Attaquer la Série 1 →' : 'Commencer la Série 1 →'}
          </button>
        </section>
      </div>
    `;

    document.getElementById('btn-warmup-back').addEventListener('click', () => { warmupState = null; renderTodayView(); });
    document.getElementById('btn-warmup-skip').addEventListener('click', () => { const id = warmupState.workoutId; warmupState = null; startWorkoutSession(id); });
    document.getElementById('btn-warmup-go').addEventListener('click', () => { const id = warmupState.workoutId; warmupState = null; startWorkoutSession(id); });

    const guidedMobBtn = document.getElementById('btn-warmup-guided-mob');
    if (guidedMobBtn) {
      guidedMobBtn.addEventListener('click', () => {
        const savedWarmup = warmupState;
        startGuidedRecovery('warmup', planZones, 'today', {
          title: 'Échauffement 2 min',
          subtitle: `${plan.title} · Prévention courbatures`,
          onExit: () => {
            warmupState = savedWarmup;
            currentView = 'warmup';
            setNavState('today', false);
            headerTitleEl.textContent = 'Échauffement Express';
            headerSubtitleEl.textContent = `${plan.title} · ~3 min`;
            renderWarmupView();
          },
          onComplete: () => {
            warmupState = savedWarmup;
            if (warmupState) {
              warmupState.checks[0] = true;
              warmupState.checks[1] = true;
            }
            currentView = 'warmup';
            setNavState('today', false);
            headerTitleEl.textContent = 'Échauffement Express';
            headerSubtitleEl.textContent = `${plan.title} · ~3 min`;
            renderWarmupView();
          }
        });
      });
    }

    document.querySelectorAll('.warmup-row').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.wchk);
        warmupState.checks[idx] = !warmupState.checks[idx];
        if (warmupState.checks[idx]) soundSetDone();
        renderWarmupView();
      });
    });
  }

  /* ============================================================
     10. ACTIVE GUIDED WORKOUT SESSION (+ MACHINE SETUP NOTES!)
     ============================================================ */
  function startWorkoutSession(workoutId, customPlan = null) {
    const plan = customPlan || getActiveWeekPlan().find(d => d.id === workoutId);
    if (!plan) return;
    ensureAudio();
    requestWakeLock();
    preloadCoachClips(['coach_rest_done', 'coach_exo_start', 'coach_exo_mid', 'coach_exo_half', 'coach_exo_last', 'coach_muscu_done', 'coach_done_session', 'coach_done_bonus', 'coach_done_week']);

    activeWorkout = {
      plan,
      startedAt: Date.now(),
      exoIndex: 0,
      showTips: false,
      showConfig: false,
      showAddExo: false,
      coachNotice: null,
      logs: getOrderedDayExercises(plan).map(item => {
        const ex = EXERCISES[item.exerciseId];
        const pref = getExPref(item.exerciseId, item.restSec);
        const painAd = window.FORGE_COACH ? window.FORGE_COACH.getExercisePainAdaptation(appState, item.exerciseId) : null;
        const effVarId = (painAd && painAd.saferVariantId && ex && ex.variants.some(v => v.id === painAd.saferVariantId))
          ? painAd.saferVariantId
          : pref.variantId;
        const effVar = getVariantObj(item.exerciseId, effVarId);
        const rawStart = pref.nextSuggestedStart ?? pref.startWeight;
        const coachMult = (appState.coach && appState.coach.loadMultiplier) || 1.0;
        const painFactor = (painAd && painAd.weightFactor) || 1.0;
        const totalFactor = Math.min(coachMult, painFactor);
        const startW = (totalFactor < 1 && rawStart > 0 && effVar)
          ? Math.max(effVar.stepKg, roundToStep(rawStart * totalFactor, effVar.stepKg))
          : rawStart;
        const effSets = getEffectiveSets(item);
        const effRest = getEffectiveRestSec(plan, item, pref);
        let effMode = item.forcedMode && SCHEME_LABELS[item.forcedMode] ? item.forcedMode : pref.mode;
        if (painAd && painAd.hasPain && effMode === 'drop_set') effMode = 'straight';
        return {
          exerciseId: item.exerciseId,
          variantId: effVarId,
          baseRepsLabel: item.reps,
          baseNumSets: effSets,
          mode: effMode,
          startWeight: startW,
          restSec: effRest,
          sets: buildSmartSets(item.exerciseId, effVarId, startW, effSets, item.reps, effMode)
        };
      })
    };

    persistActiveWorkout();
    startWorkoutElapsedLoop();
    renderWorkoutStep();
  }

  function resumeWorkoutDraft() {
    const draft = appState.activeSessionDraft;
    if (!draft) return;
    const plan = (PROGRAMS[draft.programId]?.days || getActiveWeekPlan()).find(d => d.id === draft.planId) || (appState.customWorkouts || []).find(d => d.id === draft.planId);
    if (!plan || !Array.isArray(draft.logs) || !draft.logs.length) {
      clearActiveWorkoutDraft();
      renderTodayView();
      return;
    }
    ensureAudio();
    requestWakeLock();
    preloadCoachClips(['coach_rest_done', 'coach_exo_start', 'coach_exo_mid', 'coach_exo_half', 'coach_exo_last', 'coach_muscu_done', 'coach_done_session', 'coach_done_bonus', 'coach_done_week']);

    activeWorkout = {
      plan,
      startedAt: draft.startedAt || Date.now(),
      exoIndex: Math.min(draft.exoIndex || 0, draft.logs.length - 1),
      showTips: false,
      showConfig: false,
      showAddExo: false,
      coachNotice: { type: 'success', text: 'Séance reprise exactement où tu t’étais arrêté ✓' },
      logs: draft.logs
    };
    startWorkoutElapsedLoop();
    renderWorkoutStep();
  }

  function startWorkoutElapsedLoop() {
    if (workoutElapsedInterval) clearInterval(workoutElapsedInterval);
    workoutElapsedInterval = setInterval(() => {
      const el = document.getElementById('workout-elapsed');
      if (el && activeWorkout) el.textContent = formatClock(Math.floor((Date.now() - activeWorkout.startedAt) / 1000));
    }, 1000);
  }

  function getActiveSetIndex(log) {
    const idx = log.sets.findIndex(s => !s.done);
    return idx === -1 ? log.sets.length - 1 : idx;
  }

  function recalculateRemainingSets(log) {
    const baseCount = log.baseNumSets || Math.max(2, log.sets.filter(s => !s.isDrop).length || log.sets.length);
    log.baseNumSets = baseCount;
    const fresh = buildSmartSets(log.exerciseId, log.variantId, log.startWeight, baseCount, log.baseRepsLabel, log.mode);
    const doneSets = log.sets.filter(s => s.done);
    const remainingFresh = fresh.slice(doneSets.length);
    log.sets = [...doneSets, ...remainingFresh];
    if (!log.sets.length) log.sets = fresh;
    saveExPref(log.exerciseId, { variantId: log.variantId, mode: log.mode, restSec: log.restSec });
    saveVariantData(log.exerciseId, log.variantId, { startWeight: log.startWeight });
    persistActiveWorkout();
  }

  function addQuickDropSet(log) {
    const variant = getVariantObj(log.exerciseId, log.variantId);
    const step = variant?.stepKg || 2.5;
    const lastSet = log.sets[log.sets.length - 1];
    const refW = Number(lastSet?.weight || log.startWeight || 0);
    const rawDrop = refW > 0 ? Math.max(step, roundToStep(refW * 0.75, step)) : 0;
    const dropW = rawDrop >= refW && refW > step ? +(refW - step).toFixed(1) : +rawDrop.toFixed(1);
    const existingDrops = log.sets.filter(s => s.isDrop).length;
    log.sets.push({
      weight: dropW,
      reps: Math.min(20, (lastSet?.reps || 10) + 2),
      targetReps: Math.min(20, (lastSet?.reps || 10) + 2),
      role: existingDrops === 0 ? '🔥 Drop −25 % (0 s)' : `🔥 Drop #${existingDrops + 1} (échec)`,
      done: false,
      rpe: 'ok',
      isDrop: true,
      dropPct: 25
    });
    persistActiveWorkout();
  }

  function switchWorkoutVariant(log, newVariantId) {
    if (log.variantId === newVariantId) return;
    log.variantId = newVariantId;
    saveExPref(log.exerciseId, { variantId: newVariantId });
    const pref = getExPref(log.exerciseId, log.restSec);
    log.startWeight = pref.nextSuggestedStart ?? pref.startWeight;
    recalculateRemainingSets(log);
    activeWorkout.coachNotice = {
      type: 'primary',
      text: `Variante activée : ${pref.variant.label} (${pref.variant.unitLabel}) — séries recalculées depuis ${log.startWeight} kg.`
    };
    renderWorkoutStep();
  }

  function findSameMuscleAlternatives(exId) {
    const groups = [
      ['bench_press', 'incline_db_press', 'dumbbell_fly'],
      ['barbell_row', 'lat_pulldown', 'weighted_pullup'],
      ['overhead_press', 'incline_db_press', 'dumbbell_fly'],
      ['biceps_curl', 'lat_pulldown', 'weighted_pullup'],
      ['triceps_pushdown', 'bench_press', 'overhead_press'],
      ['squat', 'leg_press', 'lunges', 'leg_extension'],
      ['romanian_deadlift', 'leg_curl', 'lunges', 'leg_press'],
      ['calf_raise', 'leg_press']
    ];
    const match = groups.find(g => g.includes(exId)) || [];
    return match
      .filter(id => id !== exId && EXERCISES[id])
      .map(id => EXERCISES[id]);
  }

  function swapWorkoutExercise(logIdx, newExId) {
    if (!activeWorkout || !EXERCISES[newExId]) return;
    const oldLog = activeWorkout.logs[logIdx];
    if (!oldLog || oldLog.exerciseId === newExId) return;
    const newEx = EXERCISES[newExId];
    const pref = getExPref(newExId, oldLog.restSec);
    const painAd = window.FORGE_COACH ? window.FORGE_COACH.getExercisePainAdaptation(appState, newExId) : null;
    const effVarId = (painAd && painAd.saferVariantId && newEx.variants.some(v => v.id === painAd.saferVariantId))
      ? painAd.saferVariantId
      : pref.variantId;
    const effVar = getVariantObj(newExId, effVarId);
    const rawStart = pref.nextSuggestedStart ?? pref.startWeight;
    const startW = (painAd && painAd.weightFactor < 1 && rawStart > 0)
      ? Math.max(effVar.stepKg, roundToStep(rawStart * painAd.weightFactor, effVar.stepKg))
      : rawStart;
    const baseSets = oldLog.baseNumSets || oldLog.sets.length || 3;
    const mode = (painAd && painAd.hasPain && pref.mode === 'drop_set') ? 'straight' : pref.mode;

    activeWorkout.logs[logIdx] = {
      exerciseId: newExId,
      variantId: effVarId,
      baseRepsLabel: oldLog.baseRepsLabel || '10–12',
      baseNumSets: baseSets,
      mode,
      startWeight: startW,
      restSec: oldLog.restSec,
      sets: buildSmartSets(newExId, effVarId, startW, baseSets, oldLog.baseRepsLabel || '10–12', mode)
    };
    activeWorkout.showVarQuick = false;
    activeWorkout.coachNotice = {
      type: 'success',
      text: `🔄 Remplacé par ${newEx.name} (${effVar.label}) — même muscle ciblé !`
    };
    soundSetDone();
    persistActiveWorkout();
    renderWorkoutStep();
  }

  function renderWorkoutStep() {
    clearPlayers();
    if (!activeWorkout) return renderTodayView();

    currentView = 'workout';
    setNavState('today', false);

    const { plan, exoIndex, logs } = activeWorkout;
    const curLog = logs[exoIndex];
    const ex = EXERCISES[curLog.exerciseId];
    const variant = getVariantObj(curLog.exerciseId, curLog.variantId);
    const curPref = getExPref(curLog.exerciseId, curLog.restSec);
    const activeSetIdx = getActiveSetIndex(curLog);
    const curSet = curLog.sets[activeSetIdx];
    const allSetsDoneInExo = curLog.sets.every(s => s.done);
    const hasAnyDoneInExo = curLog.sets.some(s => s.done);

    const totalSetsAll = logs.reduce((s, l) => s + l.sets.length, 0);
    const completedSetsAll = logs.reduce((s, l) => s + l.sets.filter(x => x.done).length, 0);
    const progressPct = totalSetsAll > 0 ? Math.round((completedSetsAll / totalSetsAll) * 100) : 0;
    const elapsedSec = Math.floor((Date.now() - activeWorkout.startedAt) / 1000);
    const est1RM = estimate1RM(curSet.weight, curSet.reps);
    const plates = variant.equipmentType === 'barbell' ? computePlatesPerSide(curSet.weight, variant.barWeight) : null;

    headerTitleEl.textContent = plan.title;
    headerSubtitleEl.textContent = `Exo ${exoIndex + 1}/${logs.length} · ${completedSetsAll}/${totalSetsAll} séries`;

    const remainingUndoneAfterThis = logs.reduce((acc, l, li) => {
      return acc + l.sets.filter((s, si) => !s.done && !(li === exoIndex && si === activeSetIdx)).length;
    }, 0);

    const nextSetSameExo = !allSetsDoneInExo && activeSetIdx < curLog.sets.length - 1 ? curLog.sets[activeSetIdx + 1] : null;
    const nextIsDrop = Boolean(nextSetSameExo && nextSetSameExo.isDrop);
    const curIsDrop = Boolean(curSet && curSet.isDrop);

    let ctaText = `✓ Valider S${activeSetIdx + 1} · Repos ${formatShortRest(curLog.restSec)}`;
    if (remainingUndoneAfterThis === 0 && !allSetsDoneInExo) {
      ctaText = '🏁 Valider dernière série';
    } else if (allSetsDoneInExo) {
      ctaText = 'Exercice suivant →';
    } else if (nextIsDrop) {
      ctaText = `🔥 Enchaîner Drop (${nextSetSameExo.weight} kg · 0 s)`;
    }

    const schemeObj = SCHEME_LABELS[curLog.mode] || SCHEME_LABELS.pyramid_up;
    const availableBonusExos = Object.values(EXERCISES).filter(e => !logs.some(l => l.exerciseId === e.id));
    const hrLive = window.FORGE_EXTRAS && window.FORGE_EXTRAS.getHrState ? window.FORGE_EXTRAS.getHrState() : null;
    const hrActive = Boolean(hrLive && hrLive.connected && hrLive.bpm);

    mainEl.innerHTML = `
      <div class="view-enter wk-cockpit">
        <!-- 1. COMPACT TELEMETRY HUD -->
        <section class="wk-hud-shell">
          <div class="wk-hud-top">
            <button id="btn-quit-workout" type="button" class="btn-ghost muted" style="width:auto; flex-shrink:0; padding:4px 9px; font-size:11px;">✕ Quitter</button>
            <div style="display:flex; align-items:center; gap:5px; min-width:0;">
              <span class="badge" style="font-size:10px; padding:2px 7px; border-color:${curLog.mode === 'drop_set' ? 'rgba(251,191,36,0.5)' : 'var(--border-strong)'}; color:${curLog.mode === 'drop_set' ? '#fde047' : 'var(--fg)'};">
                ${schemeObj.short}
              </span>
              <button id="btn-toggle-cfg" type="button" class="btn-ghost ${activeWorkout.showConfig ? 'badge-primary' : ''}" style="width:auto; flex-shrink:0; padding:4px 9px; font-size:11px;">
                ${activeWorkout.showConfig ? '✕ Fermer' : '⚙️ Réglages'}
              </button>
            </div>
          </div>

          <div class="wk-hud-stats">
            <div class="wk-hud-cell">
              <div class="wk-hud-cell-lbl">Temps</div>
              <div id="workout-elapsed" class="wk-hud-cell-val tabular">${formatClock(elapsedSec)}</div>
            </div>
            <div class="wk-hud-cell">
              <div class="wk-hud-cell-lbl">Séries</div>
              <div class="wk-hud-cell-val tabular">${completedSetsAll}<span style="font-size:13px; color:var(--muted);">/${totalSetsAll}</span></div>
            </div>
            ${hrActive ? `
              <div class="wk-hud-cell is-accent">
                <div class="wk-hud-cell-lbl">❤️ Garmin</div>
                <div class="wk-hud-cell-val tabular" style="color:#fda4af;">${hrLive.bpm} <span style="font-size:11px;">BPM</span></div>
              </div>
            ` : `
              <button id="btn-hud-rest-open" type="button" class="wk-hud-cell is-accent" style="cursor:pointer;">
                <div class="wk-hud-cell-lbl">⏱️ Repos</div>
                <div class="wk-hud-cell-val tabular" style="color:#ff8a65;">${formatShortRest(curLog.restSec)}</div>
              </button>
            `}
          </div>

          <!-- Segmented Exercise Progress Bar (clickable) -->
          <div class="wk-exo-segments" title="Touchez un segment pour changer d’exercice">
            ${logs.map((l, idx) => {
              const done = l.sets.every(s => s.done);
              return `<button type="button" data-jump="${idx}" class="jump-exo-btn wk-exo-seg ${idx === exoIndex ? 'active' : done ? 'done' : ''}" aria-label="Exercice ${idx + 1}: ${EXERCISES[l.exerciseId].name}"></button>`;
            }).join('')}
          </div>
        </section>

        <!-- PRO SETTINGS DRAWER (opened on tap ⚙️ Réglages) -->
        ${activeWorkout.showConfig ? `
          <section class="card card-compact stack-sm" style="border-color:rgba(255,107,43,0.45);">
            <div class="row-between">
              <span class="eyebrow text-primary">⚙️ Réglages Pro · ${ex.name}</span>
              ${logs.length > 1 ? `<button id="btn-skip-exo" type="button" class="btn-ghost muted" style="width:auto; flex-shrink:0; padding:3px 8px; font-size:10.5px;">Passer cet exo</button>` : ''}
            </div>

            <div class="chip-row no-scrollbar">
              ${logs.map((l, idx) => {
                const done = l.sets.every(s => s.done);
                return `
                  <button type="button" data-jump="${idx}" class="jump-exo-btn chip ${idx === exoIndex ? 'active' : done ? 'done' : ''}" style="font-size:11px;">
                    ${done ? '✓ ' : ''}${idx + 1}. ${EXERCISES[l.exerciseId].name}
                  </button>
                `;
              }).join('')}
              ${availableBonusExos.length > 0 ? `
                <button id="btn-toggle-add-exo" type="button" class="chip" style="border-style:dashed; color:var(--primary); font-size:11px;">+ Exo bonus</button>
              ` : ''}
            </div>

            ${logs.filter(l => !l.sets.every(s => s.done)).length > 1 ? `
              <button id="btn-group-remaining-station" type="button" class="btn-ghost" style="padding:7px 10px; font-size:11.5px; color:#7dd3fc; border-color:rgba(56,189,248,0.35);">
                🏋️ Regrouper les exos restants par poste (0 aller-retour)
              </button>
            ` : ''}

            ${activeWorkout.showAddExo && availableBonusExos.length > 0 ? `
              <div class="subpanel stack-sm" style="padding:8px;">
                <div class="row-between">
                  <span class="text-xs" style="font-weight:800;">Ajouter un exercice bonus</span>
                  <button id="btn-close-add-exo" type="button" class="text-xs muted">✕</button>
                </div>
                <div class="chip-row no-scrollbar" style="flex-wrap:wrap;">
                  ${availableBonusExos.map(e => `
                    <button type="button" data-add-bonus-ex="${e.id}" class="chip" style="font-size:11px;">+ ${e.name}</button>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <div class="text-xs muted" style="font-weight:700;">Schéma de charge automatique</div>
            <div style="display:flex; flex-wrap:wrap; gap:5px;">
              ${Object.entries(SCHEME_LABELS).map(([k, info]) => `
                <button type="button" data-mode="${k}" class="mode-pick-btn chip ${curLog.mode === k ? 'active' : ''}" style="padding:6px 9px; font-size:11px;">
                  ${info.short}
                </button>
              `).join('')}
            </div>
            <div class="text-xs muted" style="font-size:11px;">${schemeObj.desc}</div>

            <div class="grid-2" style="gap:6px;">
              <div class="subpanel" style="padding:7px 8px;">
                <div class="text-xs muted" style="margin-bottom:4px; font-size:10.5px;">Départ (${variant.unitLabel})</div>
                <div class="stepper">
                  <button id="btn-startw-minus" type="button" class="stepper-btn">−</button>
                  <span class="stepper-val tabular">${curLog.startWeight} kg</span>
                  <button id="btn-startw-plus" type="button" class="stepper-btn">+</button>
                </div>
              </div>
              <div class="subpanel" style="padding:7px 8px;">
                <div class="text-xs muted" style="margin-bottom:4px; font-size:10.5px;">Repos</div>
                <div class="stepper">
                  <button id="btn-restcfg-minus" type="button" class="stepper-btn">−</button>
                  <span class="stepper-val tabular">${formatShortRest(curLog.restSec)}</span>
                  <button id="btn-restcfg-plus" type="button" class="stepper-btn">+</button>
                </div>
              </div>
            </div>

            <div class="chip-row no-scrollbar">
              ${REST_PRESETS.map(sec => `
                <button type="button" data-rest-preset="${sec}" class="rest-preset-btn chip tabular ${curLog.restSec === sec ? 'active' : ''}" style="font-size:10.5px; padding:4px 8px;">
                  ${formatShortRest(sec)}
                </button>
              `).join('')}
            </div>

            <div class="machine-note-wrap">
              <span aria-hidden="true">⚙️</span>
              <input id="input-machine-note" type="text" class="machine-note-input" value="${escapeHtml(curPref.machineNote)}" placeholder="Note réglage machine (ex. Siège cran 4…)" />
            </div>

            <div class="subpanel stack-sm" style="padding:8px;">
              <div class="text-xs" style="font-weight:800;">Repères techniques · ${variant.label}</div>
              ${variant.tips.map(t => `<div class="text-xs muted" style="display:flex; gap:6px;"><span class="text-primary">•</span><span>${t}</span></div>`).join('')}
            </div>
          </section>
        ` : ''}

        <!-- 2. CENTER 3D ANATOMICAL STAGE -->
        <section class="wk-stage-card">
          <div class="row-between" style="gap:6px;">
            <div class="min-w-0">
              <div class="text-xs" style="font-weight:800; color:var(--ember); letter-spacing:0.04em; text-transform:uppercase;">
                Exercice ${exoIndex + 1} / ${logs.length} · ${variant.label}${est1RM > 0 ? ` · 1RM ${est1RM} kg` : ''}
              </div>
              <h2 class="wk-exo-heading truncate">${ex.name}</h2>
            </div>
            <button id="btn-toggle-tips" type="button" class="btn-ghost" style="width:auto; flex-shrink:0; padding:4px 8px; font-size:11px;" title="Consignes techniques">
              ${activeWorkout.showTips ? '✕' : '💡'}
            </button>
          </div>

          <div id="live-demo-slot"></div>

          ${(() => {
            const curPainAd = window.FORGE_COACH ? window.FORGE_COACH.getExercisePainAdaptation(appState, curLog.exerciseId) : null;
            if (!curPainAd || !curPainAd.hasPain) return '';
            return `
              <div class="text-xs" style="padding:6px 9px; border-radius:10px; background:rgba(245,158,11,0.12); border:1px solid rgba(251,191,36,0.42); color:#fde68a; line-height:1.35;">
                <strong>🩹 ${curPainAd.meta.short} :</strong> ${escapeHtml(curPainAd.primaryTip)}
              </div>
            `;
          })()}

          ${activeWorkout.showTips ? `
            <div class="subpanel stack-sm" style="padding:8px;">
              ${variant.tips.map(t => `<div class="text-xs muted" style="display:flex; gap:6px;"><span class="text-primary">•</span><span>${t}</span></div>`).join('')}
            </div>
          ` : ''}

          ${activeWorkout.coachNotice ? `
            <div class="coach-banner ${
              activeWorkout.coachNotice.type === 'success' ? 'badge-success'
              : activeWorkout.coachNotice.type === 'warning' ? 'badge-warning'
              : 'badge-primary'
            }" style="font-size:11.5px; padding:7px 10px;">${activeWorkout.coachNotice.text}</div>
          ` : (curPref.lastSetsSummary ? `
            <div class="last-session-pill" style="padding:5px 9px;">
              <div class="min-w-0 truncate" style="font-size:11px;">
                <span style="color:#7dd3fc; font-weight:800;">🕒 Dernière fois :</span>
                <span class="tabular" style="font-weight:700; color:var(--fg);"> ${escapeHtml(curPref.lastSetsSummary)}</span>
              </div>
            </div>
          ` : `
            <div class="text-xs muted truncate" style="text-align:center; font-size:11px;">
              ${escapeHtml(variant.tips[0] || variant.machine)}
            </div>
          `)}
        </section>

        <!-- 3. COMPACT HORIZONTAL SET PILLS -->
        <div class="wk-set-strip no-scrollbar">
          ${curLog.sets.map((s, idx) => {
            const isNow = !allSetsDoneInExo && idx === activeSetIdx;
            const tag = s.done ? '✓' : s.isDrop ? '🔥' : `S${idx + 1}`;
            return `
              <div class="wk-set-pill tabular ${s.done ? 'done' : isNow ? 'active' : ''} ${s.isDrop ? 'is-drop' : ''}">
                <div style="font-weight:900;">${tag} ${s.weight}kg</div>
                <div style="font-size:9.5px; opacity:0.8;">×${s.reps}</div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- 4. BOTTOM THUMB CONTROL DOCK (ZERO SCROLL) -->
        <section class="wk-thumb-dock ${curIsDrop ? 'is-drop-active' : ''}">
          ${activeWorkout.showVarQuick ? (() => {
            const sameMuscleAlts = findSameMuscleAlternatives(curLog.exerciseId);
            const otherFreeExos = logs
              .map((l, idx) => ({ l, idx }))
              .filter(item => item.idx !== exoIndex && !item.l.sets.every(s => s.done));
            return `
              <div class="stack-sm" style="gap:7px; padding-bottom:8px; border-bottom:1px solid var(--border);">
                <div class="row-between text-xs">
                  <span style="font-weight:900; color:#7dd3fc;">🔄 Machine prise ? Change en 1 clic</span>
                  <button id="btn-close-var-quick" type="button" class="text-xs muted" style="font-weight:800;">✕</button>
                </div>

                <div class="stack-sm" style="gap:4px;">
                  <div class="text-xs muted" style="font-size:10.5px; font-weight:700;">1. Autre variante de ${ex.name} :</div>
                  <div class="chip-row no-scrollbar">
                    ${ex.variants.map(v => `
                      <button type="button" data-var-switch="${v.id}" class="var-switch-btn chip ${v.id === curLog.variantId ? 'active' : ''}" style="font-size:11px;">
                        ${v.label}
                      </button>
                    `).join('')}
                  </div>
                </div>

                ${sameMuscleAlts.length > 0 ? `
                  <div class="stack-sm" style="gap:4px;">
                    <div class="text-xs muted" style="font-size:10.5px; font-weight:700;">2. Remplacer par un autre exo (même muscle) :</div>
                    <div class="chip-row no-scrollbar">
                      ${sameMuscleAlts.map(alt => `
                        <button type="button" data-swap-ex="${alt.id}" class="swap-muscle-ex-btn chip" style="font-size:11px; border-color:rgba(255,107,43,0.4); color:#ffab91;">
                          🔄 ${alt.name}
                        </button>
                      `).join('')}
                    </div>
                  </div>
                ` : ''}

                ${otherFreeExos.length > 0 ? `
                  <div class="stack-sm" style="gap:4px;">
                    <div class="text-xs muted" style="font-size:10.5px; font-weight:700;">3. Faire un autre exo libre de ta séance d’abord :</div>
                    <div class="chip-row no-scrollbar">
                      ${otherFreeExos.map(({ l, idx }) => {
                        const st = getExerciseStationInfo(l.exerciseId, getVariantObj(l.exerciseId, l.variantId));
                        return `
                          <button type="button" data-jump="${idx}" class="jump-exo-btn chip" style="font-size:11px; border-color:rgba(56,189,248,0.38); color:#7dd3fc;">
                            ${st.icon} ${idx + 1}. ${EXERCISES[l.exerciseId].name}
                          </button>
                        `;
                      }).join('')}
                    </div>
                  </div>
                ` : ''}
              </div>
            `;
          })() : ''}

          ${!allSetsDoneInExo ? `
            <div class="row-between text-xs" style="gap:6px;">
              <span style="font-weight:900; color:${curIsDrop ? '#fde047' : '#fff'};">
                ${curIsDrop ? curSet.role : `Série ${activeSetIdx + 1} / ${curLog.sets.length} · ${curSet.role}`}
              </span>
              <div style="display:flex; align-items:center; gap:8px;">
                ${plates ? `<span class="muted tabular" style="font-size:10.5px;">Disques : <strong style="color:var(--fg);">${plates.join('+')}</strong></span>` : ''}
                ${hasAnyDoneInExo ? `<button id="btn-undo-last-set" type="button" class="text-xs muted" style="font-weight:800;">↩ Annuler</button>` : ''}
              </div>
            </div>

            <div class="grid-2" style="gap:8px;">
              <div>
                <div class="text-xs muted" style="margin-bottom:3px; font-size:10.5px;">Poids · ${variant.unitLabel} ✏️</div>
                <div class="stepper">
                  <button id="btn-set-w-minus" type="button" class="stepper-btn">−</button>
                  <input id="active-w-val" type="text" inputmode="decimal" autocomplete="off" class="stepper-input tabular" value="${curSet.weight}" aria-label="Poids exact (kg)" title="Touche pour saisir un poids exact (ex: 51,3)" />
                  <button id="btn-set-w-plus" type="button" class="stepper-btn">+</button>
                </div>
              </div>
              <div>
                <div class="text-xs muted" style="margin-bottom:3px; font-size:10.5px;">Répétitions ✏️</div>
                <div class="stepper">
                  <button id="btn-set-r-minus" type="button" class="stepper-btn">−</button>
                  <input id="active-r-val" type="text" inputmode="numeric" autocomplete="off" class="stepper-input tabular" value="${curSet.reps}" aria-label="Nombre de répétitions" title="Touche pour saisir les répétitions" />
                  <button id="btn-set-r-plus" type="button" class="stepper-btn">+</button>
                </div>
              </div>
            </div>

            <div class="stack-sm" style="gap:4px;">
              <div class="grid-3" style="gap:5px;">
                ${[
                  { id: 'easy', label: '😌 Facile (+kg)', cls: 'is-active-easy' },
                  { id: 'ok', label: '👌 Parfait', cls: 'is-active-ok' },
                  { id: 'hard', label: '🥵 Très dur', cls: 'is-active-hard' }
                ].map(opt => `
                  <button type="button" data-rpe="${opt.id}" class="rpe-btn btn-ghost ${curSet.rpe === opt.id ? opt.cls : ''}" style="padding:7px 4px; font-size:11px; text-align:center;">
                    ${opt.label}
                  </button>
                `).join('')}
              </div>
              <div id="rpe-live-hint" class="text-xs tabular" style="font-size:10.5px; text-align:center; color:${
                curSet.rpe === 'easy' ? '#4ade80' : curSet.rpe === 'hard' ? '#fbbf24' : 'var(--muted)'
              };">
                ${(() => {
                  const hasNext = activeSetIdx < curLog.sets.length - 1;
                  const nextS = hasNext ? curLog.sets[activeSetIdx + 1] : null;
                  if (curSet.rpe === 'easy') {
                    return hasNext && !nextS.isDrop
                      ? `✓ Facile → S${activeSetIdx + 2} montera auto à ${+(nextS.weight + variant.stepKg).toFixed(1)} kg (+${variant.stepKg} kg)`
                      : `✓ Facile → le Coach augmentera ta charge la prochaine fois (+${variant.stepKg} kg)`;
                  }
                  if (curSet.rpe === 'hard') {
                    return hasNext
                      ? `⚠️ Très dur → prochaine charge plafonnée à ${Math.min(nextS.weight, curSet.weight)} kg (exécution propre)`
                      : `⚠️ Très dur → charge maintenue la prochaine séance pour consolider`;
                  }
                  return `👌 Parfait → suite maintenue comme prévu`;
                })()}
              </div>
            </div>
          ` : `
            <div class="text-xs text-success" style="font-weight:800; text-align:center;">✓ Toutes les séries de ${ex.name} sont validées !</div>
          `}

          <div class="wk-cta-row">
            <button id="btn-complete-set" type="button" class="btn btn-primary wk-cta-main" style="${nextIsDrop ? 'background:linear-gradient(135deg, #f59e0b 0%, #ef4444 100%);' : ''}">
              ${ctaText}
            </button>
            <button id="btn-quick-var" type="button" class="wk-cta-side ${activeWorkout.showVarQuick ? 'badge-primary' : ''}" title="Machine prise ? Changer de variante, d’exo ou de poste">🔄 Changer</button>
            ${!allSetsDoneInExo ? `<button id="btn-add-quick-drop" type="button" class="wk-cta-side" style="border-color:rgba(251,191,36,0.45); color:#fde047;" title="Ajouter un palier Drop Set (−25 %, 0 s repos)">🔥 +Drop</button>` : ''}
          </div>
        </section>
      </div>
    `;

    mountStudioDemo(document.getElementById('live-demo-slot'), {
      img: variant.img,
      machine: variant.machine,
      primaryMuscles: ex.primaryMuscles,
      secondaryMuscles: ex.secondaryMuscles,
      phases: ex.phases,
      tempo: ex.tempo,
      alt: `${ex.name} (${variant.label})`
    });

    const machineNoteInput = document.getElementById('input-machine-note');
    if (machineNoteInput) {
      machineNoteInput.addEventListener('input', (e) => {
        saveVariantData(curLog.exerciseId, curLog.variantId, { machineNote: e.target.value });
      });
    }

    const groupRemBtn = document.getElementById('btn-group-remaining-station');
    if (groupRemBtn) {
      groupRemBtn.addEventListener('click', () => {
        if (groupRemainingWorkoutLogsByStation()) {
          soundSetDone();
          activeWorkout.showConfig = false;
          activeWorkout.coachNotice = { type: 'success', text: '🏋️ Exos restants regroupés par poste — fini les allers-retours !' };
          renderWorkoutStep();
        }
      });
    }

    const addExoToggle = document.getElementById('btn-toggle-add-exo');
    if (addExoToggle) addExoToggle.addEventListener('click', () => { activeWorkout.showAddExo = !activeWorkout.showAddExo; renderWorkoutStep(); });
    const closeAddExo = document.getElementById('btn-close-add-exo');
    if (closeAddExo) closeAddExo.addEventListener('click', () => { activeWorkout.showAddExo = false; renderWorkoutStep(); });
    document.querySelectorAll('[data-add-bonus-ex]').forEach(btn => {
      btn.addEventListener('click', () => {
        const bonusExId = btn.dataset.addBonusEx;
        const bEx = EXERCISES[bonusExId];
        if (!bEx) return;
        const bPref = getExPref(bonusExId, 60);
        const bStart = bPref.nextSuggestedStart ?? bPref.startWeight;
        activeWorkout.logs.push({
          exerciseId: bonusExId,
          variantId: bPref.variantId,
          baseRepsLabel: '10–12',
          baseNumSets: 3,
          mode: bPref.mode,
          startWeight: bStart,
          restSec: getEffectiveRestSec(activeWorkout.plan, { restSec: 60 }, bPref),
          sets: buildSmartSets(bonusExId, bPref.variantId, bStart, 3, '10–12', bPref.mode)
        });
        activeWorkout.showAddExo = false;
        activeWorkout.showConfig = false;
        activeWorkout.exoIndex = activeWorkout.logs.length - 1;
        activeWorkout.coachNotice = { type: 'success', text: `Exercice bonus ajouté : ${bEx.name} 💪` };
        persistActiveWorkout();
        renderWorkoutStep();
      });
    });

    const skipExoBtn = document.getElementById('btn-skip-exo');
    if (skipExoBtn) {
      skipExoBtn.addEventListener('click', () => {
        if (activeWorkout.logs.length <= 1) return;
        const skippedName = EXERCISES[curLog.exerciseId].name;
        activeWorkout.logs.splice(exoIndex, 1);
        activeWorkout.exoIndex = Math.min(exoIndex, activeWorkout.logs.length - 1);
        activeWorkout.showConfig = false;
        activeWorkout.coachNotice = { type: 'warning', text: `${skippedName} retiré de la séance du jour.` };
        persistActiveWorkout();
        if (activeWorkout.logs.every(l => l.sets.every(s => s.done))) {
          openCardioFinisherGate();
        } else {
          renderWorkoutStep();
        }
      });
    }

    const undoSetBtn = document.getElementById('btn-undo-last-set');
    if (undoSetBtn) {
      undoSetBtn.addEventListener('click', () => {
        for (let i = curLog.sets.length - 1; i >= 0; i--) {
          if (curLog.sets[i].done) {
            curLog.sets[i].done = false;
            activeWorkout.coachNotice = { type: 'warning', text: `↩ Série ${i + 1} annulée.` };
            persistActiveWorkout();
            renderWorkoutStep();
            return;
          }
        }
      });
    }

    const tipsBtn = document.getElementById('btn-toggle-tips');
    if (tipsBtn) tipsBtn.addEventListener('click', () => { activeWorkout.showTips = !activeWorkout.showTips; renderWorkoutStep(); });

    const cfgBtn = document.getElementById('btn-toggle-cfg');
    if (cfgBtn) cfgBtn.addEventListener('click', () => { activeWorkout.showConfig = !activeWorkout.showConfig; renderWorkoutStep(); });

    const hudRestBtn = document.getElementById('btn-hud-rest-open');
    if (hudRestBtn) hudRestBtn.addEventListener('click', () => { activeWorkout.showConfig = !activeWorkout.showConfig; renderWorkoutStep(); });

    const quickVarBtn = document.getElementById('btn-quick-var');
    if (quickVarBtn) quickVarBtn.addEventListener('click', () => { activeWorkout.showVarQuick = !activeWorkout.showVarQuick; renderWorkoutStep(); });
    const closeVarQuick = document.getElementById('btn-close-var-quick');
    if (closeVarQuick) closeVarQuick.addEventListener('click', () => { activeWorkout.showVarQuick = false; renderWorkoutStep(); });

    const addDropBtn = document.getElementById('btn-add-quick-drop');
    if (addDropBtn) {
      addDropBtn.addEventListener('click', () => {
        addQuickDropSet(curLog);
        soundSetDone();
        activeWorkout.coachNotice = { type: 'warning', text: `🔥 Drop Set (−25 %, 0 s repos) ajouté en fin d’exercice !` };
        renderWorkoutStep();
      });
    }

    document.querySelectorAll('.var-switch-btn').forEach(btn => btn.addEventListener('click', () => {
      activeWorkout.showVarQuick = false;
      switchWorkoutVariant(curLog, btn.dataset.varSwitch);
    }));
    document.querySelectorAll('.swap-muscle-ex-btn').forEach(btn => btn.addEventListener('click', () => {
      swapWorkoutExercise(exoIndex, btn.dataset.swapEx);
    }));

    const startWMinus = document.getElementById('btn-startw-minus');
    if (startWMinus) {
      startWMinus.addEventListener('click', () => {
        curLog.startWeight = Math.max(0, +(curLog.startWeight - variant.stepKg).toFixed(1));
        activeWorkout.coachNotice = { type: 'primary', text: `Séries recalculées depuis ${curLog.startWeight} kg (${SCHEME_LABELS[curLog.mode].short}).` };
        recalculateRemainingSets(curLog);
        renderWorkoutStep();
      });
    }
    const startWPlus = document.getElementById('btn-startw-plus');
    if (startWPlus) {
      startWPlus.addEventListener('click', () => {
        curLog.startWeight = +(curLog.startWeight + variant.stepKg).toFixed(1);
        activeWorkout.coachNotice = { type: 'primary', text: `Séries recalculées depuis ${curLog.startWeight} kg (${SCHEME_LABELS[curLog.mode].short}).` };
        recalculateRemainingSets(curLog);
        renderWorkoutStep();
      });
    }
    const restMinus = document.getElementById('btn-restcfg-minus');
    if (restMinus) {
      restMinus.addEventListener('click', () => {
        curLog.restSec = Math.max(30, curLog.restSec - 15);
        saveExPref(curLog.exerciseId, { restSec: curLog.restSec });
        persistActiveWorkout();
        renderWorkoutStep();
      });
    }
    const restPlus = document.getElementById('btn-restcfg-plus');
    if (restPlus) {
      restPlus.addEventListener('click', () => {
        curLog.restSec = Math.min(300, curLog.restSec + 15);
        saveExPref(curLog.exerciseId, { restSec: curLog.restSec });
        persistActiveWorkout();
        renderWorkoutStep();
      });
    }

    document.querySelectorAll('.mode-pick-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        curLog.mode = btn.dataset.mode;
        activeWorkout.coachNotice = { type: 'primary', text: `Mode ${SCHEME_LABELS[curLog.mode].short} activé — charges recalculées.` };
        recalculateRemainingSets(curLog);
        renderWorkoutStep();
      });
    });
    document.querySelectorAll('.rest-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        curLog.restSec = Number(btn.dataset.restPreset);
        saveExPref(curLog.exerciseId, { restSec: curLog.restSec });
        persistActiveWorkout();
        renderWorkoutStep();
      });
    });

    if (!allSetsDoneInExo) {
      const wInput = document.getElementById('active-w-val');
      const rInput = document.getElementById('active-r-val');

      const commitWeightValue = (rawStr, shouldRerenderS1 = true) => {
        const cleaned = String(rawStr || '').replace(',', '.').replace(/[^0-9.]/g, '');
        const parsed = parseFloat(cleaned);
        if (!Number.isFinite(parsed)) {
          if (wInput) wInput.value = curSet.weight;
          return;
        }
        const nextW = Math.max(0, Math.min(600, +(parsed).toFixed(1)));
        curSet.weight = nextW;
        if (wInput) wInput.value = nextW;
        if (activeSetIdx === 0 && shouldRerenderS1) {
          curLog.startWeight = nextW;
          recalculateRemainingSets(curLog);
          persistActiveWorkout();
          renderWorkoutStep();
        } else {
          if (activeSetIdx === 0) curLog.startWeight = nextW;
          persistActiveWorkout();
        }
      };

      const commitRepsValue = (rawStr) => {
        const cleaned = String(rawStr || '').replace(/[^0-9]/g, '');
        const parsed = parseInt(cleaned, 10);
        if (!Number.isFinite(parsed) || parsed < 1) {
          if (rInput) rInput.value = curSet.reps;
          return;
        }
        const nextR = Math.max(1, Math.min(60, parsed));
        curSet.reps = nextR;
        if (rInput) rInput.value = nextR;
        persistActiveWorkout();
      };

      if (wInput) {
        wInput.addEventListener('focus', () => { try { wInput.select(); } catch (e) {} });
        wInput.addEventListener('input', () => {
          const parsed = parseFloat(String(wInput.value).replace(',', '.'));
          if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 600) {
            curSet.weight = +(parsed).toFixed(1);
            if (activeSetIdx === 0) curLog.startWeight = curSet.weight;
            persistActiveWorkout();
          }
        });
        wInput.addEventListener('change', () => commitWeightValue(wInput.value, true));
        wInput.addEventListener('blur', () => commitWeightValue(wInput.value, false));
        wInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); wInput.blur(); commitWeightValue(wInput.value, true); }
        });
      }

      if (rInput) {
        rInput.addEventListener('focus', () => { try { rInput.select(); } catch (e) {} });
        rInput.addEventListener('input', () => {
          const parsed = parseInt(String(rInput.value).replace(/[^0-9]/g, ''), 10);
          if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 60) {
            curSet.reps = parsed;
            persistActiveWorkout();
          }
        });
        rInput.addEventListener('change', () => commitRepsValue(rInput.value));
        rInput.addEventListener('blur', () => commitRepsValue(rInput.value));
        rInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); rInput.blur(); commitRepsValue(rInput.value); }
        });
      }

      document.getElementById('btn-set-w-minus').addEventListener('click', () => {
        curSet.weight = Math.max(0, +(curSet.weight - variant.stepKg).toFixed(1));
        if (activeSetIdx === 0) { curLog.startWeight = curSet.weight; recalculateRemainingSets(curLog); persistActiveWorkout(); renderWorkoutStep(); }
        else { if (wInput) wInput.value = curSet.weight; persistActiveWorkout(); }
      });
      document.getElementById('btn-set-w-plus').addEventListener('click', () => {
        curSet.weight = +(curSet.weight + variant.stepKg).toFixed(1);
        if (activeSetIdx === 0) { curLog.startWeight = curSet.weight; recalculateRemainingSets(curLog); persistActiveWorkout(); renderWorkoutStep(); }
        else { if (wInput) wInput.value = curSet.weight; persistActiveWorkout(); }
      });
      document.getElementById('btn-set-r-minus').addEventListener('click', () => {
        curSet.reps = Math.max(1, curSet.reps - 1);
        if (rInput) rInput.value = curSet.reps;
        persistActiveWorkout();
      });
      document.getElementById('btn-set-r-plus').addEventListener('click', () => {
        curSet.reps = Math.min(60, curSet.reps + 1);
        if (rInput) rInput.value = curSet.reps;
        persistActiveWorkout();
      });
      document.querySelectorAll('.rpe-btn').forEach(btn => {
        btn.addEventListener('click', () => { curSet.rpe = btn.dataset.rpe; persistActiveWorkout(); renderWorkoutStep(); });
      });
    }

    document.querySelectorAll('.jump-exo-btn').forEach(btn => {
      btn.addEventListener('click', () => { activeWorkout.exoIndex = Number(btn.dataset.jump); activeWorkout.coachNotice = null; activeWorkout.showVarQuick = false; persistActiveWorkout(); renderWorkoutStep(); });
    });

    document.getElementById('btn-quit-workout').addEventListener('click', () => {
      stopRestTimer();
      if (workoutElapsedInterval) clearInterval(workoutElapsedInterval);
      persistActiveWorkout();
      activeWorkout = null;
      renderTodayView();
    });

    document.getElementById('btn-complete-set').addEventListener('click', handleSetCompleted);
  }

  function handleSetCompleted() {
    if (!activeWorkout) return;
    const { logs, exoIndex } = activeWorkout;
    const curLog = logs[exoIndex];
    const variant = getVariantObj(curLog.exerciseId, curLog.variantId);
    const activeSetIdx = getActiveSetIndex(curLog);
    const curSet = curLog.sets[activeSetIdx];

    if (curLog.sets.every(s => s.done)) {
      const nextUndone = logs.findIndex(l => l.sets.some(s => !s.done));
      if (nextUndone !== -1) { activeWorkout.exoIndex = nextUndone; activeWorkout.coachNotice = null; persistActiveWorkout(); renderWorkoutStep(); }
      else openCardioFinisherGate();
      return;
    }

    curSet.done = true;
    persistActiveWorkout();

    let coachRestMsg = null;
    const hasNextSetSameExo = activeSetIdx < curLog.sets.length - 1;
    if (hasNextSetSameExo) {
      const nextSet = curLog.sets[activeSetIdx + 1];
      if (nextSet.isDrop) {
        soundSetDone();
        activeWorkout.coachNotice = {
          type: 'warning',
          text: `🔥 DROP SET SANS PAUSE ! Baisse tout de suite à ${nextSet.weight} kg et enchaîne à l’échec !`
        };
        renderWorkoutStep();
        return;
      }
      if (curSet.rpe === 'easy' || curSet.reps >= curSet.targetReps + 2) {
        for (let i = activeSetIdx + 1; i < curLog.sets.length; i++) {
          if (!curLog.sets[i].isDrop) {
            curLog.sets[i].weight = +(curLog.sets[i].weight + variant.stepKg).toFixed(1);
          }
        }
        coachRestMsg = { type: 'success', text: `Coach auto : série facile → prochaine charge montée à ${nextSet.weight} kg (+${variant.stepKg} kg).` };
      } else if (curSet.rpe === 'hard' || curSet.reps <= Math.max(1, curSet.targetReps - 2)) {
        if (nextSet.weight > curSet.weight) {
          nextSet.weight = curSet.weight;
          coachRestMsg = { type: 'warning', text: `Coach auto : série intense → charge maintenue à ${nextSet.weight} kg pour garder une exécution propre.` };
        } else {
          coachRestMsg = { type: 'warning', text: `Coach auto : série intense → prends bien tout ton temps de repos.` };
        }
      }
    }

    const nextUndoneExoIdx = logs.findIndex((l, idx) => idx > exoIndex && l.sets.some(s => !s.done));
    const anyUndoneExoIdx = logs.findIndex(l => l.sets.some(s => !s.done));
    if (!hasNextSetSameExo && nextUndoneExoIdx === -1 && anyUndoneExoIdx === -1) {
      soundExerciseDone();
      openCardioFinisherGate();
      return;
    }

    let motivationText = null;
    if (!hasNextSetSameExo) {
      const doneExos = logs.filter(l => l.sets.every(s => s.done)).length;
      const curExName = EXERCISES[curLog.exerciseId].name;
      const mot = getExerciseMotivation(doneExos, logs.length, curExName);
      motivationText = mot.text;
      soundExerciseDone();
      playCoachClip(mot.clip, mot.voice);
    } else {
      soundSetDone();
      if (activeSetIdx === curLog.sets.length - 2) {
        motivationText = `⚡ Encore 1 série et ${EXERCISES[curLog.exerciseId].name} est bouclé !`;
      } else {
        motivationText = `✓ Série ${activeSetIdx + 1} validée — super rythme, récupère bien !`;
      }
    }

    let nextExoIdx = exoIndex;
    let nextSetIdx = activeSetIdx + 1;
    if (!hasNextSetSameExo) {
      nextExoIdx = nextUndoneExoIdx !== -1 ? nextUndoneExoIdx : anyUndoneExoIdx;
      nextSetIdx = getActiveSetIndex(logs[nextExoIdx]);
    }

    const nextLog = logs[nextExoIdx];
    const nextEx = EXERCISES[nextLog.exerciseId];
    const nextVar = getVariantObj(nextLog.exerciseId, nextLog.variantId);
    const nextSet = nextLog.sets[nextSetIdx];
    const deltaKg = nextExoIdx === exoIndex ? +(nextSet.weight - curSet.weight).toFixed(1) : null;
    const nextPlates = nextVar.equipmentType === 'barbell' ? computePlatesPerSide(nextSet.weight, nextVar.barWeight) : null;

    startRestTimer({
      seconds: curLog.restSec,
      badge: hasNextSetSameExo ? `Série ${activeSetIdx + 1}/${curLog.sets.length} validée` : `Exo ${exoIndex + 1} terminé ✓`,
      motivationText,
      isExoDone: !hasNextSetSameExo,
      coachMsg: coachRestMsg,
      nextExId: nextEx.id,
      nextVarId: nextVar.id,
      nextImg: nextVar.img,
      nextMachineLabel: nextVar.machine,
      nextTitle: `${nextEx.name} (${nextVar.label}) · S${nextSetIdx + 1}/${nextLog.sets.length}`,
      nextWeight: nextSet.weight,
      nextReps: nextSet.reps,
      nextMachine: nextVar.unitLabel,
      deltaKg,
      plates: nextPlates,
      barWeight: nextVar.barWeight,
      onContinue: () => {
        activeWorkout.exoIndex = nextExoIdx;
        activeWorkout.coachNotice = coachRestMsg;
        renderWorkoutStep();
      }
    });
  }

  /* ============================================================
     11. REST TIMER OVERLAY ENGINE
     ============================================================ */
  const restOverlayEl = document.getElementById('rest-overlay');
  const restRingEl = document.getElementById('rest-ring');
  const restCountdownEl = document.getElementById('rest-countdown');
  const restSubtextEl = document.getElementById('rest-subtext');
  const restStatusPillEl = document.getElementById('rest-status-pill');
  const restSetBadgeEl = document.getElementById('rest-set-badge');
  const restMotivationEl = document.getElementById('rest-motivation-banner');
  const restCoachNoteEl = document.getElementById('rest-coach-note');
  const restDeltaBadgeEl = document.getElementById('rest-delta-badge');
  const restNextDemoWrapEl = document.getElementById('rest-next-demo-wrap');
  const restNextThumbWrapEl = document.getElementById('rest-next-thumb-wrap');
  const restNextTitleEl = document.getElementById('rest-next-title');
  const restNextTargetEl = document.getElementById('rest-next-target');
  const restNextMachineEl = document.getElementById('rest-next-machine');
  const restPlatesLineEl = document.getElementById('rest-plates-line');
  const restContinueBtn = document.getElementById('btn-rest-continue');
  const restPauseBtn = document.getElementById('btn-rest-pause');
  const restControlsRow = document.getElementById('rest-controls-row');
  const RING_CIRCUMFERENCE = 552.92;

  let restTimer = {
    active: false, paused: false, finished: false,
    totalSec: 60, remainingSec: 60, intervalId: null,
    nextWeight: null, nextReps: null, onContinue: null
  };

  function updateRestUI() {
    const ratio = restTimer.totalSec > 0 ? restTimer.remainingSec / restTimer.totalSec : 0;
    restRingEl.style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, ratio)))).toFixed(2);

    if (restTimer.finished) {
      restRingEl.setAttribute('stroke', 'var(--success)');
      restStatusPillEl.textContent = 'REPOS TERMINÉ';
      restStatusPillEl.className = 'badge badge-success animate-go';
      restCountdownEl.textContent = 'GO !';
      restSubtextEl.textContent = 'Reprends ta série maintenant';
      restControlsRow.classList.add('hidden');
      restContinueBtn.textContent = 'C’est reparti — Reprendre →';
      restContinueBtn.className = 'btn btn-success animate-go';
    } else {
      restRingEl.setAttribute('stroke', restTimer.remainingSec <= 5 ? 'var(--warning)' : 'var(--primary)');
      restStatusPillEl.textContent = restTimer.paused ? 'En pause' : 'Repos en cours';
      restStatusPillEl.className = 'badge';
      restCountdownEl.textContent = formatClock(restTimer.remainingSec);
      restSubtextEl.textContent = restTimer.paused ? 'Chrono en pause' : 'Récupère et prépare ta charge';
      restControlsRow.classList.remove('hidden');
      restPauseBtn.textContent = restTimer.paused ? 'Reprendre' : 'Pause';
      restContinueBtn.textContent = 'Passer le repos et reprendre →';
      restContinueBtn.className = 'btn btn-primary';
    }
  }

  function startRestTimer({ seconds, badge, motivationText, isExoDone, coachMsg, nextExId, nextVarId, nextImg, nextMachineLabel, nextTitle, nextWeight, nextReps, nextMachine, deltaKg, plates, barWeight, onContinue }) {
    stopRestTimer();
    restTimer = { active: true, paused: false, finished: false, totalSec: seconds, remainingSec: seconds, intervalId: null, nextWeight, nextReps, onContinue };
    restSetBadgeEl.textContent = badge;
    restNextTitleEl.textContent = nextTitle;
    restNextTargetEl.textContent = `${nextWeight} kg × ${nextReps} reps`;
    restNextMachineEl.textContent = nextMachine;

    if (restNextDemoWrapEl && restNextThumbWrapEl) {
      if (nextImg && isExoDone) {
        restNextDemoWrapEl.innerHTML = `
          <button id="btn-rest-open-demo" type="button" class="rest-demo-stage" title="Ouvrir la fiche 3D complète (sans couper le repos)">
            <div class="stage-crop">
              <div class="stage-frame stage-frame-a" style="background-image:url('${nextImg}')"></div>
              <div class="stage-frame rest-demo-frame-b" style="background-image:url('${nextImg}')"></div>
            </div>
            <span class="rest-demo-pill-tl">🔥 Prochain exo · 3D</span>
            <span class="rest-demo-pill-br">🔍 Fiche</span>
          </button>
        `;
        restNextDemoWrapEl.classList.remove('hidden');
        restNextThumbWrapEl.innerHTML = '';
        restNextThumbWrapEl.classList.add('hidden');
      } else if (nextImg) {
        restNextDemoWrapEl.innerHTML = '';
        restNextDemoWrapEl.classList.add('hidden');
        restNextThumbWrapEl.innerHTML = `
          <button id="btn-rest-open-demo" type="button" class="rest-demo-thumb-btn" title="Ouvrir la fiche 3D complète (sans couper le repos)">
            <img src="${nextImg}" alt="${escapeHtml(nextTitle)}" />
            <span class="rest-demo-thumb-zoom">🔍</span>
          </button>
        `;
        restNextThumbWrapEl.classList.remove('hidden');
      } else {
        restNextDemoWrapEl.innerHTML = '';
        restNextDemoWrapEl.classList.add('hidden');
        restNextThumbWrapEl.innerHTML = '';
        restNextThumbWrapEl.classList.add('hidden');
      }
      const openRestDemoBtn = document.getElementById('btn-rest-open-demo');
      if (openRestDemoBtn && nextExId) {
        openRestDemoBtn.addEventListener('click', () => openDemoModal(nextExId, nextVarId));
      }
    }

    if (motivationText) {
      restMotivationEl.textContent = motivationText;
      restMotivationEl.className = `coach-banner ${isExoDone ? 'badge-success' : 'badge-primary'}`;
    } else {
      restMotivationEl.className = 'coach-banner hidden';
    }

    if (coachMsg) {
      restCoachNoteEl.textContent = coachMsg.text;
      restCoachNoteEl.className = `coach-banner ${coachMsg.type === 'success' ? 'badge-success' : 'badge-warning'}`;
    } else {
      restCoachNoteEl.className = 'coach-banner hidden';
    }

    if (deltaKg !== null && deltaKg !== 0) {
      restDeltaBadgeEl.textContent = deltaKg > 0 ? `+${deltaKg} kg` : `${deltaKg} kg`;
      restDeltaBadgeEl.className = `badge tabular ${deltaKg > 0 ? 'badge-primary' : 'badge-warning'}`;
    } else if (deltaKg === 0) {
      restDeltaBadgeEl.textContent = 'Même charge';
      restDeltaBadgeEl.className = 'badge';
    } else {
      restDeltaBadgeEl.className = 'badge hidden';
    }

    if (plates) {
      restPlatesLineEl.innerHTML = `<span>Barre ${barWeight} kg · Par côté :</span><strong style="color:var(--fg);" class="tabular">${plates.join(' + ')} kg</strong>`;
      restPlatesLineEl.classList.remove('hidden');
    } else {
      restPlatesLineEl.classList.add('hidden');
    }

    restOverlayEl.classList.remove('hidden');
    updateRestUI();

    restTimer.intervalId = setInterval(() => {
      if (restTimer.paused || restTimer.finished) return;
      restTimer.remainingSec -= 1;
      if (restTimer.remainingSec > 0 && restTimer.remainingSec <= 3) soundCountdownTick();
      if (restTimer.remainingSec <= 0) {
        restTimer.remainingSec = 0;
        restTimer.finished = true;
        soundRestFinished(restTimer.nextWeight, restTimer.nextReps);
        if (window.FORGE_EXTRAS && window.FORGE_EXTRAS.sendNativeNotification) {
          const targetLine = restTimer.nextWeight > 0
            ? `À toi ! ${restTimer.nextWeight} kg × ${restTimer.nextReps} reps`
            : `À toi ! ${restTimer.nextReps} reps`;
          window.FORGE_EXTRAS.sendNativeNotification('⏱️ FORGE — Repos terminé !', targetLine, {
            tag: 'forge-rest-done',
            vibrate: [200, 100, 200]
          });
        }
      }
      updateRestUI();
    }, 1000);
  }

  function stopRestTimer() {
    if (restTimer.intervalId) clearInterval(restTimer.intervalId);
    restTimer.active = false;
    restTimer.intervalId = null;
    restOverlayEl.classList.add('hidden');
  }

  document.getElementById('btn-rest-minus').addEventListener('click', () => {
    if (!restTimer.active || restTimer.finished) return;
    restTimer.remainingSec = Math.max(3, restTimer.remainingSec - 15);
    updateRestUI();
  });
  document.getElementById('btn-rest-plus').addEventListener('click', () => {
    if (!restTimer.active || restTimer.finished) return;
    restTimer.remainingSec += 15;
    restTimer.totalSec = Math.max(restTimer.totalSec, restTimer.remainingSec);
    updateRestUI();
  });
  restPauseBtn.addEventListener('click', () => {
    if (!restTimer.active || restTimer.finished) return;
    restTimer.paused = !restTimer.paused;
    updateRestUI();
  });
  restContinueBtn.addEventListener('click', () => {
    const cb = restTimer.onContinue;
    stopRestTimer();
    if (typeof cb === 'function') cb();
  });

  /* ============================================================
     12. CARDIO FINISHER GATE ("ENCORE UN PEU DE FORCE ?") & LIVE CARDIO
     ============================================================ */
  let finisherSelection = { cardioId: 'treadmill_incline', durationMin: 15, incline: 15, speedKmh: 4.0 };

  function openCardioFinisherGate() {
    stopRestTimer();
    clearPlayers();
    if (workoutElapsedInterval) clearInterval(workoutElapsedInterval);
    currentView = 'finisher_gate';
    setNavState('today', false);
    headerTitleEl.textContent = 'Bonus Brûle-Graisse';
    headerSubtitleEl.textContent = 'Musculation terminée !';
    playCoachClip('coach_muscu_done', "Séance de musculation terminée ! Encore un peu de force ?");
    renderFinisherGate();
  }

  function renderFinisherGate() {
    clearPlayers();
    const isAbs = finisherSelection.cardioId === 'abs_express_5min';
    const cf = isAbs ? null : CARDIO_FINISHERS[finisherSelection.cardioId];
    const absFirst = ABS_CIRCUIT.exercises[0];
    const kcalPerMin = isAbs ? 0 : calcCardioKcalPerMin(cf.id, finisherSelection.incline, finisherSelection.speedKmh);
    const estBonusKcal = isAbs ? calcAbsCircuitKcal() : Math.round(kcalPerMin * finisherSelection.durationMin);

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        <section class="card stack-md" style="border-color:rgba(229,57,53,0.45);">
          <div class="row-between">
            <span class="badge badge-success">Muscu terminée ✓</span>
            <span class="badge badge-primary tabular">+${estBonusKcal} kcal bonus</span>
          </div>
          <div>
            <h2 class="h2">Encore un peu de force ? 🔥</h2>
            <p class="text-sm muted" style="margin:6px 0 0;">
              ${isAbs
                ? '5 minutes d’abdos guidés avec animations 3D et chrono vocal : parfait pour sculpter la sangle abdominale.'
                : 'C’est le meilleur moment pour puiser dans les graisses : tes réserves de glycogène sont déjà entamées.'}
            </p>
          </div>
          <div class="chip-row no-scrollbar">
            ${Object.values(CARDIO_FINISHERS).map(c => `
              <button type="button" data-cid="${c.id}" class="finisher-pick chip ${c.id === finisherSelection.cardioId ? 'active' : ''}">${c.shortName}</button>
            `).join('')}
            <button type="button" data-cid="abs_express_5min" class="finisher-pick chip ${isAbs ? 'active' : ''}">💪 Abdos 5 min</button>
          </div>
          <div id="finisher-demo-slot"></div>
          ${isAbs ? `
            <div class="grid-3">
              <div class="subpanel" style="padding:8px; text-align:center;">
                <div class="text-xs muted">Format</div>
                <div class="tabular" style="font-weight:900; font-size:13px; margin-top:3px;">30 s / 10 s</div>
              </div>
              <div class="subpanel" style="padding:8px; text-align:center;">
                <div class="text-xs muted">Circuit</div>
                <div class="tabular" style="font-weight:900; font-size:13px; margin-top:3px;">4 exos × 2</div>
              </div>
              <div class="subpanel" style="padding:8px; text-align:center;">
                <div class="text-xs muted">Durée</div>
                <div class="tabular text-success" style="font-weight:900; font-size:13px; margin-top:3px;">~5 min</div>
              </div>
            </div>
            <div class="subpanel stack-sm">
              ${ABS_CIRCUIT.exercises.map((ae, i) => `
                <div class="text-xs muted" style="display:flex; gap:6px;"><span class="text-primary" style="font-weight:900;">${i + 1}.</span><span><strong style="color:var(--fg);">${ae.name}</strong> · ${ae.primaryMuscles[0]}</span></div>
              `).join('')}
            </div>
          ` : cf.id === 'treadmill_incline' ? `
            <div class="grid-3">
              <div class="subpanel" style="padding:8px;">
                <div class="text-xs muted">Inclinaison</div>
                <div class="row-between" style="margin-top:6px;">
                  <button id="fin-inc-m" type="button" class="stepper-btn" style="width:26px;height:26px;font-size:14px;">−</button>
                  <span class="tabular" style="font-weight:900;font-size:13px;">${finisherSelection.incline}%</span>
                  <button id="fin-inc-p" type="button" class="stepper-btn" style="width:26px;height:26px;font-size:14px;">+</button>
                </div>
              </div>
              <div class="subpanel" style="padding:8px;">
                <div class="text-xs muted">Vitesse</div>
                <div class="row-between" style="margin-top:6px;">
                  <button id="fin-spd-m" type="button" class="stepper-btn" style="width:26px;height:26px;font-size:14px;">−</button>
                  <span class="tabular" style="font-weight:900;font-size:13px;">${finisherSelection.speedKmh.toFixed(1)}</span>
                  <button id="fin-spd-p" type="button" class="stepper-btn" style="width:26px;height:26px;font-size:14px;">+</button>
                </div>
              </div>
              <div class="subpanel" style="padding:8px;">
                <div class="text-xs muted">Durée</div>
                <div class="row-between" style="margin-top:6px;">
                  <button id="fin-dur-m" type="button" class="stepper-btn" style="width:26px;height:26px;font-size:14px;">−</button>
                  <span class="tabular" style="font-weight:900;font-size:13px;">${finisherSelection.durationMin}m</span>
                  <button id="fin-dur-p" type="button" class="stepper-btn" style="width:26px;height:26px;font-size:14px;">+</button>
                </div>
              </div>
            </div>
            <div class="chip-row no-scrollbar">
              ${[15, 20, 25, 30, 45].map(m => `
                <button type="button" data-dur="${m}" class="fin-dur-preset chip ${finisherSelection.durationMin === m ? 'active' : ''}" style="padding:5px 10px; font-size:11.5px;">${m} min</button>
              `).join('')}
            </div>
            <div class="subpanel stack-sm">
              ${cf.tips.map(t => `<div class="text-xs muted" style="display:flex; gap:6px;"><span class="text-primary">•</span><span>${t}</span></div>`).join('')}
            </div>
          ` : `
            <div class="subpanel row-between">
              <span class="text-xs muted" style="font-weight:700;">Durée cardio</span>
              <div class="stepper">
                <button id="fin-dur-m" type="button" class="stepper-btn">−</button>
                <span class="stepper-val tabular">${finisherSelection.durationMin} min</span>
                <button id="fin-dur-p" type="button" class="stepper-btn">+</button>
              </div>
            </div>
            <div class="chip-row no-scrollbar">
              ${[15, 20, 25, 30, 45].map(m => `
                <button type="button" data-dur="${m}" class="fin-dur-preset chip ${finisherSelection.durationMin === m ? 'active' : ''}" style="padding:5px 10px; font-size:11.5px;">${m} min</button>
              `).join('')}
            </div>
            <div class="subpanel stack-sm">
              ${cf.tips.map(t => `<div class="text-xs muted" style="display:flex; gap:6px;"><span class="text-primary">•</span><span>${t}</span></div>`).join('')}
            </div>
          `}
          <div class="stack-sm">
            <button id="btn-finisher-yes" type="button" class="btn btn-primary">
              <span>${isAbs ? '💪' : '🔥'}</span>
              <span>${isAbs ? `OUI, lancer Abdos Express ! (5 min · +${estBonusKcal} kcal)` : `OUI, let’s go ! (${finisherSelection.durationMin} min · +${estBonusKcal} kcal)`}</span>
            </button>
            ${!isAbs ? `
              <button id="btn-finisher-quicklog" type="button" class="btn btn-secondary" style="border-color:rgba(34,197,94,0.45); color:#86efac;">
                ⚡ Déjà fait (${finisherSelection.durationMin} min · +${estBonusKcal} kcal)
              </button>
            ` : ''}
            <button id="btn-finisher-cooldown" type="button" class="btn btn-secondary" style="border-color:rgba(56,189,248,0.45); color:#bae6fd;">
              🧘 Retour au calme anti-courbatures (3 min)
            </button>
            <button id="btn-finisher-no" type="button" class="btn btn-secondary">
              Non, j’ai tout donné (Terminer la séance)
            </button>
          </div>
        </section>
      </div>
    `;

    mountStudioDemo(document.getElementById('finisher-demo-slot'), isAbs ? {
      img: absFirst.img,
      machine: 'Circuit Abdos Express · 4 exercices animés 3D',
      primaryMuscles: absFirst.primaryMuscles,
      secondaryMuscles: absFirst.secondaryMuscles,
      phases: absFirst.phases,
      tempo: null,
      alt: absFirst.name
    } : {
      img: cf.img,
      machine: cf.id === 'treadmill_incline' ? `Tapis incliné ${finisherSelection.incline} % · ${finisherSelection.speedKmh.toFixed(1)} km/h` : cf.machine,
      primaryMuscles: cf.primaryMuscles,
      secondaryMuscles: cf.secondaryMuscles,
      phases: cf.phases,
      tempo: null,
      alt: cf.name
    });

    document.querySelectorAll('.finisher-pick').forEach(btn => btn.addEventListener('click', () => { finisherSelection.cardioId = btn.dataset.cid; renderFinisherGate(); }));
    document.querySelectorAll('.fin-dur-preset').forEach(btn => btn.addEventListener('click', () => {
      const m = Number(btn.dataset.dur);
      if (m >= 5 && m <= 60) { finisherSelection.durationMin = m; renderFinisherGate(); }
    }));
    const incM = document.getElementById('fin-inc-m');
    if (incM) {
      incM.addEventListener('click', () => { finisherSelection.incline = Math.max(0, finisherSelection.incline - 1); renderFinisherGate(); });
      document.getElementById('fin-inc-p').addEventListener('click', () => { finisherSelection.incline = Math.min(20, finisherSelection.incline + 1); renderFinisherGate(); });
      document.getElementById('fin-spd-m').addEventListener('click', () => { finisherSelection.speedKmh = Math.max(2.0, +(finisherSelection.speedKmh - 0.5).toFixed(1)); renderFinisherGate(); });
      document.getElementById('fin-spd-p').addEventListener('click', () => { finisherSelection.speedKmh = Math.min(8.0, +(finisherSelection.speedKmh + 0.5).toFixed(1)); renderFinisherGate(); });
    }
    const durM = document.getElementById('fin-dur-m');
    if (durM) {
      durM.addEventListener('click', () => { finisherSelection.durationMin = Math.max(5, finisherSelection.durationMin - 5); renderFinisherGate(); });
      document.getElementById('fin-dur-p').addEventListener('click', () => { finisherSelection.durationMin = Math.min(45, finisherSelection.durationMin + 5); renderFinisherGate(); });
    }
    document.getElementById('btn-finisher-yes').addEventListener('click', () => {
      if (isAbs) startAbsCircuit(false);
      else startCardioSession(false);
    });
    const quickLogBtn = document.getElementById('btn-finisher-quicklog');
    if (quickLogBtn && !isAbs) {
      quickLogBtn.addEventListener('click', () => {
        const res = buildQuickCardioResult(
          finisherSelection.cardioId,
          finisherSelection.durationMin,
          finisherSelection.incline,
          finisherSelection.speedKmh,
          false
        );
        finishAllAndShowSummary(res);
      });
    }
    const cooldownBtn = document.getElementById('btn-finisher-cooldown');
    if (cooldownBtn) {
      cooldownBtn.addEventListener('click', () => {
        const zones = (activeWorkout && activeWorkout.plan && window.FORGE_RECOVERY)
          ? window.FORGE_RECOVERY.detectPlanZones(activeWorkout.plan, EXERCISES)
          : ['quads', 'back'];
        startGuidedRecovery('cooldown', zones, 'today', {
          title: 'Retour au Calme · 3 min',
          subtitle: activeWorkout && activeWorkout.plan ? `Ciblé ${activeWorkout.plan.title}` : 'Anti-courbatures post-séance',
          onExit: () => finishAllAndShowSummary(null),
          onComplete: () => finishAllAndShowSummary({
            cardioId: 'cooldown_mobility',
            label: '🧘 Retour au calme anti-courbatures validé (3 min)',
            durationSec: 180,
            kcal: 15
          })
        });
      });
    }
    document.getElementById('btn-finisher-no').addEventListener('click', () => finishAllAndShowSummary(null));
  }

  function startStandaloneCardio(cardioId) {
    finisherSelection.cardioId = cardioId;
    activeWorkout = null;
    ensureAudio();
    requestWakeLock();
    startCardioSession(true);
  }

  const CARDIO_SUMMITS = [
    {
      id: 'montmartre', icon: '⛪', name: 'Butte Montmartre', heightM: 130,
      img: 'assets/summits/montmartre.webp?v=20',
      milestones: [
        { m: 40, short: 'Abbesses', label: 'Place des Abbesses (40 m)' },
        { m: 85, short: 'Funiculaire', label: 'Haut du Funiculaire (85 m)' },
        { m: 130, short: 'Sacré-Cœur', label: 'Parvis du Sacré-Cœur 🏆' }
      ]
    },
    {
      id: 'eiffel', icon: '🗼', name: 'Tour Eiffel', heightM: 300,
      img: 'assets/summits/eiffel.webp?v=20',
      milestones: [
        { m: 57, short: '1er étage', label: '1er étage (57 m)' },
        { m: 115, short: '2e étage', label: '2e étage (115 m)' },
        { m: 210, short: 'Antenne', label: 'Dernier tronçon (210 m)' },
        { m: 300, short: 'Sommet', label: 'Sommet Tour Eiffel 🏆' }
      ]
    },
    {
      id: 'galibier', icon: '⛰️', name: 'Col du Galibier', heightM: 500,
      img: 'assets/summits/galibier.webp?v=20',
      milestones: [
        { m: 125, short: 'Plan Lachat', label: 'Plan Lachat (125 m)' },
        { m: 250, short: 'Mi-col', label: 'Mi-col (250 m)' },
        { m: 380, short: 'Dernier lacet', label: 'Dernier lacet (380 m)' },
        { m: 500, short: 'Sommet', label: 'Sommet Galibier 🏆' }
      ]
    },
    {
      id: 'burj', icon: '🏙️', name: 'Burj Khalifa', heightM: 828,
      img: 'assets/summits/burj.webp?v=20',
      milestones: [
        { m: 200, short: '50e étage', label: '50e étage (200 m)' },
        { m: 452, short: 'At The Top', label: 'At The Top (452 m)' },
        { m: 650, short: 'Niv. 150', label: 'Niveau 150 (650 m)' },
        { m: 828, short: 'Flèche', label: 'Flèche Burj Khalifa 🏆' }
      ]
    }
  ];

  function extractYoutubeVideoId(urlStr) {
    const s = String(urlStr || '').trim();
    if (!s) return '';
    const m = s.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : '';
  }

  function formatEndClock(msFromNow) {
    const d = new Date(Date.now() + Math.max(0, msFromNow));
    return `${String(d.getHours()).padStart(2, '0')}h${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function computeCardioClimbMetersPerSec(c) {
    if (c.cardio.id === 'treadmill_incline') {
      const mPerSec = (c.speedKmh * 1000) / 3600;
      return mPerSec * (Math.max(1, c.incline) / 100);
    }
    return 0.14;
  }

  function syncCardioClock(c) {
    if (!c) return;
    const now = Date.now();
    if (c.paused) return;
    const deltaSec = Math.max(0, (now - c.lastTickMs) / 1000);
    c.lastTickMs = now;
    if (deltaSec <= 0) return;

    c.elapsedSec = Math.min(c.totalSec, c.elapsedSec + deltaSec);
    c.remainingSec = Math.max(0, c.totalSec - c.elapsedSec);
    c.climbedMeters += deltaSec * computeCardioClimbMetersPerSec(c);
    c.burnedKcal += (deltaSec / 60) * c.kcalPerMin;
  }

  function buildConfettiSparksHtml() {
    const colors = ['#4ade80', '#fbbf24', '#f87171', '#38bdf8', '#c084fc', '#fde047'];
    let html = '';
    for (let i = 0; i < 16; i++) {
      const angle = (i * 22.5) * (Math.PI / 180);
      const dist = 58 + (i % 3) * 24;
      const dx = Math.round(Math.cos(angle) * dist);
      const dy = Math.round(Math.sin(angle) * dist);
      const col = colors[i % colors.length];
      const delay = (i % 4) * 45;
      html += `<span class="burst-spark" style="--dx:${dx}px; --dy:${dy}px; --col:${col}; animation-delay:${delay}ms;"></span>`;
    }
    return html;
  }

  let activeSummit3d = null;
  function destroySummit3d() {
    if (activeSummit3d) {
      try { activeSummit3d.destroy(); } catch (e) {}
      activeSummit3d = null;
    }
  }

  function triggerMilestoneBurstDom(c, summit, ms, isFinalSummit) {
    if (activeSummit3d) activeSummit3d.celebrate(isFinalSummit);
    c.activeCelebration = {
      title: isFinalSummit ? 'SOMMET ATTEINT ! 🏆' : 'PALIER FRANCHI ! ✨',
      subtitle: `${summit.icon} ${ms.label}`,
      encouragement: isFinalSummit
        ? 'Incroyable ascension ! Tu viens de conquérir tout le monument !'
        : 'Super rythme, tu grimpes fort — cap sur le palier suivant !',
      isFinal: isFinalSummit,
      expiresAt: Date.now() + 5200
    };
    const overlay = document.getElementById('cardio-burst-overlay');
    if (overlay) {
      overlay.innerHTML = `
        <div class="burst-shockwave"></div>
        <div class="burst-sparks-wrap">${buildConfettiSparksHtml()}</div>
        <div class="burst-card ${isFinalSummit ? 'is-final' : ''}">
          <div class="burst-trophy">${isFinalSummit ? '🏆' : '🌟'}</div>
          <div class="burst-title">${escapeHtml(c.activeCelebration.title)}</div>
          <div class="burst-sub">${escapeHtml(c.activeCelebration.subtitle)}</div>
          <div class="burst-msg">${escapeHtml(c.activeCelebration.encouragement)}</div>
        </div>
      `;
      overlay.classList.remove('hidden');
      overlay.classList.remove('is-playing');
      void overlay.offsetWidth;
      overlay.classList.add('is-playing');
      clearTimeout(c.burstTimeoutId);
      c.burstTimeoutId = setTimeout(() => {
        if (activeCardio) activeCardio.activeCelebration = null;
        const ov = document.getElementById('cardio-burst-overlay');
        if (ov) { ov.classList.remove('is-playing'); ov.classList.add('hidden'); }
      }, 5200);
    }
  }

  function checkCardioSummitMilestones(c) {
    const summit = CARDIO_SUMMITS.find(s => s.id === c.summitId) || CARDIO_SUMMITS[0];
    summit.milestones.forEach((ms, idx) => {
      const key = `${summit.id}:${idx}`;
      if (!c.reachedMilestones.has(key) && c.climbedMeters >= ms.m) {
        c.reachedMilestones.add(key);
        const isFinal = idx === summit.milestones.length - 1;
        c.milestoneBanner = `🏆 Palier franchi : ${summit.icon} ${ms.label} !`;
        soundExerciseDone();
        triggerMilestoneBurstDom(c, summit, ms, isFinal);
      }
    });
  }

  function restoreWorkoutSilentlyFromDraft() {
    if (activeWorkout) return true;
    const draft = appState.activeSessionDraft;
    if (!draft) return false;
    const plan = (PROGRAMS[draft.programId]?.days || getActiveWeekPlan()).find(d => d.id === draft.planId) || (appState.customWorkouts || []).find(d => d.id === draft.planId);
    if (!plan || !Array.isArray(draft.logs) || !draft.logs.length) return false;
    activeWorkout = {
      plan,
      startedAt: draft.startedAt || Date.now(),
      exoIndex: Math.min(draft.exoIndex || 0, draft.logs.length - 1),
      showTips: false,
      showConfig: false,
      showAddExo: false,
      coachNotice: null,
      logs: draft.logs
    };
    return true;
  }

  function startCardioTickLoop() {
    if (!activeCardio) return;
    if (activeCardio.intervalId) clearInterval(activeCardio.intervalId);
    activeCardio._persistTick = 0;
    activeCardio.intervalId = setInterval(() => {
      if (!activeCardio || activeCardio.paused) return;
      syncCardioClock(activeCardio);
      checkCardioSummitMilestones(activeCardio);

      activeCardio._persistTick = (activeCardio._persistTick || 0) + 1;
      if (activeCardio._persistTick % 5 === 0) persistActiveCardio();

      if (!activeCardio.halfAnnounced && activeCardio.elapsedSec >= Math.floor(activeCardio.totalSec / 2)) {
        activeCardio.halfAnnounced = true;
        persistActiveCardio();
        playCoachClip('coach_cardio_half', "Mi-parcours ! Tu tiens super bien, ne lâche rien !");
      }
      if (!activeCardio.lastMinAnnounced && activeCardio.remainingSec <= 60 && activeCardio.remainingSec > 0) {
        activeCardio.lastMinAnnounced = true;
        persistActiveCardio();
        playCoachClip('coach_cardio_lastmin', "Dernière minute ! Donne tout jusqu'au bout !");
      }
      const remRounded = Math.ceil(activeCardio.remainingSec);
      if (remRounded > 0 && remRounded <= 3) soundCountdownTick();
      updateCardioLiveDom();
      if (activeCardio.remainingSec <= 0) {
        if (activeCardio.notifEnabled && window.FORGE_EXTRAS && window.FORGE_EXTRAS.sendNativeNotification) {
          window.FORGE_EXTRAS.sendNativeNotification(
            'FORGE — Cardio terminé 🏆',
            `Bravo ! +${Math.round(activeCardio.climbedMeters)} m grimpés · ~${Math.round(activeCardio.burnedKcal)} kcal brûlées.`,
            { tag: 'forge-cardio-done' }
          );
        }
        completeCardioSession();
      }
    }, 1000);
  }

  function startCardioSession(standalone = false) {
    clearPlayers();
    if (activeCardio?.intervalId) clearInterval(activeCardio.intervalId);
    if (activeCardio?.burstTimeoutId) clearTimeout(activeCardio.burstTimeoutId);
    if (activeAbs?.intervalId) { clearInterval(activeAbs.intervalId); activeAbs = null; }

    const cf = CARDIO_FINISHERS[finisherSelection.cardioId];
    const totalSec = finisherSelection.durationMin * 60;
    const kcalPerMin = calcCardioKcalPerMin(cf.id, finisherSelection.incline, finisherSelection.speedKmh);
    const estClimbM = (totalSec * ((finisherSelection.speedKmh * 1000) / 3600) * (finisherSelection.incline / 100));
    const defaultSummit = estClimbM >= 240 ? 'eiffel' : 'montmartre';

    activeCardio = {
      standalone, cardio: cf, incline: finisherSelection.incline, speedKmh: finisherSelection.speedKmh,
      totalSec, remainingSec: totalSec, elapsedSec: 0, kcalPerMin,
      burnedKcal: 0, climbedMeters: 0, lastTickMs: Date.now(),
      hideTime: cf.id === 'treadmill_incline', // Anti-ennui par défaut sur tapis incliné !
      summitId: defaultSummit,
      reachedMilestones: new Set(),
      milestoneBanner: '',
      activeCelebration: null,
      burstTimeoutId: null,
      videoPanelOpen: false,
      embedVideoId: '',
      notifEnabled: (typeof Notification !== 'undefined' && Notification.permission === 'granted'),
      paused: false, halfAnnounced: false, lastMinAnnounced: false, intervalId: null
    };

    persistActiveCardio();
    currentView = 'cardio_active';
    setNavState('today', false);
    headerTitleEl.textContent = cf.name;
    headerSubtitleEl.textContent = cf.id === 'treadmill_incline'
      ? `Inclinaison ${activeCardio.incline}% · ${activeCardio.speedKmh.toFixed(1)} km/h`
      : `Cardio brûle-graisse · ${Math.round(totalSec / 60)} min`;

    preloadCoachClips(['coach_cardio_half', 'coach_cardio_lastmin', 'coach_done_bonus']);
    playCoachClip(
      cf.id === 'treadmill_incline' ? 'coach_cardio_treadmill' : 'coach_cardio_other',
      `C'est parti pour ${finisherSelection.durationMin} minutes de ${cf.name} !`
    );

    renderCardioActiveView();
    startCardioTickLoop();
  }

  function resumeCardioDraft() {
    const d = appState.activeCardioDraft;
    if (!d || !CARDIO_FINISHERS[d.cardioId]) {
      clearActiveCardioDraft();
      renderTodayView();
      return;
    }
    clearPlayers();
    if (activeCardio?.intervalId) clearInterval(activeCardio.intervalId);
    if (activeCardio?.burstTimeoutId) clearTimeout(activeCardio.burstTimeoutId);
    if (activeAbs?.intervalId) { clearInterval(activeAbs.intervalId); activeAbs = null; }

    ensureAudio();
    requestWakeLock();
    if (!d.standalone) restoreWorkoutSilentlyFromDraft();

    const cf = CARDIO_FINISHERS[d.cardioId];
    const totalSec = Math.max(60, Number(d.totalSec) || 900);
    const incline = Number(d.incline) || 15;
    const speedKmh = Number(d.speedKmh) || 4.0;
    const kcalPerMin = Number(d.kcalPerMin) || calcCardioKcalPerMin(cf.id, incline, speedKmh);

    finisherSelection.cardioId = cf.id;
    finisherSelection.incline = incline;
    finisherSelection.speedKmh = speedKmh;
    finisherSelection.durationMin = Math.round(totalSec / 60);

    activeCardio = {
      standalone: Boolean(d.standalone),
      cardio: cf,
      incline,
      speedKmh,
      totalSec,
      remainingSec: Math.max(0, Number(d.remainingSec) || 0),
      elapsedSec: Math.max(0, Number(d.elapsedSec) || 0),
      kcalPerMin,
      burnedKcal: Math.max(0, Number(d.burnedKcal) || 0),
      climbedMeters: Math.max(0, Number(d.climbedMeters) || 0),
      lastTickMs: d.savedAt || Date.now(),
      hideTime: Boolean(d.hideTime),
      summitId: d.summitId || 'montmartre',
      reachedMilestones: new Set(Array.isArray(d.reachedMilestones) ? d.reachedMilestones : []),
      milestoneBanner: '',
      activeCelebration: null,
      burstTimeoutId: null,
      videoPanelOpen: false,
      embedVideoId: '',
      notifEnabled: (typeof Notification !== 'undefined' && Notification.permission === 'granted'),
      paused: Boolean(d.paused),
      halfAnnounced: Boolean(d.halfAnnounced),
      lastMinAnnounced: Boolean(d.lastMinAnnounced),
      intervalId: null
    };

    // Rattrape automatiquement le temps réellement écoulé si le cardio tournait
    if (!activeCardio.paused) {
      syncCardioClock(activeCardio);
    } else {
      activeCardio.lastTickMs = Date.now();
    }

    if (activeCardio.remainingSec <= 0) {
      completeCardioSession();
      return;
    }

    persistActiveCardio();
    currentView = 'cardio_active';
    setNavState('today', false);
    headerTitleEl.textContent = cf.name;
    headerSubtitleEl.textContent = cf.id === 'treadmill_incline'
      ? `Inclinaison ${activeCardio.incline}% · ${activeCardio.speedKmh.toFixed(1)} km/h`
      : `Cardio brûle-graisse · ${Math.round(totalSec / 60)} min`;

    preloadCoachClips(['coach_cardio_half', 'coach_cardio_lastmin', 'coach_done_bonus']);
    renderCardioActiveView();
    startCardioTickLoop();
  }

  function renderCardioActiveView() {
    destroySummit3d();
    const c = activeCardio;
    const cf = c.cardio;
    const liveKcal = Math.round(c.burnedKcal);
    const estTotalKcal = Math.round(c.burnedKcal + (c.remainingSec / 60) * c.kcalPerMin);
    const summit = CARDIO_SUMMITS.find(s => s.id === c.summitId) || CARDIO_SUMMITS[0];
    const climbM = Math.round(c.climbedMeters);
    const summitPct = Math.min(100, Math.round((c.climbedMeters / summit.heightM) * 100));
    const nextMsIdx = summit.milestones.findIndex(ms => c.climbedMeters < ms.m);
    const nextMs = nextMsIdx >= 0 ? summit.milestones[nextMsIdx] : summit.milestones[summit.milestones.length - 1];
    const prevMsM = nextMsIdx > 0 ? summit.milestones[nextMsIdx - 1].m : 0;
    const nextMsSpan = Math.max(1, nextMs.m - prevMsM);
    const nextMsPct = nextMsIdx < 0 ? 100 : Math.min(100, Math.max(0, Math.round(((c.climbedMeters - prevMsM) / nextMsSpan) * 100)));
    const endHourText = formatEndClock(c.remainingSec * 1000);

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        <div class="row-between" style="gap:6px; flex-wrap:wrap;">
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <span class="badge badge-primary">Cardio en cours 🔥</span>
            ${window.FORGE_EXTRAS ? window.FORGE_EXTRAS.renderLiveHrPillHtml(appState.profile.age) : ''}
          </div>
          <button id="btn-toggle-hide-time" type="button" class="chip ${c.hideTime ? 'active' : ''}" style="padding:5px 10px; font-size:11px;">
            ${c.hideTime ? '🙈 Chrono masqué (zen)' : '👁️ Cacher le chrono'}
          </button>
        </div>

        <!-- 1. CARTE PRINCIPALE : VRAIE SCÈNE 3D INTERACTIVE TEMPS RÉEL OU ANNEAU CHRONO -->
        <section class="card stack-md" style="text-align:center;">
          ${c.hideTime ? `
            <!-- VRAIE SCÈNE 3D INTERACTIVE 360° + PERSONNAGE QUI GRIMPE EN DIRECT -->
            <div class="stack-sm" style="text-align:left;">
              <div class="summit-3d-stage">
                <canvas id="cardio-3d-canvas" class="summit-3d-canvas"></canvas>

                <!-- HUD HAUT -->
                <div class="summit-hud-top" style="pointer-events:none;">
                  <div class="min-w-0">
                    <div class="summit-hud-eyebrow">⛰️ 3D INTERACTIF · Glisse pour tourner 360°</div>
                    <div class="summit-hud-title truncate">${summit.icon} ${escapeHtml(summit.name)} <span class="tabular" style="opacity:0.75; font-size:11px;">(${summit.heightM} m)</span></div>
                  </div>
                  <span id="cardio-summit-pct" class="summit-pct-pill tabular">${summitPct}%</span>
                </div>

                <!-- HUD BAS (D+ · KCAL · HEURE DE FIN) -->
                <div class="summit-hud-bottom" style="pointer-events:none;">
                  <div>
                    <div id="cardio-climb-val" class="summit-climb-big tabular">+${climbM} m <span>D+</span></div>
                    <div id="cardio-next-ms" class="summit-next-line">
                      🎯 Cap : <strong>${escapeHtml(nextMs.label)}</strong>
                    </div>
                  </div>
                  <div style="text-align:right;">
                    <div id="cardio-live-kcal" class="summit-kcal-pill tabular">${liveKcal} kcal</div>
                    <div id="cardio-end-clock" class="summit-end-line tabular">🔔 Fin ~${endHourText}</div>
                  </div>
                </div>

                <!-- OVERLAY CÉLÉBRATION PALIER (TROPHÉE + ONDE + FEUX D'ARTIFICE 3D) -->
                <div id="cardio-burst-overlay" class="milestone-burst-overlay hidden"></div>
              </div>

              <!-- BARRE VERS LE PROCHAIN PALIER + APERÇU ANIMATION -->
              <div class="row-between" style="gap:8px; align-items:center;">
                <div class="macro-mini-track" style="flex:1; height:6px; background:rgba(255,255,255,0.06);">
                  <div id="cardio-next-ms-bar" class="macro-mini-fill" style="width:${nextMsPct}%; background:linear-gradient(90deg, #22c55e, #fbbf24);"></div>
                </div>
                <button id="btn-preview-milestone" type="button" class="btn-ghost" style="padding:3px 8px; font-size:10px; white-space:nowrap; border-color:rgba(251,191,36,0.45); color:#fde047;">
                  ✨ Tester palier
                </button>
              </div>

              <!-- PISTE VISUELLE DES PALIERS DU MONUMENT -->
              <div id="cardio-ms-track" class="summit-ms-grid">
                ${summit.milestones.map((ms, idx) => {
                  const done = c.climbedMeters >= ms.m;
                  const isCurrent = idx === nextMsIdx;
                  return `
                    <div class="summit-ms-pill ${done ? 'done' : isCurrent ? 'current' : ''}" data-mspill="${idx}">
                      <span class="summit-ms-icon">${done ? '✓' : (idx === summit.milestones.length - 1 ? '🏆' : (isCurrent ? '🔥' : '🔒'))}</span>
                      <span class="truncate">${escapeHtml(ms.short)}</span>
                      <strong class="tabular" style="opacity:0.8;">${ms.m}m</strong>
                    </div>
                  `;
                }).join('')}
              </div>

              <div id="cardio-milestone-banner" class="coach-banner badge-success ${c.milestoneBanner ? '' : 'hidden'}" style="font-size:11.5px;">
                ${escapeHtml(c.milestoneBanner)}
              </div>

              <!-- CHOIX DU MONUMENT 3D -->
              <div class="chip-row no-scrollbar" style="padding-top:2px;">
                ${CARDIO_SUMMITS.map(sm => `
                  <button type="button" class="chip cardio-summit-btn ${c.summitId === sm.id ? 'active' : ''}" data-summit="${sm.id}" style="padding:5px 9px; font-size:11px;">
                    ${sm.icon} ${sm.name} (${sm.heightM}m)
                  </button>
                `).join('')}
              </div>
            </div>
          ` : `
            <!-- MODE CHRONO VISIBLE CLASSIQUE + MINI BARRE ASCENSION -->
            <div class="ring-wrap">
              <svg class="ring-svg" viewBox="0 0 200 200">
                <circle cx="100" cy="100" r="88" fill="none" stroke="var(--border)" stroke-width="11"></circle>
                <circle id="cardio-ring" cx="100" cy="100" r="88" fill="none" stroke="var(--primary)" stroke-width="11" stroke-linecap="round" stroke-dasharray="552.92" stroke-dashoffset="0" class="ring-progress"></circle>
              </svg>
              <div class="ring-center">
                <div id="cardio-clock" class="ring-time tabular">${formatClock(Math.ceil(c.remainingSec))}</div>
                <div id="cardio-live-kcal" class="text-primary tabular" style="font-size:15px; font-weight:900; margin-top:6px;">${liveKcal} kcal brûlées</div>
                <div id="cardio-climb-mini" class="text-xs muted tabular" style="margin-top:3px;">⛰️ +${climbM} m · ${summit.icon} ${summitPct}%</div>
              </div>
            </div>
            <div class="text-xs muted tabular">Objectif ~${estTotalKcal} kcal · 🔔 Fin vers ${endHourText}</div>
          `}

          <!-- RÉGLAGES EN DIRECT (PENTE · VITESSE · DURÉE) -->
          ${cf.id === 'treadmill_incline' ? `
            <div class="grid-3" style="gap:6px;">
              <div class="subpanel" style="padding:7px 5px;">
                <div class="text-xs muted" style="font-size:10px;">Pente</div>
                <div class="row-between" style="margin-top:3px; gap:2px;">
                  <button id="btn-c-inc-m" type="button" class="stepper-btn" style="width:24px; height:24px; font-size:13px;">−</button>
                  <span class="tabular" style="font-size:13px; font-weight:900;">${c.incline}%</span>
                  <button id="btn-c-inc-p" type="button" class="stepper-btn" style="width:24px; height:24px; font-size:13px;">+</button>
                </div>
              </div>
              <div class="subpanel" style="padding:7px 5px;">
                <div class="text-xs muted" style="font-size:10px;">Vitesse</div>
                <div class="row-between" style="margin-top:3px; gap:2px;">
                  <button id="btn-c-spd-m" type="button" class="stepper-btn" style="width:24px; height:24px; font-size:13px;">−</button>
                  <span class="tabular" style="font-size:13px; font-weight:900;">${c.speedKmh.toFixed(1)}</span>
                  <button id="btn-c-spd-p" type="button" class="stepper-btn" style="width:24px; height:24px; font-size:13px;">+</button>
                </div>
              </div>
              <div class="subpanel" style="padding:7px 5px;">
                <div class="text-xs muted" style="font-size:10px;">Durée</div>
                <div class="row-between" style="margin-top:3px; gap:2px;">
                  <button id="btn-c-dur-m" type="button" class="stepper-btn" style="width:24px; height:24px; font-size:13px;">−</button>
                  <span class="tabular" style="font-size:13px; font-weight:900;">${Math.round(c.totalSec / 60)}m</span>
                  <button id="btn-c-dur-p" type="button" class="stepper-btn" style="width:24px; height:24px; font-size:13px;">+</button>
                </div>
              </div>
            </div>
          ` : `
            <div class="subpanel row-between" style="padding:8px 10px;">
              <div style="text-align:left;">
                <div class="text-xs muted" style="font-size:10.5px;">Durée totale</div>
                <div class="tabular" style="font-size:14px; font-weight:900;">${Math.round(c.totalSec / 60)} min</div>
              </div>
              <div style="display:flex; gap:6px; align-items:center;">
                <button id="btn-c-dur-m" type="button" class="btn-ghost" style="padding:6px 10px; font-size:12px; font-weight:800;">−5 min</button>
                <button id="btn-c-dur-p" type="button" class="btn-ghost" style="padding:6px 10px; font-size:12px; font-weight:800; border-color:rgba(255,107,43,0.45); color:#ffb894;">+5 min</button>
              </div>
            </div>
          `}

          <div class="grid-2">
            <button id="btn-cardio-pause" type="button" class="btn btn-secondary">${c.paused ? '▶ Reprendre' : '⏸ Pause'}</button>
            <button id="btn-cardio-finish" type="button" class="btn btn-success">Terminer & Valider ✓</button>
          </div>
          <button id="btn-cardio-save-exit" type="button" class="btn-ghost muted" style="width:100%; padding:8px; font-size:11.5px;">
            ⏸ Quitter l’écran (chrono sauvegardé)
          </button>
        </section>

        <!-- 2. MODE VIDÉO / PODCAST LIBRE + ALARME DE FIN (SANS SURVEILLER LE CHRONO) -->
        <section class="card card-compact stack-sm cardio-video-card">
          <div class="row-between" style="gap:6px;">
            <div>
              <div class="eyebrow" style="color:#7dd3fc;">🎬 Mode Vidéo & Podcast · 0 ennui</div>
              <div class="text-xs muted" style="font-size:11px;">Regarde une vidéo pendant ton cardio : FORGE continue et sonne vers <strong id="cardio-end-clock-2" class="tabular">${endHourText}</strong>.</div>
            </div>
            <button id="btn-cardio-notif" type="button" class="badge ${c.notifEnabled ? 'badge-success' : ''}" style="cursor:pointer; flex-shrink:0;">
              ${c.notifEnabled ? '🔔 Alerte ON' : '🔔 Alerte'}
            </button>
          </div>

          <div class="grid-2" style="gap:6px;">
            <a href="https://m.youtube.com" target="_blank" rel="noopener noreferrer" class="btn-ghost" style="padding:9px 8px; font-size:11.5px; text-align:center; text-decoration:none; border-color:rgba(229,57,53,0.45); color:#fca5a5;">
              ▶️ Ouvrir YouTube
            </a>
            <a href="https://music.youtube.com/podcasts" target="_blank" rel="noopener noreferrer" class="btn-ghost" style="padding:9px 8px; font-size:11.5px; text-align:center; text-decoration:none; border-color:rgba(167,139,250,0.45); color:#ddd6fe;">
              🎙️ Podcasts / YT Music
            </a>
          </div>

          <button id="btn-toggle-cardio-embed" type="button" class="btn-ghost" style="padding:8px; font-size:11.5px; width:100%;">
            ${c.videoPanelOpen ? '▲ Masquer le lecteur vidéo intégré' : '📺 Regarder une vidéo YouTube ici (sur cet écran)'}
          </button>

          ${c.videoPanelOpen ? `
            <div class="subpanel stack-sm" style="padding:9px;">
              <div style="display:flex; gap:6px; align-items:center;">
                <input id="input-cardio-yt" type="url" class="form-input" style="padding:8px 10px; font-size:12px; flex:1; min-width:0;" placeholder="Colle un lien vidéo YouTube (docu, match, podcast…)" />
                <button id="btn-load-cardio-yt" type="button" class="btn btn-primary" style="width:auto; flex-shrink:0; padding:8px 12px; font-size:12px; white-space:nowrap;">▶ Lire</button>
              </div>
              ${c.embedVideoId ? `
                <div class="cardio-yt-wrap">
                  <iframe
                    src="https://www.youtube-nocookie.com/embed/${escapeHtml(c.embedVideoId)}?autoplay=1&rel=0"
                    title="Vidéo pendant la marche"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowfullscreen
                    style="width:100%; height:100%; border:0;"></iframe>
                </div>
              ` : `
                <div class="text-xs muted" style="font-size:11px;">
                  Astuce : colle un lien YouTube pour regarder directement au-dessus de ton ascension, ou clique sur <strong>▶️ Ouvrir YouTube</strong> (0 pub si tu as YouTube Premium) — ton chrono continue exactement à l’heure en arrière-plan !
                </div>
              `}
            </div>
          ` : ''}
        </section>

        <div id="cardio-active-demo"></div>
      </div>
    `;

    mountStudioDemo(document.getElementById('cardio-active-demo'), {
      img: cf.img,
      machine: cf.id === 'treadmill_incline' ? `Tapis incliné ${c.incline} % · ${c.speedKmh.toFixed(1)} km/h` : cf.machine,
      primaryMuscles: cf.primaryMuscles,
      secondaryMuscles: cf.secondaryMuscles,
      phases: cf.phases,
      tempo: null,
      alt: cf.name
    });

    const toggleHideBtn = document.getElementById('btn-toggle-hide-time');
    if (toggleHideBtn) {
      toggleHideBtn.addEventListener('click', () => {
        activeCardio.hideTime = !activeCardio.hideTime;
        persistActiveCardio();
        renderCardioActiveView();
      });
    }

    document.querySelectorAll('.cardio-summit-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCardio.summitId = btn.dataset.summit;
        activeCardio.milestoneBanner = '';
        persistActiveCardio();
        renderCardioActiveView();
      });
    });

    // Live incline / speed / duration controls (sur toutes les machines cardio)
    const updateCardioSettings = () => {
      activeCardio.kcalPerMin = calcCardioKcalPerMin(activeCardio.cardio.id, activeCardio.incline, activeCardio.speedKmh);
      finisherSelection.incline = activeCardio.incline;
      finisherSelection.speedKmh = activeCardio.speedKmh;
      finisherSelection.durationMin = Math.round(activeCardio.totalSec / 60);
      headerSubtitleEl.textContent = activeCardio.cardio.id === 'treadmill_incline'
        ? `Inclinaison ${activeCardio.incline}% · ${activeCardio.speedKmh.toFixed(1)} km/h`
        : `Cardio brûle-graisse · ${Math.round(activeCardio.totalSec / 60)} min`;
      persistActiveCardio();
      renderCardioActiveView();
    };
    const incM = document.getElementById('btn-c-inc-m');
    const incP = document.getElementById('btn-c-inc-p');
    const spdM = document.getElementById('btn-c-spd-m');
    const spdP = document.getElementById('btn-c-spd-p');
    const durM = document.getElementById('btn-c-dur-m');
    const durP = document.getElementById('btn-c-dur-p');
    if (incM) incM.addEventListener('click', () => { activeCardio.incline = Math.max(1, activeCardio.incline - 1); updateCardioSettings(); });
    if (incP) incP.addEventListener('click', () => { activeCardio.incline = Math.min(20, activeCardio.incline + 1); updateCardioSettings(); });
    if (spdM) spdM.addEventListener('click', () => { activeCardio.speedKmh = Math.max(2.0, +(activeCardio.speedKmh - 0.5).toFixed(1)); updateCardioSettings(); });
    if (spdP) spdP.addEventListener('click', () => { activeCardio.speedKmh = Math.min(9.0, +(activeCardio.speedKmh + 0.5).toFixed(1)); updateCardioSettings(); });
    if (durM) durM.addEventListener('click', () => {
      activeCardio.totalSec = Math.max(Math.ceil(activeCardio.elapsedSec) + 60, activeCardio.totalSec - 300);
      activeCardio.remainingSec = Math.max(0, activeCardio.totalSec - activeCardio.elapsedSec);
      updateCardioSettings();
    });
    if (durP) durP.addEventListener('click', () => {
      activeCardio.totalSec = Math.min(90 * 60, activeCardio.totalSec + 300);
      activeCardio.remainingSec = Math.max(0, activeCardio.totalSec - activeCardio.elapsedSec);
      updateCardioSettings();
    });

    // Video / Podcast & Notification alarm bindings
    const notifBtn = document.getElementById('btn-cardio-notif');
    if (notifBtn) {
      notifBtn.addEventListener('click', async () => {
        if (window.FORGE_EXTRAS && window.FORGE_EXTRAS.requestNativeNotificationPermission && (!activeCardio.notifEnabled || (typeof Notification !== 'undefined' && Notification.permission !== 'granted'))) {
          const permRes = await window.FORGE_EXTRAS.requestNativeNotificationPermission();
          activeCardio.notifEnabled = Boolean(permRes.granted);
          if (permRes.granted && window.FORGE_EXTRAS.sendNativeNotification) {
            window.FORGE_EXTRAS.sendNativeNotification('🔔 Alerte Cardio FORGE activée', 'Tu seras prévenu dès la fin de ton chrono cardio !', { tag: 'forge-cardio-armed' });
          }
        } else {
          activeCardio.notifEnabled = !activeCardio.notifEnabled;
        }
        renderCardioActiveView();
      });
    }

    const toggleVidBtn = document.getElementById('btn-toggle-cardio-embed');
    if (toggleVidBtn) {
      toggleVidBtn.addEventListener('click', () => {
        activeCardio.videoPanelOpen = !activeCardio.videoPanelOpen;
        renderCardioActiveView();
      });
    }

    const loadYtBtn = document.getElementById('btn-load-cardio-yt');
    if (loadYtBtn) {
      loadYtBtn.addEventListener('click', () => {
        const vid = extractYoutubeVideoId(document.getElementById('input-cardio-yt')?.value || '');
        if (vid) {
          activeCardio.embedVideoId = vid;
          renderCardioActiveView();
        }
      });
    }

    const canvas3d = document.getElementById('cardio-3d-canvas');
    if (canvas3d && window.FORGE_SUMMIT_3D) {
      activeSummit3d = window.FORGE_SUMMIT_3D.createController(canvas3d, c.summitId);
      activeSummit3d.setProgress(c.climbedMeters / summit.heightM, c.speedKmh, c.paused);
    }

    const previewMsBtn = document.getElementById('btn-preview-milestone');
    if (previewMsBtn) {
      previewMsBtn.addEventListener('click', () => {
        const sm = CARDIO_SUMMITS.find(s => s.id === activeCardio.summitId) || CARDIO_SUMMITS[0];
        const previewTarget = sm.milestones.find(ms => activeCardio.climbedMeters < ms.m) || sm.milestones[0];
        soundExerciseDone();
        triggerMilestoneBurstDom(activeCardio, sm, previewTarget, false);
      });
    }

    document.getElementById('btn-cardio-pause').addEventListener('click', (e) => {
      syncCardioClock(activeCardio);
      activeCardio.paused = !activeCardio.paused;
      activeCardio.lastTickMs = Date.now();
      persistActiveCardio();
      e.currentTarget.textContent = activeCardio.paused ? '▶ Reprendre' : '⏸ Pause';
      if (activeSummit3d) activeSummit3d.setProgress(activeCardio.climbedMeters / summit.heightM, activeCardio.speedKmh, activeCardio.paused);
    });
    document.getElementById('btn-cardio-finish').addEventListener('click', completeCardioSession);
    const saveExitBtn = document.getElementById('btn-cardio-save-exit');
    if (saveExitBtn) {
      saveExitBtn.addEventListener('click', () => {
        if (!activeCardio) return;
        syncCardioClock(activeCardio);
        persistActiveCardio();
        if (activeCardio.intervalId) clearInterval(activeCardio.intervalId);
        if (activeCardio.burstTimeoutId) clearTimeout(activeCardio.burstTimeoutId);
        destroySummit3d();
        activeCardio = null;
        renderTodayView();
      });
    }
    updateCardioLiveDom();
  }

  function updateCardioLiveDom() {
    if (!activeCardio) return;
    const c = activeCardio;
    const summit = CARDIO_SUMMITS.find(s => s.id === c.summitId) || CARDIO_SUMMITS[0];
    const climbM = Math.round(c.climbedMeters);
    const summitPct = Math.min(100, Math.round((c.climbedMeters / summit.heightM) * 100));
    const nextMsIdx = summit.milestones.findIndex(ms => c.climbedMeters < ms.m);
    const nextMs = nextMsIdx >= 0 ? summit.milestones[nextMsIdx] : summit.milestones[summit.milestones.length - 1];
    const prevMsM = nextMsIdx > 0 ? summit.milestones[nextMsIdx - 1].m : 0;
    const nextMsSpan = Math.max(1, nextMs.m - prevMsM);
    const nextMsPct = nextMsIdx < 0 ? 100 : Math.min(100, Math.max(0, Math.round(((c.climbedMeters - prevMsM) / nextMsSpan) * 100)));
    const liveKcal = Math.round(c.burnedKcal);
    const endClock = formatEndClock(c.remainingSec * 1000);

    if (activeSummit3d) {
      activeSummit3d.setSummit(c.summitId);
      activeSummit3d.setProgress(c.climbedMeters / summit.heightM, c.speedKmh, c.paused);
    }

    const clockEl = document.getElementById('cardio-clock');
    const kcalEl = document.getElementById('cardio-live-kcal');
    const ringEl = document.getElementById('cardio-ring');
    const climbMiniEl = document.getElementById('cardio-climb-mini');
    const climbValEl = document.getElementById('cardio-climb-val');
    const summitPctEl = document.getElementById('cardio-summit-pct');
    const nextMsEl = document.getElementById('cardio-next-ms');
    const nextMsBarEl = document.getElementById('cardio-next-ms-bar');
    const msBannerEl = document.getElementById('cardio-milestone-banner');
    const endClockEl = document.getElementById('cardio-end-clock');
    const endClock2El = document.getElementById('cardio-end-clock-2');

    if (clockEl) clockEl.textContent = formatClock(Math.ceil(c.remainingSec));
    if (kcalEl) kcalEl.textContent = c.hideTime ? `${liveKcal} kcal` : `${liveKcal} kcal brûlées`;
    if (climbMiniEl) climbMiniEl.textContent = `⛰️ +${climbM} m · ${summit.icon} ${summitPct}%`;
    if (climbValEl) climbValEl.innerHTML = `+${climbM} m <span>D+</span>`;
    if (summitPctEl) summitPctEl.textContent = `${summitPct}%`;
    if (nextMsEl) nextMsEl.innerHTML = `🎯 Cap : <strong>${escapeHtml(nextMs.label)}</strong>`;
    if (nextMsBarEl) nextMsBarEl.style.width = `${nextMsPct}%`;
    if (endClockEl) endClockEl.textContent = `🔔 Fin ~${endClock}`;
    if (endClock2El) endClock2El.textContent = endClock;
    if (msBannerEl && c.milestoneBanner) {
      msBannerEl.textContent = c.milestoneBanner;
      msBannerEl.classList.remove('hidden');
    }

    // Update milestone pills live
    summit.milestones.forEach((ms, idx) => {
      const done = c.climbedMeters >= ms.m;
      const isCurrent = idx === nextMsIdx;
      const pill = document.querySelector(`.summit-ms-pill[data-mspill="${idx}"]`);
      if (pill) {
        const wasDone = pill.classList.contains('done');
        pill.classList.toggle('done', done);
        pill.classList.toggle('current', !done && isCurrent);
        const ico = pill.querySelector('.summit-ms-icon');
        if (ico) ico.textContent = done ? '✓' : (idx === summit.milestones.length - 1 ? '🏆' : (isCurrent ? '🔥' : '🔒'));
        if (done && !wasDone) {
          pill.classList.add('just-unlocked');
          setTimeout(() => pill.classList.remove('just-unlocked'), 1100);
        }
      }
    });

    if (ringEl) {
      const ratio = c.totalSec > 0 ? c.remainingSec / c.totalSec : 0;
      ringEl.style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, ratio)))).toFixed(2);
    }
  }

  function completeCardioSession() {
    if (!activeCardio) return;
    destroySummit3d();
    syncCardioClock(activeCardio);
    clearInterval(activeCardio.intervalId);
    if (activeCardio.burstTimeoutId) clearTimeout(activeCardio.burstTimeoutId);
    const c = activeCardio;
    const minsDone = Math.max(1, c.elapsedSec / 60);
    const cardioKcal = Math.round(c.burnedKcal || (minsDone * c.kcalPerMin));
    const climbM = Math.round(c.climbedMeters || 0);
    const label = c.cardio.id === 'treadmill_incline'
      ? `Tapis ${c.incline}% · ${c.speedKmh.toFixed(1)} km/h (+${climbM} m D+ · ${Math.round(minsDone)} min)`
      : `${c.cardio.name} (${Math.round(minsDone)} min)`;
    const res = { label, durationSec: Math.max(60, Math.round(c.elapsedSec)), kcal: cardioKcal, standalone: c.standalone };
    activeCardio = null;
    clearActiveCardioDraft();
    finishAllAndShowSummary(res);
  }

  /* ============================================================
     12B. ABDOS EXPRESS 5 MIN GUIDED 3D ANIMATED CIRCUIT
     ============================================================ */
  let activeAbs = null;

  function buildAbsQueue() {
    const queue = [];
    for (let r = 1; r <= ABS_CIRCUIT.rounds; r++) {
      ABS_CIRCUIT.exercises.forEach(exo => queue.push({ round: r, exo }));
    }
    return queue;
  }

  function startAbsTickLoop() {
    if (!activeAbs) return;
    if (activeAbs.intervalId) clearInterval(activeAbs.intervalId);
    activeAbs._persistTick = 0;
    activeAbs.intervalId = setInterval(() => {
      if (!activeAbs || activeAbs.paused) return;
      activeAbs.elapsedSec += 1;
      activeAbs.remainingSec = Math.max(0, activeAbs.remainingSec - 1);

      activeAbs._persistTick = (activeAbs._persistTick || 0) + 1;
      if (activeAbs._persistTick % 5 === 0) persistActiveAbs();

      if (activeAbs.phase === 'work' && !activeAbs.tenSecCueDone && activeAbs.remainingSec === 10) {
        activeAbs.tenSecCueDone = true;
        playCoachClip('coach_abs_10s', 'Plus que 10 secondes, serre fort les abdos !');
      }
      if (activeAbs.remainingSec > 0 && activeAbs.remainingSec <= 3) soundCountdownTick();
      updateAbsLiveDom();
      if (activeAbs.remainingSec <= 0) advanceAbsPhase();
    }, 1000);
  }

  function startAbsCircuit(standalone = false) {
    clearPlayers();
    destroySummit3d();
    if (activeCardio?.intervalId) { clearInterval(activeCardio.intervalId); activeCardio = null; }
    if (activeAbs?.intervalId) clearInterval(activeAbs.intervalId);
    if (standalone) activeWorkout = null;

    ensureAudio();
    requestWakeLock();

    const queue = buildAbsQueue();

    activeAbs = {
      standalone,
      queue,
      stepIdx: 0,
      phase: 'work', // 'work' | 'rest'
      phaseTotalSec: ABS_CIRCUIT.workSec,
      remainingSec: ABS_CIRCUIT.workSec,
      elapsedSec: 0,
      paused: false,
      tenSecCueDone: false,
      intervalId: null
    };

    persistActiveAbs();
    currentView = 'abs_active';
    setNavState('today', false);
    headerTitleEl.textContent = 'Abdos Express 5 min';
    headerSubtitleEl.textContent = `Tour 1/${ABS_CIRCUIT.rounds} · 3D Animé`;

    preloadCoachClips([
      'coach_abs_10s', 'coach_abs_rest_bicycle', 'coach_abs_rest_leg_raise',
      'coach_abs_rest_mountain', 'coach_abs_rest_plank', 'coach_abs_go_bicycle',
      'coach_abs_go_leg_raise', 'coach_abs_go_mountain', 'coach_abs_round2', 'coach_done_bonus'
    ]);
    soundSetDone();
    playCoachClip('coach_abs_start', `C'est parti pour Abdos Express ! 30 secondes de ${queue[0].exo.name} !`);
    renderAbsCircuitView();
    startAbsTickLoop();
  }

  function resumeAbsDraft() {
    const d = appState.activeAbsDraft;
    if (!d) {
      clearActiveAbsDraft();
      renderTodayView();
      return;
    }
    clearPlayers();
    destroySummit3d();
    if (activeCardio?.intervalId) { clearInterval(activeCardio.intervalId); activeCardio = null; }
    if (activeAbs?.intervalId) clearInterval(activeAbs.intervalId);

    ensureAudio();
    requestWakeLock();
    if (!d.standalone) restoreWorkoutSilentlyFromDraft();

    const queue = buildAbsQueue();
    const safeIdx = Math.max(0, Math.min(queue.length - 1, Number(d.stepIdx) || 0));
    const safePhase = d.phase === 'rest' ? 'rest' : 'work';
    const phaseTotalSec = Number(d.phaseTotalSec) || (safePhase === 'work' ? ABS_CIRCUIT.workSec : ABS_CIRCUIT.restSec);

    activeAbs = {
      standalone: Boolean(d.standalone),
      queue,
      stepIdx: safeIdx,
      phase: safePhase,
      phaseTotalSec,
      remainingSec: Math.max(1, Math.min(phaseTotalSec, Number(d.remainingSec) || phaseTotalSec)),
      elapsedSec: Math.max(0, Number(d.elapsedSec) || 0),
      paused: Boolean(d.paused),
      tenSecCueDone: Boolean(d.tenSecCueDone),
      intervalId: null
    };

    persistActiveAbs();
    const curItem = activeAbs.queue[activeAbs.stepIdx];
    currentView = 'abs_active';
    setNavState('today', false);
    headerTitleEl.textContent = 'Abdos Express 5 min';
    headerSubtitleEl.textContent = `Tour ${curItem.round}/${ABS_CIRCUIT.rounds} · Bloc ${activeAbs.stepIdx + 1}/${activeAbs.queue.length}`;

    preloadCoachClips([
      'coach_abs_10s', 'coach_abs_rest_bicycle', 'coach_abs_rest_leg_raise',
      'coach_abs_rest_mountain', 'coach_abs_rest_plank', 'coach_abs_go_bicycle',
      'coach_abs_go_leg_raise', 'coach_abs_go_mountain', 'coach_abs_round2', 'coach_done_bonus'
    ]);
    renderAbsCircuitView();
    startAbsTickLoop();
  }

  const ABS_REST_CLIPS = {
    abs_bicycle: 'coach_abs_rest_bicycle',
    abs_leg_raise: 'coach_abs_rest_leg_raise',
    abs_mountain_climber: 'coach_abs_rest_mountain',
    abs_plank: 'coach_abs_rest_plank'
  };
  const ABS_GO_CLIPS = {
    abs_bicycle: 'coach_abs_go_bicycle',
    abs_leg_raise: 'coach_abs_go_leg_raise',
    abs_mountain_climber: 'coach_abs_go_mountain',
    abs_plank: 'coach_abs_round2'
  };

  function advanceAbsPhase() {
    if (!activeAbs) return;
    if (activeAbs.phase === 'work') {
      if (activeAbs.stepIdx >= activeAbs.queue.length - 1) {
        completeAbsCircuit();
        return;
      }
      activeAbs.phase = 'rest';
      activeAbs.phaseTotalSec = ABS_CIRCUIT.restSec;
      activeAbs.remainingSec = ABS_CIRCUIT.restSec;
      activeAbs.tenSecCueDone = false;
      persistActiveAbs();
      soundExerciseDone();
      const nextItem = activeAbs.queue[activeAbs.stepIdx + 1];
      playCoachClip(ABS_REST_CLIPS[nextItem.exo.id] || 'coach_abs_rest_plank', `Repos 10 secondes ! Prochain exercice : ${nextItem.exo.name}.`);
      renderAbsCircuitView();
    } else {
      activeAbs.stepIdx += 1;
      activeAbs.phase = 'work';
      activeAbs.phaseTotalSec = ABS_CIRCUIT.workSec;
      activeAbs.remainingSec = ABS_CIRCUIT.workSec;
      activeAbs.tenSecCueDone = false;
      persistActiveAbs();
      const curItem = activeAbs.queue[activeAbs.stepIdx];
      headerSubtitleEl.textContent = `Tour ${curItem.round}/${ABS_CIRCUIT.rounds} · Bloc ${activeAbs.stepIdx + 1}/${activeAbs.queue.length}`;
      soundRestFinished(undefined, undefined, true);
      if (activeAbs.stepIdx === ABS_CIRCUIT.exercises.length) {
        playCoachClip('coach_abs_round2', `Deuxième et dernier tour ! 30 secondes de ${curItem.exo.name}, donne tout !`);
      } else {
        playCoachClip(ABS_GO_CLIPS[curItem.exo.id] || 'coach_abs_start', `C'est parti ! 30 secondes de ${curItem.exo.name} !`);
      }
      renderAbsCircuitView();
    }
  }

  function renderAbsCircuitView() {
    clearPlayers();
    if (!activeAbs) return renderTodayView();
    const a = activeAbs;
    const isWork = a.phase === 'work';
    const curItem = a.queue[a.stepIdx];
    const nextItem = a.queue[a.stepIdx + 1] || null;
    const displayExo = isWork ? curItem.exo : (nextItem ? nextItem.exo : curItem.exo);
    const liveKcal = calcAbsCircuitKcal(a.elapsedSec);

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        <div class="row-between">
          <span class="badge ${isWork ? 'badge-primary' : 'badge-success'}">
            ${isWork ? `🔥 EFFORT · Tour ${curItem.round}/${ABS_CIRCUIT.rounds}` : '💨 RÉCUP 10 s · Prépare la suite'}
          </span>
          <span class="text-xs muted tabular" style="font-weight:800;">Bloc ${a.stepIdx + 1}/${a.queue.length}</span>
        </div>

        <div class="abs-step-dots">
          ${a.queue.map((_, idx) => `
            <span class="abs-step-dot ${idx < a.stepIdx ? 'done' : idx === a.stepIdx ? 'active' : ''}"></span>
          `).join('')}
        </div>

        <section class="card abs-stage-card ${isWork ? 'phase-work' : 'phase-rest'} stack-md" style="text-align:center;">
          <div>
            <div class="text-xs muted" style="font-weight:700;">
              ${isWork ? 'Exercice en cours' : 'Prochain exercice dans quelques secondes'}
            </div>
            <h2 class="h2" style="margin-top:4px;">${displayExo.name}</h2>
          </div>

          <div class="ring-wrap" style="width:168px; height:168px;">
            <svg class="ring-svg" viewBox="0 0 200 200">
              <circle cx="100" cy="100" r="88" fill="none" stroke="var(--border)" stroke-width="11"></circle>
              <circle id="abs-ring" cx="100" cy="100" r="88" fill="none" stroke="${isWork ? 'var(--primary)' : 'var(--success)'}" stroke-width="11" stroke-linecap="round" stroke-dasharray="552.92" stroke-dashoffset="0" class="ring-progress"></circle>
            </svg>
            <div class="ring-center">
              <div id="abs-clock" class="ring-time tabular" style="font-size:44px;">${a.remainingSec}s</div>
              <div id="abs-live-kcal" class="text-xs ${isWork ? 'text-primary' : 'text-success'} tabular" style="font-weight:800; margin-top:4px;">
                ${isWork ? `🔥 ${liveKcal} kcal` : 'Respire & place-toi'}
              </div>
            </div>
          </div>

          <div class="grid-3">
            <button id="btn-abs-pause" type="button" class="btn btn-secondary" style="padding:10px 6px; font-size:12px;">${a.paused ? 'Reprendre' : 'Pause'}</button>
            <button id="btn-abs-next" type="button" class="btn btn-secondary" style="padding:10px 6px; font-size:12px;">Suivant →</button>
            <button id="btn-abs-finish" type="button" class="btn btn-success" style="padding:10px 6px; font-size:12px;">Valider ✓</button>
          </div>
          <button id="btn-abs-save-exit" type="button" class="btn-ghost muted" style="width:100%; padding:8px; font-size:11.5px;">
            ⏸ Quitter l’écran (circuit sauvegardé)
          </button>
        </section>

        <div id="abs-active-demo"></div>

        <section class="card card-compact stack-sm">
          <span class="eyebrow">Repères techniques</span>
          ${displayExo.tips.map(t => `<div class="text-xs muted" style="display:flex; gap:6px;"><span class="text-primary">•</span><span>${t}</span></div>`).join('')}
        </section>
      </div>
    `;

    mountStudioDemo(document.getElementById('abs-active-demo'), {
      img: displayExo.img,
      machine: displayExo.machine,
      primaryMuscles: displayExo.primaryMuscles,
      secondaryMuscles: displayExo.secondaryMuscles,
      phases: displayExo.phases,
      tempo: null,
      alt: displayExo.name
    });

    document.getElementById('btn-abs-pause').addEventListener('click', (e) => {
      if (!activeAbs) return;
      activeAbs.paused = !activeAbs.paused;
      persistActiveAbs();
      e.currentTarget.textContent = activeAbs.paused ? 'Reprendre' : 'Pause';
    });
    document.getElementById('btn-abs-next').addEventListener('click', advanceAbsPhase);
    document.getElementById('btn-abs-finish').addEventListener('click', completeAbsCircuit);
    const absSaveExitBtn = document.getElementById('btn-abs-save-exit');
    if (absSaveExitBtn) {
      absSaveExitBtn.addEventListener('click', () => {
        if (!activeAbs) return;
        activeAbs.paused = true;
        persistActiveAbs();
        if (activeAbs.intervalId) clearInterval(activeAbs.intervalId);
        activeAbs = null;
        renderTodayView();
      });
    }
    updateAbsLiveDom();
  }

  function updateAbsLiveDom() {
    if (!activeAbs) return;
    const a = activeAbs;
    const clockEl = document.getElementById('abs-clock');
    const kcalEl = document.getElementById('abs-live-kcal');
    const ringEl = document.getElementById('abs-ring');
    if (clockEl) clockEl.textContent = `${a.remainingSec}s`;
    if (kcalEl && a.phase === 'work') kcalEl.textContent = `🔥 ${calcAbsCircuitKcal(a.elapsedSec)} kcal`;
    if (ringEl) {
      const ratio = a.phaseTotalSec > 0 ? a.remainingSec / a.phaseTotalSec : 0;
      ringEl.style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, ratio)))).toFixed(2);
    }
  }

  function completeAbsCircuit() {
    if (!activeAbs) return;
    clearInterval(activeAbs.intervalId);
    const a = activeAbs;
    const durSec = Math.max(60, a.elapsedSec);
    const kcal = Math.max(15, calcAbsCircuitKcal(durSec));
    const res = {
      label: `Abdos Express (${Math.max(1, Math.round(durSec / 60))} min · 3D guidé)`,
      durationSec: durSec,
      kcal,
      standalone: a.standalone
    };
    activeAbs = null;
    clearActiveAbsDraft();
    finishAllAndShowSummary(res);
  }

  /* ============================================================
     13. CELEBRATION SUMMARY ("BRAVO ! 🔥") + 1RM HISTORY RECORDING
     ============================================================ */
  function finishAllAndShowSummary(cardioResult) {
    stopRestTimer();
    clearPlayers();
    releaseWakeLock();
    if (workoutElapsedInterval) clearInterval(workoutElapsedInterval);

    const session = activeWorkout;
    const shortDate = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    let strengthDurationSec = 0;
    let setsDone = 0;
    let volumeKg = 0;
    let strengthKcal = 0;
    const prs = [];
    const nextForecasts = [];
    const exercisesSummary = [];

    if (session) {
      strengthDurationSec = Math.max(60, Math.floor((Date.now() - session.startedAt) / 1000));
      session.logs.forEach(l => {
        const ex = EXERCISES[l.exerciseId];
        const variant = getVariantObj(l.exerciseId, l.variantId);
        const pref = getExPref(l.exerciseId, l.restSec);
        let sessionBest1RM = 0;
        let allHit = true;
        let anyEasy = false;

        l.sets.forEach(s => {
          if (s.done) {
            setsDone += 1;
            const mult = variant.equipmentType === 'dumbbell' && variant.unitLabel === 'par haltère' ? 2 : 1;
            volumeKg += Math.round(s.weight * mult * s.reps);
            const e1rm = estimate1RM(s.weight, s.reps);
            if (e1rm > sessionBest1RM) sessionBest1RM = e1rm;
            if (s.reps < s.targetReps || s.rpe === 'hard') allHit = false;
            if (s.rpe === 'easy') anyEasy = true;
          }
        });

        if (sessionBest1RM > 0) {
          appState.oneRmHistory[l.exerciseId] = appState.oneRmHistory[l.exerciseId] || [];
          appState.oneRmHistory[l.exerciseId].push({ date: shortDate, oneRm: sessionBest1RM, variant: variant.label });
          if (appState.oneRmHistory[l.exerciseId].length > 30) appState.oneRmHistory[l.exerciseId].shift();
        }

        if (sessionBest1RM > pref.best1RM && sessionBest1RM > 0) {
          prs.push({ name: `${ex.name} (${variant.label})`, value: sessionBest1RM, prev: pref.best1RM });
        }

        const shouldBump = allHit || anyEasy;
        const nextStart = shouldBump ? +(l.startWeight + variant.stepKg).toFixed(1) : l.startWeight;
        const doneSets = l.sets.filter(s => s.done);
        const lastSetsSummary = doneSets.length ? doneSets.map(s => `${s.weight}kg`).join(' → ') : '';
        const lastMaxWeight = doneSets.length ? Math.max(...doneSets.map(s => s.weight)) : 0;
        if (doneSets.length > 0) {
          exercisesSummary.push({
            name: ex.name,
            variant: variant.label,
            sets: doneSets.length,
            maxWeight: lastMaxWeight
          });
        }
        saveExPref(l.exerciseId, { variantId: l.variantId, mode: l.mode, restSec: l.restSec });
        saveVariantData(l.exerciseId, l.variantId, {
          startWeight: l.startWeight,
          best1RM: Math.max(pref.best1RM, sessionBest1RM),
          nextSuggestedStart: nextStart,
          ...(lastSetsSummary ? { lastSetsSummary, lastDate: shortDate, lastMaxWeight } : {})
        });

        nextForecasts.push({ name: `${ex.name} · ${variant.label}`, todayStart: l.startWeight, nextStart, bumped: shouldBump });
      });

      strengthKcal = calcStrengthKcal(strengthDurationSec, session.plan.metStrength, setsDone);
      if (!session.plan.isBonus) {
        appState.completedThisWeek[session.plan.id] = Date.now();
      }
    }

    const cardioKcal = cardioResult ? cardioResult.kcal : 0;
    const totalKcal = strengthKcal + cardioKcal;
    const totalDurationSec = strengthDurationSec + (cardioResult ? cardioResult.durationSec : 0);

    const weekWorkouts = getActiveWeekPlan().filter(d => d.type === 'workout');
    const weekDoneCount = weekWorkouts.filter(d => Boolean(appState.completedThisWeek[d.id])).length;
    const weekComplete = Boolean(session) && weekDoneCount >= weekWorkouts.length;

    const historyEntry = {
      id: 'h_' + Date.now(),
      timestamp: Date.now(),
      planId: session ? session.plan.id : null,
      title: session ? session.plan.title : (cardioResult ? cardioResult.label : 'Cardio Brûle-Graisse'),
      dayName: session ? session.plan.dayName : new Date().toLocaleDateString('fr-FR', { weekday: 'long' }),
      date: new Date().toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }),
      durationSec: totalDurationSec,
      setsDone,
      volumeKg,
      strengthKcal,
      cardioKcal,
      cardioDurationSec: cardioResult ? (cardioResult.durationSec || 0) : 0,
      totalKcal,
      cardioLabel: cardioResult ? cardioResult.label : null,
      exercisesSummary,
      prsCount: prs.length,
      weekBadge: session ? `Séance ${weekDoneCount}/${weekWorkouts.length} sem.` : 'Bonus FORGE'
    };

    markTodayActive();
    clearActiveWorkoutDraft();
    clearActiveCardioDraft();
    clearActiveAbsDraft();
    appState.history.unshift(historyEntry);
    if (appState.history.length > 60) appState.history.pop();
    saveState();

    soundCelebration(Boolean(cardioResult), weekComplete);
    activeWorkout = null;
    currentView = 'summary';
    headerTitleEl.textContent = weekComplete
      ? `🏆 SEMAINE ${weekWorkouts.length}/${weekWorkouts.length} COMPLÈTE !`
      : (cardioResult ? 'FÉLICITATIONS ! Muscu + Bonus' : 'FÉLICITATIONS ! Séance finie');
    headerSubtitleEl.textContent = `${totalKcal} kcal consommées`;
    setNavState('today', true);

    const userName = appState.profile.name ? ` ${escapeHtml(appState.profile.name)}` : '';
    const confettiColors = ['#e53935', '#22c55e', '#f59e0b', '#38bdf8', '#ffffff'];
    const confettiHtml = Array.from({ length: weekComplete ? 24 : 18 }).map((_, i) => {
      const left = 5 + (i * 4.3) % 90;
      const delay = ((i % 6) * 0.14).toFixed(2);
      return `<span class="confetti-piece" style="left:${left}%; animation-delay:${delay}s; background:${confettiColors[i % confettiColors.length]};"></span>`;
    }).join('');

    const headlineText = weekComplete
      ? `FÉLICITATIONS${userName.toUpperCase()} ! 🏆`
      : cardioResult
        ? `FÉLICITATIONS${userName.toUpperCase()} ! 🔥`
        : `Félicitations${userName}, tu as fini ! 💪`;

    const subMessage = weekComplete
      ? `Incroyable ! Tu as validé les ${weekWorkouts.length} séances de la semaine. Repose-toi bien, tes muscles se construisent maintenant !`
      : (cardioResult && session
        ? 'Muscu + bonus bouclés ! Ta courbe de force et tes calories ont été mises à jour.'
        : cardioResult
        ? 'Session bonus validée avec brio !'
        : 'Séance cochée dans ton planning et prochaines charges recalculées automatiquement.');

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        <section class="card confetti-stage stack-md" style="text-align:center; border-color:${weekComplete || cardioResult ? 'rgba(34,197,94,0.55)' : 'var(--border-strong)'};">
          ${confettiHtml}
          <div style="width:62px; height:62px; margin:0 auto; border-radius:18px; display:flex; align-items:center; justify-content:center; font-size:28px;" class="badge-success">
            ${weekComplete || cardioResult ? '🏆' : '🎉'}
          </div>
          <div>
            <h2 class="h2">${headlineText}</h2>
            <p class="text-xs muted" style="margin:6px 0 0;">
              ${subMessage}
            </p>
          </div>

          ${session ? `
            <div class="coach-banner ${weekComplete ? 'badge-success' : 'badge-primary'}" style="text-align:center; font-weight:800;">
              ${weekComplete
                ? `🏆 SEMAINE ${weekWorkouts.length}/${weekWorkouts.length} COMPLÈTE ! Objectif hebdomadaire explosé !`
                : `🔥 Séance ${weekDoneCount}/${weekWorkouts.length} de la semaine validée — plus que ${weekWorkouts.length - weekDoneCount} pour le sans-faute !`}
            </div>
          ` : ''}

          <div class="subpanel" style="border-color:rgba(229,57,53,0.4); background:rgba(229,57,53,0.08);">
            <div class="eyebrow text-primary">Calories consommées (${appState.profile.weightKg} kg)</div>
            <div class="tabular" style="font-size:34px; font-weight:900; margin-top:4px; line-height:1.1;">
              ${totalKcal} <span style="font-size:16px; color:var(--muted);">kcal</span>
            </div>
            ${strengthKcal > 0 && cardioKcal > 0 ? `
              <div class="text-xs muted" style="margin-top:6px;">
                Muscu : <strong style="color:var(--fg);">${strengthKcal} kcal</strong> · Bonus : <strong class="text-success">+${cardioKcal} kcal</strong>
              </div>
            ` : ''}
            ${cardioResult ? `<div class="text-xs text-success" style="margin-top:4px; font-weight:700;">${cardioResult.label}</div>` : ''}
          </div>

          <div class="grid-3">
            <div class="subpanel" style="padding:10px 6px;"><div class="text-xs muted">Durée</div><div class="tabular" style="font-weight:900; font-size:15px;">${formatClock(totalDurationSec)}</div></div>
            <div class="subpanel" style="padding:10px 6px;"><div class="text-xs muted">Séries</div><div class="tabular" style="font-weight:900; font-size:15px;">${setsDone}</div></div>
            <div class="subpanel" style="padding:10px 6px;"><div class="text-xs muted">Volume</div><div class="tabular" style="font-weight:900; font-size:15px;">${volumeKg.toLocaleString('fr-FR')} kg</div></div>
          </div>

          <button id="btn-share-story-card" type="button" class="btn btn-primary" style="background:linear-gradient(135deg, #e53935 0%, #c026d3 100%);">
            <span>📸</span>
            <span>Partager en Story Insta / WhatsApp</span>
          </button>
        </section>

        ${prs.length > 0 ? `
          <section class="card card-compact stack-sm badge-primary">
            <div class="eyebrow" style="color:#ff6b6b;">Nouveaux records 1RM estimé 🏆</div>
            ${prs.map(p => `
              <div class="row-between text-xs" style="font-weight:700;">
                <span>${p.name}</span>
                <span class="tabular">${p.value} kg ${p.prev > 0 ? `(+${p.value - p.prev} kg)` : ''}</span>
              </div>
            `).join('')}
          </section>
        ` : ''}

        ${nextForecasts.length > 0 ? `
          <section class="card card-compact stack-sm">
            <span class="eyebrow">Prochaine séance conseillée (surcharge auto)</span>
            ${nextForecasts.map(f => `
              <div class="row-between text-xs" style="padding:7px 0; border-bottom:1px solid var(--border);">
                <div class="min-w-0"><div class="truncate" style="font-weight:700;">${f.name}</div><div class="muted">Aujourd’hui : ${f.todayStart} kg</div></div>
                <div class="tabular" style="font-weight:900; flex-shrink:0; color:${f.bumped ? 'var(--success)' : 'var(--fg)'};">${f.nextStart} kg ${f.bumped ? '↑' : '='}</div>
              </div>
            `).join('')}
          </section>
        ` : ''}

        ${(!cardioResult || cardioResult.cardioId !== 'cooldown_mobility') ? `
          <section class="card card-compact stack-sm" style="border-color:rgba(56,189,248,0.4); background:linear-gradient(180deg, rgba(56,189,248,0.08), var(--bg-elevated));">
            <div class="row-between">
              <div class="eyebrow" style="color:#38bdf8;">🧘 Anti-courbatures · 3 min</div>
              <span class="badge" style="color:#7dd3fc;">Optionnel</span>
            </div>
            <div class="text-xs muted" style="line-height:1.4;">
              Fais redescendre le rythme et relâche les muscles travaillés aujourd’hui pour limiter les grosses courbatures demain.
            </div>
            <button id="btn-summary-cooldown" type="button" class="btn btn-secondary" style="border-color:rgba(56,189,248,0.45); color:#e0f2fe;">
              🧘 Lancer le retour au calme ciblé (3 min)
            </button>
          </section>
        ` : ''}

        <div class="stack-sm">
          <button id="btn-summary-home" type="button" class="btn btn-primary">Retour à Aujourd’hui</button>
          <button id="btn-summary-undo-test" type="button" class="btn btn-secondary muted" style="padding:10px; font-size:12px;">
            🗑️ C’était juste un test — annuler cette séance
          </button>
        </div>
      </div>
    `;

    const summaryCooldownBtn = document.getElementById('btn-summary-cooldown');
    if (summaryCooldownBtn) {
      summaryCooldownBtn.addEventListener('click', () => {
        const zones = (session && session.plan && window.FORGE_RECOVERY)
          ? window.FORGE_RECOVERY.detectPlanZones(session.plan, EXERCISES)
          : ['quads', 'calves', 'back'];
        startGuidedRecovery('cooldown', zones, 'today', {
          title: 'Retour au Calme · 3 min',
          subtitle: session && session.plan ? `Ciblé ${session.plan.title}` : 'Jambes & mollets post-tapis'
        });
      });
    }
    document.getElementById('btn-share-story-card').addEventListener('click', () => openStoryShareModal(historyEntry));
    document.getElementById('btn-summary-home').addEventListener('click', renderTodayView);
    const undoTestBtn = document.getElementById('btn-summary-undo-test');
    if (undoTestBtn) {
      undoTestBtn.addEventListener('click', () => {
        if (undoTestBtn.dataset.armed !== '1') {
          undoTestBtn.dataset.armed = '1';
          undoTestBtn.textContent = '⚠️ Cliquer encore pour supprimer (restaurable dans Perf & 1RM)';
          undoTestBtn.style.borderColor = 'rgba(229,57,53,0.55)';
          undoTestBtn.style.color = '#fca5a5';
          return;
        }
        deleteHistoryEntry(historyEntry.id);
        renderTodayView();
      });
    }
  }

  /* ============================================================
     14. CATALOG VIEW (47 3D DEMOS)
     ============================================================ */
  let catalogFilter = 'Tous';

  function renderCatalogView() {
    clearPlayers();
    currentView = 'catalog';
    currentTab = 'routine';
    const allExos = Object.values(EXERCISES);
    const totalVariants = allExos.reduce((s, e) => s + (e.variants ? e.variants.length : 1), 0);
    const totalDemos = totalVariants + ABS_CIRCUIT.exercises.length + Object.keys(CARDIO_FINISHERS).length;
    headerTitleEl.textContent = 'Bibliothèque 3D';
    headerSubtitleEl.textContent = `${allExos.length} exercices · ${totalDemos} démos 3D`;
    setNavState('routine', true);

    const filtered = catalogFilter === 'Tous' ? allExos
      : catalogFilter === 'Cardio' ? []
      : allExos.filter(e => e.category.startsWith(catalogFilter));

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        <div class="row-between" style="gap:8px;">
          <button id="btn-cat-back-routine" type="button" class="btn-ghost" style="padding:7px 11px; font-size:12px;">← Retour Routine</button>
          <span class="badge">${allExos.length} exos · ${totalDemos} 3D</span>
        </div>

        <button id="btn-cat-custom-builder" type="button" class="card card-compact row-between" style="width:100%; text-align:left; border-color:rgba(255,107,43,0.45); background:linear-gradient(135deg, rgba(255,107,43,0.14), var(--bg-elevated)); cursor:pointer;">
          <div class="min-w-0">
            <div class="text-sm" style="font-weight:900; color:#ffb894;">🛠️ Créer ma séance sur mesure</div>
            <div class="text-xs muted truncate">Pioche tes exercices parmi les ${allExos.length} démos 3D et lance en 1 clic</div>
          </div>
          <span class="badge badge-primary" style="flex-shrink:0;">Créer →</span>
        </button>

        <div class="chip-row no-scrollbar">
          ${['Tous', 'Haut', 'Bas', 'Abdos', 'Cardio'].map(f => `
            <button type="button" data-filter="${f}" class="cat-filter-btn chip ${catalogFilter === f ? 'active' : ''}">
              ${f === 'Tous' ? `Tout (${allExos.length})` : f === 'Haut' ? 'Haut du corps' : f === 'Bas' ? 'Bas & Fessiers' : f === 'Abdos' ? 'Abdos' : 'Cardio (3)'}
            </button>
          `).join('')}
        </div>

        ${filtered.length > 0 ? `
          <div class="stack-sm">
            ${filtered.map(ex => {
              const pref = getExPref(ex.id);
              return `
                <button type="button" data-ex-id="${ex.id}" data-var-id="${pref.variantId}" class="cat-exo-btn card card-compact" style="text-align:left; display:flex; align-items:center; gap:12px;">
                  <img src="${pref.variant.img}" alt="${ex.name}" class="exo-thumb" style="width:82px; height:54px;" loading="lazy" />
                  <div class="min-w-0" style="flex:1;">
                    <div class="text-sm truncate" style="font-weight:800;">${ex.name}</div>
                    <div class="text-xs muted truncate">${ex.primaryMuscles.join(' · ')}</div>
                    <div style="display:flex; gap:6px; align-items:center; margin-top:5px;">
                      <span class="badge">${ex.variants.length} variantes</span>
                      <span class="text-xs text-primary truncate" style="font-weight:700;">${pref.variant.label}</span>
                    </div>
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        ` : ''}

        ${(catalogFilter === 'Tous' || catalogFilter === 'Abdos') ? `
          <div class="stack-sm">
            <div class="row-between" style="padding:0 2px;">
              <span class="eyebrow">Abdos Express 5 min (3D Animé)</span>
              <button id="btn-cat-start-abs" type="button" class="text-xs text-success" style="font-weight:800;">▶ Lancer 5 min</button>
            </div>
            ${ABS_CIRCUIT.exercises.map(a => `
              <button type="button" data-abs-demo="${a.id}" class="cat-abs-btn card card-compact" style="text-align:left; display:flex; align-items:center; gap:12px;">
                <img src="${a.img}" alt="${a.name}" class="exo-thumb" style="width:82px; height:54px;" loading="lazy" />
                <div class="min-w-0" style="flex:1;">
                  <div class="text-sm truncate" style="font-weight:800;">${a.name}</div>
                  <div class="text-xs muted truncate">${a.primaryMuscles.join(' · ')}</div>
                  <div class="text-xs text-success" style="font-weight:700; margin-top:4px;">30 s effort / 10 s repos · Démo 3D</div>
                </div>
              </button>
            `).join('')}
          </div>
        ` : ''}

        ${(catalogFilter === 'Tous' || catalogFilter === 'Cardio') ? `
          <div class="stack-sm">
            <span class="eyebrow" style="padding:0 2px;">Cardio Brûle-Graisse</span>
            ${Object.values(CARDIO_FINISHERS).map(c => `
              <button type="button" data-cardio-demo="${c.id}" class="cat-cardio-btn card card-compact" style="text-align:left; display:flex; align-items:center; gap:12px;">
                <img src="${c.img}" alt="${c.name}" class="exo-thumb" style="width:82px; height:54px;" loading="lazy" />
                <div class="min-w-0" style="flex:1;">
                  <div class="text-sm truncate" style="font-weight:800;">${c.name}</div>
                  <div class="text-xs muted truncate">${c.machine}</div>
                  <div class="text-xs text-primary" style="font-weight:700; margin-top:4px;">~${Math.round(calcCardioKcalPerMin(c.id, 15, 4.0) * 15)} kcal / 15 min</div>
                </div>
              </button>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;

    const backRoutineBtn = document.getElementById('btn-cat-back-routine');
    if (backRoutineBtn) backRoutineBtn.addEventListener('click', renderRoutineView);
    const catCustomBtn = document.getElementById('btn-cat-custom-builder');
    if (catCustomBtn) catCustomBtn.addEventListener('click', () => openCustomWorkoutBuilder());
    document.querySelectorAll('.cat-filter-btn').forEach(btn => btn.addEventListener('click', () => { catalogFilter = btn.dataset.filter; renderCatalogView(); }));
    document.querySelectorAll('.cat-exo-btn').forEach(btn => btn.addEventListener('click', () => openDemoModal(btn.dataset.exId, btn.dataset.varId)));
    document.querySelectorAll('.cat-abs-btn').forEach(btn => btn.addEventListener('click', () => openAbsDemoModal(btn.dataset.absDemo)));
    document.querySelectorAll('.cat-cardio-btn').forEach(btn => btn.addEventListener('click', () => openCardioDemoModal(btn.dataset.cardioDemo)));
    const catAbsStart = document.getElementById('btn-cat-start-abs');
    if (catAbsStart) catAbsStart.addEventListener('click', () => startAbsCircuit(true));
  }

  function openCustomWorkoutBuilder() {
    let customTitle = 'Ma séance perso';
    let filterCat = 'Tous';
    let picked = []; // [{ exerciseId, sets: 3, reps: '10–12', restSec: 75 }]

    modalExoNameEl.textContent = '🛠️ Créer ma séance perso';
    modalExoMachineEl.textContent = `Choisis tes exercices (${Object.keys(EXERCISES).length} démos 3D disponibles)`;

    const buildCustomPlanObj = () => {
      const safeTitle = (customTitle || '').trim() || 'Ma séance perso';
      const estMin = Math.max(15, picked.reduce((s, it) => s + it.sets * 2.5, 5));
      return {
        id: 'custom_' + Date.now(),
        dayIndex: new Date().getDay(),
        dayName: new Date().toLocaleDateString('fr-FR', { weekday: 'long' }),
        shortDay: 'Perso',
        type: 'workout',
        isBonus: true,
        isCustom: true,
        title: safeTitle,
        focus: picked.map(it => EXERCISES[it.exerciseId]?.name || '').filter(Boolean).slice(0, 3).join(' · '),
        tag: 'Perso',
        durationMin: Math.round(estMin),
        restLabel: '1 min 15',
        metStrength: 5.7,
        exercises: picked.map(it => ({ exerciseId: it.exerciseId, sets: it.sets, reps: it.reps, restSec: it.restSec }))
      };
    };

    const renderBuilderBody = () => {
      const allExos = Object.values(EXERCISES);
      const list = filterCat === 'Tous' ? allExos : allExos.filter(e => e.category.startsWith(filterCat));
      const totalSets = picked.reduce((s, it) => s + it.sets, 0);
      const estMin = picked.length ? Math.max(15, Math.round(totalSets * 2.5 + 5)) : 0;

      modalExoBodyEl.innerHTML = `
        <div class="stack-md">
          <div class="stack-sm" style="gap:6px;">
            <label for="input-custom-title" class="text-xs muted" style="font-weight:800;">Nom de ta séance</label>
            <input id="input-custom-title" type="text" class="form-input" value="${escapeHtml(customTitle)}" placeholder="Ex: Bras & Épaules, Fessiers Express..." />
          </div>

          <div class="row-between subpanel" style="padding:8px 10px; border-color:${picked.length ? 'rgba(255,107,43,0.45)' : 'var(--border)'};">
            <span class="text-xs" style="font-weight:800;">
              ${picked.length === 0 ? 'Touche les exercices ci-dessous pour les ajouter' : `✓ ${picked.length} exo${picked.length > 1 ? 's' : ''} · ${totalSets} séries · ~${estMin} min`}
            </span>
            ${picked.length > 0 ? `<button id="btn-custom-clear" type="button" class="text-xs muted" style="font-weight:800;">Vider</button>` : ''}
          </div>

          <div class="chip-row no-scrollbar">
            ${['Tous', 'Haut', 'Bas', 'Abdos'].map(cat => `
              <button type="button" data-cbcat="${cat}" class="cb-cat-btn chip ${filterCat === cat ? 'active' : ''}" style="padding:5px 10px; font-size:11.5px;">
                ${cat === 'Tous' ? `Tous (${allExos.length})` : cat === 'Haut' ? 'Haut' : cat === 'Bas' ? 'Bas & Fessiers' : 'Abdos'}
              </button>
            `).join('')}
          </div>

          <div class="stack-sm" style="max-height:290px; overflow-y:auto; padding-right:2px;">
            ${list.map(ex => {
              const pref = getExPref(ex.id);
              const idx = picked.findIndex(p => p.exerciseId === ex.id);
              const isPicked = idx >= 0;
              const pObj = isPicked ? picked[idx] : null;
              return `
                <div class="subpanel row-between" style="padding:7px 9px; gap:8px; border-color:${isPicked ? 'rgba(255,107,43,0.65)' : 'var(--border)'}; background:${isPicked ? 'rgba(255,107,43,0.1)' : 'var(--bg-soft)'};">
                  <button type="button" data-cbtoggle="${ex.id}" style="display:flex; align-items:center; gap:9px; flex:1; min-width:0; text-align:left; background:none; border:0; color:inherit; padding:0; cursor:pointer;">
                    <img src="${pref.variant.img}" alt="${escapeHtml(ex.name)}" class="exo-thumb" style="width:54px; height:36px; flex-shrink:0;" loading="lazy" />
                    <div class="min-w-0" style="flex:1;">
                      <div class="text-xs truncate" style="font-weight:800;">${isPicked ? `<span class="text-primary">#${idx + 1}</span> ` : ''}${escapeHtml(ex.name)}</div>
                      <div class="text-xs muted truncate" style="font-size:10.5px;">${ex.primaryMuscles.join(' · ')}</div>
                    </div>
                  </button>
                  ${isPicked ? `
                    <button type="button" data-cbsets="${ex.id}" class="badge badge-primary tabular" style="cursor:pointer; flex-shrink:0;" title="Changer le nombre de séries (3 ou 4)">
                      ${pObj.sets} sér.
                    </button>
                  ` : `
                    <button type="button" data-cbtoggle="${ex.id}" class="btn-ghost" style="width:auto; flex-shrink:0; padding:4px 9px; font-size:11px;">+ Ajouter</button>
                  `}
                </div>
              `;
            }).join('')}
          </div>

          <div class="stack-sm">
            <button id="btn-custom-launch" type="button" class="btn btn-primary" ${picked.length === 0 ? 'disabled style="opacity:0.45;"' : ''}>
              🔥 Enregistrer & Lancer maintenant (${picked.length})
            </button>
            <button id="btn-custom-save" type="button" class="btn btn-secondary" ${picked.length === 0 ? 'disabled style="opacity:0.45;"' : ''}>
              💾 Enregistrer dans mes séances perso
            </button>
          </div>
        </div>
      `;

      const titleInput = document.getElementById('input-custom-title');
      if (titleInput) titleInput.addEventListener('input', (e) => { customTitle = e.target.value; });

      const clearBtn = document.getElementById('btn-custom-clear');
      if (clearBtn) clearBtn.addEventListener('click', () => { picked = []; renderBuilderBody(); });

      modalExoBodyEl.querySelectorAll('.cb-cat-btn').forEach(b => {
        b.addEventListener('click', () => { filterCat = b.dataset.cbcat; renderBuilderBody(); });
      });

      modalExoBodyEl.querySelectorAll('[data-cbtoggle]').forEach(b => {
        b.addEventListener('click', () => {
          const exId = b.dataset.cbtoggle;
          const existingIdx = picked.findIndex(p => p.exerciseId === exId);
          if (existingIdx >= 0) picked.splice(existingIdx, 1);
          else picked.push({ exerciseId: exId, sets: 3, reps: '10–12', restSec: 75 });
          renderBuilderBody();
        });
      });

      modalExoBodyEl.querySelectorAll('[data-cbsets]').forEach(b => {
        b.addEventListener('click', () => {
          const item = picked.find(p => p.exerciseId === b.dataset.cbsets);
          if (item) {
            item.sets = item.sets === 3 ? 4 : item.sets === 4 ? 5 : 3;
            renderBuilderBody();
          }
        });
      });

      const launchBtn = document.getElementById('btn-custom-launch');
      if (launchBtn) {
        launchBtn.addEventListener('click', () => {
          if (!picked.length) return;
          const plan = buildCustomPlanObj();
          appState.customWorkouts.unshift(plan);
          if (appState.customWorkouts.length > 10) appState.customWorkouts.pop();
          saveState();
          programSwitcherOpen = false;
          closeDemoModal();
          startWorkoutSession(plan.id, plan);
        });
      }

      const saveBtn = document.getElementById('btn-custom-save');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          if (!picked.length) return;
          const plan = buildCustomPlanObj();
          appState.customWorkouts.unshift(plan);
          if (appState.customWorkouts.length > 10) appState.customWorkouts.pop();
          saveState();
          soundSetDone();
          closeDemoModal();
          programSwitcherOpen = true;
          renderTodayView();
        });
      }
    };

    renderBuilderBody();
    demoModalEl.classList.remove('hidden');
  }

  /* ============================================================
     15. STATS VIEW: SVG CHARTS (CALORIES + 1RM) + SIMULATOR
     ============================================================ */
  let simExId = 'bench_press';
  let chartExId = 'bench_press';

  function renderStatsView() {
    clearPlayers();
    currentView = 'stats';
    currentTab = 'stats';
    headerTitleEl.textContent = 'Performances & 1RM';
    headerSubtitleEl.textContent = 'Graphiques, calories & simulateur';
    setNavState('stats', true);

    const weekWorkouts = getActiveWeekPlan().filter(d => d.type === 'workout');
    const doneThisWeek = weekWorkouts.filter(w => Boolean(appState.completedThisWeek[w.id])).length;
    const totalKcalAll = appState.history.reduce((s, h) => s + (h.totalKcal || 0), 0);
    const simEx = EXERCISES[simExId];
    const simPref = getExPref(simExId);
    const simVar = simPref.variant;
    const simSets = buildSmartSets(simExId, simPref.variantId, simPref.startWeight, 4, '6–8', simPref.mode);

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        ${window.FORGE_EXTRAS ? window.FORGE_EXTRAS.renderWeeklyRecapCard(appState, getActiveWeekPlan()) : ''}

        <section class="grid-3">
          <div class="card card-compact"><div class="text-xs muted">Semaine</div><div class="tabular" style="font-size:20px; font-weight:900; margin-top:3px;">${doneThisWeek}/${weekWorkouts.length}</div></div>
          <div class="card card-compact"><div class="text-xs muted">Séances</div><div class="tabular" style="font-size:20px; font-weight:900; margin-top:3px;">${appState.history.length}</div></div>
          <div class="card card-compact"><div class="text-xs muted">Brûlées</div><div class="tabular text-primary" style="font-size:18px; font-weight:900; margin-top:3px;">${totalKcalAll} kcal</div></div>
        </section>

        <!-- Calories Bar Chart -->
        <section class="card stack-sm">
          <div class="row-between">
            <h2 class="h3">Calories brûlées par séance</h2>
            <span class="text-xs muted">7 dernières</span>
          </div>
          ${renderCaloriesBarChartSvg()}
        </section>

        <!-- 1RM Progression Chart -->
        <section class="card stack-sm">
          <div class="row-between">
            <h2 class="h3">Évolution de la force (1RM)</h2>
            <select id="chart-ex-select" class="form-select" style="width:auto; padding:5px 8px; font-size:12px;">
              ${Object.values(EXERCISES).map(e => `<option value="${e.id}" ${e.id === chartExId ? 'selected' : ''}>${e.name}</option>`).join('')}
            </select>
          </div>
          ${renderOneRmChartSvg(chartExId)}
        </section>

        <!-- Interactive Pyramid Simulator -->
        <section class="card stack-sm">
          <div>
            <h2 class="h3">Simulateur pyramidal & disques</h2>
            <p class="text-xs muted" style="margin:3px 0 0;">Entre ton poids de départ pour voir ta montée automatique.</p>
          </div>
          <div class="grid-2">
            <select id="sim-ex-select" class="form-select" style="font-size:12px;">
              ${Object.values(EXERCISES).map(e => `<option value="${e.id}" ${e.id === simExId ? 'selected' : ''}>${e.name}</option>`).join('')}
            </select>
            <select id="sim-var-select" class="form-select" style="font-size:12px;">
              ${simEx.variants.map(v => `<option value="${v.id}" ${v.id === simPref.variantId ? 'selected' : ''}>${v.label}</option>`).join('')}
            </select>
          </div>
          <div class="grid-2">
            <select id="sim-mode-select" class="form-select" style="font-size:12px;">
              ${Object.entries(SCHEME_LABELS).map(([k, v]) => `<option value="${k}" ${k === simPref.mode ? 'selected' : ''}>${v.short}</option>`).join('')}
            </select>
            <div class="stepper">
              <button id="sim-w-minus" type="button" class="stepper-btn">−</button>
              <span class="stepper-val tabular">${simPref.startWeight} kg</span>
              <button id="sim-w-plus" type="button" class="stepper-btn">+</button>
            </div>
          </div>
          <div class="stack-sm" style="gap:6px;">
            ${simSets.map((s, idx) => {
              const plates = simVar.equipmentType === 'barbell' ? computePlatesPerSide(s.weight, simVar.barWeight) : null;
              return `
                <div class="set-row">
                  <div>
                    <strong style="color:var(--fg);">S${idx + 1}</strong>
                    <span style="margin-left:6px;">${s.role}</span>
                    ${plates ? `<span class="muted" style="margin-left:6px;">(${plates.join('+')} kg/côté)</span>` : ''}
                  </div>
                  <strong class="text-primary tabular">${s.weight} kg × ${s.reps}</strong>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <!-- History -->
        <section class="card stack-sm">
          <div class="row-between">
            <h2 class="h3">Historique des séances</h2>
            ${doneThisWeek > 0 ? `<button id="btn-reset-week" type="button" class="text-xs text-primary" style="font-weight:800;">Nouvelle semaine</button>` : ''}
          </div>
          ${appState.history.length === 0 ? `
            <div class="subpanel" style="text-align:center; padding:16px;">
              <div class="text-sm" style="font-weight:700;">Aucune séance enregistrée</div>
              <div class="text-xs muted" style="margin-top:4px;">Tes séances, records et calories brûlées apparaîtront ici.</div>
            </div>
          ` : `
            <div class="stack-sm">
              ${appState.history.map(h => `
                <div class="subpanel row-between" style="gap:8px;">
                  <div class="min-w-0" style="flex:1;">
                    <div class="text-sm truncate" style="font-weight:800;">${escapeHtml(h.title)}</div>
                    <div class="text-xs muted">${h.date} · ${formatClock(h.durationSec)}${h.setsDone ? ` · ${h.setsDone} séries` : ''}</div>
                    ${h.cardioLabel ? `<div class="text-xs text-success" style="font-weight:700; margin-top:2px;">+ ${escapeHtml(h.cardioLabel)}</div>` : ''}
                  </div>
                  <div style="text-align:right; flex-shrink:0;">
                    <div class="text-sm text-primary tabular" style="font-weight:900;">${h.totalKcal || 0} kcal</div>
                    ${h.volumeKg ? `<div class="text-xs muted tabular">${h.volumeKg.toLocaleString('fr-FR')} kg</div>` : ''}
                  </div>
                  <div style="display:flex; gap:4px; flex-shrink:0;">
                    <button type="button" data-edit-cardio-hist="${h.id}" class="btn-ghost" style="padding:6px 7px;" title="Modifier ou ajouter un cardio">✏️</button>
                    <button type="button" data-story-id="${h.id}" class="btn-ghost" style="padding:6px 7px;" title="Partager en Story Insta">📸</button>
                    <button type="button" data-del-hist="${h.id}" class="btn-ghost muted" style="padding:6px 7px;" title="Supprimer cette séance">🗑️</button>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </section>

        ${appState.deletedHistory.length > 0 ? `
          <section class="card card-compact stack-sm" style="border-color:rgba(245,158,11,0.38);">
            <div class="row-between">
              <div class="eyebrow" style="color:#fbbf24;">🗑️ Corbeille récente (${appState.deletedHistory.length})</div>
              <button id="btn-empty-trash" type="button" class="text-xs muted" style="font-weight:700;">Vider</button>
            </div>
            <div class="text-xs muted">Supprimée par erreur ? Restaure-la en 1 clic :</div>
            <div class="stack-sm">
              ${appState.deletedHistory.map(h => `
                <div class="subpanel row-between" style="gap:8px; padding:8px 10px;">
                  <div class="min-w-0" style="flex:1;">
                    <div class="text-xs truncate" style="font-weight:800;">${escapeHtml(h.title)}</div>
                    <div class="text-xs muted">${h.date} · ${h.totalKcal || 0} kcal</div>
                  </div>
                  <button type="button" data-restore-hist="${h.id}" class="btn-ghost" style="width:auto; flex-shrink:0; padding:6px 10px; font-size:11px; color:#86efac; border-color:rgba(34,197,94,0.45);">
                    ↩️ Restaurer
                  </button>
                </div>
              `).join('')}
            </div>
          </section>
        ` : ''}
      </div>
    `;

    document.getElementById('chart-ex-select').addEventListener('change', (e) => { chartExId = e.target.value; renderStatsView(); });
    document.getElementById('sim-ex-select').addEventListener('change', (e) => { simExId = e.target.value; renderStatsView(); });
    document.getElementById('sim-var-select').addEventListener('change', (e) => { saveExPref(simExId, { variantId: e.target.value }); renderStatsView(); });
    document.getElementById('sim-mode-select').addEventListener('change', (e) => { saveExPref(simExId, { mode: e.target.value }); renderStatsView(); });
    document.getElementById('sim-w-minus').addEventListener('click', () => {
      saveVariantData(simExId, simPref.variantId, { startWeight: Math.max(0, +(simPref.startWeight - simVar.stepKg).toFixed(1)), nextSuggestedStart: null });
      renderStatsView();
    });
    document.getElementById('sim-w-plus').addEventListener('click', () => {
      saveVariantData(simExId, simPref.variantId, { startWeight: +(simPref.startWeight + simVar.stepKg).toFixed(1), nextSuggestedStart: null });
      renderStatsView();
    });
    document.querySelectorAll('[data-edit-cardio-hist]').forEach(btn => {
      btn.addEventListener('click', () => {
        openEditHistoryCardioModal(btn.dataset.editCardioHist);
      });
    });
    document.querySelectorAll('[data-story-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const entry = appState.history.find(x => x.id === btn.dataset.storyId);
        if (entry) openStoryShareModal(entry);
      });
    });
    document.querySelectorAll('[data-del-hist]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.armed !== '1') {
          btn.dataset.armed = '1';
          btn.textContent = '⚠️ ?';
          btn.style.color = '#fca5a5';
          btn.style.borderColor = 'rgba(229,57,53,0.55)';
          return;
        }
        deleteHistoryEntry(btn.dataset.delHist);
        renderStatsView();
      });
    });
    document.querySelectorAll('[data-restore-hist]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (restoreHistoryEntry(btn.dataset.restoreHist)) {
          soundSetDone();
          renderStatsView();
        }
      });
    });
    const emptyTrashBtn = document.getElementById('btn-empty-trash');
    if (emptyTrashBtn) {
      emptyTrashBtn.addEventListener('click', () => {
        appState.deletedHistory = [];
        saveState();
        renderStatsView();
      });
    }
    const weeklyStoryBtn = document.getElementById('btn-share-weekly-story');
    if (weeklyStoryBtn && window.FORGE_EXTRAS && window.FORGE_STORY) {
      weeklyStoryBtn.addEventListener('click', () => {
        const recap = window.FORGE_EXTRAS.computeWeeklyRecap(appState, getActiveWeekPlan());
        window.FORGE_STORY.openWeeklyStoryModal(recap, {
          appState,
          todayIsoKey,
          demoModalEl,
          modalExoNameEl,
          modalExoMachineEl,
          modalExoBodyEl
        });
      });
    }
    const resetBtn = document.getElementById('btn-reset-week');
    if (resetBtn) resetBtn.addEventListener('click', () => { appState.completedThisWeek = {}; saveState(); renderStatsView(); });
  }

  function buildQuickCardioResult(cardioId, durationMin, incline = 15, speedKmh = 4.0, standalone = false) {
    const cf = CARDIO_FINISHERS[cardioId] || CARDIO_FINISHERS.treadmill_incline;
    const mins = Math.max(1, Math.min(180, Math.round(Number(durationMin) || 15)));
    const durSec = mins * 60;
    const kcalPerMin = calcCardioKcalPerMin(cf.id, incline, speedKmh);
    const kcal = Math.round(kcalPerMin * mins);
    const climbM = cf.id === 'treadmill_incline'
      ? Math.round(durSec * ((speedKmh * 1000) / 3600) * (incline / 100))
      : 0;
    const label = cf.id === 'treadmill_incline'
      ? `Tapis ${incline}% · ${speedKmh.toFixed(1)} km/h (+${climbM} m D+ · ${mins} min)`
      : `${cf.name} (${mins} min)`;
    return { label, durationSec: durSec, kcal, standalone };
  }

  function openEditHistoryCardioModal(historyId) {
    const entry = appState.history.find(h => h.id === historyId);
    if (!entry) return;

    const lbl = String(entry.cardioLabel || '').toLowerCase();
    let selCardioId = lbl.includes('elliptique')
      ? 'elliptical'
      : lbl.includes('rameur')
        ? 'rowing_machine'
        : 'treadmill_incline';

    const parsedMinMatch = lbl.match(/(\d+)\s*min/);
    const prevCardioSec = typeof entry.cardioDurationSec === 'number'
      ? entry.cardioDurationSec
      : (parsedMinMatch ? Number(parsedMinMatch[1]) * 60 : ((!entry.setsDone && !entry.strengthKcal) ? (entry.durationSec || 0) : 0));
    const baseStrengthSec = Math.max(0, (entry.durationSec || 0) - prevCardioSec);
    const baseStrengthKcal = Number(entry.strengthKcal) || 0;

    let selDurMin = parsedMinMatch && Number(parsedMinMatch[1]) >= 5 ? Number(parsedMinMatch[1]) : 30;
    let selIncline = 15;
    let selSpeed = 4.0;
    const incMatch = lbl.match(/tapis\s*(\d+)\s*%/);
    if (incMatch) selIncline = Math.max(1, Math.min(20, Number(incMatch[1])));
    const spdMatch = lbl.match(/(\d+(?:\.\d+)?)\s*km\/h/);
    if (spdMatch) selSpeed = Math.max(2.0, Math.min(9.0, Number(spdMatch[1])));

    modalExoNameEl.textContent = '✏️ Modifier le cardio';
    modalExoMachineEl.textContent = `${entry.title} · ${entry.date}`;

    const applyUpdate = (openStoryAfter = false) => {
      if (selCardioId === 'none') {
        entry.cardioLabel = null;
        entry.cardioKcal = 0;
        entry.cardioDurationSec = 0;
        entry.durationSec = Math.max(60, baseStrengthSec);
        entry.totalKcal = baseStrengthKcal;
      } else {
        const res = buildQuickCardioResult(selCardioId, selDurMin, selIncline, selSpeed, !entry.planId);
        entry.cardioLabel = res.label;
        entry.cardioKcal = res.kcal;
        entry.cardioDurationSec = res.durationSec;
        entry.durationSec = baseStrengthSec + res.durationSec;
        entry.totalKcal = baseStrengthKcal + res.kcal;
        if (!entry.setsDone && !entry.planId) entry.title = res.label;
      }
      saveState();
      soundSetDone();
      closeDemoModal();
      if (currentTab === 'stats') renderStatsView();
      if (openStoryAfter) openStoryShareModal(entry);
    };

    const renderEditBody = () => {
      const isNone = selCardioId === 'none';
      const preview = isNone ? { kcal: 0, durationSec: 0, label: 'Aucun cardio' } : buildQuickCardioResult(selCardioId, selDurMin, selIncline, selSpeed, !entry.planId);
      const newTotalKcal = baseStrengthKcal + preview.kcal;
      const newTotalMin = Math.max(1, Math.round((baseStrengthSec + preview.durationSec) / 60));

      modalExoBodyEl.innerHTML = `
        <div class="stack-md">
          <div class="stack-sm">
            <div class="text-xs muted" style="font-weight:800;">1. Machine cardio</div>
            <div class="chip-row no-scrollbar">
              ${Object.values(CARDIO_FINISHERS).map(c => `
                <button type="button" data-ecid="${c.id}" class="edit-cardio-cid chip ${selCardioId === c.id ? 'active' : ''}">${c.shortName}</button>
              `).join('')}
              ${entry.setsDone ? `<button type="button" data-ecid="none" class="edit-cardio-cid chip ${isNone ? 'active' : ''}">Aucun</button>` : ''}
            </div>
          </div>

          ${!isNone ? `
            <div class="stack-sm">
              <div class="text-xs muted" style="font-weight:800;">2. Durée réelle effectuée</div>
              <div class="chip-row no-scrollbar">
                ${[15, 20, 25, 30, 45, 60].map(m => `
                  <button type="button" data-edur="${m}" class="edit-cardio-dur chip ${selDurMin === m ? 'active' : ''}" style="padding:5px 10px; font-size:11.5px;">${m} min</button>
                `).join('')}
              </div>
              <div class="subpanel row-between" style="padding:8px 10px;">
                <span class="text-xs muted" style="font-weight:700;">Ajuster à la minute</span>
                <div class="stepper">
                  <button id="ec-dur-m" type="button" class="stepper-btn">−</button>
                  <span class="stepper-val tabular">${selDurMin} min</span>
                  <button id="ec-dur-p" type="button" class="stepper-btn">+</button>
                </div>
              </div>
            </div>

            ${selCardioId === 'treadmill_incline' ? `
              <div class="grid-2" style="gap:8px;">
                <div class="subpanel" style="padding:8px;">
                  <div class="text-xs muted">Pente (%)</div>
                  <div class="row-between" style="margin-top:6px;">
                    <button id="ec-inc-m" type="button" class="stepper-btn" style="width:28px;height:28px;">−</button>
                    <span class="tabular" style="font-weight:900;">${selIncline}%</span>
                    <button id="ec-inc-p" type="button" class="stepper-btn" style="width:28px;height:28px;">+</button>
                  </div>
                </div>
                <div class="subpanel" style="padding:8px;">
                  <div class="text-xs muted">Vitesse (km/h)</div>
                  <div class="row-between" style="margin-top:6px;">
                    <button id="ec-spd-m" type="button" class="stepper-btn" style="width:28px;height:28px;">−</button>
                    <span class="tabular" style="font-weight:900;">${selSpeed.toFixed(1)}</span>
                    <button id="ec-spd-p" type="button" class="stepper-btn" style="width:28px;height:28px;">+</button>
                  </div>
                </div>
              </div>
            ` : ''}
          ` : ''}

          <div class="subpanel stack-sm" style="border-color:rgba(255,107,43,0.45); background:rgba(255,107,43,0.08);">
            <div class="eyebrow" style="color:#ffb894;">Aperçu recalculé (${appState.profile.weightKg} kg)</div>
            <div class="row-between text-xs">
              <span class="muted">Musculation</span>
              <strong class="tabular">${baseStrengthKcal} kcal</strong>
            </div>
            <div class="row-between text-xs">
              <span class="muted">${isNone ? 'Cardio' : escapeHtml(CARDIO_FINISHERS[selCardioId].name)}</span>
              <strong class="tabular text-success">+${preview.kcal} kcal (${isNone ? '0' : selDurMin} min)</strong>
            </div>
            <div class="row-between" style="padding-top:6px; border-top:1px solid var(--border);">
              <span class="text-xs" style="font-weight:800;">Total séance</span>
              <strong class="tabular text-primary" style="font-size:15px;">${newTotalKcal} kcal · ${newTotalMin} min</strong>
            </div>
          </div>

          <div class="stack-sm">
            <button id="btn-ec-save-story" type="button" class="btn btn-primary">
              ✓ Enregistrer & ouvrir ma Story HD 📸
            </button>
            <button id="btn-ec-save-only" type="button" class="btn btn-secondary">
              ✓ Enregistrer dans l’historique
            </button>
          </div>
        </div>
      `;

      modalExoBodyEl.querySelectorAll('.edit-cardio-cid').forEach(b => b.addEventListener('click', () => { selCardioId = b.dataset.ecid; renderEditBody(); }));
      modalExoBodyEl.querySelectorAll('.edit-cardio-dur').forEach(b => b.addEventListener('click', () => { selDurMin = Number(b.dataset.edur); renderEditBody(); }));
      const dm = document.getElementById('ec-dur-m');
      const dp = document.getElementById('ec-dur-p');
      if (dm) dm.addEventListener('click', () => { selDurMin = Math.max(1, selDurMin - 1); renderEditBody(); });
      if (dp) dp.addEventListener('click', () => { selDurMin = Math.min(120, selDurMin + 1); renderEditBody(); });
      const im = document.getElementById('ec-inc-m');
      const ip = document.getElementById('ec-inc-p');
      const sm = document.getElementById('ec-spd-m');
      const sp = document.getElementById('ec-spd-p');
      if (im) im.addEventListener('click', () => { selIncline = Math.max(1, selIncline - 1); renderEditBody(); });
      if (ip) ip.addEventListener('click', () => { selIncline = Math.min(20, selIncline + 1); renderEditBody(); });
      if (sm) sm.addEventListener('click', () => { selSpeed = Math.max(2.0, +(selSpeed - 0.5).toFixed(1)); renderEditBody(); });
      if (sp) sp.addEventListener('click', () => { selSpeed = Math.min(9.0, +(selSpeed + 0.5).toFixed(1)); renderEditBody(); });

      document.getElementById('btn-ec-save-story').addEventListener('click', () => applyUpdate(true));
      document.getElementById('btn-ec-save-only').addEventListener('click', () => applyUpdate(false));
    };

    renderEditBody();
    demoModalEl.classList.remove('hidden');
  }

  /* ============================================================
     16. PROFILE VIEW (+ WEIGHT LOSS CURVE + JSON BACKUP / RESTORE)
     ============================================================ */
  function renderProfileView() {
    clearPlayers();
    currentView = 'profile';
    currentTab = 'profile';
    headerTitleEl.textContent = 'Mon Profil & Poids';
    headerSubtitleEl.textContent = 'Courbe perte de poids & sauvegarde';
    setNavState('profile', true);

    const p = appState.profile;
    const goal = getActiveGoal();
    const prog = getActiveProgram();
    const m = calcProfileMetrics();
    const wg = calcWeightGoalProgress();
    const diffKg = +(p.weightKg - p.targetWeightKg).toFixed(1);
    const estTreadmill15 = Math.round(calcCardioKcalPerMin('treadmill_incline', 15, 4.0) * 15);

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        <!-- Multi-Goal & Multi-Program Switcher + Share -->
        <section class="card stack-sm">
          <div class="row-between">
            <span class="eyebrow">Mon objectif & programme</span>
            <span class="badge badge-primary">${prog.shortName}</span>
          </div>
          <div class="grid-3">
            ${Object.values(GOALS).map(g => `
              <button type="button" data-prof-goal="${g.id}" class="pace-option-btn ${appState.goal === g.id ? 'active' : ''}">
                <div class="text-xs" style="font-weight:800;">${g.label}</div>
                <div class="text-xs muted" style="font-size:10px; margin-top:2px;">${g.short}</div>
              </button>
            `).join('')}
          </div>
          <div class="text-xs muted">${goal.desc}</div>
          <div class="stack-sm" style="gap:6px;">
            ${Object.values(PROGRAMS).map(pr => `
              <button type="button" data-prof-prog="${pr.id}" class="pace-option-btn ${appState.programId === pr.id ? 'active' : ''}" style="text-align:left; padding:8px 10px;">
                <div class="row-between">
                  <span class="text-xs" style="font-weight:800;">${pr.name}</span>
                  <span class="text-xs muted">${pr.schedule}</span>
                </div>
                <div class="text-xs muted" style="font-size:11px; margin-top:2px;">${pr.desc}</div>
              </button>
            `).join('')}
          </div>
          <button id="btn-share-app-profile" type="button" class="btn btn-secondary" style="padding:10px; font-size:13px;">
            📤 Partager l’appli à un ami (gratuit)
          </button>
        </section>

        <!-- Animated Weight Goal Gauge + Target Date Projection -->
        <section class="card stack-sm" style="border-color:${wg.remaining === 0 ? 'rgba(34,197,94,0.5)' : 'rgba(229,57,53,0.4)'};">
          <div class="row-between">
            <span class="eyebrow ${wg.remaining === 0 ? 'text-success' : 'text-primary'}">🎯 Cap ${wg.mode === 'gain' ? 'prise de masse' : wg.mode === 'maintain' ? 'maintien' : 'perte de poids'}</span>
            <span class="badge ${wg.remaining === 0 ? 'badge-success' : 'badge-primary'} tabular">${wg.pct}% atteint</span>
          </div>
          <div class="row-between" style="align-items:baseline;">
            <div>
              <span class="tabular" style="font-size:26px; font-weight:900;">${wg.current} kg</span>
              <span class="text-xs muted"> → objectif <strong style="color:var(--fg);">${wg.target} kg</strong></span>
            </div>
            <span class="text-xs ${wg.remaining === 0 ? 'text-success' : 'text-warning'}" style="font-weight:800;">
              ${wg.remainText}
            </span>
          </div>
          <div class="weight-gauge-track">
            <div class="weight-gauge-fill" style="width:${Math.max(wg.pct, wg.remaining > 0 ? 6 : 100)}%"></div>
          </div>
          <div class="grid-3">
            <div class="subpanel" style="padding:8px;">
              <div class="text-xs muted">${wg.mode === 'gain' ? 'Déjà pris' : 'Déjà perdu'}</div>
              <div class="tabular text-success" style="font-size:14px; font-weight:900; margin-top:2px;">${wg.sign}${wg.doneDelta} kg</div>
            </div>
            <div class="subpanel" style="padding:8px;">
              <div class="text-xs muted">Reste</div>
              <div class="tabular" style="font-size:14px; font-weight:900; margin-top:2px;">${wg.remaining} kg</div>
            </div>
            <div class="subpanel" style="padding:8px;">
              <div class="text-xs muted">Date estimée</div>
              <div class="tabular text-primary" style="font-size:12px; font-weight:900; margin-top:3px;">${wg.etaLabel}</div>
            </div>
          </div>
          <div class="text-xs muted">
            ${wg.remaining > 0
              ? `Projection basée sur un rythme sain de ~${wg.weeklyRateKg.toFixed(2).replace('.', ',')} kg/sem (~${wg.weeksLeft} sem.).`
              : 'Bravo ! Tu as atteint ton poids cible — tu peux fixer un nouvel objectif ci-dessous.'}
          </div>
        </section>

        <!-- Metabolic Summary -->
        <section class="card stack-sm">
          <div class="row-between">
            <span class="eyebrow">Tes repères · ${goal.short}</span>
            <span class="badge badge-primary tabular">IMC ${m.bmi}</span>
          </div>
          <div class="grid-3">
            <div class="subpanel" style="padding:9px 8px;"><div class="text-xs muted">Cible / jour</div><div class="tabular text-primary" style="font-size:15px; font-weight:900; margin-top:2px;">${m.targetKcal} kcal</div></div>
            <div class="subpanel" style="padding:9px 8px;"><div class="text-xs muted">Protéines</div><div class="tabular" style="font-size:15px; font-weight:900; margin-top:2px;">${m.proteinG} g/j</div></div>
            <div class="subpanel" style="padding:9px 8px;"><div class="text-xs muted">Tapis 15%</div><div class="tabular text-success" style="font-size:15px; font-weight:900; margin-top:2px;">${estTreadmill15} kcal</div></div>
          </div>
          <div class="text-xs muted">
            Métabolisme de base : <strong style="color:var(--fg);">${m.bmr} kcal</strong> · Maintien actif : <strong style="color:var(--fg);">${m.tdee} kcal</strong>
            ${diffKg !== 0 ? ` · Cible : <strong class="text-success">${diffKg > 0 ? `−${diffKg}` : `+${Math.abs(diffKg)}`} kg</strong>` : ''}
          </div>
        </section>

        <!-- Weight Curve SVG -->
        <section class="card stack-sm">
          <div class="row-between">
            <h2 class="h3">Courbe d’évolution du poids</h2>
            <button id="btn-log-weight" type="button" class="badge badge-primary">+ Pesée ${p.weightKg} kg</button>
          </div>
          ${renderWeightChartSvg()}
          ${p.weighIns.length > 0 ? `
            <div class="stack-sm" style="gap:5px;">
              ${p.weighIns.slice(0, 5).map(w => `
                <div class="set-row" style="padding:6px 10px;">
                  <span>${w.date}</span>
                  <strong class="tabular" style="color:var(--fg);">${w.kg} kg</strong>
                </div>
              `).join('')}
            </div>
          ` : `<div class="text-xs muted" style="text-align:center;">Clique sur « + Pesée » chaque semaine pour tracer ta progression vers ${p.targetWeightKg} kg.</div>`}
        </section>

        <!-- Profile Form -->
        <section class="card stack-md">
          <h2 class="h3">Tes mensurations</h2>
          <div class="grid-2">
            <div>
              <label class="text-xs muted" for="prof-name" style="display:block; margin-bottom:5px;">Prénom</label>
              <input id="prof-name" type="text" class="form-input" value="${escapeHtml(p.name || '')}" placeholder="Optionnel" />
            </div>
            <div>
              <label class="text-xs muted" for="prof-sex" style="display:block; margin-bottom:5px;">Sexe</label>
              <select id="prof-sex" class="form-select">
                <option value="M" ${p.sex === 'M' ? 'selected' : ''}>Homme</option>
                <option value="F" ${p.sex === 'F' ? 'selected' : ''}>Femme</option>
              </select>
            </div>
          </div>
          <div class="grid-2">
            <div>
              <label class="text-xs muted" for="prof-weight" style="display:block; margin-bottom:5px;">Poids actuel (kg)</label>
              <input id="prof-weight" type="number" step="0.5" min="35" max="250" class="form-input tabular" value="${p.weightKg}" />
            </div>
            <div>
              <label class="text-xs muted" for="prof-target" style="display:block; margin-bottom:5px;">Poids objectif (kg)</label>
              <input id="prof-target" type="number" step="0.5" min="35" max="250" class="form-input tabular" value="${p.targetWeightKg}" />
            </div>
          </div>
          <div class="grid-2">
            <div>
              <label class="text-xs muted" for="prof-height" style="display:block; margin-bottom:5px;">Taille (cm)</label>
              <input id="prof-height" type="number" min="120" max="230" class="form-input tabular" value="${p.heightCm}" />
            </div>
            <div>
              <label class="text-xs muted" for="prof-age" style="display:block; margin-bottom:5px;">Âge (ans)</label>
              <input id="prof-age" type="number" min="14" max="90" class="form-input tabular" value="${p.age}" />
            </div>
          </div>
          <button id="btn-save-profile" type="button" class="btn btn-primary">Enregistrer mon profil</button>
          <div id="profile-saved-msg" class="coach-banner badge-success hidden" style="text-align:center;">Profil enregistré ✓</div>
        </section>

        <!-- Waist Circumference Tracker (cm) -->
        <section class="card card-compact stack-sm">
          <div class="row-between">
            <h2 class="h3">📏 Tour de taille (cm)</h2>
            ${p.waistLogs.length >= 2 ? (() => {
              const delta = +(p.waistLogs[0].cm - p.waistLogs[p.waistLogs.length - 1].cm).toFixed(1);
              return `<span class="badge ${delta <= 0 ? 'badge-success' : 'badge-warning'} tabular">${delta > 0 ? '+' : ''}${delta} cm</span>`;
            })() : `<span class="text-xs muted">Preuve de perte de gras</span>`}
          </div>
          <div style="display:flex; gap:8px;">
            <input id="input-waist-cm" type="number" step="0.5" min="50" max="180" class="form-input tabular" value="${p.waistCm || ''}" placeholder="Ex. 92 cm (au nombril)" style="flex:1;" />
            <button id="btn-log-waist" type="button" class="btn btn-primary" style="width:auto; padding:0 14px; font-size:12px;">+ Noter</button>
          </div>
          ${p.waistLogs.length > 0 ? `
            <div class="stack-sm" style="gap:5px;">
              ${p.waistLogs.slice(0, 4).map(w => `
                <div class="set-row" style="padding:6px 10px;">
                  <span>${w.date}</span>
                  <strong class="tabular" style="color:var(--fg);">${w.cm} cm</strong>
                </div>
              `).join('')}
            </div>
          ` : `<div class="text-xs muted">Note ton tour de taille 1 fois/semaine : même quand la balance stagne, le ventre fond !</div>`}
        </section>

        <!-- Private Before / After Photo Vault (IndexedDB) -->
        <div id="profile-ba-vault-slot"></div>

        <!-- Weekly Calendar Reminder (.ics) -->
        <section class="card card-compact stack-sm">
          <div class="row-between">
            <h2 class="h3">📅 Rappel dans ton agenda</h2>
            <span class="text-xs muted">${prog.schedule}</span>
          </div>
          <p class="text-xs muted" style="margin:0;">Ajoute tes séances de la semaine dans Google Agenda ou Calendrier iPhone avec un rappel 30 min avant.</p>
          <div style="display:flex; gap:8px; align-items:center;">
            <input id="input-reminder-hour" type="time" class="form-input tabular" value="${escapeHtml(appState.reminderHour || '18:00')}" style="width:120px; flex-shrink:0;" />
            <button id="btn-download-ics" type="button" class="btn btn-secondary" style="flex:1; padding:10px; font-size:12px;">📅 Ajouter à mon agenda</button>
          </div>
        </section>

        <!-- Clean Reset of Test Sessions (Preserves Profile & Playlists) -->
        <section class="card card-compact stack-sm" style="border-color:rgba(245,158,11,0.35);">
          <h2 class="h3">🧹 Remettre à zéro les séances de test</h2>
          <p class="text-xs muted" style="margin:0;">Efface l’historique, les coches de la semaine et les faux records — <strong>sans toucher</strong> à ton prénom, ton poids, ton programme ni tes playlists.</p>
          <button id="btn-reset-tests" type="button" class="btn btn-secondary" style="padding:10px; font-size:12px; color:#fbbf24; border-color:rgba(245,158,11,0.4);">
            🧹 Effacer les séances de test (repartir à 0)
          </button>
          <div id="reset-tests-msg" class="coach-banner badge-success hidden" style="text-align:center;">Données de test effacées ✓ Tu repars sur une base 100 % propre !</div>
        </section>

        <!-- Data Backup / Restore (Switch Phone Safely) -->
        <section class="card card-compact stack-sm">
          <h2 class="h3">Sauvegarde & transfert de téléphone</h2>
          <p class="text-xs muted" style="margin:0;">Exporte tes charges, réglages machines, playlists et historique en un fichier pour les restaurer ailleurs.</p>
          <div class="grid-2">
            <button id="btn-export-json" type="button" class="btn btn-secondary" style="padding:10px; font-size:12px;">⬇ Exporter (.json)</button>
            <label for="input-import-json" class="btn btn-secondary" style="padding:10px; font-size:12px; cursor:pointer;">⬆ Importer</label>
            <input id="input-import-json" type="file" accept="application/json" class="hidden" />
          </div>
          <div id="backup-msg" class="coach-banner badge-success hidden" style="text-align:center;"></div>
        </section>

        <section class="card card-compact stack-sm">
          <h2 class="h3">Installer sur ton écran d’accueil 📱</h2>
          <div class="text-xs muted">
            <strong>iPhone (Safari) :</strong> touche <strong>Partager</strong> → <strong>Sur l’écran d’accueil</strong>.<br/>
            <strong>Android (Chrome) :</strong> touche le menu <strong>⋮</strong> → <strong>Installer l’application</strong>.
          </div>
        </section>
      </div>
    `;

    if (window.FORGE_EXTRAS) {
      window.FORGE_EXTRAS.mountBeforeAfterVault(document.getElementById('profile-ba-vault-slot'), appState);
    }

    document.querySelectorAll('[data-prof-goal]').forEach(btn => {
      btn.addEventListener('click', () => {
        applyGoalSelection(btn.dataset.profGoal);
        soundSetDone();
        renderProfileView();
      });
    });

    document.querySelectorAll('[data-prof-prog]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (PROGRAMS[btn.dataset.profProg]) {
          appState.programId = btn.dataset.profProg;
          saveState();
          soundSetDone();
          renderProfileView();
        }
      });
    });

    const shareProfBtn = document.getElementById('btn-share-app-profile');
    if (shareProfBtn) shareProfBtn.addEventListener('click', () => shareApp(shareProfBtn));

    document.getElementById('btn-save-profile').addEventListener('click', () => {
      const newW = Math.max(35, Number(document.getElementById('prof-weight').value) || 80);
      appState.profile.name = document.getElementById('prof-name').value.trim();
      appState.profile.sex = document.getElementById('prof-sex').value;
      if (!appState.profile.configured || !appState.profile.startWeightKg) {
        appState.profile.startWeightKg = newW;
      }
      appState.profile.weightKg = newW;
      appState.profile.targetWeightKg = Math.max(35, Number(document.getElementById('prof-target').value) || 75);
      appState.profile.heightCm = Math.max(120, Number(document.getElementById('prof-height').value) || 175);
      appState.profile.age = Math.max(14, Number(document.getElementById('prof-age').value) || 30);
      appState.profile.configured = true;
      appState.welcomeDismissed = true;
      saveState();
      renderProfileView();
      const msg = document.getElementById('profile-saved-msg');
      if (msg) msg.classList.remove('hidden');
    });

    document.getElementById('btn-log-weight').addEventListener('click', () => {
      const w = Math.max(35, Number(document.getElementById('prof-weight').value) || appState.profile.weightKg);
      if (window.FORGE_COACH && window.FORGE_COACH.logProWeighIn) {
        window.FORGE_COACH.logProWeighIn(appState, w, null);
      } else {
        if (!appState.profile.startWeightKg) appState.profile.startWeightKg = w;
        appState.profile.weightKg = w;
        appState.profile.configured = true;
        appState.welcomeDismissed = true;
        appState.profile.weighIns.unshift({
          date: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
          kg: w,
          at: Date.now()
        });
        if (appState.profile.weighIns.length > 30) appState.profile.weighIns.pop();
      }
      markTodayActive();
      saveState();
      renderProfileView();
    });

    document.getElementById('btn-log-waist').addEventListener('click', () => {
      const cm = Number(document.getElementById('input-waist-cm').value);
      if (!cm || cm < 45 || cm > 200) return;
      appState.profile.waistCm = +cm.toFixed(1);
      appState.profile.waistLogs.unshift({
        date: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
        cm: +cm.toFixed(1),
        at: Date.now()
      });
      if (appState.profile.waistLogs.length > 30) appState.profile.waistLogs.pop();
      saveState();
      soundSetDone();
      renderProfileView();
    });

    document.getElementById('btn-download-ics').addEventListener('click', () => {
      const hr = document.getElementById('input-reminder-hour').value || '18:00';
      appState.reminderHour = hr;
      saveState();
      downloadCalendarIcs(hr);
    });

    let resetArmed = false;
    document.getElementById('btn-reset-tests').addEventListener('click', (e) => {
      if (!resetArmed) {
        resetArmed = true;
        e.currentTarget.textContent = '⚠️ Cliquer une 2e fois pour confirmer la remise à zéro';
        e.currentTarget.style.borderColor = 'var(--primary)';
        e.currentTarget.style.color = '#ff6b6b';
        return;
      }
      resetTestSessions();
      renderProfileView();
      const rm = document.getElementById('reset-tests-msg');
      if (rm) rm.classList.remove('hidden');
    });

    document.getElementById('btn-export-json').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `forge-sauvegarde-${todayIsoKey()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      const bm = document.getElementById('backup-msg');
      bm.textContent = 'Sauvegarde téléchargée ✓';
      bm.classList.remove('hidden');
    });

    document.getElementById('input-import-json').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed || typeof parsed !== 'object' || !parsed.profile) throw new Error('invalid');
          Object.assign(appState, parsed);
          saveState();
          renderProfileView();
          const bm = document.getElementById('backup-msg');
          bm.textContent = 'Sauvegarde restaurée avec succès ✓';
          bm.classList.remove('hidden');
        } catch (err) {
          const bm = document.getElementById('backup-msg');
          bm.textContent = 'Fichier de sauvegarde invalide.';
          bm.className = 'coach-banner badge-warning';
          bm.classList.remove('hidden');
        }
      };
      reader.readAsText(file);
    });
  }

  /* ============================================================
     17. MODALS (3D DEMO + MACHINE NOTE + VARIANT SWITCH)
     ============================================================ */
  const demoModalEl = document.getElementById('demo-modal');
  const modalExoNameEl = document.getElementById('modal-exo-name');
  const modalExoMachineEl = document.getElementById('modal-exo-machine');
  const modalExoBodyEl = document.getElementById('modal-exo-body');

  function openDemoModal(exId, variantId) {
    const ex = EXERCISES[exId];
    if (!ex) return;
    const pref = getExPref(exId);
    const activeVar = getVariantObj(exId, variantId || pref.variantId);
    const vData = appState.variantData[`${exId}::${activeVar.id}`] || {};

    modalExoNameEl.textContent = ex.name;
    modalExoMachineEl.textContent = activeVar.machine;
    modalExoBodyEl.innerHTML = `
      <div class="chip-row no-scrollbar">
        ${ex.variants.map(v => `
          <button type="button" data-mvar="${v.id}" class="modal-var-btn chip ${v.id === activeVar.id ? 'active' : ''}">${v.label}</button>
        `).join('')}
      </div>
      <div id="modal-demo-slot"></div>
      <div class="machine-note-wrap">
        <span aria-hidden="true">⚙️</span>
        <input id="modal-machine-note" type="text" class="machine-note-input" value="${escapeHtml(vData.machineNote || '')}" placeholder="Note réglage machine (siège, cran, poignée…)" />
      </div>
      <div class="subpanel stack-sm">
        <div class="eyebrow">Repères techniques · ${activeVar.label}</div>
        ${activeVar.tips.map(t => `<div class="text-xs" style="display:flex; gap:6px;"><span class="text-primary">•</span><span>${t}</span></div>`).join('')}
      </div>
    `;
    demoModalEl.classList.remove('hidden');

    mountStudioDemo(document.getElementById('modal-demo-slot'), {
      img: activeVar.img,
      machine: activeVar.machine,
      primaryMuscles: ex.primaryMuscles,
      secondaryMuscles: ex.secondaryMuscles,
      phases: ex.phases,
      tempo: ex.tempo,
      alt: `${ex.name} (${activeVar.label})`
    });

    document.getElementById('modal-machine-note').addEventListener('input', (e) => {
      saveVariantData(exId, activeVar.id, { machineNote: e.target.value });
    });

    modalExoBodyEl.querySelectorAll('.modal-var-btn').forEach(btn => {
      btn.addEventListener('click', () => { saveExPref(exId, { variantId: btn.dataset.mvar }); openDemoModal(exId, btn.dataset.mvar); });
    });
  }

  function openCardioDemoModal(cardioId) {
    const c = CARDIO_FINISHERS[cardioId];
    if (!c) return;
    modalExoNameEl.textContent = c.name;
    modalExoMachineEl.textContent = c.machine;
    modalExoBodyEl.innerHTML = `
      <div id="modal-demo-slot"></div>
      <div class="subpanel stack-sm">
        <div class="eyebrow">Conseils brûle-graisse</div>
        ${c.tips.map(t => `<div class="text-xs" style="display:flex; gap:6px;"><span class="text-primary">•</span><span>${t}</span></div>`).join('')}
      </div>
      <button id="btn-modal-start-cardio" type="button" class="btn btn-primary">Lancer 15 min de ${c.shortName} maintenant</button>
    `;
    demoModalEl.classList.remove('hidden');

    mountStudioDemo(document.getElementById('modal-demo-slot'), {
      img: c.img, machine: c.machine, primaryMuscles: c.primaryMuscles, secondaryMuscles: c.secondaryMuscles, phases: c.phases, tempo: null, alt: c.name
    });

    document.getElementById('btn-modal-start-cardio').addEventListener('click', () => { closeDemoModal(); startStandaloneCardio(c.id); });
  }

  function openAbsDemoModal(absExoId) {
    const a = ABS_CIRCUIT.exercises.find(x => x.id === absExoId);
    if (!a) return;
    modalExoNameEl.textContent = a.name;
    modalExoMachineEl.textContent = a.machine;
    modalExoBodyEl.innerHTML = `
      <div id="modal-demo-slot"></div>
      <div class="subpanel stack-sm">
        <div class="eyebrow">Repères techniques · Abdos Express</div>
        ${a.tips.map(t => `<div class="text-xs" style="display:flex; gap:6px;"><span class="text-primary">•</span><span>${t}</span></div>`).join('')}
      </div>
      <button id="btn-modal-start-abs" type="button" class="btn btn-success">▶ Lancer le circuit Abdos Express (5 min)</button>
    `;
    demoModalEl.classList.remove('hidden');

    mountStudioDemo(document.getElementById('modal-demo-slot'), {
      img: a.img, machine: a.machine, primaryMuscles: a.primaryMuscles, secondaryMuscles: a.secondaryMuscles, phases: a.phases, tempo: null, alt: a.name
    });

    document.getElementById('btn-modal-start-abs').addEventListener('click', () => { closeDemoModal(); startAbsCircuit(true); });
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function generateForgeStoryCanvas(entry) {
    const W = 1080;
    const H = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Deep obsidian studio gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#07090d');
    bg.addColorStop(0.5, '#111620');
    bg.addColorStop(1, '#080a0f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle crimson ambient glow behind hero stats
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.34, 40, W * 0.5, H * 0.34, 620);
    glow.addColorStop(0, 'rgba(229, 57, 53, 0.28)');
    glow.addColorStop(0.55, 'rgba(229, 57, 53, 0.08)');
    glow.addColorStop(1, 'rgba(229, 57, 53, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Subtle grid texture
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let x = 90; x < W; x += 90) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 120; y < H; y += 120) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Top-left vector FORGE emblem
    const lx = 86, ly = 110;
    drawRoundRect(ctx, lx, ly, 108, 108, 26);
    ctx.fillStyle = '#0e1117';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Slanted white F pillar
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(lx + 40, ly + 22);
    ctx.lineTo(lx + 58, ly + 22);
    ctx.lineTo(lx + 40, ly + 86);
    ctx.lineTo(lx + 22, ly + 86);
    ctx.closePath();
    ctx.fill();
    // Dual crimson F blades
    ctx.fillStyle = '#e53935';
    ctx.beginPath();
    ctx.moveTo(lx + 58, ly + 22);
    ctx.lineTo(lx + 88, ly + 22);
    ctx.lineTo(lx + 80, ly + 39);
    ctx.lineTo(lx + 53, ly + 39);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(lx + 51, ly + 49);
    ctx.lineTo(lx + 75, ly + 49);
    ctx.lineTo(lx + 68, ly + 65);
    ctx.lineTo(lx + 46, ly + 65);
    ctx.closePath();
    ctx.fill();

    // Brand text
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 50px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('FORGE', lx + 132, ly + 56);
    ctx.fillStyle = '#9aa4b2';
    ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(entry.weekBadge || 'SÉANCE VALIDÉE ✓', lx + 132, ly + 94);

    // Date pill top-right
    const dateTxt = (entry.date || '').toUpperCase();
    ctx.font = '800 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const dtW = Math.max(180, ctx.measureText(dateTxt).width + 52);
    drawRoundRect(ctx, W - 86 - dtW, ly + 22, dtW, 56, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f3f5f8';
    ctx.textAlign = 'center';
    ctx.fillText(dateTxt, W - 86 - dtW / 2, ly + 59);
    ctx.textAlign = 'left';

    // Session Title + User Name
    const nameStr = appState.profile.name ? `PAR ${appState.profile.name.toUpperCase()}  ·  ` : '';
    ctx.fillStyle = '#ff5a57';
    ctx.font = '800 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(`${nameStr}SÉANCE TERMINÉE 🔥`, 86, 315);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 62px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const titleStr = (entry.title || 'Séance FORGE');
    ctx.fillText(titleStr, 86, 392, W - 172);

    // Hero Calories Card
    drawRoundRect(ctx, 86, 448, W - 172, 310, 40);
    const heroGrad = ctx.createLinearGradient(86, 448, W - 86, 758);
    heroGrad.addColorStop(0, 'rgba(229, 57, 53, 0.24)');
    heroGrad.addColorStop(1, 'rgba(20, 24, 32, 0.92)');
    ctx.fillStyle = heroGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(229, 57, 53, 0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff7b78';
    ctx.font = '800 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('CALORIES DÉPENSÉES', W / 2, 520);

    const kcalNumStr = `${entry.totalKcal || 0}`;
    ctx.font = '900 132px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const numW = ctx.measureText(kcalNumStr).width;
    ctx.font = '800 48px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const unitW = ctx.measureText('kcal').width;
    const totalW = numW + 22 + unitW;
    const startX = (W - totalW) / 2;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 132px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(kcalNumStr, startX, 658);
    ctx.fillStyle = '#9aa4b2';
    ctx.font = '800 48px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('kcal', startX + numW + 22, 654);
    ctx.textAlign = 'center';

    if (entry.strengthKcal > 0 && entry.cardioKcal > 0) {
      ctx.fillStyle = '#d1d5db';
      ctx.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(`Muscu ${entry.strengthKcal} kcal   ·   Bonus +${entry.cardioKcal} kcal`, W / 2, 722);
    } else if (entry.cardioLabel) {
      ctx.fillStyle = '#4ade80';
      ctx.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(entry.cardioLabel.slice(0, 44), W / 2, 722);
    }

    // 3 Metric Cards (Duration, Sets, Volume)
    const durMin = Math.max(1, Math.round((entry.durationSec || 60) / 60));
    const kpis = [
      { label: '⏱️ DURÉE', val: `${durMin} min`, col: '#ffffff' },
      { label: '🏋️ SÉRIES', val: `${entry.setsDone || 0}`, col: '#ffffff' },
      { label: '⚡ VOLUME', val: entry.volumeKg ? `${entry.volumeKg.toLocaleString('fr-FR')} kg` : 'Cardio', col: '#4ade80' }
    ];
    const kpiW = (W - 172 - 40) / 3;
    kpis.forEach((k, idx) => {
      const kx = 86 + idx * (kpiW + 20);
      drawRoundRect(ctx, kx, 796, kpiW, 178, 30);
      ctx.fillStyle = 'rgba(20, 24, 32, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#9aa4b2';
      ctx.font = '800 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(k.label, kx + kpiW / 2, 858);

      ctx.fillStyle = k.col;
      ctx.font = '900 44px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(k.val, kx + kpiW / 2, 926);
    });

    // "CE QUE J'AI FAIT" Exercises Breakdown Card
    ctx.textAlign = 'left';
    drawRoundRect(ctx, 86, 1018, W - 172, 660, 36);
    ctx.fillStyle = 'rgba(20, 24, 32, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#9aa4b2';
    ctx.font = '800 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('CE QUE J’AI FAIT AUJOURD’HUI', 132, 1084);

    const rows = [];
    if (Array.isArray(entry.exercisesSummary) && entry.exercisesSummary.length > 0) {
      entry.exercisesSummary.slice(0, 6).forEach(ex => {
        rows.push({
          title: ex.name,
          sub: ex.maxWeight > 0 ? `${ex.sets} séries · pic ${ex.maxWeight} kg` : `${ex.sets} séries`,
          accent: '#e53935'
        });
      });
    } else if (entry.setsDone > 0) {
      rows.push({ title: entry.title, sub: `${entry.setsDone} séries validées`, accent: '#e53935' });
    }
    if (entry.cardioLabel) {
      rows.push({ title: entry.cardioLabel, sub: `+${entry.cardioKcal || entry.totalKcal} kcal brûlées`, accent: '#22c55e' });
    }
    if (entry.prsCount > 0) {
      rows.push({ title: `${entry.prsCount} nouveau${entry.prsCount > 1 ? 'x' : ''} record${entry.prsCount > 1 ? 's' : ''} 1RM 🏆`, sub: 'Progression validée', accent: '#f59e0b' });
    }

    let ry = 1132;
    const rowH = 74;
    rows.slice(0, 7).forEach(r => {
      drawRoundRect(ctx, 132, ry, W - 264, rowH - 10, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fill();

      drawRoundRect(ctx, 132, ry, 10, rowH - 10, 5);
      ctx.fillStyle = r.accent;
      ctx.fill();

      ctx.fillStyle = '#f3f5f8';
      ctx.font = '800 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(r.title.slice(0, 32), 164, ry + 41);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#9aa4b2';
      ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(r.sub, W - 156, ry + 41);
      ctx.textAlign = 'left';

      ry += rowH;
    });

    // Footer Banner
    ctx.textAlign = 'center';
    drawRoundRect(ctx, 320, 1740, W - 640, 6, 3);
    ctx.fillStyle = '#e53935';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('FORGE  ·  COACH 3D', W / 2, 1810);
    ctx.fillStyle = '#9aa4b2';
    ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('Musculation · Cardio 15 % · Abdos 5 min', W / 2, 1852);

    return canvas;
  }

  function openStoryShareModal(entry) {
    if (window.FORGE_STORY) {
      return window.FORGE_STORY.openStoryShareModal(entry, {
        appState,
        EXERCISES,
        getActiveWeekPlan,
        todayIsoKey,
        demoModalEl,
        modalExoNameEl,
        modalExoMachineEl,
        modalExoBodyEl
      });
    }
    const canvas = generateForgeStoryCanvas(entry);
    const dataUrl = canvas.toDataURL('image/png');

    modalExoNameEl.textContent = 'Story Insta / WhatsApp 📸';
    modalExoMachineEl.textContent = 'Format vertical HD (1080 × 1920)';
    modalExoBodyEl.innerHTML = `
      <div style="display:flex; justify-content:center; background:#07090d; border-radius:16px; padding:10px; border:1px solid var(--border);">
        <img src="${dataUrl}" alt="Carte Story FORGE" style="width:100%; max-width:255px; aspect-ratio:9/16; border-radius:14px; object-fit:contain; box-shadow:0 14px 36px rgba(0,0,0,0.6);" />
      </div>
      <div class="stack-sm">
        <button id="btn-story-native-share" type="button" class="btn btn-primary" style="background:linear-gradient(135deg, #e53935 0%, #c026d3 100%);">
          <span>📤</span>
          <span>Partager sur Insta / WhatsApp</span>
        </button>
        <button id="btn-story-download" type="button" class="btn btn-secondary">
          ⬇ Enregistrer l’image (PNG HD)
        </button>
        <div id="story-share-msg" class="coach-banner badge-success hidden" style="text-align:center;"></div>
      </div>
    `;
    demoModalEl.classList.remove('hidden');

    const triggerDownload = () => {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `forge-story-${todayIsoKey()}.png`;
      a.click();
      const sm = document.getElementById('story-share-msg');
      if (sm) {
        sm.textContent = 'Image HD enregistrée ✓ Ouvre Instagram → Story → Galerie !';
        sm.classList.remove('hidden');
      }
    };

    document.getElementById('btn-story-download').addEventListener('click', triggerDownload);
    document.getElementById('btn-story-native-share').addEventListener('click', async () => {
      try {
        const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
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
  }

  function closeDemoModal() {
    demoModalEl.classList.add('hidden');
    modalExoBodyEl.innerHTML = '';
    if (currentView === 'today') renderTodayView();
    else if (currentView === 'catalog') renderCatalogView();
  }

  document.getElementById('btn-close-modal').addEventListener('click', closeDemoModal);
  demoModalEl.addEventListener('click', (e) => { if (e.target === demoModalEl) closeDemoModal(); });

  /* ============================================================
     18. SERVICE WORKER & INIT
     ============================================================ */
  let pendingSwReload = false;
  if ('serviceWorker' in navigator) {
    let hadController = Boolean(navigator.serviceWorker.controller);
    let swReloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !swReloading) {
        if (hasAnyActiveSession()) {
          // NEVER wipe a live workout, cardio, abs or recovery session!
          pendingSwReload = true;
          if (activeWorkout) persistActiveWorkout();
          if (activeCardio) persistActiveCardio();
          if (activeAbs) persistActiveAbs();
          return;
        }
        swReloading = true;
        window.location.reload();
      }
      hadController = true;
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
        reg.update().catch(() => {});
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            if (pendingSwReload && !hasAnyActiveSession()) {
              pendingSwReload = false;
              window.location.reload();
              return;
            }
            reg.update().catch(() => {});
          }
        });
      }).catch(() => {});
    });
  }

  window.addEventListener('pagehide', () => {
    if (activeWorkout) persistActiveWorkout();
    if (activeCardio) {
      if (!activeCardio.paused) syncCardioClock(activeCardio);
      persistActiveCardio();
    }
    if (activeAbs) persistActiveAbs();
  });

  let lastGlobalWaterNotifAt = 0;
  let lastNotifiedFastStageId = null;
  function runGlobalAlertsCheck() {
    if (!window.FORGE_ROUTINE || !window.FORGE_EXTRAS || !window.FORGE_EXTRAS.sendNativeNotification) return;
    const r = window.FORGE_ROUTINE.ensureRoutineState(appState);
    if (!r || !r.waterNotifEnabled) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

    // 1. Water overdue reminder (works from ANY tab, max once per interval)
    const daily = getTodayDailyLog();
    const waterGoalMl = window.FORGE_ROUTINE.computeWaterGoalMl(appState);
    const wStatus = window.FORGE_ROUTINE.getWaterAlertStatus(r, Number(daily.waterMl) || 0, waterGoalMl);
    const minCooldown = Math.max(30 * 60000, (r.waterReminderMin || 90) * 60000);
    if (wStatus.overdue && (Date.now() - lastGlobalWaterNotifAt) > minCooldown) {
      lastGlobalWaterNotifAt = Date.now();
      window.FORGE_EXTRAS.sendNativeNotification('FORGE — Pense à boire 💧', wStatus.text, {
        tag: 'forge-water-reminder'
      });
    }

    // 2. Fasting major stage reached (12h Brûlage, 18h Cétose, 24h Autophagie, Goal)
    if (r.fasting && r.fasting.active && r.fasting.startedAt) {
      const elapsedH = Math.max(0, (Date.now() - r.fasting.startedAt) / 3600000);
      const info = window.FORGE_ROUTINE.getBodyStageInfo(elapsedH);
      const stageId = info && info.stage ? info.stage.id : null;
      if (lastNotifiedFastStageId && stageId && stageId !== lastNotifiedFastStageId && ['fatburn', 'ketosis', 'autophagy', 'hgh', 'regen'].includes(stageId)) {
        window.FORGE_EXTRAS.sendNativeNotification(
          `FORGE — ${info.stage.icon} ${info.stage.title}`,
          `${info.stage.liveLabel} (${Math.floor(elapsedH)}h de jeûne) · Pense à bien t’hydrater !`,
          { tag: `forge-fast-${stageId}` }
        );
      }
      if (stageId) lastNotifiedFastStageId = stageId;
    } else {
      lastNotifiedFastStageId = null;
    }

    // 3. Weigh-in day reminder (once per weigh-in day)
    if (window.FORGE_COACH && window.FORGE_COACH.getWeighInStatus) {
      const c = window.FORGE_COACH.ensureCoachState(appState);
      const wi = window.FORGE_COACH.getWeighInStatus(appState);
      const iso = todayIsoKey();
      if (wi.isDueToday && c.lastWeighInNotifiedIso !== iso) {
        c.lastWeighInNotifiedIso = iso;
        saveState();
        window.FORGE_EXTRAS.sendNativeNotification(
          '⚖️ FORGE — C’est ton jour de pesée !',
          'Pèse-toi à jeun ce matin (après les toilettes) et enregistre ton poids dans FORGE.',
          { tag: 'forge-weighin-day' }
        );
      }
    }
  }
  setInterval(runGlobalAlertsCheck, 30000);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (activeWorkout) persistActiveWorkout();
      if (activeCardio) {
        if (!activeCardio.paused) syncCardioClock(activeCardio);
        persistActiveCardio();
      }
      if (activeAbs) persistActiveAbs();
      return;
    }
    if (document.visibilityState === 'visible') {
      runGlobalAlertsCheck();
      if (activeCardio && !activeCardio.paused) {
        syncCardioClock(activeCardio);
        checkCardioSummitMilestones(activeCardio);
        updateCardioLiveDom();
        persistActiveCardio();
        if (activeCardio.remainingSec <= 0) completeCardioSession();
      }
    }
  });

  updateAudioButtons();
  window.addEventListener('hashchange', () => {
    if (window.FORGE_NUTRITION && window.FORGE_NUTRITION.checkIncomingMealShare()) {
      renderNutritionView();
    }
  });
  if (window.FORGE_NUTRITION && window.FORGE_NUTRITION.checkIncomingMealShare()) {
    renderNutritionView();
  } else {
    renderTodayView();
  }
})();
