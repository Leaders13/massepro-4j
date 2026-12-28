(() => {
  'use strict';

  const { EXERCISES, CARDIO_FINISHERS, WEEK_PLAN, SCHEME_LABELS, REST_PRESETS } = window.MASSEPRO_DATA;

  /* ============================================================
     1. PERSISTENT STATE (localStorage)
     ============================================================ */
  const STORAGE_KEY = 'massepro_4j_pwa_v1';

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {
      soundEnabled: true,
      voiceEnabled: true,
      demoViewMode: 'animated',
      profile: {
        configured: false,
        name: '',
        sex: 'M',       // 'M' | 'F'
        age: 30,
        heightCm: 178,
        weightKg: 82,
        targetWeightKg: 75,
        weighIns: []    // [{ date, kg }]
      },
      completedThisWeek: {}, // { haut_1: timestamp }
      exPrefs: {},           // { bench_press: { variantId, mode, restSec } }
      variantData: {},       // { 'bench_press::barbell': { startWeight, best1RM, nextSuggestedStart } }
      history: []            // [{ id, title, dayName, date, durationSec, setsDone, volumeKg, strengthKcal, cardioKcal, totalKcal, cardioLabel, prsCount }]
    };
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); } catch (e) {}
  }

  const appState = loadState();
  if (!appState.profile) {
    appState.profile = { configured: false, name: '', sex: 'M', age: 30, heightCm: 178, weightKg: 82, targetWeightKg: 75, weighIns: [] };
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
      nextSuggestedStart: typeof vSaved.nextSuggestedStart === 'number' ? vSaved.nextSuggestedStart : null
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
    for (let i = 0; i < numSets; i++) {
      let targetW = w0;
      let targetReps = isVolume ? 12 : 8;
      let role = 'Travail';

      if (mode === 'pyramid_up') {
        const pctSteps = numSets === 3 ? [1.0, 1.09, 1.18] : [1.0, 1.08, 1.16, 1.25];
        let calcW = roundToStep(w0 * (pctSteps[i] ?? (1 + i * 0.08)), step);
        if (i > 0 && w0 > 0 && calcW <= sets[i - 1].weight) {
          calcW = +(sets[i - 1].weight + step).toFixed(1);
        }
        targetW = calcW;
        const repCurve = isVolume
          ? (numSets === 3 ? [15, 12, 10] : [15, 12, 10, 8])
          : (numSets === 3 ? [10, 8, 6] : [10, 8, 6, 5]);
        targetReps = repCurve[i] ?? 8;
        role = i === 0 ? 'Départ' : i === numSets - 1 ? 'Pic lourd' : 'Montée';
      } else if (mode === 'pyramid_full') {
        const pctSteps = numSets === 3 ? [1.0, 1.15, 1.0] : [1.0, 1.12, 1.22, 0.95];
        let calcW = roundToStep(w0 * (pctSteps[i] ?? 1.0), step);
        if (i > 0 && i < numSets - 1 && w0 > 0 && calcW <= sets[i - 1].weight) {
          calcW = +(sets[i - 1].weight + step).toFixed(1);
        }
        targetW = calcW;
        const repCurve = isVolume
          ? (numSets === 3 ? [14, 10, 15] : [14, 10, 8, 15])
          : (numSets === 3 ? [10, 6, 10] : [10, 8, 6, 12]);
        targetReps = repCurve[i] ?? 10;
        role = i === 0 ? 'Départ' : i === numSets - 1 ? 'Congestion' : (i === numSets - 2 ? 'Pic' : 'Montée');
      } else if (mode === 'reverse_pyramid') {
        const pctSteps = numSets === 3 ? [1.0, 0.91, 0.82] : [1.0, 0.92, 0.85, 0.78];
        let calcW = roundToStep(w0 * (pctSteps[i] ?? 0.8), step);
        if (i > 0 && w0 > step && calcW >= sets[i - 1].weight) {
          calcW = Math.max(0, +(sets[i - 1].weight - step).toFixed(1));
        }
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

      sets.push({ weight: +targetW.toFixed(1), reps: targetReps, targetReps, role, done: false, rpe: 'ok' });
    }
    return sets;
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

  // Physiological Calorie Calculations (Profile-aware)
  function calcStrengthKcal(durationSec, met = 5.5, setsDone = 14) {
    const w = Math.max(40, Number(appState.profile.weightKg) || 80);
    // Combine time-based MET expenditure with active set intensity floor
    const effectiveHours = Math.max(durationSec / 3600, (setsDone * 2.4) / 60);
    const sexFactor = appState.profile.sex === 'F' ? 0.92 : 1.0;
    return Math.round(met * w * effectiveHours * sexFactor);
  }

  // ACSM Metabolic Equation for Inclined Walking: VO2 = 3.5 + 0.1*v + 1.8*v*grade
  function calcCardioKcalPerMin(cardioId, inclinePct = 15, speedKmh = 4.0) {
    const w = Math.max(40, Number(appState.profile.weightKg) || 80);
    const sexFactor = appState.profile.sex === 'F' ? 0.92 : 1.0;
    if (cardioId === 'treadmill_incline') {
      const speedMPerMin = (speedKmh * 1000) / 60;
      const grade = inclinePct / 100;
      const vo2 = 3.5 + 0.1 * speedMPerMin + 1.8 * speedMPerMin * grade; // mL/kg/min
      return ((vo2 * w) / 200) * sexFactor; // kcal/min
    }
    const met = CARDIO_FINISHERS[cardioId]?.met || 7.5;
    return ((met * 3.5 * w) / 200) * sexFactor;
  }

  function calcProfileMetrics() {
    const p = appState.profile;
    const w = Math.max(35, Number(p.weightKg) || 80);
    const h = Math.max(120, Number(p.heightCm) || 175);
    const a = Math.max(14, Number(p.age) || 30);
    const bmi = w / ((h / 100) ** 2);
    // Mifflin-St Jeor BMR
    const bmr = Math.round(10 * w + 6.25 * h - 5 * a + (p.sex === 'F' ? -161 : 5));
    const tdee = Math.round(bmr * 1.55); // active 4x/week
    const cutTarget = Math.max(1400, tdee - 400);
    const proteinG = Math.round(w * 1.85);
    return { bmi: bmi.toFixed(1), bmr, tdee, cutTarget, proteinG };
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

  /* ============================================================
     3. AUDIO, FRENCH VOICE & WAKE LOCK ENGINE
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

  function speakFr(text) {
    if (!appState.voiceEnabled || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'fr-FR';
      u.rate = 1.04;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function soundSetDone() {
    playTone(587.3, 85, 'triangle', 0.14, 0);
    playTone(880, 130, 'triangle', 0.14, 80);
    if (navigator.vibrate) navigator.vibrate(40);
  }
  function soundCountdownTick() { playTone(720, 75, 'sine', 0.13, 0); }
  function soundRestFinished(nextWeight, nextReps) {
    playTone(784, 120, 'triangle', 0.2, 0);
    playTone(1046.5, 120, 'triangle', 0.2, 130);
    playTone(1318.5, 260, 'triangle', 0.22, 260);
    if (navigator.vibrate) navigator.vibrate([120, 60, 180]);
    if (nextWeight !== undefined) speakFr(`Repos terminé ! C'est reparti, ${nextWeight} kilos, ${nextReps} répétitions.`);
    else speakFr("Repos terminé ! C'est reparti.");
  }
  function soundCelebration(withCardio) {
    playTone(523.25, 110, 'triangle', 0.18, 0);
    playTone(659.25, 110, 'triangle', 0.18, 110);
    playTone(783.99, 110, 'triangle', 0.18, 220);
    playTone(1046.5, 340, 'triangle', 0.22, 330);
    if (navigator.vibrate) navigator.vibrate([100, 60, 100, 60, 220]);
    speakFr(withCardio ? "Énorme ! Musculation et cardio validés ! Bravo !" : "Bravo ! Séance de musculation validée !");
  }

  /* ============================================================
     4. 3D STUDIO ANATOMICAL PLAYER
     ============================================================ */
  const activePlayers = new Set();

  function clearPlayers() {
    activePlayers.forEach(p => { if (p.timerId) clearInterval(p.timerId); });
    activePlayers.clear();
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
        speedBtn.addEventListener('click', () => {
          slowMo = !slowMo;
          speedBtn.textContent = slowMo ? '0.5×' : '1×';
          startCycle();
        });
        pauseBtn.addEventListener('click', () => {
          paused = !paused;
          pauseBtn.textContent = paused ? 'Lire' : 'Pause';
        });

        startCycle();
      }
    }

    activePlayers.add(player);
    renderShell();
  }

  /* ============================================================
     5. MUSIC DRAWER (YOUTUBE EMBED + YOUTUBE MUSIC LAUNCHER)
     ============================================================ */
  const musicDrawerEl = document.getElementById('music-drawer');
  const musicBtnEl = document.getElementById('btn-music-toggle');
  const musicEmbedWrap = document.getElementById('music-embed-wrap');
  const musicIframe = document.getElementById('music-iframe');
  const musicUrlInput = document.getElementById('music-url-input');

  function parseYouTubeEmbedUrl(input) {
    const raw = (input || '').trim();
    if (!raw) return null;
    try {
      // Direct ID
      if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) {
        return `https://www.youtube-nocookie.com/embed/${raw}?autoplay=1&rel=0`;
      }
      const u = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
      const listId = u.searchParams.get('list');
      const vidId = u.searchParams.get('v')
        || (u.hostname.includes('youtu.be') ? u.pathname.slice(1).split('/')[0] : null)
        || (u.pathname.includes('/shorts/') ? u.pathname.split('/shorts/')[1].split('/')[0] : null);
      if (listId && vidId) {
        return `https://www.youtube-nocookie.com/embed/${vidId}?list=${encodeURIComponent(listId)}&autoplay=1&rel=0`;
      }
      if (listId) {
        return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(listId)}&autoplay=1&rel=0`;
      }
      if (vidId) {
        return `https://www.youtube-nocookie.com/embed/${vidId}?autoplay=1&rel=0`;
      }
    } catch (e) {}
    return null;
  }

  function loadYouTubeInDrawer(urlOrId) {
    const embed = parseYouTubeEmbedUrl(urlOrId);
    if (!embed) return;
    musicIframe.src = embed;
    musicEmbedWrap.classList.remove('hidden');
    musicBtnEl.classList.add('active');
  }

  musicBtnEl.addEventListener('click', () => {
    musicDrawerEl.classList.toggle('hidden');
    musicBtnEl.classList.toggle('active', !musicDrawerEl.classList.contains('hidden') || Boolean(musicIframe.src));
  });

  document.getElementById('btn-close-music').addEventListener('click', () => {
    musicDrawerEl.classList.add('hidden');
    musicBtnEl.classList.toggle('active', Boolean(musicIframe.src));
  });

  document.querySelectorAll('#music-presets button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#music-presets button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      loadYouTubeInDrawer(btn.dataset.ytId);
    });
  });

  document.getElementById('btn-load-yt').addEventListener('click', () => {
    const val = musicUrlInput.value.trim();
    if (val) loadYouTubeInDrawer(val);
  });

  /* ============================================================
     6. NAVIGATION & HEADER CONTROLS
     ============================================================ */
  const mainEl = document.getElementById('main-content');
  const bottomNavEl = document.getElementById('bottom-nav');
  const headerTitleEl = document.getElementById('header-title');
  const headerSubtitleEl = document.getElementById('header-subtitle');

  let currentTab = 'today';
  let currentView = 'today';
  // Automatically select TODAY's real day of the week on startup!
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
    if (appState.voiceEnabled) speakFr('Voix du coach activée');
  });

  function setNavState(tab, showNav = true) {
    bottomNavEl.classList.toggle('hidden', !showNav);
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
  }

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (currentView === 'workout' || currentView === 'cardio_active') return;
      currentTab = btn.dataset.tab;
      if (currentTab === 'today') renderTodayView();
      else if (currentTab === 'catalog') renderCatalogView();
      else if (currentTab === 'stats') renderStatsView();
      else if (currentTab === 'profile') renderProfileView();
    });
  });

  /* ============================================================
     7. VIEW 1: AUTO-DAY HOME VIEW ("AUJOURD'HUI")
     ============================================================ */
  function renderTodayView() {
    clearPlayers();
    releaseWakeLock();
    currentView = 'today';
    currentTab = 'today';
    setNavState('today', true);

    const todayJsDay = new Date().getDay();
    const dayObj = WEEK_PLAN.find(d => d.dayIndex === selectedDayIndex) || WEEK_PLAN[0];
    const isRealToday = dayObj.dayIndex === todayJsDay;
    const workouts = WEEK_PLAN.filter(d => d.type === 'workout');
    const doneCount = workouts.filter(w => appState.completedThisWeek[w.id]).length;
    const greetingName = appState.profile.name ? `, ${appState.profile.name}` : '';

    headerTitleEl.textContent = 'MassePro 4J';
    headerSubtitleEl.textContent = `${isRealToday ? 'Aujourd’hui · ' : ''}${dayObj.dayName} · ${doneCount}/4 cette semaine`;

    const estTreadmillKcal = Math.round(calcCardioKcalPerMin('treadmill_incline', 15, 4.0) * 15);

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        <!-- Profile Prompt if not customized yet -->
        ${!appState.profile.configured ? `
          <button id="btn-go-profile-banner" type="button" class="card card-compact row-between" style="text-align:left; border-color:rgba(229,57,53,0.45); background:rgba(229,57,53,0.1);">
            <div class="min-w-0">
              <div class="text-xs" style="font-weight:800; color:#ff6b6b;">Personnalise tes calories 🔥</div>
              <div class="text-xs muted truncate">Entre ton poids et ta taille (${appState.profile.weightKg} kg par défaut)</div>
            </div>
            <span class="badge badge-primary" style="flex-shrink:0;">Profil →</span>
          </button>
        ` : ''}

        <!-- 7-Day Selector Strip (auto-highlighted on real today) -->
        <div class="day-strip">
          ${WEEK_PLAN.map(d => {
            const sel = d.dayIndex === selectedDayIndex;
            const tod = d.dayIndex === todayJsDay;
            const done = d.type === 'workout' && Boolean(appState.completedThisWeek[d.id]);
            return `
              <button type="button" data-day="${d.dayIndex}" class="day-pill ${sel ? 'is-selected' : ''} ${tod ? 'is-today' : ''} ${done ? 'is-done' : ''} ${d.type === 'rest' ? 'is-rest' : ''}">
                <span>${d.shortDay}</span>
                <span style="font-size:10px; line-height:1;">${done ? '✓' : d.type === 'rest' ? '·' : '●'}</span>
              </button>
            `;
          }).join('')}
        </div>

        ${dayObj.type === 'workout' ? renderWorkoutDayBody(dayObj, isRealToday, estTreadmillKcal, greetingName) : renderRestDayBody(dayObj, isRealToday, estTreadmillKcal)}
      </div>
    `;

    const profBanner = document.getElementById('btn-go-profile-banner');
    if (profBanner) profBanner.addEventListener('click', renderProfileView);

    document.querySelectorAll('.day-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedDayIndex = Number(btn.dataset.day);
        renderTodayView();
      });
    });

    const startBtn = document.getElementById('btn-start-day-workout');
    if (startBtn) startBtn.addEventListener('click', () => startWorkoutSession(dayObj.id));

    const restCardioBtn = document.getElementById('btn-start-rest-cardio');
    if (restCardioBtn) restCardioBtn.addEventListener('click', () => startStandaloneCardio('treadmill_incline'));

    document.querySelectorAll('.today-demo-btn').forEach(btn => {
      btn.addEventListener('click', () => openDemoModal(btn.dataset.exId, btn.dataset.varId));
    });

    document.querySelectorAll('.today-var-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        saveExPref(btn.dataset.exId, { variantId: btn.dataset.varId });
        renderTodayView();
      });
    });
  }

  function renderWorkoutDayBody(dayObj, isRealToday, estTreadmillKcal, greetingName) {
    const isDone = Boolean(appState.completedThisWeek[dayObj.id]);
    const totalSets = dayObj.exercises.reduce((s, e) => s + e.sets, 0);
    const estStrengthKcal = calcStrengthKcal(dayObj.durationMin * 60, dayObj.metStrength, totalSets);

    return `
      <!-- Hero Workout Card for Today -->
      <section class="card stack-md">
        <div class="row-between">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <span class="badge badge-primary">${isRealToday ? `Aujourd’hui${greetingName}` : dayObj.dayName}</span>
            <span class="badge">${dayObj.tag} · ~${dayObj.durationMin} min</span>
          </div>
          ${isDone ? '<span class="badge badge-success">Validée ✓</span>' : ''}
        </div>

        <div>
          <h2 class="h2">${dayObj.dayName} — ${dayObj.title}</h2>
          <p class="text-xs muted" style="margin:5px 0 0;">${dayObj.focus} · ${dayObj.exercises.length} exercices · ${totalSets} séries</p>
        </div>

        <div class="grid-3">
          <div class="subpanel" style="padding:9px 10px;">
            <div class="text-xs muted">Muscu est.</div>
            <div class="tabular" style="font-weight:900; font-size:15px; margin-top:2px;">~${estStrengthKcal} kcal</div>
          </div>
          <div class="subpanel" style="padding:9px 10px;">
            <div class="text-xs muted">Bonus tapis</div>
            <div class="tabular text-primary" style="font-weight:900; font-size:15px; margin-top:2px;">+${estTreadmillKcal} kcal</div>
          </div>
          <div class="subpanel" style="padding:9px 10px;">
            <div class="text-xs muted">Repos</div>
            <div class="tabular" style="font-weight:900; font-size:15px; margin-top:2px;">${dayObj.restLabel}</div>
          </div>
        </div>

        <button id="btn-start-day-workout" type="button" class="btn btn-primary">
          <span>▶</span>
          <span>${isDone ? 'Refaire cette séance guidée' : 'Démarrer la séance du jour'}</span>
        </button>
      </section>

      <!-- Exercises List with 3D Thumbnails & Instant Variant Switcher -->
      <section class="stack-sm">
        <div class="row-between" style="padding:0 2px;">
          <span class="eyebrow">Programme du jour · Choisis ton matériel</span>
          <span class="text-xs muted">Tap image = 3D</span>
        </div>

        ${dayObj.exercises.map((item, idx) => {
          const ex = EXERCISES[item.exerciseId];
          const pref = getExPref(item.exerciseId, item.restSec);
          const sets = buildSmartSets(item.exerciseId, pref.variantId, pref.startWeight, item.sets, item.reps, pref.mode);
          const seqStr = sets.map(s => `${s.weight}kg`).join(' → ');
          return `
            <div class="card card-compact stack-sm">
              <div style="display:flex; align-items:center; gap:10px;">
                <button type="button" class="today-demo-btn" data-ex-id="${ex.id}" data-var-id="${pref.variantId}">
                  <img src="${pref.variant.img}" alt="${ex.name}" class="exo-thumb" loading="lazy" />
                </button>
                <div class="min-w-0" style="flex:1;">
                  <div class="text-sm truncate" style="font-weight:800;">${idx + 1}. ${ex.name}</div>
                  <div class="text-xs muted truncate">${pref.variant.machine}</div>
                  <div class="text-xs text-primary tabular" style="font-weight:700; margin-top:3px;">
                    ${SCHEME_LABELS[pref.mode].short} · ${item.sets} × ${item.reps} · ${pref.variant.unitLabel}
                  </div>
                </div>
                <button type="button" class="today-demo-btn btn-ghost" data-ex-id="${ex.id}" data-var-id="${pref.variantId}" style="flex-shrink:0;">3D</button>
              </div>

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
      </section>
    `;
  }

  function renderRestDayBody(dayObj, isRealToday, estTreadmillKcal) {
    const tm = CARDIO_FINISHERS.treadmill_incline;
    return `
      <section class="card stack-md">
        <div class="row-between">
          <span class="badge">${isRealToday ? 'Aujourd’hui · Jour de repos' : `${dayObj.dayName} · Repos`}</span>
          <span class="badge badge-success">Récupération</span>
        </div>
        <div>
          <h2 class="h2">${dayObj.dayName} — ${dayObj.title}</h2>
          <p class="text-xs muted" style="margin:5px 0 0;">${dayObj.focus}</p>
        </div>
        <div class="subpanel stack-sm">
          ${dayObj.tips.map(t => `<div class="text-xs" style="display:flex; gap:8px;"><span class="text-primary">•</span><span>${t}</span></div>`).join('')}
        </div>
      </section>

      <!-- Optional Burn Cardio on Rest Day -->
      <section class="card stack-md" style="border-color:rgba(229,57,53,0.35);">
        <div class="row-between">
          <div>
            <span class="eyebrow text-primary">Option Perte de Poids 🔥</span>
            <h3 class="h3" style="margin-top:4px;">Un peu d’énergie aujourd’hui ?</h3>
          </div>
          <span class="badge badge-primary tabular">+${estTreadmillKcal} kcal</span>
        </div>
        <div style="display:flex; gap:12px; align-items:center;">
          <img src="${tm.img}" alt="Tapis incliné 15%" class="exo-thumb" style="width:92px; height:58px;" />
          <div class="min-w-0">
            <div class="text-sm" style="font-weight:800;">Tapis incliné 15 % · 4,0 km/h</div>
            <div class="text-xs muted">15 minutes de marche inclinée brûle-graisse (sans fatiguer tes muscles).</div>
          </div>
        </div>
        <button id="btn-start-rest-cardio" type="button" class="btn btn-primary">
          Lancer le cardio Tapis 15 % (15 min)
        </button>
      </section>
    `;
  }

  /* ============================================================
     8. VIEW 2: ACTIVE GUIDED WORKOUT SESSION
     ============================================================ */
  function startWorkoutSession(workoutId) {
    const plan = WEEK_PLAN.find(d => d.id === workoutId);
    if (!plan) return;
    ensureAudio();
    requestWakeLock();

    activeWorkout = {
      plan,
      startedAt: Date.now(),
      exoIndex: 0,
      showTips: false,
      showConfig: false,
      coachNotice: null,
      logs: plan.exercises.map(item => {
        const pref = getExPref(item.exerciseId, item.restSec);
        const startW = pref.nextSuggestedStart ?? pref.startWeight;
        return {
          exerciseId: item.exerciseId,
          variantId: pref.variantId,
          baseRepsLabel: item.reps,
          mode: pref.mode,
          startWeight: startW,
          restSec: pref.restSec,
          sets: buildSmartSets(item.exerciseId, pref.variantId, startW, item.sets, item.reps, pref.mode)
        };
      })
    };

    if (workoutElapsedInterval) clearInterval(workoutElapsedInterval);
    workoutElapsedInterval = setInterval(() => {
      const el = document.getElementById('workout-elapsed');
      if (el && activeWorkout) {
        el.textContent = formatClock(Math.floor((Date.now() - activeWorkout.startedAt) / 1000));
      }
    }, 1000);

    renderWorkoutStep();
  }

  function getActiveSetIndex(log) {
    const idx = log.sets.findIndex(s => !s.done);
    return idx === -1 ? log.sets.length - 1 : idx;
  }

  function recalculateRemainingSets(log) {
    const fresh = buildSmartSets(log.exerciseId, log.variantId, log.startWeight, log.sets.length, log.baseRepsLabel, log.mode);
    log.sets.forEach((s, idx) => {
      if (!s.done) {
        s.weight = fresh[idx].weight;
        s.reps = fresh[idx].reps;
        s.targetReps = fresh[idx].targetReps;
        s.role = fresh[idx].role;
      }
    });
    saveExPref(log.exerciseId, { variantId: log.variantId, mode: log.mode, restSec: log.restSec });
    saveVariantData(log.exerciseId, log.variantId, { startWeight: log.startWeight });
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

  function renderWorkoutStep() {
    clearPlayers();
    if (!activeWorkout) return renderTodayView();

    currentView = 'workout';
    setNavState('today', false);

    const { plan, exoIndex, logs } = activeWorkout;
    const curLog = logs[exoIndex];
    const ex = EXERCISES[curLog.exerciseId];
    const variant = getVariantObj(curLog.exerciseId, curLog.variantId);
    const activeSetIdx = getActiveSetIndex(curLog);
    const curSet = curLog.sets[activeSetIdx];
    const allSetsDoneInExo = curLog.sets.every(s => s.done);

    const totalSetsAll = logs.reduce((s, l) => s + l.sets.length, 0);
    const completedSetsAll = logs.reduce((s, l) => s + l.sets.filter(x => x.done).length, 0);
    const progressPct = Math.round((completedSetsAll / totalSetsAll) * 100);
    const elapsedSec = Math.floor((Date.now() - activeWorkout.startedAt) / 1000);
    const est1RM = estimate1RM(curSet.weight, curSet.reps);
    const plates = variant.equipmentType === 'barbell' ? computePlatesPerSide(curSet.weight, variant.barWeight) : null;

    headerTitleEl.textContent = plan.title;
    headerSubtitleEl.textContent = `Exo ${exoIndex + 1}/${logs.length} · ${completedSetsAll}/${totalSetsAll} séries`;

    const remainingUndoneAfterThis = logs.reduce((acc, l, li) => {
      return acc + l.sets.filter((s, si) => !s.done && !(li === exoIndex && si === activeSetIdx)).length;
    }, 0);

    let ctaText = `✓ J’ai fini la série ${activeSetIdx + 1} · Repos ${formatShortRest(curLog.restSec)}`;
    if (remainingUndoneAfterThis === 0 && !allSetsDoneInExo) {
      ctaText = '✓ Valider la dernière série de musculation';
    } else if (allSetsDoneInExo) {
      ctaText = 'Passer à l’exercice suivant →';
    }

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        <!-- Session Top Controls -->
        <div class="row-between">
          <button id="btn-quit-workout" type="button" class="btn-ghost muted">✕ Quitter</button>
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="text-xs muted tabular" style="font-weight:800;">${progressPct}%</span>
            <span id="workout-elapsed" class="badge tabular">${formatClock(elapsedSec)}</span>
          </div>
        </div>

        <div class="progress-track"><div class="progress-fill" style="width:${progressPct}%"></div></div>

        <!-- Exercise Jumper -->
        <div class="chip-row no-scrollbar">
          ${logs.map((l, idx) => {
            const done = l.sets.every(s => s.done);
            return `
              <button type="button" data-jump="${idx}" class="jump-exo-btn chip ${idx === exoIndex ? 'active' : done ? 'done' : ''}">
                ${done ? '✓ ' : ''}${idx + 1}. ${EXERCISES[l.exerciseId].name}
              </button>
            `;
          }).join('')}
        </div>

        <!-- 3D STUDIO CARD + VARIANT SWITCHER -->
        <section class="card card-compact stack-sm">
          <div class="row-between">
            <div class="min-w-0">
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <span class="text-xs text-primary" style="font-weight:800;">Exo ${exoIndex + 1}/${logs.length}</span>
                <span class="badge">${SCHEME_LABELS[curLog.mode].short}</span>
                ${est1RM > 0 ? `<span class="text-xs muted tabular">1RM est. ${est1RM} kg</span>` : ''}
              </div>
              <h2 class="h2 truncate" style="margin-top:4px;">${ex.name}</h2>
            </div>
            <button id="btn-toggle-tips" type="button" class="btn-ghost" style="flex-shrink:0;">
              ${activeWorkout.showTips ? 'Masquer' : 'Consignes'}
            </button>
          </div>

          <!-- Equipment Variant Switcher ("Salle pleine ?") -->
          <div class="stack-sm" style="gap:5px;">
            <div class="row-between text-xs">
              <span class="muted" style="font-weight:700;">Matériel / Variante (si machine prise)</span>
              <span class="text-primary" style="font-weight:800;">${variant.unitLabel}</span>
            </div>
            <div class="chip-row no-scrollbar">
              ${ex.variants.map(v => `
                <button type="button" data-var-switch="${v.id}" class="var-switch-btn chip ${v.id === curLog.variantId ? 'active' : ''}">
                  ${v.label}
                </button>
              `).join('')}
            </div>
          </div>

          <!-- 3D Anatomical Player -->
          <div id="live-demo-slot"></div>

          ${activeWorkout.showTips ? `
            <div class="subpanel stack-sm">
              <div class="text-xs" style="font-weight:800;">Repères techniques · ${variant.label}</div>
              ${variant.tips.map(t => `<div class="text-xs muted" style="display:flex; gap:6px;"><span class="text-primary">•</span><span>${t}</span></div>`).join('')}
            </div>
          ` : ''}
        </section>

        <!-- SMART PYRAMID & REST CALCULATOR -->
        <section class="card card-compact stack-sm">
          <div class="row-between">
            <div>
              <div class="text-xs" style="font-weight:800;">Calculateur pyramidal & repos</div>
              <div class="text-xs muted">Poids de départ → séries calculées automatiquement</div>
            </div>
            <button id="btn-toggle-cfg" type="button" class="badge badge-primary">
              ${activeWorkout.showConfig ? 'Fermer' : 'Mode'}
            </button>
          </div>

          <div class="grid-2">
            <div class="subpanel" style="padding:8px 10px;">
              <div class="text-xs muted" style="margin-bottom:5px;">Départ (${variant.unitLabel})</div>
              <div class="stepper">
                <button id="btn-startw-minus" type="button" class="stepper-btn">−</button>
                <span class="stepper-val tabular">${curLog.startWeight} kg</span>
                <button id="btn-startw-plus" type="button" class="stepper-btn">+</button>
              </div>
            </div>
            <div class="subpanel" style="padding:8px 10px;">
              <div class="text-xs muted" style="margin-bottom:5px;">Temps de repos</div>
              <div class="stepper">
                <button id="btn-restcfg-minus" type="button" class="stepper-btn">−</button>
                <span class="stepper-val tabular">${formatShortRest(curLog.restSec)}</span>
                <button id="btn-restcfg-plus" type="button" class="stepper-btn">+</button>
              </div>
            </div>
          </div>

          ${activeWorkout.showConfig ? `
            <div class="stack-sm" style="padding-top:8px; border-top:1px solid var(--border);">
              <div class="text-xs muted" style="font-weight:700;">Schéma de charge automatique</div>
              <div class="grid-2">
                ${Object.entries(SCHEME_LABELS).map(([k, info]) => `
                  <button type="button" data-mode="${k}" class="mode-pick-btn chip ${curLog.mode === k ? 'active' : ''}" style="text-align:left; padding:9px 10px;">
                    ${info.short}
                  </button>
                `).join('')}
              </div>
              <div class="text-xs muted">${SCHEME_LABELS[curLog.mode].desc}</div>
              <div class="text-xs muted" style="font-weight:700; margin-top:4px;">Raccourcis repos</div>
              <div class="chip-row no-scrollbar">
                ${REST_PRESETS.map(sec => `
                  <button type="button" data-rest-preset="${sec}" class="rest-preset-btn chip tabular ${curLog.restSec === sec ? 'active' : ''}">
                    ${formatShortRest(sec)}
                  </button>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </section>

        ${activeWorkout.coachNotice ? `
          <div class="coach-banner ${
            activeWorkout.coachNotice.type === 'success' ? 'badge-success'
            : activeWorkout.coachNotice.type === 'warning' ? 'badge-warning'
            : 'badge-primary'
          }">${activeWorkout.coachNotice.text}</div>
        ` : ''}

        <!-- PRO SET TABLE + ACTIVE SET -->
        <section class="card card-compact stack-sm">
          <div class="row-between">
            <span class="eyebrow">Plan des séries</span>
            <span class="text-xs text-primary" style="font-weight:800;">
              ${allSetsDoneInExo ? 'Toutes validées ✓' : `Série ${activeSetIdx + 1} / ${curLog.sets.length}`}
            </span>
          </div>

          <div class="stack-sm" style="gap:6px;">
            ${curLog.sets.map((s, idx) => {
              const isNow = !allSetsDoneInExo && idx === activeSetIdx;
              return `
                <div class="set-row ${s.done ? 'done' : isNow ? 'active' : ''}">
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span class="tabular" style="font-weight:900; width:24px;">${s.done ? '✓' : `S${idx + 1}`}</span>
                    <span style="font-weight:600;">${s.role}</span>
                  </div>
                  <div class="tabular" style="display:flex; gap:12px; font-weight:800;">
                    <span>${s.weight} kg</span>
                    <span>× ${s.reps}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          ${!allSetsDoneInExo ? `
            <div class="subpanel stack-sm">
              <div class="row-between text-xs">
                <span style="font-weight:800;">Série ${activeSetIdx + 1} active</span>
                ${plates
                  ? `<span class="muted tabular">Par côté : <strong style="color:var(--fg);">${plates.join(' + ')} kg</strong></span>`
                  : `<span class="muted">${variant.label} · ${variant.unitLabel}</span>`
                }
              </div>

              <div class="grid-2">
                <div>
                  <div class="text-xs muted" style="margin-bottom:4px;">Charge (kg)</div>
                  <div class="stepper">
                    <button id="btn-set-w-minus" type="button" class="stepper-btn">−</button>
                    <span id="active-w-val" class="stepper-val tabular">${curSet.weight}</span>
                    <button id="btn-set-w-plus" type="button" class="stepper-btn">+</button>
                  </div>
                </div>
                <div>
                  <div class="text-xs muted" style="margin-bottom:4px;">Répétitions</div>
                  <div class="stepper">
                    <button id="btn-set-r-minus" type="button" class="stepper-btn">−</button>
                    <span id="active-r-val" class="stepper-val tabular">${curSet.reps}</span>
                    <button id="btn-set-r-plus" type="button" class="stepper-btn">+</button>
                  </div>
                </div>
              </div>

              <div>
                <div class="text-xs muted" style="margin-bottom:5px;">Ressenti (ajuste automatiquement la suite)</div>
                <div class="grid-3">
                  ${[
                    { id: 'easy', label: 'Facile (+kg)', cls: 'badge-success' },
                    { id: 'ok', label: 'Parfait', cls: 'badge-primary' },
                    { id: 'hard', label: 'Très dur', cls: 'badge-warning' }
                  ].map(opt => `
                    <button type="button" data-rpe="${opt.id}" class="rpe-btn btn-ghost ${curSet.rpe === opt.id ? opt.cls : ''}" style="padding:8px 4px; text-align:center;">
                      ${opt.label}
                    </button>
                  `).join('')}
                </div>
              </div>
            </div>
          ` : ''}

          <button id="btn-complete-set" type="button" class="btn btn-primary">${ctaText}</button>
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

    // Event bindings
    document.getElementById('btn-toggle-tips').addEventListener('click', () => { activeWorkout.showTips = !activeWorkout.showTips; renderWorkoutStep(); });
    document.getElementById('btn-toggle-cfg').addEventListener('click', () => { activeWorkout.showConfig = !activeWorkout.showConfig; renderWorkoutStep(); });
    document.querySelectorAll('.var-switch-btn').forEach(btn => btn.addEventListener('click', () => switchWorkoutVariant(curLog, btn.dataset.varSwitch)));

    document.getElementById('btn-startw-minus').addEventListener('click', () => {
      curLog.startWeight = Math.max(0, +(curLog.startWeight - variant.stepKg).toFixed(1));
      activeWorkout.coachNotice = { type: 'primary', text: `Séries recalculées depuis ${curLog.startWeight} kg (${SCHEME_LABELS[curLog.mode].short}).` };
      recalculateRemainingSets(curLog);
      renderWorkoutStep();
    });
    document.getElementById('btn-startw-plus').addEventListener('click', () => {
      curLog.startWeight = +(curLog.startWeight + variant.stepKg).toFixed(1);
      activeWorkout.coachNotice = { type: 'primary', text: `Séries recalculées depuis ${curLog.startWeight} kg (${SCHEME_LABELS[curLog.mode].short}).` };
      recalculateRemainingSets(curLog);
      renderWorkoutStep();
    });
    document.getElementById('btn-restcfg-minus').addEventListener('click', () => {
      curLog.restSec = Math.max(30, curLog.restSec - 15);
      saveExPref(curLog.exerciseId, { restSec: curLog.restSec });
      renderWorkoutStep();
    });
    document.getElementById('btn-restcfg-plus').addEventListener('click', () => {
      curLog.restSec = Math.min(300, curLog.restSec + 15);
      saveExPref(curLog.exerciseId, { restSec: curLog.restSec });
      renderWorkoutStep();
    });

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
        renderWorkoutStep();
      });
    });

    if (!allSetsDoneInExo) {
      document.getElementById('btn-set-w-minus').addEventListener('click', () => {
        curSet.weight = Math.max(0, +(curSet.weight - variant.stepKg).toFixed(1));
        if (activeSetIdx === 0) { curLog.startWeight = curSet.weight; recalculateRemainingSets(curLog); renderWorkoutStep(); }
        else document.getElementById('active-w-val').textContent = curSet.weight;
      });
      document.getElementById('btn-set-w-plus').addEventListener('click', () => {
        curSet.weight = +(curSet.weight + variant.stepKg).toFixed(1);
        if (activeSetIdx === 0) { curLog.startWeight = curSet.weight; recalculateRemainingSets(curLog); renderWorkoutStep(); }
        else document.getElementById('active-w-val').textContent = curSet.weight;
      });
      document.getElementById('btn-set-r-minus').addEventListener('click', () => {
        curSet.reps = Math.max(1, curSet.reps - 1);
        document.getElementById('active-r-val').textContent = curSet.reps;
      });
      document.getElementById('btn-set-r-plus').addEventListener('click', () => {
        curSet.reps = Math.min(30, curSet.reps + 1);
        document.getElementById('active-r-val').textContent = curSet.reps;
      });
      document.querySelectorAll('.rpe-btn').forEach(btn => {
        btn.addEventListener('click', () => { curSet.rpe = btn.dataset.rpe; renderWorkoutStep(); });
      });
    }

    document.querySelectorAll('.jump-exo-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeWorkout.exoIndex = Number(btn.dataset.jump);
        activeWorkout.coachNotice = null;
        renderWorkoutStep();
      });
    });

    document.getElementById('btn-quit-workout').addEventListener('click', () => {
      stopRestTimer();
      if (workoutElapsedInterval) clearInterval(workoutElapsedInterval);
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
      if (nextUndone !== -1) { activeWorkout.exoIndex = nextUndone; activeWorkout.coachNotice = null; renderWorkoutStep(); }
      else openCardioFinisherGate();
      return;
    }

    curSet.done = true;

    let coachRestMsg = null;
    const hasNextSetSameExo = activeSetIdx < curLog.sets.length - 1;
    if (hasNextSetSameExo) {
      const nextSet = curLog.sets[activeSetIdx + 1];
      if (curSet.rpe === 'easy' || curSet.reps >= curSet.targetReps + 2) {
        for (let i = activeSetIdx + 1; i < curLog.sets.length; i++) {
          curLog.sets[i].weight = +(curLog.sets[i].weight + variant.stepKg).toFixed(1);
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

    // ALL STRENGTH SETS COMPLETED -> ASK "ENCORE UN PEU DE FORCE ?" CARDIO FINISHER!
    if (!hasNextSetSameExo && nextUndoneExoIdx === -1 && anyUndoneExoIdx === -1) {
      soundSetDone();
      openCardioFinisherGate();
      return;
    }

    soundSetDone();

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
      coachMsg: coachRestMsg,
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
     9. REST TIMER OVERLAY ENGINE
     ============================================================ */
  const restOverlayEl = document.getElementById('rest-overlay');
  const restRingEl = document.getElementById('rest-ring');
  const restCountdownEl = document.getElementById('rest-countdown');
  const restSubtextEl = document.getElementById('rest-subtext');
  const restStatusPillEl = document.getElementById('rest-status-pill');
  const restSetBadgeEl = document.getElementById('rest-set-badge');
  const restCoachNoteEl = document.getElementById('rest-coach-note');
  const restDeltaBadgeEl = document.getElementById('rest-delta-badge');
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

  function startRestTimer({ seconds, badge, coachMsg, nextTitle, nextWeight, nextReps, nextMachine, deltaKg, plates, barWeight, onContinue }) {
    stopRestTimer();
    restTimer = { active: true, paused: false, finished: false, totalSec: seconds, remainingSec: seconds, intervalId: null, nextWeight, nextReps, onContinue };
    restSetBadgeEl.textContent = badge;
    restNextTitleEl.textContent = nextTitle;
    restNextTargetEl.textContent = `${nextWeight} kg × ${nextReps} reps`;
    restNextMachineEl.textContent = nextMachine;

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
     10. CARDIO FINISHER GATE ("ENCORE UN PEU DE FORCE ?") & LIVE CARDIO
     ============================================================ */
  let finisherSelection = {
    cardioId: 'treadmill_incline',
    durationMin: 15,
    incline: 15,
    speedKmh: 4.0
  };

  function openCardioFinisherGate() {
    stopRestTimer();
    clearPlayers();
    if (workoutElapsedInterval) clearInterval(workoutElapsedInterval);
    currentView = 'finisher_gate';
    setNavState('today', false);
    headerTitleEl.textContent = 'Bonus Brûle-Graisse';
    headerSubtitleEl.textContent = 'Musculation terminée !';

    speakFr("Séance de musculation terminée ! Encore un peu de force pour 15 minutes de tapis incliné ?");
    renderFinisherGate();
  }

  function renderFinisherGate() {
    clearPlayers();
    const cf = CARDIO_FINISHERS[finisherSelection.cardioId];
    const kcalPerMin = calcCardioKcalPerMin(cf.id, finisherSelection.incline, finisherSelection.speedKmh);
    const estBonusKcal = Math.round(kcalPerMin * finisherSelection.durationMin);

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
              C’est le meilleur moment pour puiser dans les graisses : tes réserves de glycogène sont déjà entamées.
            </p>
          </div>

          <!-- Machine Switcher (Tapis 15% / Elliptique / Rameur) -->
          <div class="chip-row no-scrollbar">
            ${Object.values(CARDIO_FINISHERS).map(c => `
              <button type="button" data-cid="${c.id}" class="finisher-pick chip ${c.id === cf.id ? 'active' : ''}">
                ${c.shortName}
              </button>
            `).join('')}
          </div>

          <!-- Live 3D Cardio Demo -->
          <div id="finisher-demo-slot"></div>

          <!-- Settings (Incline 15%, Speed 4.0 km/h, 15 min) -->
          ${cf.id === 'treadmill_incline' ? `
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
          ` : `
            <div class="subpanel row-between">
              <span class="text-xs muted" style="font-weight:700;">Durée cardio</span>
              <div class="stepper">
                <button id="fin-dur-m" type="button" class="stepper-btn">−</button>
                <span class="stepper-val tabular">${finisherSelection.durationMin} min</span>
                <button id="fin-dur-p" type="button" class="stepper-btn">+</button>
              </div>
            </div>
          `}

          <div class="subpanel stack-sm">
            ${cf.tips.map(t => `<div class="text-xs muted" style="display:flex; gap:6px;"><span class="text-primary">•</span><span>${t}</span></div>`).join('')}
          </div>

          <!-- YES / NO ACTION BUTTONS -->
          <div class="stack-sm">
            <button id="btn-finisher-yes" type="button" class="btn btn-primary">
              <span>🔥</span>
              <span>OUI, let’s go ! (${finisherSelection.durationMin} min · +${estBonusKcal} kcal)</span>
            </button>
            <button id="btn-finisher-no" type="button" class="btn btn-secondary">
              Non, j’ai tout donné (Terminer la séance)
            </button>
          </div>
        </section>
      </div>
    `;

    mountStudioDemo(document.getElementById('finisher-demo-slot'), {
      img: cf.img,
      machine: cf.id === 'treadmill_incline' ? `Tapis incliné ${finisherSelection.incline} % · ${finisherSelection.speedKmh.toFixed(1)} km/h` : cf.machine,
      primaryMuscles: cf.primaryMuscles,
      secondaryMuscles: cf.secondaryMuscles,
      phases: cf.phases,
      tempo: null,
      alt: cf.name
    });

    document.querySelectorAll('.finisher-pick').forEach(btn => {
      btn.addEventListener('click', () => { finisherSelection.cardioId = btn.dataset.cid; renderFinisherGate(); });
    });

    const incM = document.getElementById('fin-inc-m');
    if (incM) {
      incM.addEventListener('click', () => { finisherSelection.incline = Math.max(0, finisherSelection.incline - 1); renderFinisherGate(); });
      document.getElementById('fin-inc-p').addEventListener('click', () => { finisherSelection.incline = Math.min(20, finisherSelection.incline + 1); renderFinisherGate(); });
      document.getElementById('fin-spd-m').addEventListener('click', () => { finisherSelection.speedKmh = Math.max(2.0, +(finisherSelection.speedKmh - 0.5).toFixed(1)); renderFinisherGate(); });
      document.getElementById('fin-spd-p').addEventListener('click', () => { finisherSelection.speedKmh = Math.min(8.0, +(finisherSelection.speedKmh + 0.5).toFixed(1)); renderFinisherGate(); });
    }
    document.getElementById('fin-dur-m').addEventListener('click', () => { finisherSelection.durationMin = Math.max(5, finisherSelection.durationMin - 5); renderFinisherGate(); });
    document.getElementById('fin-dur-p').addEventListener('click', () => { finisherSelection.durationMin = Math.min(45, finisherSelection.durationMin + 5); renderFinisherGate(); });

    document.getElementById('btn-finisher-yes').addEventListener('click', () => startCardioSession(false));
    document.getElementById('btn-finisher-no').addEventListener('click', () => finishAllAndShowSummary(null));
  }

  function startStandaloneCardio(cardioId) {
    finisherSelection.cardioId = cardioId;
    activeWorkout = null;
    ensureAudio();
    requestWakeLock();
    startCardioSession(true);
  }

  function startCardioSession(standalone = false) {
    clearPlayers();
    if (activeCardio?.intervalId) clearInterval(activeCardio.intervalId);

    const cf = CARDIO_FINISHERS[finisherSelection.cardioId];
    const totalSec = finisherSelection.durationMin * 60;
    const kcalPerMin = calcCardioKcalPerMin(cf.id, finisherSelection.incline, finisherSelection.speedKmh);

    activeCardio = {
      standalone,
      cardio: cf,
      incline: finisherSelection.incline,
      speedKmh: finisherSelection.speedKmh,
      totalSec,
      remainingSec: totalSec,
      elapsedSec: 0,
      kcalPerMin,
      paused: false,
      halfAnnounced: false,
      lastMinAnnounced: false,
      intervalId: null
    };

    currentView = 'cardio_active';
    setNavState('today', false);
    headerTitleEl.textContent = cf.name;
    headerSubtitleEl.textContent = cf.id === 'treadmill_incline'
      ? `Inclinaison ${activeCardio.incline}% · ${activeCardio.speedKmh.toFixed(1)} km/h`
      : 'Cardio brûle-graisse guidé';

    speakFr(cf.id === 'treadmill_incline'
      ? `C'est parti pour ${finisherSelection.durationMin} minutes de tapis incliné à ${activeCardio.incline} pour cent, vitesse ${activeCardio.speedKmh} kilomètres heure !`
      : `C'est parti pour ${finisherSelection.durationMin} minutes de ${cf.name} !`
    );

    renderCardioActiveView();

    activeCardio.intervalId = setInterval(() => {
      if (!activeCardio || activeCardio.paused) return;
      activeCardio.elapsedSec += 1;
      activeCardio.remainingSec = Math.max(0, activeCardio.remainingSec - 1);

      // Voice coaching milestones
      if (!activeCardio.halfAnnounced && activeCardio.elapsedSec >= Math.floor(activeCardio.totalSec / 2)) {
        activeCardio.halfAnnounced = true;
        speakFr("Mi-parcours ! Tu tiens super bien, ne lâche rien !");
      }
      if (!activeCardio.lastMinAnnounced && activeCardio.remainingSec === 60) {
        activeCardio.lastMinAnnounced = true;
        speakFr("Dernière minute ! Donne tout jusqu'au bout !");
      }
      if (activeCardio.remainingSec > 0 && activeCardio.remainingSec <= 3) soundCountdownTick();

      updateCardioLiveDom();

      if (activeCardio.remainingSec <= 0) {
        completeCardioSession();
      }
    }, 1000);
  }

  function renderCardioActiveView() {
    const c = activeCardio;
    const cf = c.cardio;
    const liveKcal = Math.round((c.elapsedSec / 60) * c.kcalPerMin);
    const estTotalKcal = Math.round((c.totalSec / 60) * c.kcalPerMin);

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        <div class="row-between">
          <span class="badge badge-primary">Cardio en cours 🔥</span>
          <span class="text-xs muted tabular" style="font-weight:700;">Objectif ~${estTotalKcal} kcal</span>
        </div>

        <!-- Circular Cardio Timer -->
        <section class="card stack-md" style="text-align:center;">
          <div class="ring-wrap">
            <svg class="ring-svg" viewBox="0 0 200 200">
              <circle cx="100" cy="100" r="88" fill="none" stroke="var(--border)" stroke-width="11"></circle>
              <circle id="cardio-ring" cx="100" cy="100" r="88" fill="none" stroke="var(--primary)" stroke-width="11" stroke-linecap="round" stroke-dasharray="552.92" stroke-dashoffset="0" class="ring-progress"></circle>
            </svg>
            <div class="ring-center">
              <div id="cardio-clock" class="ring-time tabular">${formatClock(c.remainingSec)}</div>
              <div id="cardio-live-kcal" class="text-primary tabular" style="font-size:15px; font-weight:900; margin-top:6px;">${liveKcal} kcal brûlées</div>
            </div>
          </div>

          ${cf.id === 'treadmill_incline' ? `
            <div class="grid-3">
              <div class="subpanel" style="padding:8px;">
                <div class="text-xs muted">Inclinaison</div>
                <div class="tabular" style="font-size:16px; font-weight:900;">${c.incline} %</div>
              </div>
              <div class="subpanel" style="padding:8px;">
                <div class="text-xs muted">Vitesse</div>
                <div class="tabular" style="font-size:16px; font-weight:900;">${c.speedKmh.toFixed(1)} km/h</div>
              </div>
              <div class="subpanel" style="padding:8px;">
                <div class="text-xs muted">Rythme</div>
                <div class="tabular text-primary" style="font-size:15px; font-weight:900;">${c.kcalPerMin.toFixed(1)} /min</div>
              </div>
            </div>
          ` : ''}

          <div class="grid-2">
            <button id="btn-cardio-pause" type="button" class="btn btn-secondary">Pause</button>
            <button id="btn-cardio-finish" type="button" class="btn btn-success">Terminer & Valider ✓</button>
          </div>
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

    document.getElementById('btn-cardio-pause').addEventListener('click', (e) => {
      activeCardio.paused = !activeCardio.paused;
      e.currentTarget.textContent = activeCardio.paused ? 'Reprendre' : 'Pause';
    });

    document.getElementById('btn-cardio-finish').addEventListener('click', completeCardioSession);
    updateCardioLiveDom();
  }

  function updateCardioLiveDom() {
    if (!activeCardio) return;
    const c = activeCardio;
    const clockEl = document.getElementById('cardio-clock');
    const kcalEl = document.getElementById('cardio-live-kcal');
    const ringEl = document.getElementById('cardio-ring');
    if (clockEl) clockEl.textContent = formatClock(c.remainingSec);
    if (kcalEl) {
      const burned = Math.round((c.elapsedSec / 60) * c.kcalPerMin);
      kcalEl.textContent = `${burned} kcal brûlées`;
    }
    if (ringEl) {
      const ratio = c.totalSec > 0 ? c.remainingSec / c.totalSec : 0;
      ringEl.style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, ratio)))).toFixed(2);
    }
  }

  function completeCardioSession() {
    if (!activeCardio) return;
    clearInterval(activeCardio.intervalId);
    const c = activeCardio;
    // Count at least 1 minute if completed manually early, or exact elapsed
    const minsDone = Math.max(1, c.elapsedSec / 60);
    const cardioKcal = Math.round(minsDone * c.kcalPerMin);
    const label = c.cardio.id === 'treadmill_incline'
      ? `Tapis ${c.incline}% · ${c.speedKmh.toFixed(1)} km/h (${Math.round(minsDone)} min)`
      : `${c.cardio.name} (${Math.round(minsDone)} min)`;
    const cardioResult = {
      label,
      durationSec: Math.max(60, c.elapsedSec),
      kcal: cardioKcal,
      standalone: c.standalone
    };
    activeCardio = null;
    finishAllAndShowSummary(cardioResult);
  }

  /* ============================================================
     11. VIEW 4: CELEBRATION SUMMARY ("BRAVO ! 🔥" + TOTAL CALORIES)
     ============================================================ */
  function finishAllAndShowSummary(cardioResult) {
    stopRestTimer();
    clearPlayers();
    releaseWakeLock();
    if (workoutElapsedInterval) clearInterval(workoutElapsedInterval);

    const session = activeWorkout;
    let strengthDurationSec = 0;
    let setsDone = 0;
    let volumeKg = 0;
    let strengthKcal = 0;
    const prs = [];
    const nextForecasts = [];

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

        if (sessionBest1RM > pref.best1RM && sessionBest1RM > 0) {
          prs.push({ name: `${ex.name} (${variant.label})`, value: sessionBest1RM, prev: pref.best1RM });
        }

        const shouldBump = allHit || anyEasy;
        const nextStart = shouldBump ? +(l.startWeight + variant.stepKg).toFixed(1) : l.startWeight;
        saveExPref(l.exerciseId, { variantId: l.variantId, mode: l.mode, restSec: l.restSec });
        saveVariantData(l.exerciseId, l.variantId, {
          startWeight: l.startWeight,
          best1RM: Math.max(pref.best1RM, sessionBest1RM),
          nextSuggestedStart: nextStart
        });

        nextForecasts.push({ name: `${ex.name} · ${variant.label}`, todayStart: l.startWeight, nextStart, bumped: shouldBump });
      });

      strengthKcal = calcStrengthKcal(strengthDurationSec, session.plan.metStrength, setsDone);
      appState.completedThisWeek[session.plan.id] = Date.now();
    }

    const cardioKcal = cardioResult ? cardioResult.kcal : 0;
    const totalKcal = strengthKcal + cardioKcal;
    const totalDurationSec = strengthDurationSec + (cardioResult ? cardioResult.durationSec : 0);

    appState.history.unshift({
      id: 'h_' + Date.now(),
      title: session ? session.plan.title : 'Cardio Brûle-Graisse',
      dayName: session ? session.plan.dayName : new Date().toLocaleDateString('fr-FR', { weekday: 'long' }),
      date: new Date().toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }),
      durationSec: totalDurationSec,
      setsDone,
      volumeKg,
      strengthKcal,
      cardioKcal,
      totalKcal,
      cardioLabel: cardioResult ? cardioResult.label : null,
      prsCount: prs.length
    });
    if (appState.history.length > 50) appState.history.pop();
    saveState();

    soundCelebration(Boolean(cardioResult));
    activeWorkout = null;
    currentView = 'summary';
    headerTitleEl.textContent = cardioResult ? 'BRAVO ! Séance + Cardio' : 'Séance validée !';
    headerSubtitleEl.textContent = `${totalKcal} kcal consommées`;
    setNavState('today', true);

    const userName = appState.profile.name ? ` ${appState.profile.name}` : '';
    const confettiColors = ['#e53935', '#22c55e', '#f59e0b', '#38bdf8', '#ffffff'];
    const confettiHtml = Array.from({ length: 18 }).map((_, i) => {
      const left = 5 + (i * 5.2) % 90;
      const delay = ((i % 6) * 0.14).toFixed(2);
      const color = confettiColors[i % confettiColors.length];
      return `<span class="confetti-piece" style="left:${left}%; animation-delay:${delay}s; background:${color};"></span>`;
    }).join('');

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        <section class="card confetti-stage stack-md" style="text-align:center; border-color:${cardioResult ? 'rgba(34,197,94,0.55)' : 'var(--border-strong)'};">
          ${confettiHtml}
          <div style="width:62px; height:62px; margin:0 auto; border-radius:18px; display:flex; align-items:center; justify-content:center; font-size:28px;" class="badge-success">
            ${cardioResult ? '🏆' : '✓'}
          </div>
          <div>
            <h2 class="h2">${cardioResult ? `ÉNORME BRAVO${userName.toUpperCase()} ! 🔥` : `Bravo${userName}, séance validée !`}</h2>
            <p class="text-xs muted" style="margin:6px 0 0;">
              ${cardioResult && session
                ? 'Tu as tout donné sur la muscu ET le finisher cardio. C’est exactement comme ça qu’on transforme son physique !'
                : cardioResult
                ? 'Session cardio brûle-graisse validée avec brio !'
                : 'Séance cochée dans ton planning et prochaines charges recalculées automatiquement.'}
            </p>
          </div>

          <!-- Highlighted Calories Burned Banner -->
          <div class="subpanel" style="border-color:rgba(229,57,53,0.4); background:rgba(229,57,53,0.08);">
            <div class="eyebrow text-primary">Calories consommées (${appState.profile.weightKg} kg)</div>
            <div class="tabular" style="font-size:34px; font-weight:900; margin-top:4px; line-height:1.1;">
              ${totalKcal} <span style="font-size:16px; color:var(--muted);">kcal</span>
            </div>
            ${strengthKcal > 0 && cardioKcal > 0 ? `
              <div class="text-xs muted" style="margin-top:6px;">
                Muscu : <strong style="color:var(--fg);">${strengthKcal} kcal</strong> · Cardio : <strong class="text-success">+${cardioKcal} kcal</strong>
              </div>
            ` : ''}
            ${cardioResult ? `<div class="text-xs text-success" style="margin-top:4px; font-weight:700;">${cardioResult.label}</div>` : ''}
          </div>

          <div class="grid-3">
            <div class="subpanel" style="padding:10px 6px;">
              <div class="text-xs muted">Durée</div>
              <div class="tabular" style="font-weight:900; font-size:15px;">${formatClock(totalDurationSec)}</div>
            </div>
            <div class="subpanel" style="padding:10px 6px;">
              <div class="text-xs muted">Séries</div>
              <div class="tabular" style="font-weight:900; font-size:15px;">${setsDone}</div>
            </div>
            <div class="subpanel" style="padding:10px 6px;">
              <div class="text-xs muted">Volume</div>
              <div class="tabular" style="font-weight:900; font-size:15px;">${volumeKg.toLocaleString('fr-FR')} kg</div>
            </div>
          </div>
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
                <div class="min-w-0">
                  <div class="truncate" style="font-weight:700;">${f.name}</div>
                  <div class="muted">Aujourd’hui : ${f.todayStart} kg</div>
                </div>
                <div class="tabular" style="font-weight:900; flex-shrink:0; color:${f.bumped ? 'var(--success)' : 'var(--fg)'};">
                  ${f.nextStart} kg ${f.bumped ? '↑' : '='}
                </div>
              </div>
            `).join('')}
          </section>
        ` : ''}

        <button id="btn-summary-home" type="button" class="btn btn-primary">Retour à Aujourd’hui</button>
      </div>
    `;

    document.getElementById('btn-summary-home').addEventListener('click', renderTodayView);
  }

  /* ============================================================
     12. VIEW 5: 3D STUDIO CATALOG (ALL 16 EXOS + 3 CARDIO)
     ============================================================ */
  let catalogFilter = 'Tous';

  function renderCatalogView() {
    clearPlayers();
    currentView = 'catalog';
    currentTab = 'catalog';
    headerTitleEl.textContent = 'Démos 3D & Variantes';
    headerSubtitleEl.textContent = '43 visuels 3D anatomiques dédiés';
    setNavState('catalog', true);

    const allExos = Object.values(EXERCISES);
    const filtered = catalogFilter === 'Tous' ? allExos
      : catalogFilter === 'Cardio' ? []
      : allExos.filter(e => e.category.startsWith(catalogFilter));

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        <div class="chip-row no-scrollbar">
          ${['Tous', 'Haut', 'Bas', 'Cardio'].map(f => `
            <button type="button" data-filter="${f}" class="cat-filter-btn chip ${catalogFilter === f ? 'active' : ''}">
              ${f === 'Tous' ? 'Tout (16+3)' : f === 'Haut' ? 'Haut du corps' : f === 'Bas' ? 'Bas du corps' : 'Cardio (3)'}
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

        ${(catalogFilter === 'Tous' || catalogFilter === 'Cardio') ? `
          <div class="stack-sm">
            <span class="eyebrow" style="padding:0 2px;">Cardio Brûle-Graisse</span>
            ${Object.values(CARDIO_FINISHERS).map(c => `
              <button type="button" data-cardio-demo="${c.id}" class="cat-cardio-btn card card-compact" style="text-align:left; display:flex; align-items:center; gap:12px;">
                <img src="${c.img}" alt="${c.name}" class="exo-thumb" style="width:82px; height:54px;" loading="lazy" />
                <div class="min-w-0" style="flex:1;">
                  <div class="text-sm truncate" style="font-weight:800;">${c.name}</div>
                  <div class="text-xs muted truncate">${c.machine}</div>
                  <div class="text-xs text-primary" style="font-weight:700; margin-top:4px;">
                    ~${Math.round(calcCardioKcalPerMin(c.id, 15, 4.0) * 15)} kcal / 15 min
                  </div>
                </div>
              </button>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;

    document.querySelectorAll('.cat-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => { catalogFilter = btn.dataset.filter; renderCatalogView(); });
    });
    document.querySelectorAll('.cat-exo-btn').forEach(btn => {
      btn.addEventListener('click', () => openDemoModal(btn.dataset.exId, btn.dataset.varId));
    });
    document.querySelectorAll('.cat-cardio-btn').forEach(btn => {
      btn.addEventListener('click', () => openCardioDemoModal(btn.dataset.cardioDemo));
    });
  }

  /* ============================================================
     13. VIEW 6: PERFORMANCE, 1RM, CALORIES & SIMULATOR
     ============================================================ */
  let simExId = 'bench_press';

  function renderStatsView() {
    clearPlayers();
    currentView = 'stats';
    currentTab = 'stats';
    headerTitleEl.textContent = 'Performances & 1RM';
    headerSubtitleEl.textContent = 'Calories, historique & simulateur pyramidal';
    setNavState('stats', true);

    const doneThisWeek = Object.keys(appState.completedThisWeek).length;
    const totalKcalAll = appState.history.reduce((s, h) => s + (h.totalKcal || 0), 0);
    const simEx = EXERCISES[simExId];
    const simPref = getExPref(simExId);
    const simVar = simPref.variant;
    const simSets = buildSmartSets(simExId, simPref.variantId, simPref.startWeight, 4, '6–8', simPref.mode);

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        <section class="grid-3">
          <div class="card card-compact">
            <div class="text-xs muted">Semaine</div>
            <div class="tabular" style="font-size:20px; font-weight:900; margin-top:3px;">${doneThisWeek}/4</div>
          </div>
          <div class="card card-compact">
            <div class="text-xs muted">Séances</div>
            <div class="tabular" style="font-size:20px; font-weight:900; margin-top:3px;">${appState.history.length}</div>
          </div>
          <div class="card card-compact">
            <div class="text-xs muted">Brûlées</div>
            <div class="tabular text-primary" style="font-size:18px; font-weight:900; margin-top:3px;">${totalKcalAll} kcal</div>
          </div>
        </section>

        <!-- Interactive Pyramid Simulator -->
        <section class="card stack-sm">
          <div>
            <h2 class="h3">Simulateur pyramidal & disques</h2>
            <p class="text-xs muted" style="margin:3px 0 0;">Entre ton poids de départ pour prévisualiser ta montée automatique.</p>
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
            <div class="subpanel" style="text-align:center; padding:18px;">
              <div class="text-sm" style="font-weight:700;">Aucune séance enregistrée</div>
              <div class="text-xs muted" style="margin-top:4px;">Tes séances, records et calories brûlées apparaîtront ici.</div>
            </div>
          ` : `
            <div class="stack-sm">
              ${appState.history.map(h => `
                <div class="subpanel row-between">
                  <div class="min-w-0">
                    <div class="text-sm truncate" style="font-weight:800;">${h.title}</div>
                    <div class="text-xs muted">${h.date} · ${formatClock(h.durationSec)}${h.setsDone ? ` · ${h.setsDone} séries` : ''}</div>
                    ${h.cardioLabel ? `<div class="text-xs text-success" style="font-weight:700; margin-top:2px;">+ ${h.cardioLabel}</div>` : ''}
                  </div>
                  <div style="text-align:right; flex-shrink:0;">
                    <div class="text-sm text-primary tabular" style="font-weight:900;">${h.totalKcal || 0} kcal</div>
                    ${h.volumeKg ? `<div class="text-xs muted tabular">${h.volumeKg.toLocaleString('fr-FR')} kg</div>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </section>
      </div>
    `;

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
    const resetBtn = document.getElementById('btn-reset-week');
    if (resetBtn) resetBtn.addEventListener('click', () => { appState.completedThisWeek = {}; saveState(); renderStatsView(); });
  }

  /* ============================================================
     14. VIEW 7: MORPHO PROFILE & WEIGHT LOSS TRACKER
     ============================================================ */
  function renderProfileView() {
    clearPlayers();
    currentView = 'profile';
    currentTab = 'profile';
    headerTitleEl.textContent = 'Mon Profil & Calories';
    headerSubtitleEl.textContent = 'Calcul métabolique personnalisé';
    setNavState('profile', true);

    const p = appState.profile;
    const m = calcProfileMetrics();
    const diffKg = +(p.weightKg - p.targetWeightKg).toFixed(1);
    const estTreadmill15 = Math.round(calcCardioKcalPerMin('treadmill_incline', 15, 4.0) * 15);

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        <!-- Live Metabolic Summary -->
        <section class="card stack-sm">
          <div class="row-between">
            <span class="eyebrow">Tes repères perte de poids</span>
            <span class="badge badge-primary tabular">IMC ${m.bmi}</span>
          </div>
          <div class="grid-3">
            <div class="subpanel" style="padding:9px 8px;">
              <div class="text-xs muted">Cible / jour</div>
              <div class="tabular text-primary" style="font-size:15px; font-weight:900; margin-top:2px;">${m.cutTarget} kcal</div>
            </div>
            <div class="subpanel" style="padding:9px 8px;">
              <div class="text-xs muted">Protéines</div>
              <div class="tabular" style="font-size:15px; font-weight:900; margin-top:2px;">${m.proteinG} g/j</div>
            </div>
            <div class="subpanel" style="padding:9px 8px;">
              <div class="text-xs muted">Tapis 15%</div>
              <div class="tabular text-success" style="font-size:15px; font-weight:900; margin-top:2px;">${estTreadmill15} kcal</div>
            </div>
          </div>
          <div class="text-xs muted">
            Métabolisme de base : <strong style="color:var(--fg);">${m.bmr} kcal</strong> · Maintien actif (4j/sem) : <strong style="color:var(--fg);">${m.tdee} kcal</strong>
            ${diffKg > 0 ? ` · Objectif : <strong class="text-success">−${diffKg} kg</strong>` : ''}
          </div>
        </section>

        <!-- Profile Form -->
        <section class="card stack-md">
          <h2 class="h3">Tes mensurations</h2>

          <div class="grid-2">
            <div>
              <label class="text-xs muted" for="prof-name" style="display:block; margin-bottom:5px;">Prénom</label>
              <input id="prof-name" type="text" class="form-input" value="${p.name || ''}" placeholder="Optionnel" />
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

          <button id="btn-save-profile" type="button" class="btn btn-primary">
            Enregistrer mon profil et recalculer les calories
          </button>
          <div id="profile-saved-msg" class="coach-banner badge-success hidden" style="text-align:center;">
            Profil enregistré ✓ — tes calories sont à jour !
          </div>
        </section>

        <!-- Weight Log -->
        <section class="card stack-sm">
          <div class="row-between">
            <h2 class="h3">Suivi du poids</h2>
            <button id="btn-log-weight" type="button" class="badge badge-primary">+ Noter ${p.weightKg} kg</button>
          </div>
          ${(!p.weighIns || p.weighIns.length === 0) ? `
            <div class="subpanel text-xs muted" style="text-align:center;">
              Enregistre ta pesée 1 fois par semaine pour suivre ta perte de poids.
            </div>
          ` : `
            <div class="stack-sm" style="gap:6px;">
              ${p.weighIns.slice(0, 8).map(w => `
                <div class="set-row">
                  <span>${w.date}</span>
                  <strong class="tabular" style="color:var(--fg);">${w.kg} kg</strong>
                </div>
              `).join('')}
            </div>
          `}
        </section>

        <!-- Install on Phone Help Card -->
        <section class="card card-compact stack-sm">
          <h2 class="h3">Installer sur ton écran d’accueil 📱</h2>
          <div class="text-xs muted">
            <strong>iPhone (Safari) :</strong> touche <strong>Partager</strong> en bas → <strong>Sur l’écran d’accueil</strong>.<br/>
            <strong>Android (Chrome) :</strong> touche le menu <strong>⋮</strong> → <strong>Installer l’application</strong>.
          </div>
        </section>
      </div>
    `;

    document.getElementById('btn-save-profile').addEventListener('click', () => {
      appState.profile.name = document.getElementById('prof-name').value.trim();
      appState.profile.sex = document.getElementById('prof-sex').value;
      appState.profile.weightKg = Math.max(35, Number(document.getElementById('prof-weight').value) || 80);
      appState.profile.targetWeightKg = Math.max(35, Number(document.getElementById('prof-target').value) || 75);
      appState.profile.heightCm = Math.max(120, Number(document.getElementById('prof-height').value) || 175);
      appState.profile.age = Math.max(14, Number(document.getElementById('prof-age').value) || 30);
      appState.profile.configured = true;
      saveState();
      renderProfileView();
      const msg = document.getElementById('profile-saved-msg');
      if (msg) msg.classList.remove('hidden');
    });

    document.getElementById('btn-log-weight').addEventListener('click', () => {
      const w = Math.max(35, Number(document.getElementById('prof-weight').value) || appState.profile.weightKg);
      appState.profile.weightKg = w;
      appState.profile.configured = true;
      appState.profile.weighIns = appState.profile.weighIns || [];
      appState.profile.weighIns.unshift({
        date: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }),
        kg: w
      });
      saveState();
      renderProfileView();
    });
  }

  /* ============================================================
     15. MODALS (3D DEMO WITH VARIANT SWITCHING)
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

    modalExoNameEl.textContent = ex.name;
    modalExoMachineEl.textContent = activeVar.machine;
    modalExoBodyEl.innerHTML = `
      <div class="chip-row no-scrollbar">
        ${ex.variants.map(v => `
          <button type="button" data-mvar="${v.id}" class="modal-var-btn chip ${v.id === activeVar.id ? 'active' : ''}">
            ${v.label}
          </button>
        `).join('')}
      </div>
      <div id="modal-demo-slot"></div>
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

    modalExoBodyEl.querySelectorAll('.modal-var-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        saveExPref(exId, { variantId: btn.dataset.mvar });
        openDemoModal(exId, btn.dataset.mvar);
      });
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
      <button id="btn-modal-start-cardio" type="button" class="btn btn-primary">
        Lancer 15 min de ${c.shortName} maintenant
      </button>
    `;
    demoModalEl.classList.remove('hidden');

    mountStudioDemo(document.getElementById('modal-demo-slot'), {
      img: c.img,
      machine: c.machine,
      primaryMuscles: c.primaryMuscles,
      secondaryMuscles: c.secondaryMuscles,
      phases: c.phases,
      tempo: null,
      alt: c.name
    });

    document.getElementById('btn-modal-start-cardio').addEventListener('click', () => {
      closeDemoModal();
      startStandaloneCardio(c.id);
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
     16. SERVICE WORKER REGISTRATION & INITIALIZATION
     ============================================================ */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  updateAudioButtons();
  renderTodayView();
})();
