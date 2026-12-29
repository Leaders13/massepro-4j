/* FORGE — Module Extras Pro (v26) :
   1. 🎲 Générateur de Séance Bonus Week-end (intelligent : évite les muscles courbaturés, 20/35/50 min, 100 % guidé 3D)
   2. 📸 Coffre Avant / Après 100 % privé sur le téléphone (IndexedDB compressé + comparateur glissant interactif)
   3. 🏆 Bilan de la Semaine (note S/A+/A/B/C, kcal, tonnes, jeûnes, poids + export Story Hebdo HD 1080×1920)
   4. ⌚ Pont Montre / Garmin : Fréquence Cardiaque Bluetooth en direct (Garmin Broadcast HR) + Saisie rapide 2 s (Pas, Sommeil, Body Battery) */
window.FORGE_EXTRAS = (() => {
  'use strict';

  function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  /* ============================================================
     1. 🎲 GÉNÉRATEUR SÉANCE BONUS WEEK-END (JOURS DE REPOS)
     ============================================================ */
  const BONUS_FOCUSES = [
    { id: 'smart', icon: '⚡', label: 'Auto malin' },
    { id: 'burn', icon: '🔥', label: 'Brûle-graisse' },
    { id: 'arms', icon: '💪', label: 'Bras & Épaules' },
    { id: 'upper', icon: '🫁', label: 'Pecs & Dos' },
    { id: 'lower', icon: '🍑', label: 'Jambes & Fessiers' }
  ];

  const BONUS_DURATIONS = [
    { min: 20, sets: 3, exCount: 3, restSec: 60, label: '20 min' },
    { min: 35, sets: 3, exCount: 4, restSec: 75, label: '35 min' },
    { min: 50, sets: 4, exCount: 5, restSec: 90, label: '50 min' }
  ];

  const BONUS_POOLS = {
    upper: ['bench_press', 'barbell_row', 'incline_db_press', 'lat_pulldown', 'dumbbell_fly', 'weighted_pullup'],
    arms: ['overhead_press', 'biceps_curl', 'triceps_pushdown', 'lat_pulldown', 'incline_db_press'],
    lower: ['squat', 'romanian_deadlift', 'leg_press', 'lunges', 'leg_curl', 'leg_extension', 'calf_raise'],
    burn: ['squat', 'barbell_row', 'incline_db_press', 'lunges', 'lat_pulldown', 'overhead_press', 'biceps_curl']
  };

  let bonusUi = {
    open: false,
    focus: 'smart',
    durationMin: 35,
    seed: 0,
    previewPlan: null
  };

  function generateBonusPlan(appState, EXERCISES) {
    const durCfg = BONUS_DURATIONS.find(d => d.min === bonusUi.durationMin) || BONUS_DURATIONS[1];
    const soreZones = (appState.recovery && Array.isArray(appState.recovery.soreZones)) ? appState.recovery.soreZones : [];
    const soreInt = (appState.recovery && appState.recovery.intensity) || 'moderate';
    const avoidLower = soreZones.some(z => ['quads', 'glutes_hams', 'calves'].includes(z)) && soreInt !== 'mild';
    const avoidUpper = soreZones.some(z => ['chest', 'back', 'shoulders'].includes(z)) && soreInt !== 'mild';

    let chosenFocus = bonusUi.focus;
    let coachNote = 'Séance bonus conçue sur mesure avec tes charges actuelles et tes démos 3D.';

    if (chosenFocus === 'smart') {
      if (avoidLower && !avoidUpper) {
        chosenFocus = 'arms';
        coachNote = '🧠 Jambes courbaturées détectées → focus Bras & Épaules pour bouger sans casser ta récup !';
      } else if (avoidUpper && !avoidLower) {
        chosenFocus = 'lower';
        coachNote = '🧠 Haut du corps courbaturé détecté → focus Jambes & Fessiers équilibré !';
      } else if (avoidLower && avoidUpper) {
        chosenFocus = 'arms';
        coachNote = '🧠 Courbatures générales → séance Congestion Bras & Épaules légère (zéro surcharge nerveuse).';
      } else {
        chosenFocus = 'burn';
        coachNote = '🔥 Corps frais ! Circuit Full Body brûle-graisse idéal pour un week-end actif.';
      }
    }

    const rawPool = (BONUS_POOLS[chosenFocus] || BONUS_POOLS.burn).filter(id => Boolean(EXERCISES && EXERCISES[id]));
    // Rotate pool deterministically using bonusUi.seed so "Regénérer" gives fresh combos
    const rotated = rawPool.map((_, i) => rawPool[(i + bonusUi.seed) % rawPool.length]);
    const picked = rotated.slice(0, durCfg.exCount);

    const focusMeta = {
      burn: { title: 'Bonus Week-end — Brûle-Graisse', focus: 'Full Body · Congestion & Calories', met: 6.0 },
      arms: { title: 'Bonus Week-end — Bras & Épaules', focus: 'Deltoïdes · Biceps · Triceps', met: 5.2 },
      upper: { title: 'Bonus Week-end — Pecs & Dos', focus: 'Pectoraux · Grand dorsal · Posture', met: 5.6 },
      lower: { title: 'Bonus Week-end — Jambes & Fessiers', focus: 'Quadriceps · Fessiers · Ischios', met: 6.1 }
    }[chosenFocus] || { title: 'Séance Bonus Week-end', focus: 'Musculation libre 3D', met: 5.6 };

    return {
      id: `bonus_wknd_${Date.now()}`,
      isBonus: true,
      dayIndex: new Date().getDay(),
      dayName: 'Bonus',
      shortDay: 'Bon',
      type: 'workout',
      title: focusMeta.title,
      focus: focusMeta.focus,
      tag: 'Bonus',
      durationMin: durCfg.min,
      restLabel: `${Math.round(durCfg.restSec / 60)} min`,
      metStrength: focusMeta.met,
      coachNote,
      exercises: picked.map(exId => ({
        exerciseId: exId,
        sets: durCfg.sets,
        reps: chosenFocus === 'burn' ? '12–15' : '10–12',
        restSec: durCfg.restSec
      }))
    };
  }

  function renderWeekendBonusCard(appState, EXERCISES, getExPref) {
    if (!bonusUi.previewPlan && bonusUi.open) {
      bonusUi.previewPlan = generateBonusPlan(appState, EXERCISES);
    }
    const plan = bonusUi.previewPlan;

    return `
      <section class="card stack-md" style="border-color:rgba(168,85,247,0.45); background:linear-gradient(180deg, rgba(168,85,247,0.1), var(--bg-elevated));">
        <div class="row-between">
          <div>
            <span class="eyebrow" style="color:#c084fc;">🎲 Envie d’aller à la salle ?</span>
            <h3 class="h3" style="margin-top:4px;">Séance Bonus Week-end</h3>
          </div>
          <button id="btn-toggle-bonus-gen" type="button" class="chip ${bonusUi.open ? 'active' : ''}" style="padding:5px 10px; font-size:11px;">
            ${bonusUi.open ? 'Fermer ✕' : 'Créer →'}
          </button>
        </div>

        ${!bonusUi.open ? `
          <div class="text-xs muted" style="line-height:1.45;">
            Tu t’ennuies un samedi ou dimanche ? Génère en 2 clics une vraie séance guidée 3D adaptée à tes courbatures — <strong>sans dérégler ton planning de la semaine</strong>.
          </div>
          <button id="btn-open-bonus-gen" type="button" class="btn btn-primary" style="background:linear-gradient(135deg, #9333ea 0%, #e53935 100%);">
            🎲 Je m’ennuie : prépare-moi une séance salle !
          </button>
        ` : `
          <div class="stack-sm">
            <div class="text-xs muted" style="font-weight:700;">1. Durée</div>
            <div class="grid-3" style="gap:6px;">
              ${BONUS_DURATIONS.map(d => `
                <button type="button" class="chip bonus-dur-btn ${bonusUi.durationMin === d.min ? 'active' : ''}" data-bmin="${d.min}" style="padding:7px 4px; font-size:11px; text-align:center;">
                  ⏱️ ${d.label}
                </button>
              `).join('')}
            </div>

            <div class="text-xs muted" style="font-weight:700; margin-top:4px;">2. Envie du jour</div>
            <div style="display:flex; flex-wrap:wrap; gap:5px;">
              ${BONUS_FOCUSES.map(f => `
                <button type="button" class="chip bonus-foc-btn ${bonusUi.focus === f.id ? 'active' : ''}" data-bfoc="${f.id}" style="padding:6px 9px; font-size:11px;">
                  ${f.icon} ${f.label}
                </button>
              `).join('')}
            </div>

            ${plan ? `
              <div class="coach-banner" style="background:rgba(168,85,247,0.14); border:1px solid rgba(168,85,247,0.35); color:#e9d5ff; font-size:11.5px; margin-top:4px;">
                ${escapeHtml(plan.coachNote)}
              </div>

              <div class="subpanel stack-sm" style="gap:6px; padding:9px 10px;">
                <div class="row-between">
                  <span class="text-xs" style="font-weight:800;">${escapeHtml(plan.title)}</span>
                  <button id="btn-bonus-shuffle" type="button" class="btn-ghost" style="width:auto; flex-shrink:0; padding:3px 8px; font-size:10.5px;">🔄 Autre choix</button>
                </div>
                ${plan.exercises.map((item, i) => {
                  const ex = EXERCISES[item.exerciseId];
                  const pref = getExPref ? getExPref(item.exerciseId, item.restSec) : null;
                  const img = pref && pref.variant ? pref.variant.img : (ex && ex.variants[0] ? ex.variants[0].img : '');
                  return `
                    <div style="display:flex; align-items:center; gap:9px;">
                      ${img ? `<img src="${img}" alt="${escapeHtml(ex ? ex.name : '')}" class="exo-thumb" style="width:52px; height:36px;" loading="lazy" />` : ''}
                      <div class="min-w-0" style="flex:1;">
                        <div class="text-xs truncate" style="font-weight:800;">${i + 1}. ${escapeHtml(ex ? ex.name : item.exerciseId)}</div>
                        <div class="text-xs muted">${item.sets} × ${item.reps} · repos ${item.restSec} s</div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>

              <button id="btn-launch-bonus-workout" type="button" class="btn btn-primary" style="background:linear-gradient(135deg, #9333ea 0%, #e53935 100%);">
                ▶ Lancer cette séance bonus guidée (${plan.durationMin} min)
              </button>
            ` : ''}
          </div>
        `}
      </section>
    `;
  }

  function bindWeekendBonusEvents(ctx) {
    const openBtn = document.getElementById('btn-open-bonus-gen');
    const toggleBtn = document.getElementById('btn-toggle-bonus-gen');
    const toggle = () => {
      bonusUi.open = !bonusUi.open;
      if (bonusUi.open) bonusUi.previewPlan = generateBonusPlan(ctx.appState, ctx.EXERCISES);
      ctx.rerenderToday();
    };
    if (openBtn) openBtn.addEventListener('click', toggle);
    if (toggleBtn) toggleBtn.addEventListener('click', toggle);

    document.querySelectorAll('.bonus-dur-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        bonusUi.durationMin = Number(btn.dataset.bmin) || 35;
        bonusUi.previewPlan = generateBonusPlan(ctx.appState, ctx.EXERCISES);
        ctx.rerenderToday();
      });
    });

    document.querySelectorAll('.bonus-foc-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        bonusUi.focus = btn.dataset.bfoc || 'smart';
        bonusUi.previewPlan = generateBonusPlan(ctx.appState, ctx.EXERCISES);
        ctx.rerenderToday();
      });
    });

    const shuffleBtn = document.getElementById('btn-bonus-shuffle');
    if (shuffleBtn) {
      shuffleBtn.addEventListener('click', () => {
        bonusUi.seed += 1;
        bonusUi.previewPlan = generateBonusPlan(ctx.appState, ctx.EXERCISES);
        ctx.rerenderToday();
      });
    }

    const launchBtn = document.getElementById('btn-launch-bonus-workout');
    if (launchBtn) {
      launchBtn.addEventListener('click', () => {
        const plan = bonusUi.previewPlan || generateBonusPlan(ctx.appState, ctx.EXERCISES);
        bonusUi.open = false;
        if (ctx.startCustomWorkout) ctx.startCustomWorkout(plan);
      });
    }
  }

  /* ============================================================
     2. 🏆 BILAN DE LA SEMAINE (+ STORY HEBDO HD)
     ============================================================ */
  function computeWeeklyRecap(appState, weekPlan) {
    const now = Date.now();
    const sevenDaysMs = 7 * 86400000;
    const recentHist = (appState.history || []).filter(h => (now - (h.timestamp || 0)) <= sevenDaysMs);
    const weekWorkouts = (weekPlan || []).filter(d => d.type === 'workout');
    const plannedCount = weekWorkouts.length || 4;
    const donePlanned = weekWorkouts.filter(w => appState.completedThisWeek && appState.completedThisWeek[w.id]).length;
    const sessionsCount = Math.max(donePlanned, recentHist.length);
    const totalKcal = recentHist.reduce((s, h) => s + (Number(h.totalKcal) || 0), 0);
    const totalVolumeKg = recentHist.reduce((s, h) => s + (Number(h.volumeKg) || 0), 0);
    const totalDurationMin = Math.round(recentHist.reduce((s, h) => s + (Number(h.durationSec) || 0), 0) / 60);
    const totalPrs = recentHist.reduce((s, h) => s + (Number(h.prsCount) || 0), 0);

    const fastHist = (appState.routine && appState.routine.fasting && Array.isArray(appState.routine.fasting.history))
      ? appState.routine.fasting.history.filter(f => (now - (f.endedAt || f.startedAt || 0)) <= sevenDaysMs)
      : [];
    const fastsDone = fastHist.length;

    // Weight delta over last ~7 days (if >= 2 weigh-ins)
    let weightDeltaKg = null;
    const weighIns = (appState.profile && Array.isArray(appState.profile.weighIns)) ? appState.profile.weighIns : [];
    if (weighIns.length >= 2) {
      const latest = Number(weighIns[0].kg);
      const older = Number(weighIns[Math.min(weighIns.length - 1, 2)].kg);
      if (!Number.isNaN(latest) && !Number.isNaN(older)) {
        weightDeltaKg = +(latest - older).toFixed(1);
      }
    }

    const ratio = plannedCount > 0 ? donePlanned / plannedCount : 0;
    let grade = 'B';
    let gradeLabel = 'En route !';
    if (ratio >= 1 && (totalKcal >= 1500 || fastsDone >= 1)) { grade = 'S'; gradeLabel = 'Semaine Légendaire 🏆'; }
    else if (ratio >= 1) { grade = 'A+'; gradeLabel = 'Objectif 100 % explosé 🔥'; }
    else if (ratio >= 0.75) { grade = 'A'; gradeLabel = 'Super régularité 💪'; }
    else if (ratio >= 0.5) { grade = 'B+'; gradeLabel = 'Bonne dynamique'; }
    else if (sessionsCount > 0) { grade = 'B'; gradeLabel = 'Tu gardes le rythme'; }
    else { grade = '—'; gradeLabel = 'Lance ta 1re séance !'; }

    return {
      donePlanned,
      plannedCount,
      sessionsCount,
      totalKcal,
      totalVolumeKg,
      totalDurationMin,
      totalPrs,
      fastsDone,
      weightDeltaKg,
      grade,
      gradeLabel
    };
  }

  function renderWeeklyRecapCard(appState, weekPlan) {
    const rec = computeWeeklyRecap(appState, weekPlan);
    const volTonnes = rec.totalVolumeKg >= 1000
      ? `${(rec.totalVolumeKg / 1000).toFixed(1).replace('.', ',')} t`
      : `${rec.totalVolumeKg} kg`;

    return `
      <section class="card stack-sm" style="border-color:rgba(229,57,53,0.45); background:linear-gradient(145deg, rgba(229,57,53,0.12), var(--bg-elevated) 60%);">
        <div class="row-between">
          <div>
            <div class="eyebrow text-primary">🏆 Bilan de la Semaine (7 derniers jours)</div>
            <div class="h3" style="margin-top:2px;">${escapeHtml(rec.gradeLabel)}</div>
          </div>
          <div style="width:44px; height:44px; border-radius:12px; display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:900; background:rgba(229,57,53,0.2); border:1px solid rgba(229,57,53,0.55); color:#ff6b6b;">
            ${rec.grade}
          </div>
        </div>

        <div class="grid-3" style="gap:6px;">
          <div class="subpanel" style="padding:8px 6px; text-align:center;">
            <div class="text-xs muted">Séances</div>
            <div class="tabular" style="font-weight:900; font-size:16px; margin-top:2px;">${rec.donePlanned}/${rec.plannedCount}</div>
          </div>
          <div class="subpanel" style="padding:8px 6px; text-align:center;">
            <div class="text-xs muted">Brûlées (7j)</div>
            <div class="tabular text-primary" style="font-weight:900; font-size:15px; margin-top:2px;">${rec.totalKcal.toLocaleString('fr-FR')}</div>
          </div>
          <div class="subpanel" style="padding:8px 6px; text-align:center;">
            <div class="text-xs muted">Soulevé</div>
            <div class="tabular text-success" style="font-weight:900; font-size:16px; margin-top:2px;">${volTonnes}</div>
          </div>
        </div>

        <div class="row-between text-xs muted" style="flex-wrap:wrap; gap:6px; padding:2px 2px 0;">
          <span>⏱️ ${rec.totalDurationMin} min cumulées</span>
          ${rec.fastsDone > 0 ? `<span>⏳ ${rec.fastsDone} jeûne${rec.fastsDone > 1 ? 's' : ''}</span>` : ''}
          ${rec.weightDeltaKg !== null ? `<span>⚖️ ${rec.weightDeltaKg > 0 ? '+' : ''}${String(rec.weightDeltaKg).replace('.', ',')} kg</span>` : ''}
          ${rec.totalPrs > 0 ? `<span style="color:#fde047;">🏆 ${rec.totalPrs} PR</span>` : ''}
        </div>

        <button id="btn-share-weekly-story" type="button" class="btn btn-primary" style="padding:10px; font-size:12.5px; background:linear-gradient(135deg, #e53935 0%, #c026d3 100%);">
          📸 Partager mon Bilan Hebdo (Story HD)
        </button>
      </section>
    `;
  }

  /* ============================================================
     3. 📸 COFFRE AVANT / APRÈS 100 % PRIVÉ (INDEXEDDB + SLIDER)
     ============================================================ */
  const PHOTO_DB_NAME = 'forge_progress_photos_db';
  const PHOTO_STORE = 'photos';

  function openPhotoDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('No IndexedDB'));
      const req = indexedDB.open(PHOTO_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(PHOTO_STORE)) {
          db.createObjectStore(PHOTO_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function listProgressPhotos() {
    try {
      const db = await openPhotoDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(PHOTO_STORE, 'readonly');
        const req = tx.objectStore(PHOTO_STORE).getAll();
        req.onsuccess = () => {
          const rows = (req.result || []).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
          resolve(rows);
        };
        req.onerror = () => reject(req.error);
      });
    } catch (e) {
      return [];
    }
  }

  async function saveProgressPhoto(record) {
    const db = await openPhotoDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE, 'readwrite');
      tx.objectStore(PHOTO_STORE).put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function deleteProgressPhoto(id) {
    const db = await openPhotoDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE, 'readwrite');
      tx.objectStore(PHOTO_STORE).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  function compressImageFileToDataUrl(file, maxSide = 760) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Read failed'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Decode failed'));
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxSide || h > maxSide) {
            if (w >= h) { h = Math.round((h * maxSide) / w); w = maxSide; }
            else { w = Math.round((w * maxSide) / h); h = maxSide; }
          }
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', 0.78));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  let baState = {
    beforeId: null,
    afterId: null,
    splitPct: 50
  };

  async function mountBeforeAfterVault(slotEl, appState) {
    if (!slotEl) return;
    const photos = await listProgressPhotos();
    if (photos.length >= 2) {
      if (!baState.beforeId || !photos.some(p => p.id === baState.beforeId)) baState.beforeId = photos[0].id;
      if (!baState.afterId || !photos.some(p => p.id === baState.afterId)) baState.afterId = photos[photos.length - 1].id;
    }

    const beforeObj = photos.find(p => p.id === baState.beforeId) || photos[0] || null;
    const afterObj = photos.find(p => p.id === baState.afterId) || photos[photos.length - 1] || null;
    const daysDiff = (beforeObj && afterObj)
      ? Math.max(0, Math.round((afterObj.createdAt - beforeObj.createdAt) / 86400000))
      : 0;
    const kgDiff = (beforeObj && afterObj && beforeObj.weightKg && afterObj.weightKg)
      ? +(afterObj.weightKg - beforeObj.weightKg).toFixed(1)
      : null;

    slotEl.innerHTML = `
      <section class="card card-compact stack-sm" style="border-color:rgba(56,189,248,0.38);">
        <div class="row-between">
          <div>
            <div class="eyebrow" style="color:#38bdf8;">📸 Coffre Avant / Après</div>
            <h2 class="h3">Transformation physique</h2>
          </div>
          <span class="badge" style="color:#7dd3fc;">🔒 100 % privé</span>
        </div>

        <p class="text-xs muted" style="margin:0; line-height:1.4;">
          Tes photos restent <strong>uniquement dans ton téléphone</strong> (jamais envoyées en ligne). Ajoute 1 photo par semaine ou par mois pour comparer en glissant le curseur !
        </p>

        <label for="input-ba-photo" class="btn btn-primary" style="padding:10px; font-size:12.5px; cursor:pointer; text-align:center;">
          📷 Ajouter une photo (${appState.profile.weightKg} kg${appState.profile.waistCm ? ` · ${appState.profile.waistCm} cm` : ''})
        </label>
        <input id="input-ba-photo" type="file" accept="image/*" class="hidden" />

        ${photos.length >= 2 && beforeObj && afterObj ? `
          <div class="grid-2" style="gap:6px;">
            <div>
              <div class="text-xs muted" style="margin-bottom:3px;">AVANT</div>
              <select id="sel-ba-before" class="form-select" style="padding:6px 8px; font-size:11.5px;">
                ${photos.map(ph => `<option value="${ph.id}" ${ph.id === beforeObj.id ? 'selected' : ''}>${escapeHtml(ph.dateLabel)} (${ph.weightKg} kg)</option>`).join('')}
              </select>
            </div>
            <div>
              <div class="text-xs muted" style="margin-bottom:3px;">APRÈS</div>
              <select id="sel-ba-after" class="form-select" style="padding:6px 8px; font-size:11.5px;">
                ${photos.map(ph => `<option value="${ph.id}" ${ph.id === afterObj.id ? 'selected' : ''}>${escapeHtml(ph.dateLabel)} (${ph.weightKg} kg)</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="ba-compare-stage" id="ba-compare-stage">
            <img src="${afterObj.dataUrl}" alt="Après" class="ba-img" />
            <div class="ba-before-clip" id="ba-before-clip" style="clip-path:inset(0 ${100 - baState.splitPct}% 0 0);">
              <img src="${beforeObj.dataUrl}" alt="Avant" class="ba-img" />
            </div>
            <div class="ba-divider" id="ba-divider" style="left:${baState.splitPct}%;">
              <span class="ba-handle">⇄</span>
            </div>
            <span class="ba-tag ba-tag-l">AVANT · ${escapeHtml(beforeObj.dateLabel)}</span>
            <span class="ba-tag ba-tag-r">APRÈS · ${escapeHtml(afterObj.dateLabel)}</span>
          </div>

          <input id="range-ba-split" type="range" min="0" max="100" value="${baState.splitPct}" style="width:100%; accent-color:#38bdf8;" aria-label="Curseur Avant Après" />

          <div class="row-between text-xs" style="padding:6px 10px; border-radius:9px; background:rgba(56,189,248,0.09); border:1px solid rgba(56,189,248,0.25);">
            <span>📅 <strong>+${daysDiff} jour${daysDiff > 1 ? 's' : ''}</strong> d’écart</span>
            ${kgDiff !== null ? `<strong class="${kgDiff <= 0 ? 'text-success' : 'text-primary'} tabular">${kgDiff > 0 ? '+' : ''}${String(kgDiff).replace('.', ',')} kg</strong>` : ''}
          </div>
        ` : photos.length === 1 ? `
          <div class="subpanel row-between" style="gap:10px;">
            <img src="${photos[0].dataUrl}" alt="Photo 1" style="width:58px; height:76px; object-fit:cover; border-radius:10px;" />
            <div class="min-w-0" style="flex:1;">
              <div class="text-xs" style="font-weight:800;">Photo #1 enregistrée ✓</div>
              <div class="text-xs muted">${escapeHtml(photos[0].dateLabel)} · ${photos[0].weightKg} kg</div>
              <div class="text-xs muted" style="margin-top:3px;">Ajoute une 2e photo plus tard pour débloquer le comparateur glissant Avant / Après !</div>
            </div>
          </div>
        ` : ''}

        ${photos.length > 0 ? `
          <div style="display:flex; gap:6px; overflow-x:auto; padding-bottom:2px;" class="no-scrollbar">
            ${photos.map(ph => `
              <div style="position:relative; flex-shrink:0; width:64px;">
                <img src="${ph.dataUrl}" alt="${escapeHtml(ph.dateLabel)}" style="width:64px; height:80px; object-fit:cover; border-radius:9px; border:1px solid var(--border); display:block;" />
                <div class="text-xs muted truncate" style="font-size:9.5px; text-align:center; margin-top:2px;">${escapeHtml(ph.dateLabel)}</div>
                <button type="button" data-del-ba="${ph.id}" class="ba-del-mini" title="Supprimer cette photo">✕</button>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </section>
    `;

    const fileInput = document.getElementById('input-ba-photo');
    if (fileInput) {
      fileInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const dataUrl = await compressImageFileToDataUrl(file);
          const now = Date.now();
          const d = new Date(now);
          const dateLabel = d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
          const rec = {
            id: `ba_${now}`,
            createdAt: now,
            dateLabel,
            weightKg: Number(appState.profile.weightKg) || 0,
            waistCm: appState.profile.waistCm || null,
            dataUrl
          };
          await saveProgressPhoto(rec);
          baState.afterId = rec.id;
          mountBeforeAfterVault(slotEl, appState);
        } catch (err) {}
      });
    }

    const selB = document.getElementById('sel-ba-before');
    const selA = document.getElementById('sel-ba-after');
    if (selB) selB.addEventListener('change', () => { baState.beforeId = selB.value; mountBeforeAfterVault(slotEl, appState); });
    if (selA) selA.addEventListener('change', () => { baState.afterId = selA.value; mountBeforeAfterVault(slotEl, appState); });

    const slider = document.getElementById('range-ba-split');
    const clip = document.getElementById('ba-before-clip');
    const div = document.getElementById('ba-divider');
    if (slider && clip && div) {
      slider.addEventListener('input', () => {
        baState.splitPct = Number(slider.value);
        clip.style.clipPath = `inset(0 ${100 - baState.splitPct}% 0 0)`;
        div.style.left = `${baState.splitPct}%`;
      });
    }

    slotEl.querySelectorAll('[data-del-ba]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (btn.dataset.armed !== '1') {
          btn.dataset.armed = '1';
          btn.textContent = '?';
          btn.style.background = '#e53935';
          return;
        }
        await deleteProgressPhoto(btn.dataset.delBa);
        mountBeforeAfterVault(slotEl, appState);
      });
    });
  }

  /* ============================================================
     4. ⌚ PONT MONTRE / GARMIN : BLUETOOTH HR LIVE + SAISIE 2 s
     ============================================================ */
  let hrState = {
    connected: false,
    deviceName: '',
    bpm: null,
    peakBpm: 0,
    samples: [],
    device: null,
    char: null,
    statusMsg: ''
  };
  let watchSyncOpen = false;
  const hrListeners = new Set();

  function notifyHrListeners() {
    hrListeners.forEach(fn => { try { fn(hrState); } catch (e) {} });
    // Also update any live BPM pill mounted in Workout / Cardio screens
    const livePill = document.getElementById('forge-live-hr-pill');
    if (livePill) {
      if (hrState.connected && hrState.bpm) {
        const z = getHrZone(hrState.bpm);
        livePill.classList.remove('hidden');
        livePill.innerHTML = `❤️ <strong>${hrState.bpm} BPM</strong> · <span style="color:${z.col};">${z.short}</span>`;
      } else {
        livePill.classList.add('hidden');
      }
    }
  }

  function getHrZone(bpm, age = 30) {
    const maxHr = Math.max(150, 220 - (Number(age) || 30));
    const pct = bpm / maxHr;
    if (pct < 0.6) return { zone: 1, short: 'Z1 Récup', col: '#38bdf8' };
    if (pct < 0.72) return { zone: 2, short: 'Z2 Brûle-Gras 🔥', col: '#4ade80' };
    if (pct < 0.82) return { zone: 3, short: 'Z3 Cardio', col: '#fbbf24' };
    if (pct < 0.91) return { zone: 4, short: 'Z4 Seuil', col: '#fb923c' };
    return { zone: 5, short: 'Z5 Max ⚡', col: '#f43f5e' };
  }

  function parseHeartRateValue(dataView) {
    const flags = dataView.getUint8(0);
    const is16Bit = (flags & 0x01) !== 0;
    return is16Bit ? dataView.getUint16(1, true) : dataView.getUint8(1);
  }

  async function connectBluetoothHr() {
    if (typeof navigator === 'undefined' || !navigator.bluetooth) {
      hrState.statusMsg = 'Bluetooth web non disponible sur ce navigateur (marche sur Chrome Android avec Garmin « Diffuser la FC »).';
      notifyHrListeners();
      return false;
    }
    try {
      hrState.statusMsg = 'Recherche de ta montre / capteur cardio…';
      notifyHrListeners();
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ services: ['heart_rate'] }]
      });
      device.addEventListener('gattserverdisconnected', () => {
        hrState.connected = false;
        hrState.bpm = null;
        hrState.statusMsg = 'Montre déconnectée.';
        notifyHrListeners();
      });
      const server = await device.gatt.connect();
      const service = await server.getPrimaryService('heart_rate');
      const char = await service.getCharacteristic('heart_rate_measurement');
      await char.startNotifications();
      char.addEventListener('characteristicvaluechanged', (ev) => {
        const bpm = parseHeartRateValue(ev.target.value);
        if (bpm > 30 && bpm < 230) {
          hrState.bpm = bpm;
          if (bpm > hrState.peakBpm) hrState.peakBpm = bpm;
          hrState.samples.push(bpm);
          if (hrState.samples.length > 300) hrState.samples.shift();
          notifyHrListeners();
        }
      });
      hrState.connected = true;
      hrState.device = device;
      hrState.char = char;
      hrState.deviceName = device.name || 'Montre Cardio';
      hrState.statusMsg = `Connecté à ${hrState.deviceName} ✓`;
      notifyHrListeners();
      return true;
    } catch (err) {
      hrState.statusMsg = err && err.name === 'NotFoundError'
        ? 'Connexion annulée. Sur Garmin : Paramètres → Capteurs → FC au poignet → Diffuser la FC.'
        : 'Impossible de se connecter : vérifie que « Diffuser la FC » est actif sur ta montre.';
      notifyHrListeners();
      return false;
    }
  }

  function disconnectBluetoothHr() {
    try {
      if (hrState.device && hrState.device.gatt && hrState.device.gatt.connected) {
        hrState.device.gatt.disconnect();
      }
    } catch (e) {}
    hrState.connected = false;
    hrState.bpm = null;
    hrState.device = null;
    hrState.char = null;
    hrState.statusMsg = 'Déconnecté.';
    notifyHrListeners();
  }

  function renderWatchSyncCard(appState, todayIso) {
    const r = appState.routine || {};
    const curSteps = Number(r.stepsByDate && r.stepsByDate[todayIso]) || 0;
    const curSleep = (r.sleepByDate && r.sleepByDate[todayIso] && r.sleepByDate[todayIso].hours) || '';
    const curBodyBat = (r.watchByDate && r.watchByDate[todayIso] && r.watchByDate[todayIso].bodyBattery) || '';
    const zone = hrState.bpm ? getHrZone(hrState.bpm, appState.profile && appState.profile.age) : null;

    return `
      <section class="card card-compact stack-sm" style="border-color:rgba(34,197,94,0.35);">
        <div class="row-between">
          <div>
            <div class="eyebrow" style="color:#4ade80;">⌚ Pont Montre & Garmin</div>
            <div class="h3">Cardio Direct & Sync 2 s</div>
          </div>
          <button id="btn-toggle-watch-sync" type="button" class="chip ${watchSyncOpen ? 'active' : ''}" style="padding:5px 9px; font-size:11px;">
            ${watchSyncOpen ? 'Fermer' : '✎ Saisie Garmin'}
          </button>
        </div>

        <div class="subpanel row-between" style="gap:8px; padding:9px 10px;">
          <div class="min-w-0" style="flex:1;">
            <div class="text-xs" style="font-weight:800;">
              ${hrState.connected
                ? `❤️ ${escapeHtml(hrState.deviceName)} · ${hrState.bpm ? `${hrState.bpm} BPM` : 'En attente…'}`
                : '❤️ Fréquence cardiaque Bluetooth en direct'}
            </div>
            <div class="text-xs muted" style="margin-top:2px;">
              ${hrState.connected && zone
                ? `<span style="color:${zone.col}; font-weight:800;">${zone.short}</span> · Pic ${hrState.peakBpm} BPM`
                : 'Compatible Garmin « Diffuser la FC » & ceintures cardio (Chrome Android)'}
            </div>
          </div>
          <button id="btn-bt-hr-toggle" type="button" class="btn-ghost" style="width:auto; flex-shrink:0; padding:7px 10px; font-size:11px; ${hrState.connected ? 'border-color:rgba(229,57,53,0.5); color:#fca5a5;' : 'border-color:rgba(34,197,94,0.5); color:#86efac;'}">
            ${hrState.connected ? 'Couper' : '📡 Connecter'}
          </button>
        </div>

        ${hrState.statusMsg && !hrState.connected ? `
          <div class="text-xs muted" style="line-height:1.35;">${escapeHtml(hrState.statusMsg)}</div>
        ` : ''}

        ${curBodyBat ? `
          <div class="text-xs" style="padding:6px 9px; border-radius:9px; background:rgba(34,197,94,0.1); border:1px solid rgba(34,197,94,0.3); color:#bbf7d0;">
            ⚡ <strong>Body Battery montre :</strong> ${curBodyBat}/100 · ${curBodyBat >= 70 ? 'Batterie pleine, tu peux charger !' : curBodyBat >= 45 ? 'Énergie correcte, séance normale.' : 'Batterie basse — privilégie Express ou mobilité.'}
          </div>
        ` : ''}

        ${watchSyncOpen ? `
          <div class="subpanel stack-sm" style="padding:10px; gap:8px;">
            <div class="text-xs muted">Recopie tes vrais chiffres Garmin Connect en 2 secondes :</div>
            <div class="grid-3" style="gap:6px;">
              <div>
                <label class="text-xs muted" style="display:block; margin-bottom:3px; font-size:10.5px;">👟 Pas exacts</label>
                <input id="input-watch-steps" type="number" min="0" max="50000" step="100" class="form-input tabular" style="padding:7px; font-size:12px;" value="${curSteps || ''}" placeholder="8450" />
              </div>
              <div>
                <label class="text-xs muted" style="display:block; margin-bottom:3px; font-size:10.5px;">😴 Sommeil (h)</label>
                <input id="input-watch-sleep" type="number" min="2" max="14" step="0.25" class="form-input tabular" style="padding:7px; font-size:12px;" value="${curSleep}" placeholder="7.5" />
              </div>
              <div>
                <label class="text-xs muted" style="display:block; margin-bottom:3px; font-size:10.5px;">⚡ Body Bat.</label>
                <input id="input-watch-bb" type="number" min="1" max="100" class="form-input tabular" style="padding:7px; font-size:12px;" value="${curBodyBat}" placeholder="78" />
              </div>
            </div>
            <button id="btn-save-watch-sync" type="button" class="btn btn-primary" style="padding:9px; font-size:12px;">
              ✓ Synchroniser dans ma Routine
            </button>
          </div>
        ` : ''}
      </section>
    `;
  }

  function bindWatchSyncEvents(ctx, todayIso) {
    const toggleBtn = document.getElementById('btn-toggle-watch-sync');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        watchSyncOpen = !watchSyncOpen;
        ctx.rerenderRoutine();
      });
    }

    const btBtn = document.getElementById('btn-bt-hr-toggle');
    if (btBtn) {
      btBtn.addEventListener('click', async () => {
        if (hrState.connected) {
          disconnectBluetoothHr();
        } else {
          await connectBluetoothHr();
        }
        ctx.rerenderRoutine();
      });
    }

    const saveBtn = document.getElementById('btn-save-watch-sync');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const r = ctx.appState.routine;
        if (!r) return;
        const stepsVal = Number(document.getElementById('input-watch-steps')?.value);
        const sleepVal = Number(document.getElementById('input-watch-sleep')?.value);
        const bbVal = Number(document.getElementById('input-watch-bb')?.value);
        if (!Number.isNaN(stepsVal) && stepsVal > 0) {
          r.stepsByDate[todayIso] = Math.min(50000, Math.round(stepsVal));
        }
        if (!Number.isNaN(sleepVal) && sleepVal >= 2 && sleepVal <= 14) {
          if (!r.sleepByDate[todayIso]) r.sleepByDate[todayIso] = { hours: null, energy: null };
          r.sleepByDate[todayIso].hours = sleepVal;
        }
        if (!Number.isNaN(bbVal) && bbVal >= 1 && bbVal <= 100) {
          if (!r.watchByDate) r.watchByDate = {};
          r.watchByDate[todayIso] = { bodyBattery: Math.round(bbVal), syncedAt: Date.now() };
          if (!r.sleepByDate[todayIso]) r.sleepByDate[todayIso] = { hours: null, energy: null };
          r.sleepByDate[todayIso].energy = bbVal >= 70 ? 'high' : bbVal >= 45 ? 'ok' : 'low';
        }
        watchSyncOpen = false;
        if (ctx.markTodayActive) ctx.markTodayActive();
        ctx.saveState();
        ctx.rerenderRoutine();
      });
    }
  }

  function renderLiveHrPillHtml(age = 30) {
    if (!hrState.connected || !hrState.bpm) {
      return `<span id="forge-live-hr-pill" class="badge hidden" style="border-color:rgba(244,63,94,0.5); background:rgba(244,63,94,0.14); color:#ffe4e6;"></span>`;
    }
    const z = getHrZone(hrState.bpm, age);
    return `<span id="forge-live-hr-pill" class="badge" style="border-color:rgba(244,63,94,0.5); background:rgba(244,63,94,0.14); color:#ffe4e6;">❤️ <strong>${hrState.bpm} BPM</strong> · <span style="color:${z.col};">${z.short}</span></span>`;
  }

  return {
    generateBonusPlan,
    renderWeekendBonusCard,
    bindWeekendBonusEvents,
    computeWeeklyRecap,
    renderWeeklyRecapCard,
    mountBeforeAfterVault,
    connectBluetoothHr,
    disconnectBluetoothHr,
    getHrState: () => hrState,
    getHrZone,
    renderWatchSyncCard,
    bindWatchSyncEvents,
    renderLiveHrPillHtml
  };
})();
