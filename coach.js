/* FORGE — Coach Adaptatif Intelligent (v29) :
   1. Progression maîtrisée sur 4 niveaux (Reprise → Progression → Confirmé → Avancé)
      - Niveau 1 (Reprise) : 0 Drop Set imposé, uniquement Classique + Pyramidal ↑ doux
      - Évolution semaine par semaine guidée par le Check-in Coach (5 questions en 20 s)
   2. Protection & Solutions Douleurs complètes (10 zones anatomiques, 3 niveaux d'indulgence)
      - Adapte automatiquement la machine/variante, allège la charge si besoin, retire les Drop Sets sur zone sensible
      - Donne de vraies solutions concrètes (Avant / Pendant / Après) + lance le déblocage 3D ciblé */
window.FORGE_COACH = (() => {
  'use strict';

  function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  /* ============================================================
     1. NIVEAUX DE PROGRESSION DU COACH (1 → 4)
     ============================================================ */
  const COACH_LEVELS = {
    1: {
      level: 1,
      badge: '🟢 Niveau 1 · Reprise',
      short: 'Reprise douce',
      color: '#4ade80',
      desc: '0 Drop Set imposé · Classique + Pyramidal ↑ doux pour réveiller les muscles et protéger les articulations.',
      allowDropSet: false,
      dropStages: 0
    },
    2: {
      level: 2,
      badge: '🔵 Niveau 2 · Progression',
      short: 'Progression',
      color: '#38bdf8',
      desc: 'Pyramidal ↑ + Dégressif ↓ maîtrisé sur les gros tirages, toujours sans Drop Set imposé.',
      allowDropSet: false,
      dropStages: 0
    },
    3: {
      level: 3,
      badge: '🟠 Niveau 3 · Confirmé',
      short: 'Confirmé',
      color: '#fbbf24',
      desc: 'Mix Pyramidal ↑ / ↑↓ + Dégressif ↓ + 1 finition Drop Set simple (−25 %) sur les bras/mollets.',
      allowDropSet: true,
      dropStages: 1
    },
    4: {
      level: 4,
      badge: '🔥 Niveau 4 · Avancé',
      short: 'Avancé / Élite',
      color: '#ff6b2b',
      desc: 'Mix Pro complet + doubles Drop Sets enchaînés (0 s repos) sur les exercices d’isolation.',
      allowDropSet: true,
      dropStages: 2
    }
  };

  const SEVERITY_META = {
    mild: {
      id: 'mild',
      icon: '🟢',
      label: 'Passagère',
      short: 'Indulgent',
      desc: 'Séance maintenue normalement · 0 Drop Set sur cette zone, tempo propre et échauffement ciblé.',
      weightFactor: 1.0,
      forceSafeVariant: false,
      suggestSkip: false,
      color: '#4ade80'
    },
    moderate: {
      id: 'moderate',
      icon: '🟡',
      label: 'Modérée',
      short: 'Adaptée −15 %',
      desc: 'Séance maintenue · variante machine plus douce activée + charge allégée (−15 %).',
      weightFactor: 0.85,
      forceSafeVariant: true,
      suggestSkip: false,
      color: '#fbbf24'
    },
    severe: {
      id: 'severe',
      icon: '🔴',
      label: 'Vive',
      short: 'Protection max',
      desc: 'Protection articulaire : machine la plus douce (−20 %) et option « Passer » recommandée si ça tire.',
      weightFactor: 0.8,
      forceSafeVariant: true,
      suggestSkip: true,
      color: '#f87171'
    }
  };

  /* ============================================================
     2. BASE COMPLÈTE DES 10 ZONES DE DOULEURS & SOLUTIONS ANTI-DOULEUR
     ============================================================ */
  const PAIN_ZONES = [
    {
      id: 'low_back',
      icon: '🧱',
      label: 'Bas du dos',
      fullLabel: 'Bas du dos (lombaires)',
      recoveryZones: ['back', 'glutes_hams'],
      affectedExercises: ['squat', 'romanian_deadlift', 'deadlift', 'barbell_row', 'overhead_press', 'lunges', 'hip_thrust'],
      saferVariants: {
        squat: 'hack_squat',
        barbell_row: 'seated_cable_row',
        romanian_deadlift: 'dumbbells',
        deadlift: 'trap_bar',
        hip_thrust: 'machine',
        overhead_press: 'machine_shoulder',
        leg_press: 'press_horiz'
      },
      solutions: {
        before: '2 min de Dos rond / Dos creux (Cat-Cow) + 20 s de gainage doux pour chauffer les lombaires.',
        during: 'Gaine fort les abdos avant chaque rep, colle le dos au dossier sur les machines et ne cambre pas excessivement.',
        after: 'Posture de l’enfant 3D + douche chaude 10 min + marche légère (évite de rester assis trop longtemps).'
      }
    },
    {
      id: 'mid_back',
      icon: '🎯',
      label: 'Milieu du dos',
      fullLabel: 'Centre / Milieu du dos (thoracique)',
      recoveryZones: ['back', 'shoulders'],
      affectedExercises: ['barbell_row', 'lat_pulldown', 'weighted_pullup', 'romanian_deadlift', 'deadlift'],
      saferVariants: {
        barbell_row: 'seated_cable_row',
        lat_pulldown: 'neutral_grip',
        weighted_pullup: 'assisted_machine',
        deadlift: 'trap_bar'
      },
      solutions: {
        before: 'Mobilité omoplates (rétraction lente 15 reps) + ouverture thoracique sans charge.',
        during: 'Garde la poitrine fière, tire avec les coudes sans arrondir le haut du dos et contrôle le retour.',
        after: 'Cat-Cow + Posture de l’enfant 3D + chaleur locale 10 min + respiration ample pour détendre le diaphragme.'
      }
    },
    {
      id: 'neck',
      icon: '🦒',
      label: 'Nuque / Cou',
      fullLabel: 'Nuque & Trapèzes supérieurs',
      recoveryZones: ['shoulders', 'back'],
      affectedExercises: ['overhead_press', 'barbell_row', 'weighted_pullup', 'squat', 'shrugs'],
      saferVariants: {
        overhead_press: 'machine_shoulder',
        squat: 'hack_squat',
        barbell_row: 'seated_cable_row'
      },
      solutions: {
        before: 'Cercles d’épaules lents vers l’arrière (30 s) + rentre légèrement le menton sans forcer.',
        during: 'Garde la tête neutre (regarde devant toi, pas au plafond) et abaisse toujours les épaules loin des oreilles.',
        after: 'Chaleur sur la nuque + étirement doux des trapèzes + relâchement des mâchoires le soir.'
      }
    },
    {
      id: 'shoulder',
      icon: '🦴',
      label: 'Épaule',
      fullLabel: 'Épaule (coiffe des rotateurs)',
      recoveryZones: ['shoulders', 'chest'],
      affectedExercises: ['bench_press', 'incline_db_press', 'overhead_press', 'dumbbell_fly', 'weighted_pullup', 'dips', 'lateral_raise'],
      saferVariants: {
        bench_press: 'machine',
        incline_db_press: 'incline_machine',
        overhead_press: 'machine_shoulder',
        dumbbell_fly: 'pec_deck',
        weighted_pullup: 'lat_pulldown_alt',
        dips: 'assisted_machine',
        lateral_raise: 'cable_one_arm'
      },
      solutions: {
        before: 'Rotations externes lentes + cercles bras légers (90 s) avant toute poussée.',
        during: 'Rentre les coudes à 45° (jamais à 90°), serre les omoplates contre le banc et stoppe 2 cm avant l’étirement douloureux.',
        after: 'Étirement pecs au mur + épaule croisée 3D (sans forcer) + sommeil sur le dos ou côté sain.'
      }
    },
    {
      id: 'elbow',
      icon: '💪',
      label: 'Coude',
      fullLabel: 'Coude (tendon biceps / triceps)',
      recoveryZones: ['arms'],
      affectedExercises: ['biceps_curl', 'triceps_pushdown', 'bench_press', 'weighted_pullup', 'barbell_row'],
      saferVariants: {
        biceps_curl: 'cable_curl',
        triceps_pushdown: 'cable_rope',
        bench_press: 'dumbbell',
        barbell_row: 'dumbbell_row'
      },
      solutions: {
        before: '1 série de chauffe très légère (20 reps rapides mais fluides) à la poulie pour lubrifier le tendon.',
        during: 'Ne verrouille jamais les coudes à fond en fin de mouvement et privilégie la prise neutre / corde.',
        after: 'Étirement doux avant-bras & triceps 3D + bonne hydratation (les tendons détestent la déshydratation).'
      }
    },
    {
      id: 'wrist',
      icon: '✋',
      label: 'Poignet',
      fullLabel: 'Poignet / Avant-bras',
      recoveryZones: ['arms'],
      affectedExercises: ['bench_press', 'overhead_press', 'biceps_curl', 'triceps_pushdown'],
      saferVariants: {
        bench_press: 'machine',
        overhead_press: 'machine_shoulder',
        biceps_curl: 'ez_bar',
        triceps_pushdown: 'cable_rope'
      },
      solutions: {
        before: 'Rotations douces des poignets + flexion/extension mains jointes pendant 45 s.',
        during: 'Garde le poignet droit dans l’axe de l’avant-bras (jamais cassé vers l’arrière sous la barre).',
        after: 'Étirement fléchisseurs/extenseurs des avant-bras + repose la prise forte entre les séries.'
      }
    },
    {
      id: 'hip',
      icon: '🍑',
      label: 'Hanche',
      fullLabel: 'Hanche / Fessier / Adducteur',
      recoveryZones: ['glutes_hams', 'quads'],
      affectedExercises: ['squat', 'lunges', 'leg_press', 'romanian_deadlift'],
      saferVariants: {
        squat: 'goblet',
        leg_press: 'press_horiz',
        romanian_deadlift: 'dumbbells'
      },
      solutions: {
        before: 'Cercles de hanches + fente chevalier douce (3D) pour ouvrir le psoas avant les jambes.',
        during: 'Ouvre légèrement les pointes de pieds (20–30°) et ne descends jamais plus bas que ton amplitude confortable.',
        after: 'Posture Figure-4 (étirement fessiers) + fente chevalier 3D.'
      }
    },
    {
      id: 'knee',
      icon: '🦵',
      label: 'Genou',
      fullLabel: 'Genou (rotule / tendon rotulien)',
      recoveryZones: ['quads', 'glutes_hams'],
      affectedExercises: ['squat', 'leg_press', 'lunges', 'leg_extension'],
      saferVariants: {
        squat: 'hack_squat',
        leg_press: 'press_45',
        leg_extension: 'single_leg'
      },
      solutions: {
        before: '3 min de marche légère + 15 flexions sans poids très contrôlées pour chauffer la rotule.',
        during: 'Place les pieds un peu plus haut sur la presse, pousse par le talon/milieu du pied, descente lente 3 s sans rebond.',
        after: 'Étirement quadriceps & ischios 3D + 10 min de froid uniquement si le genou chauffe ou gonfle.'
      }
    },
    {
      id: 'ankle',
      icon: '🦶',
      label: 'Cheville',
      fullLabel: 'Cheville / Tendon d’Achille',
      recoveryZones: ['calves', 'quads'],
      affectedExercises: ['calf_raise', 'squat', 'lunges'],
      saferVariants: {
        calf_raise: 'seated_calf',
        squat: 'hack_squat'
      },
      solutions: {
        before: 'Cercles de chevilles (30 s/côté) + poussée douce du genou vers le mur talon collé.',
        during: 'Zéro rebond sec en bas des mollets ; cale un petit disque sous tes talons au squat si la cheville est raide.',
        after: 'Étirement mollets au mur 3D + automassage doux de la voûte plantaire.'
      }
    },
    {
      id: 'chest_ribs',
      icon: '🫁',
      label: 'Pecs / Côtes',
      fullLabel: 'Pectoraux / Sternum / Côtes',
      recoveryZones: ['chest', 'back'],
      affectedExercises: ['bench_press', 'incline_db_press', 'dumbbell_fly'],
      saferVariants: {
        bench_press: 'machine',
        incline_db_press: 'incline_machine',
        dumbbell_fly: 'pec_deck'
      },
      solutions: {
        before: '2 séries très légères d’échauffement + ouverture thoracique douce.',
        during: 'Amplitude contrôlée sans descendre jusqu’à l’étirement extrême, respiration régulière (ne bloque pas l’air trop fort).',
        after: 'Étirement doux pecs au mur (sans douleur) + repos 48 h avant la prochaine poussée.'
      }
    }
  ];

  const PAIN_MAP = Object.fromEntries(PAIN_ZONES.map(z => [z.id, z]));

  const WEIGH_IN_FREQS = [
    { days: 7, short: '1× / sem.', label: 'Chaque semaine', tag: 'Recommandé' },
    { days: 14, short: '1× / 2 sem.', label: 'Toutes les 2 sem.', tag: 'Sans stress' },
    { days: 30, short: '1× / mois', label: '1 fois par mois', tag: 'Maintien' }
  ];

  const WEIGH_IN_DAYS = [
    { idx: 0, short: 'Dim.', full: 'Dimanche', ics: 'SU' },
    { idx: 1, short: 'Lun.', full: 'Lundi', ics: 'MO' },
    { idx: 3, short: 'Mer.', full: 'Mercredi', ics: 'WE' },
    { idx: 5, short: 'Ven.', full: 'Vendredi', ics: 'FR' },
    { idx: 6, short: 'Sam.', full: 'Samedi', ics: 'SA' }
  ];

  /* ============================================================
     3. ÉTAT PERSISTANT & MIGRATION DOUCE v29–v30
     ============================================================ */
  function ensureCoachState(appState) {
    if (!appState.coach || typeof appState.coach !== 'object') {
      appState.coach = {};
    }
    const c = appState.coach;
    if (!COACH_LEVELS[c.level]) c.level = 1; // Toujours Reprise douce par défaut !
    if (typeof c.weekNumber !== 'number' || c.weekNumber < 1) c.weekNumber = 1;
    if (typeof c.deloadActive !== 'boolean') c.deloadActive = false;
    if (typeof c.loadMultiplier !== 'number' || c.loadMultiplier < 0.7 || c.loadMultiplier > 1.2) c.loadMultiplier = 1.0;
    if (typeof c.restBonusSec !== 'number') c.restBonusSec = 0;
    if (!c.pains || typeof c.pains !== 'object') c.pains = {}; // { zoneId: 'mild'|'moderate'|'severe' }
    if (!Array.isArray(c.checkins)) c.checkins = [];
    if (typeof c.lastCheckinAt !== 'number') c.lastCheckinAt = 0;
    if (typeof c.lastSummary !== 'string') {
      c.lastSummary = 'Semaine 1 · Reprise douce active : 0 Drop Set imposé, focus technique et sensations propres.';
    }
    // Suivi Pesée Pro (v30) : 7j (Chaque semaine, recommandé) par défaut, Dimanche matin
    if (![7, 14, 30].includes(Number(c.weighInFreqDays))) c.weighInFreqDays = 7;
    if (![0, 1, 2, 3, 4, 5, 6].includes(Number(c.weighInDay))) c.weighInDay = 0;
    if (typeof c.lastWeighInAt !== 'number') c.lastWeighInAt = 0;
    if (typeof c.lastWeighInFeedback !== 'string') c.lastWeighInFeedback = '';
    if (typeof c.lastWeighInNotifiedIso !== 'string') c.lastWeighInNotifiedIso = '';
    return c;
  }

  function getWeighInStatus(appState) {
    const c = ensureCoachState(appState);
    const weighIns = (appState.profile && Array.isArray(appState.profile.weighIns)) ? appState.profile.weighIns : [];
    const waistLogs = (appState.profile && Array.isArray(appState.profile.waistLogs)) ? appState.profile.waistLogs : [];
    const latestEntry = weighIns[0] || null;
    const lastAt = Number(latestEntry?.at || c.lastWeighInAt || 0);
    const freqDays = Number(c.weighInFreqDays) || 7;
    const freqObj = WEIGH_IN_FREQS.find(f => f.days === freqDays) || WEIGH_IN_FREQS[0];
    const dayObj = WEIGH_IN_DAYS.find(d => d.idx === c.weighInDay) || WEIGH_IN_DAYS[0];

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const lastDayStart = lastAt > 0
      ? new Date(new Date(lastAt).getFullYear(), new Date(lastAt).getMonth(), new Date(lastAt).getDate()).getTime()
      : 0;
    const loggedToday = lastDayStart > 0 && lastDayStart === todayStart;
    const daysSince = lastDayStart > 0 ? Math.max(0, Math.round((todayStart - lastDayStart) / 86400000)) : null;

    let isDueToday = false;
    let daysUntil = 0;
    if (loggedToday) {
      isDueToday = false;
      daysUntil = freqDays;
    } else if (daysSince === null) {
      // Never weighed in yet -> prompt cleanly on chosen day or immediately so user can record baseline
      isDueToday = true;
      daysUntil = 0;
    } else if (daysSince >= freqDays) {
      isDueToday = true;
      daysUntil = 0;
    } else if (freqDays === 7 && now.getDay() === c.weighInDay && daysSince >= 5) {
      isDueToday = true;
      daysUntil = 0;
    } else {
      daysUntil = Math.max(1, freqDays - daysSince);
      if (freqDays === 7) {
        const diffDow = (c.weighInDay - now.getDay() + 7) % 7;
        if (diffDow > 0 && diffDow <= 7) daysUntil = diffDow;
      }
    }

    const nextDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntil);
    const nextDateLabel = nextDate.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

    const lastWaistAt = Number(waistLogs[0]?.at || 0);
    const waistRecommended = !lastWaistAt || ((Date.now() - lastWaistAt) >= 13 * 86400000);

    return {
      freqDays,
      freqObj,
      dayObj,
      lastAt,
      daysSince,
      loggedToday,
      isDueToday,
      daysUntil,
      nextDateLabel,
      waistRecommended,
      latestKg: latestEntry ? Number(latestEntry.kg) : Number(appState.profile?.weightKg || 80)
    };
  }

  function logProWeighIn(appState, kgRaw, waistRaw) {
    const c = ensureCoachState(appState);
    const kg = Math.max(35, Math.min(250, +(Number(kgRaw) || 0).toFixed(1)));
    if (!kg || Number.isNaN(kg)) return null;

    if (!appState.profile) appState.profile = { weighIns: [], waistLogs: [] };
    if (!Array.isArray(appState.profile.weighIns)) appState.profile.weighIns = [];
    if (!Array.isArray(appState.profile.waistLogs)) appState.profile.waistLogs = [];

    const prevEntry = appState.profile.weighIns[0] || null;
    const prevKg = prevEntry ? Number(prevEntry.kg) : Number(appState.profile.weightKg || kg);
    const prevWaist = appState.profile.waistLogs[0] ? Number(appState.profile.waistLogs[0].cm) : null;

    const now = Date.now();
    const dateLabel = new Date(now).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

    if (!appState.profile.startWeightKg) appState.profile.startWeightKg = kg;
    appState.profile.weightKg = kg;
    appState.profile.configured = true;
    appState.welcomeDismissed = true;
    appState.profile.weighIns.unshift({ date: dateLabel, kg, at: now });
    if (appState.profile.weighIns.length > 40) appState.profile.weighIns.pop();

    let waistDelta = null;
    const waistCm = Number(waistRaw);
    if (!Number.isNaN(waistCm) && waistCm >= 45 && waistCm <= 200) {
      const cleanW = +waistCm.toFixed(1);
      appState.profile.waistCm = cleanW;
      appState.profile.waistLogs.unshift({ date: dateLabel, cm: cleanW, at: now });
      if (appState.profile.waistLogs.length > 40) appState.profile.waistLogs.pop();
      if (prevWaist !== null) waistDelta = +(cleanW - prevWaist).toFixed(1);
    }

    c.lastWeighInAt = now;
    const deltaKg = prevEntry ? +(kg - prevKg).toFixed(1) : 0;
    const goal = appState.goal || 'cut';

    let feedback = '';
    if (!prevEntry) {
      feedback = `⚖️ Poids de référence enregistré (${kg} kg) ! Prochain bilan dans ${c.weighInFreqDays} jours, toujours à jeun le matin.`;
    } else if (goal === 'cut') {
      if (deltaKg <= -0.3 && deltaKg >= -1.2) {
        feedback = `🔥 Rythme idéal (${deltaKg} kg) ! Perte de gras propre tout en gardant ton muscle — garde tes calories actuelles !`;
      } else if (deltaKg < -1.2) {
        feedback = `⚡ Grosse baisse (${deltaKg} kg) ! Très courant au début (eau + glycogène). Assure bien tes protéines et ton hydratation.`;
      } else if (waistDelta !== null && waistDelta < 0) {
        feedback = `🎯 Balance ${deltaKg >= 0 ? `+${deltaKg}` : deltaKg} kg mais tour de taille ${waistDelta} cm : tu perds du gras pendant que tes muscles se gorgent !`;
      } else if (deltaKg <= 0.6 && c.weekNumber <= 3) {
        feedback = `💪 Balance stable (${deltaKg >= 0 ? `+${deltaKg}` : deltaKg} kg) — 100 % normal à la reprise muscu (rétention d’eau musculaire). Garde le cap !`;
      } else if (deltaKg > 0.6) {
        feedback = `⚖️ +${deltaKg} kg sur la période : vérifie tes extras/boissons ou baisse légèrement de ~150 kcal cette semaine.`;
      } else {
        feedback = `✓ Poids suivi (${kg} kg, ${deltaKg >= 0 ? `+${deltaKg}` : deltaKg} kg) — la régularité paie toujours !`;
      }
    } else if (goal === 'bulk') {
      if (deltaKg >= 0.2 && deltaKg <= 0.7) {
        feedback = `💪 Prise de masse propre (+${deltaKg} kg) ! Surplus maîtrisé, tu fabriques du muscle sans gras inutile.`;
      } else if (deltaKg < 0.1) {
        feedback = `🍽️ Poids stable (${deltaKg} kg) : ajoute ~200 kcal/jour (glucides ou collation) pour relancer la prise de masse.`;
      } else {
        feedback = `⚡ +${deltaKg} kg : bon boost, surveille ton tour de taille pour garder une prise propre.`;
      }
    } else {
      feedback = `⚖️ Recomp en cours (${kg} kg, ${deltaKg >= 0 ? `+${deltaKg}` : deltaKg} kg)${waistDelta !== null ? ` · taille ${waistDelta > 0 ? `+${waistDelta}` : waistDelta} cm` : ''} — continue !`;
    }

    c.lastWeighInFeedback = feedback;
    return { kg, deltaKg, waistDelta, feedback };
  }

  function downloadWeighInCalendarIcs(freqDays = 7, weighInDay = 0) {
    const dayObj = WEIGH_IN_DAYS.find(d => d.idx === weighInDay) || WEIGH_IN_DAYS[0];
    const now = new Date();
    const diff = (dayObj.idx - now.getDay() + 7) % 7;
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (diff === 0 ? 7 : diff));
    const pad = n => String(n).padStart(2, '0');
    const ymd = `${next.getFullYear()}${pad(next.getMonth() + 1)}${pad(next.getDate())}`;
    const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T080000Z`;
    const rrule = freqDays === 30
      ? `RRULE:FREQ=MONTHLY;BYMONTHDAY=${next.getDate()}`
      : freqDays === 14
        ? `RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=${dayObj.ics}`
        : `RRULE:FREQ=WEEKLY;BYDAY=${dayObj.ics}`;

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//FORGE//Pesee Pro//FR',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:forge-weighin-${Date.now()}@forge.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${ymd}T080000`,
      `DTEND:${ymd}T081000`,
      rrule,
      'SUMMARY:⚖️ FORGE — Jour de pesée à jeun',
      'DESCRIPTION:Pèse-toi à jeun juste après les toilettes et note ton poids dans FORGE !',
      'BEGIN:VALARM',
      'TRIGGER:PT0M',
      'ACTION:DISPLAY',
      'DESCRIPTION:⚖️ FORGE — C’est ton matin de pesée !',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FORGE-pesee-${freqDays}j.ics`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 600);
  }

  function getActivePainEntries(appState) {
    const c = ensureCoachState(appState);
    return Object.entries(c.pains)
      .filter(([id, sev]) => PAIN_MAP[id] && SEVERITY_META[sev])
      .map(([id, sev]) => ({ zone: PAIN_MAP[id], severity: sev, meta: SEVERITY_META[sev] }));
  }

  function getRecommendedModeForExercise(appState, exId, dayTag = 'Force') {
    const c = ensureCoachState(appState);
    const lvl = c.level || 1;
    const painEffect = getExercisePainAdaptation(appState, exId);

    // If deload or exercise touches a painful zone -> always gentle & controlled
    if (c.deloadActive || painEffect.hasPain) {
      return ['bench_press', 'squat', 'romanian_deadlift'].includes(exId) ? 'pyramid_up' : 'straight';
    }

    const heavyCompounds = ['bench_press', 'squat', 'romanian_deadlift'];
    const secondaryCompounds = ['barbell_row', 'overhead_press', 'leg_press', 'incline_db_press', 'lat_pulldown'];
    const lightIsolations = ['biceps_curl', 'triceps_pushdown', 'calf_raise'];
    const allIsolations = ['dumbbell_fly', 'biceps_curl', 'triceps_pushdown', 'leg_curl', 'leg_extension', 'calf_raise'];

    if (lvl === 1) {
      // Niveau 1 Reprise : 0 Drop Set, uniquement Pyramidal doux sur les gros + Classique ailleurs
      return heavyCompounds.includes(exId) ? 'pyramid_up' : 'straight';
    }
    if (lvl === 2) {
      // Niveau 2 Progression : Pyramidal ↑ + Dégressif ↓ maîtrisé sur les tirages/épaules, 0 Drop Set
      if (heavyCompounds.includes(exId)) return 'pyramid_up';
      if (['barbell_row', 'overhead_press', 'lat_pulldown'].includes(exId)) return 'reverse_pyramid';
      if (['leg_press', 'incline_db_press'].includes(exId)) return 'pyramid_full';
      return 'straight';
    }
    if (lvl === 3) {
      // Niveau 3 Confirmé : Mix varié + Drop Set simple uniquement sur bras/mollets
      if (heavyCompounds.includes(exId)) return 'pyramid_up';
      if (['barbell_row', 'overhead_press', 'lat_pulldown'].includes(exId)) return 'reverse_pyramid';
      if (['leg_press', 'incline_db_press'].includes(exId)) return 'pyramid_full';
      if (lightIsolations.includes(exId)) return 'drop_set';
      return 'straight';
    }
    // Niveau 4 Avancé : Mix Pro complet + doubles Drop Sets sur les isolations
    if (heavyCompounds.includes(exId)) return 'pyramid_up';
    if (['barbell_row', 'overhead_press', 'lat_pulldown'].includes(exId)) return 'reverse_pyramid';
    if (['leg_press', 'incline_db_press'].includes(exId)) return 'pyramid_full';
    if (allIsolations.includes(exId)) return 'drop_set';
    return 'straight';
  }

  function getDropStageCount(appState) {
    const c = ensureCoachState(appState);
    const lvl = COACH_LEVELS[c.level] || COACH_LEVELS[1];
    return lvl.dropStages || 1;
  }

  function getExercisePainAdaptation(appState, exId) {
    const active = getActivePainEntries(appState);
    const matches = active.filter(p => p.zone.affectedExercises.includes(exId));
    if (!matches.length) {
      return { hasPain: false, weightFactor: 1.0, saferVariantId: null, suggestSkip: false, notes: [], zones: [] };
    }
    const order = { mild: 1, moderate: 2, severe: 3 };
    matches.sort((a, b) => order[b.severity] - order[a.severity]);
    const top = matches[0];
    let saferVariantId = null;
    if (top.meta.forceSafeVariant) {
      for (const m of matches) {
        if (m.zone.saferVariants && m.zone.saferVariants[exId]) {
          saferVariantId = m.zone.saferVariants[exId];
          break;
        }
      }
    }
    return {
      hasPain: true,
      maxSeverity: top.severity,
      meta: top.meta,
      weightFactor: top.meta.weightFactor,
      saferVariantId,
      suggestSkip: top.meta.suggestSkip,
      zones: matches.map(m => m.zone),
      notes: matches.map(m => `${m.zone.icon} ${m.zone.label} (${m.meta.label}) : ${m.zone.solutions.during}`),
      primaryTip: `${top.zone.icon} ${top.zone.label} : ${top.zone.solutions.during}`
    };
  }

  function applyCoachLevelToAllExercises(appState, EXERCISES) {
    if (!EXERCISES) return;
    if (!appState.exPrefs) appState.exPrefs = {};
    Object.keys(EXERCISES).forEach(exId => {
      const recMode = getRecommendedModeForExercise(appState, exId);
      appState.exPrefs[exId] = { ...(appState.exPrefs[exId] || {}), mode: recMode };
    });
  }

  /* ============================================================
     4. MOTEUR DE DÉCISION DU CHECK-IN HEBDOMADAIRE
     ============================================================ */
  let uiState = {
    painDrawerOpen: false,
    checkinOpen: false,
    weighInDrawerOpen: false,
    selectedPainSeverity: 'mild',
    checkinForm: {
      feel: 'ok',       // easy | ok | hard | exhausted
      soreness: 'light', // none | light | strong | very_strong
      energy: 'ok',     // high | ok | low
      sets: 'ok',       // margin | ok | struggle
      wish: 'steady'    // up | steady | cool | drop
    },
    previewResult: null
  };

  function computeWeeklyAdaptation(appState, form) {
    const c = ensureCoachState(appState);
    const activePains = getActivePainEntries(appState);
    const hasSeverePain = activePains.some(p => p.severity === 'severe');
    const hasModeratePain = activePains.some(p => p.severity === 'moderate');

    let score = 0;
    if (form.feel === 'easy') score += 2;
    else if (form.feel === 'ok') score += 1;
    else if (form.feel === 'hard') score -= 1;
    else if (form.feel === 'exhausted') score -= 3;

    if (form.soreness === 'none') score += 1;
    else if (form.soreness === 'strong') score -= 1;
    else if (form.soreness === 'very_strong') score -= 2;

    if (form.energy === 'high') score += 1;
    else if (form.energy === 'low') score -= 1;

    if (form.sets === 'margin') score += 2;
    else if (form.sets === 'struggle') score -= 2;

    if (form.wish === 'up' || form.wish === 'drop') score += 1;
    else if (form.wish === 'cool') score -= 2;

    if (hasSeverePain) score -= 3;
    else if (hasModeratePain) score -= 1;

    let nextLevel = c.level;
    let deloadActive = false;
    let loadDeltaPct = 0;
    let restBonusSec = 0;
    let headline = '';
    const bullets = [];

    if (score <= -3 || form.feel === 'exhausted' || form.wish === 'cool') {
      deloadActive = true;
      nextLevel = Math.max(1, c.level - (form.feel === 'exhausted' ? 1 : 0));
      loadDeltaPct = -5;
      restBonusSec = 15;
      headline = '🌿 Semaine Consolidation & Récup active';
      bullets.push('0 Drop Set imposé · retour en Classique / Pyramidal doux');
      bullets.push('Volume allégé (−1 série sur les exos à 4 séries) & +15 s de repos');
      bullets.push('Objectif : laisser ton corps surcompenser et revenir plus fort');
    } else if (score >= 4 && !hasSeverePain && !hasModeratePain) {
      nextLevel = Math.min(4, c.level + 1);
      if (form.wish === 'drop' && nextLevel < 3) nextLevel = 3;
      loadDeltaPct = 2.5;
      restBonusSec = 0;
      headline = nextLevel > c.level
        ? `🚀 Passage au ${COACH_LEVELS[nextLevel].badge} !`
        : '📈 Montée en charge progressive (+2,5 %)';
      bullets.push(COACH_LEVELS[nextLevel].desc);
      bullets.push('Micro-progression suggérée (+2,5 %) sur tes charges de départ');
      if (nextLevel === 2) bullets.push('Dégressif ↓ débloqué sur tes tirages, toujours 0 Drop Set forcé');
      if (nextLevel === 3) bullets.push('1er Drop Set simple (−25 %) débloqué en finition bras/mollets');
    } else {
      nextLevel = form.wish === 'drop' && !hasSeverePain && c.level >= 2 ? Math.min(4, c.level + 1) : c.level;
      deloadActive = false;
      loadDeltaPct = score >= 2 ? 2.5 : 0;
      restBonusSec = form.energy === 'low' ? 15 : 0;
      headline = '⚖️ Rythme idéal — Progression régulière';
      bullets.push(`Maintien en ${COACH_LEVELS[nextLevel].badge}`);
      bullets.push(loadDeltaPct > 0 ? 'Légère hausse (+2,5 %) sur les charges où tu étais à l’aise' : 'Charges stabilisées pour bétonner ta technique');
      if (restBonusSec > 0) bullets.push('+15 s de repos ajoutées pour compenser la fatigue');
    }

    if (activePains.length > 0) {
      const names = activePains.map(p => `${p.zone.icon} ${p.zone.label} (${p.meta.label})`).join(', ');
      bullets.push(`🩹 Protection active : ${names} → machines douces + conseils techniques en direct`);
    }

    return {
      nextWeek: c.weekNumber + 1,
      nextLevel,
      deloadActive,
      loadDeltaPct,
      restBonusSec,
      headline,
      bullets
    };
  }

  function applyWeeklyAdaptation(appState, EXERCISES, result, form) {
    const c = ensureCoachState(appState);
    c.weekNumber = result.nextWeek;
    c.level = result.nextLevel;
    c.deloadActive = result.deloadActive;
    c.restBonusSec = result.restBonusSec;
    c.loadMultiplier = result.deloadActive ? 0.92 : 1.0;
    c.lastCheckinAt = Date.now();
    c.lastSummary = `Semaine ${c.weekNumber} · ${result.headline}`;
    c.checkins.unshift({
      at: Date.now(),
      week: c.weekNumber,
      level: c.level,
      deload: c.deloadActive,
      form: { ...form },
      pains: { ...c.pains },
      headline: result.headline
    });
    c.checkins = c.checkins.slice(0, 12);

    // Apply load micro-progression safely on variantData if requested
    if (result.loadDeltaPct !== 0 && appState.variantData && EXERCISES) {
      Object.entries(appState.variantData).forEach(([vKey, vd]) => {
        const [exId, varId] = vKey.split('::');
        const ex = EXERCISES[exId];
        if (!ex) return;
        const painAd = getExercisePainAdaptation(appState, exId);
        if (painAd.hasPain && result.loadDeltaPct > 0) return; // Never raise load on painful area
        const variant = ex.variants.find(v => v.id === varId) || ex.variants[0];
        const step = variant?.stepKg || 2.5;
        const base = typeof vd.nextSuggestedStart === 'number' ? vd.nextSuggestedStart : vd.startWeight;
        if (typeof base === 'number' && base > 0) {
          const factor = 1 + result.loadDeltaPct / 100;
          const raw = base * factor;
          const rounded = Math.max(step, Math.round(raw / step) * step);
          vd.nextSuggestedStart = +(rounded).toFixed(1);
        }
      });
    }

    applyCoachLevelToAllExercises(appState, EXERCISES);
  }

  /* ============================================================
     5. RENDU UI — BANDEAU COACH + DOULEURS + CHECK-IN HEBDO (ACCUEIL)
     ============================================================ */
  function renderCoachHomeCard(appState, dayObj) {
    const c = ensureCoachState(appState);
    const lvl = COACH_LEVELS[c.level] || COACH_LEVELS[1];
    const activePains = getActivePainEntries(appState);
    const todayRecZones = [];
    activePains.forEach(p => {
      (p.zone.recoveryZones || []).forEach(rz => {
        if (!todayRecZones.includes(rz)) todayRecZones.push(rz);
      });
    });

    // Check which exercises in today's workout are impacted by active pains
    const impactedToday = (dayObj && dayObj.type === 'workout' && Array.isArray(dayObj.exercises))
      ? dayObj.exercises.filter(it => getExercisePainAdaptation(appState, it.exerciseId).hasPain)
      : [];

    const f = uiState.checkinForm;
    const preview = uiState.checkinOpen ? computeWeeklyAdaptation(appState, f) : null;
    const wi = getWeighInStatus(appState);

    return `
      <section class="card card-compact stack-sm" id="forge-coach-card" style="border-color:${activePains.length ? 'rgba(251,191,36,0.42)' : 'rgba(255,255,255,0.1)'};">
        <div class="row-between" style="gap:6px;">
          <div class="min-w-0">
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <span class="badge" style="font-size:10px; border-color:${lvl.color}66; color:${lvl.color}; background:${lvl.color}18;">
                ${lvl.badge}
              </span>
              <span class="text-xs muted tabular" style="font-weight:700;">Semaine ${c.weekNumber}${c.deloadActive ? ' · 🌿 Récup' : ''}</span>
            </div>
            <div class="text-xs muted" style="margin-top:4px; line-height:1.35;">
              ${escapeHtml(c.lastSummary)}
            </div>
          </div>
        </div>

        <div class="grid-2" style="gap:6px;">
          <button id="btn-toggle-coach-checkin" type="button" class="btn-ghost ${uiState.checkinOpen ? 'badge-primary' : ''}" style="padding:8px 8px; font-size:11.5px; font-weight:800; text-align:center;">
            🧠 ${uiState.checkinOpen ? 'Fermer bilan' : 'Bilan semaine →'}
          </button>
          <button id="btn-toggle-pain-drawer" type="button" class="btn-ghost ${uiState.painDrawerOpen || activePains.length ? 'badge-warning' : ''}" style="padding:8px 8px; font-size:11.5px; font-weight:800; text-align:center;">
            🩹 ${activePains.length ? `Douleurs (${activePains.length})` : 'Signaler une douleur'}
          </button>
        </div>

        <!-- SUIVI PESÉE PRO (v30) : RAPPEL UNIQUEMENT LE BON JOUR + RYTHME 7J / 14J / 30J -->
        ${wi.isDueToday && !uiState.weighInDrawerOpen ? `
          <div class="subpanel stack-sm" style="padding:9px 10px; border-color:rgba(56,189,248,0.42); background:rgba(56,189,248,0.08);">
            <div class="row-between" style="gap:6px;">
              <div class="min-w-0">
                <div class="text-xs" style="font-weight:900; color:#7dd3fc;">⚖️ C’est ton jour de pesée !</div>
                <div class="text-xs muted" style="font-size:10.5px;">À jeun le matin après les toilettes · ${wi.freqObj.short}</div>
              </div>
              <button id="btn-toggle-weighin-drawer" type="button" class="btn-ghost" style="width:auto; flex-shrink:0; padding:3px 8px; font-size:10.5px;">⚙️ Rythme</button>
            </div>
            <div style="display:flex; gap:6px; align-items:center;">
              <input id="input-coach-weighin-kg" type="number" step="0.1" min="35" max="250" class="form-input tabular" value="${wi.latestKg}" style="flex:1; min-width:0; padding:7px 9px; font-size:13px; font-weight:800;" placeholder="Poids (kg)" aria-label="Poids en kg" />
              <input id="input-coach-weighin-waist" type="number" step="0.5" min="45" max="200" class="form-input tabular" value="${appState.profile?.waistCm || ''}" style="flex:1; min-width:0; padding:7px 9px; font-size:12px;" placeholder="${wi.waistRecommended ? 'Taille cm (reco)' : 'Taille cm (opt.)'}" aria-label="Tour de taille en cm" />
              <button id="btn-save-coach-weighin" type="button" class="btn btn-primary" style="width:auto; flex-shrink:0; padding:8px 12px; font-size:12px; white-space:nowrap;">✓ OK</button>
            </div>
          </div>
        ` : `
          <div class="row-between" style="padding:6px 9px; border-radius:11px; background:rgba(255,255,255,0.025); border:1px solid var(--border); gap:6px;">
            <div class="text-xs muted truncate" style="font-size:11px;">
              ⚖️ ${wi.loggedToday
                ? `<strong style="color:#4ade80;">Pesée faite aujourd’hui ✓</strong> · Prochaine dans ${wi.daysUntil} j`
                : `Prochaine pesée : <strong style="color:var(--fg);">dans ${wi.daysUntil} j</strong> (${wi.nextDateLabel}) · ${wi.freqObj.short}`}
            </div>
            <button id="btn-toggle-weighin-drawer" type="button" class="btn-ghost" style="width:auto; flex-shrink:0; padding:3px 8px; font-size:10.5px;">
              ${uiState.weighInDrawerOpen ? 'Fermer ✕' : '⚙️ Pesée'}
            </button>
          </div>
        `}

        ${c.lastWeighInFeedback && !uiState.weighInDrawerOpen ? `
          <div class="text-xs" style="padding:6px 9px; border-radius:9px; background:rgba(34,197,94,0.09); border:1px solid rgba(34,197,94,0.3); color:#bbf7d0; line-height:1.35;">
            ${escapeHtml(c.lastWeighInFeedback)}
          </div>
        ` : ''}

        ${uiState.weighInDrawerOpen ? `
          <div class="subpanel stack-sm" style="padding:10px; border-color:rgba(56,189,248,0.42);">
            <div class="row-between">
              <span class="text-xs" style="font-weight:900; color:#7dd3fc;">⚖️ Rythme de pesée & suivi Pro</span>
              <button id="btn-close-weighin-drawer" type="button" class="text-xs muted" style="font-weight:800;">✕</button>
            </div>
            <div class="text-xs muted" style="font-size:11px;">1. Fréquence recommandée :</div>
            <div class="grid-3" style="gap:5px;">
              ${WEIGH_IN_FREQS.map(fr => `
                <button type="button" class="chip wi-freq-btn ${c.weighInFreqDays === fr.days ? 'active' : ''}" data-wfreq="${fr.days}" style="padding:6px 4px; font-size:10.5px; text-align:center;">
                  <div style="font-weight:800;">${fr.short}</div>
                  <div style="font-size:9px; opacity:0.8;">${fr.tag}</div>
                </button>
              `).join('')}
            </div>

            ${c.weighInFreqDays !== 30 ? `
              <div class="text-xs muted" style="font-size:11px; margin-top:2px;">2. Jour préféré (à jeun le matin) :</div>
              <div style="display:flex; flex-wrap:wrap; gap:5px;">
                ${WEIGH_IN_DAYS.map(d => `
                  <button type="button" class="chip wi-day-btn ${c.weighInDay === d.idx ? 'active' : ''}" data-wday="${d.idx}" style="padding:4px 9px; font-size:11px;">
                    ${d.short}
                  </button>
                `).join('')}
              </div>
            ` : ''}

            <div class="text-xs muted" style="font-size:11px; margin-top:2px;">3. Enregistrer une pesée maintenant :</div>
            <div style="display:flex; gap:6px; align-items:center;">
              <input id="input-coach-weighin-kg" type="number" step="0.1" min="35" max="250" class="form-input tabular" value="${wi.latestKg}" style="flex:1; min-width:0; padding:7px 9px; font-size:13px; font-weight:800;" placeholder="Poids (kg)" />
              <input id="input-coach-weighin-waist" type="number" step="0.5" min="45" max="200" class="form-input tabular" value="${appState.profile?.waistCm || ''}" style="flex:1; min-width:0; padding:7px 9px; font-size:12px;" placeholder="Taille cm (opt.)" />
              <button id="btn-save-coach-weighin" type="button" class="btn btn-primary" style="width:auto; flex-shrink:0; padding:8px 12px; font-size:12px; white-space:nowrap;">✓ OK</button>
            </div>

            <div class="row-between" style="padding-top:4px; border-top:1px dashed var(--border); gap:6px;">
              <span class="text-xs muted" style="font-size:10px;">Rappel 8h même appli fermée :</span>
              <button id="btn-weighin-ics" type="button" class="btn-ghost" style="width:auto; flex-shrink:0; padding:4px 9px; font-size:10.5px; white-space:nowrap;">
                📅 Ajouter à l’Agenda
              </button>
            </div>
          </div>
        ` : ''}

        <!-- ACTIVE PAIN SUMMARY + CONCRETE ANTI-PAIN SOLUTIONS -->
        ${activePains.length > 0 && !uiState.painDrawerOpen ? `
          <div class="subpanel stack-sm" style="padding:9px 10px; border-color:rgba(251,191,36,0.35); background:rgba(245,158,11,0.06);">
            <div class="row-between" style="gap:6px;">
              <span class="text-xs" style="font-weight:800; color:#fde68a;">
                🩹 Adaptation active${impactedToday.length ? ` (${impactedToday.length} exo${impactedToday.length > 1 ? 's' : ''} adapté${impactedToday.length > 1 ? 's' : ''} aujourd’hui)` : ''}
              </span>
              <button id="btn-clear-all-pains" type="button" class="text-xs muted" style="font-weight:700;">Tout lever ✓</button>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:4px;">
              ${activePains.map(p => `
                <span class="badge" style="font-size:10px; border-color:${p.meta.color}66; color:${p.meta.color};">
                  ${p.zone.icon} ${p.zone.label} · ${p.meta.label}
                </span>
              `).join('')}
            </div>
            <div class="stack-sm" style="gap:5px; padding-top:4px; border-top:1px dashed rgba(255,255,255,0.08);">
              <div class="text-xs" style="font-weight:800; color:#7dd3fc;">💡 Solutions pour ne plus avoir mal :</div>
              ${activePains.slice(0, 2).map(p => `
                <div class="text-xs muted" style="line-height:1.38;">
                  <strong style="color:var(--fg);">${p.zone.icon} ${p.zone.label} :</strong><br/>
                  • <strong>Avant :</strong> ${escapeHtml(p.zone.solutions.before)}<br/>
                  • <strong>Pendant :</strong> ${escapeHtml(p.zone.solutions.during)}<br/>
                  • <strong>Après :</strong> ${escapeHtml(p.zone.solutions.after)}
                </div>
              `).join('')}
            </div>
            <button id="btn-launch-pain-relief-3d" type="button" class="btn btn-secondary" style="padding:8px 10px; font-size:11.5px; color:#86efac; border-color:rgba(34,197,94,0.38);">
              🧘 Lancer le déblocage 3D ciblé (2 min)
            </button>
          </div>
        ` : ''}

        <!-- PAIN SELECTOR DRAWER (10 ZONES + 3 LEVELS + SOLUTIONS) -->
        ${uiState.painDrawerOpen ? `
          <div class="subpanel stack-sm" style="padding:10px; border-color:rgba(251,191,36,0.45);">
            <div class="row-between">
              <span class="text-xs" style="font-weight:900; color:#fde68a;">🩹 Où as-tu mal ? (adapte la séance sans te bloquer)</span>
              <button id="btn-close-pain-drawer" type="button" class="text-xs muted" style="font-weight:800;">✕</button>
            </div>

            <div class="text-xs muted" style="font-size:11px;">1. Choisis l’intensité de la gêne :</div>
            <div class="grid-3" style="gap:5px;">
              ${Object.values(SEVERITY_META).map(s => `
                <button type="button" class="chip pain-sev-btn ${uiState.selectedPainSeverity === s.id ? 'active' : ''}" data-psev="${s.id}" style="padding:6px 4px; font-size:10.5px; text-align:center;">
                  ${s.icon} ${s.label}
                </button>
              `).join('')}
            </div>
            <div class="text-xs muted" style="font-size:10.5px;">
              ${SEVERITY_META[uiState.selectedPainSeverity].desc}
            </div>

            <div class="text-xs muted" style="font-size:11px; margin-top:2px;">2. Touche une ou plusieurs zones :</div>
            <div style="display:flex; flex-wrap:wrap; gap:5px;">
              ${PAIN_ZONES.map(z => {
                const curSev = c.pains[z.id];
                const meta = curSev ? SEVERITY_META[curSev] : null;
                return `
                  <button type="button" class="chip pain-zone-btn ${curSev ? 'active' : ''}" data-pzone="${z.id}" style="padding:5px 8px; font-size:11px; ${meta ? `border-color:${meta.color}; background:${meta.color}22; color:#fff;` : ''}">
                    ${z.icon} ${z.label}${meta ? ` ${meta.icon}` : ''}
                  </button>
                `;
              }).join('')}
            </div>

            ${activePains.length > 0 ? `
              <div class="stack-sm" style="gap:6px; padding-top:6px; border-top:1px solid var(--border);">
                <div class="text-xs" style="font-weight:800; color:#7dd3fc;">💡 Plan anti-douleur personnalisé :</div>
                ${activePains.map(p => `
                  <div style="padding:7px 8px; border-radius:10px; background:rgba(7,8,11,0.55); border:1px solid rgba(255,255,255,0.08);" class="text-xs muted">
                    <div style="font-weight:800; color:${p.meta.color}; margin-bottom:2px;">${p.zone.icon} ${p.zone.fullLabel} · ${p.meta.short}</div>
                    <div>• <strong>Avant :</strong> ${escapeHtml(p.zone.solutions.before)}</div>
                    <div>• <strong>Pendant :</strong> ${escapeHtml(p.zone.solutions.during)}</div>
                    <div>• <strong>Après :</strong> ${escapeHtml(p.zone.solutions.after)}</div>
                  </div>
                `).join('')}
                <div class="grid-2" style="gap:6px;">
                  <button id="btn-launch-pain-relief-3d" type="button" class="btn btn-primary" style="padding:8px; font-size:11.5px;">
                    🧘 Déblocage 3D
                  </button>
                  <button id="btn-clear-all-pains" type="button" class="btn-ghost" style="padding:8px; font-size:11.5px;">
                    ✓ Plus de douleur
                  </button>
                </div>
              </div>
            ` : `
              <div class="text-xs muted" style="font-size:11px;">
                Aucune douleur signalée — ton programme tourne à 100 % de sa capacité !
              </div>
            `}
          </div>
        ` : ''}

        <!-- WEEKLY COACH CHECK-IN DRAWER (5 QUESTIONS -> AUTO NEXT WEEK) -->
        ${uiState.checkinOpen ? `
          <div class="subpanel stack-sm" style="padding:11px; border-color:rgba(255,107,43,0.48); background:linear-gradient(180deg, rgba(255,59,48,0.07), rgba(11,13,18,0.96));">
            <div class="row-between">
              <span class="text-xs" style="font-weight:900; color:#ff8a65;">🧠 Bilan Coach · Préparer la Semaine ${c.weekNumber + 1}</span>
              <button id="btn-close-coach-checkin" type="button" class="text-xs muted" style="font-weight:800;">✕</button>
            </div>

            <div class="text-xs muted" style="font-weight:700;">1. Comment s’est passée ta semaine ?</div>
            <div class="grid-2" style="gap:5px;">
              ${[
                { id: 'easy', l: '😌 Trop facile' },
                { id: 'ok', l: '👌 Bien dosée' },
                { id: 'hard', l: '😓 Difficile' },
                { id: 'exhausted', l: '🥵 Trop dure' }
              ].map(o => `<button type="button" class="chip ci-opt-btn ${f.feel === o.id ? 'active' : ''}" data-ck="feel" data-cv="${o.id}" style="padding:6px; font-size:11px;">${o.l}</button>`).join('')}
            </div>

            <div class="text-xs muted" style="font-weight:700; margin-top:2px;">2. Tes courbatures / récupération ?</div>
            <div class="grid-2" style="gap:5px;">
              ${[
                { id: 'none', l: '🟢 Nickel' },
                { id: 'light', l: '🟡 Légères' },
                { id: 'strong', l: '🟠 Fortes' },
                { id: 'very_strong', l: '🔴 Épuisé' }
              ].map(o => `<button type="button" class="chip ci-opt-btn ${f.soreness === o.id ? 'active' : ''}" data-ck="soreness" data-cv="${o.id}" style="padding:6px; font-size:11px;">${o.l}</button>`).join('')}
            </div>

            <div class="text-xs muted" style="font-weight:700; margin-top:2px;">3. Énergie & sommeil cette semaine ?</div>
            <div class="grid-3" style="gap:5px;">
              ${[
                { id: 'high', l: '⚡ Au top' },
                { id: 'ok', l: '🙂 Normal' },
                { id: 'low', l: '🪫 Fatigué' }
              ].map(o => `<button type="button" class="chip ci-opt-btn ${f.energy === o.id ? 'active' : ''}" data-ck="energy" data-cv="${o.id}" style="padding:6px 4px; font-size:11px; text-align:center;">${o.l}</button>`).join('')}
            </div>

            <div class="text-xs muted" style="font-weight:700; margin-top:2px;">4. Tes séries & charges ?</div>
            <div class="grid-3" style="gap:5px;">
              ${[
                { id: 'margin', l: '💪 Marge' },
                { id: 'ok', l: '✓ Pile bien' },
                { id: 'struggle', l: '⚠️ Dur' }
              ].map(o => `<button type="button" class="chip ci-opt-btn ${f.sets === o.id ? 'active' : ''}" data-ck="sets" data-cv="${o.id}" style="padding:6px 4px; font-size:11px; text-align:center;">${o.l}</button>`).join('')}
            </div>

            <div class="text-xs muted" style="font-weight:700; margin-top:2px;">5. Ton envie pour la semaine prochaine ?</div>
            <div class="grid-2" style="gap:5px;">
              ${[
                { id: 'steady', l: '⚖️ Garder ce rythme' },
                { id: 'up', l: '📈 Monter d’un cran' },
                { id: 'cool', l: '🌿 Semaine plus cool' },
                { id: 'drop', l: '🔥 Tester 1 dégressif' }
              ].map(o => `<button type="button" class="chip ci-opt-btn ${f.wish === o.id ? 'active' : ''}" data-ck="wish" data-cv="${o.id}" style="padding:6px; font-size:11px;">${o.l}</button>`).join('')}
            </div>

            ${preview ? `
              <div style="padding:9px 10px; border-radius:12px; background:rgba(7,8,11,0.72); border:1px solid rgba(255,107,43,0.4);" class="stack-sm">
                <div class="text-xs" style="font-weight:900; color:#fff;">📋 Plan proposé · Semaine ${preview.nextWeek}</div>
                <div class="text-xs" style="font-weight:800; color:var(--ember);">${escapeHtml(preview.headline)}</div>
                ${preview.bullets.map(b => `<div class="text-xs muted" style="display:flex; gap:6px;"><span>•</span><span>${escapeHtml(b)}</span></div>`).join('')}
              </div>
              <button id="btn-apply-coach-checkin" type="button" class="btn btn-primary" style="padding:11px; font-size:13px;">
                ✓ Appliquer le programme Semaine ${preview.nextWeek}
              </button>
            ` : ''}

            <div style="padding-top:6px; border-top:1px dashed var(--border);">
              <div class="text-xs muted" style="font-size:10.5px; margin-bottom:5px;">Ou choisir mon niveau manuellement :</div>
              <div style="display:flex; flex-wrap:wrap; gap:4px;">
                ${Object.values(COACH_LEVELS).map(l => `
                  <button type="button" class="chip coach-lvl-btn ${c.level === l.level ? 'active' : ''}" data-clvl="${l.level}" style="padding:4px 7px; font-size:10.5px;">
                    Niv.${l.level} ${l.short}
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
        ` : ''}
      </section>
    `;
  }

  function bindCoachHomeEvents(ctx) {
    const c = ensureCoachState(ctx.appState);

    const ciBtn = document.getElementById('btn-toggle-coach-checkin');
    const ciClose = document.getElementById('btn-close-coach-checkin');
    const toggleCi = () => {
      uiState.checkinOpen = !uiState.checkinOpen;
      if (uiState.checkinOpen) uiState.painDrawerOpen = false;
      ctx.rerenderToday();
    };
    if (ciBtn) ciBtn.addEventListener('click', toggleCi);
    if (ciClose) ciClose.addEventListener('click', () => { uiState.checkinOpen = false; ctx.rerenderToday(); });

    const pBtn = document.getElementById('btn-toggle-pain-drawer');
    const pClose = document.getElementById('btn-close-pain-drawer');
    const togglePain = () => {
      uiState.painDrawerOpen = !uiState.painDrawerOpen;
      if (uiState.painDrawerOpen) uiState.checkinOpen = false;
      ctx.rerenderToday();
    };
    if (pBtn) pBtn.addEventListener('click', togglePain);
    if (pClose) pClose.addEventListener('click', () => { uiState.painDrawerOpen = false; ctx.rerenderToday(); });

    document.querySelectorAll('.pain-sev-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.selectedPainSeverity = btn.dataset.psev || 'mild';
        ctx.rerenderToday();
      });
    });

    document.querySelectorAll('.pain-zone-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const zId = btn.dataset.pzone;
        if (!PAIN_MAP[zId]) return;
        if (c.pains[zId] === uiState.selectedPainSeverity) {
          delete c.pains[zId];
        } else {
          c.pains[zId] = uiState.selectedPainSeverity;
        }
        applyCoachLevelToAllExercises(ctx.appState, ctx.EXERCISES);
        ctx.saveState();
        if (ctx.soundSetDone) ctx.soundSetDone();
        ctx.rerenderToday();
      });
    });

    const clearPainBtn = document.getElementById('btn-clear-all-pains');
    if (clearPainBtn) {
      clearPainBtn.addEventListener('click', () => {
        c.pains = {};
        applyCoachLevelToAllExercises(ctx.appState, ctx.EXERCISES);
        ctx.saveState();
        if (ctx.soundSetDone) ctx.soundSetDone();
        ctx.rerenderToday();
      });
    }

    const reliefBtn = document.getElementById('btn-launch-pain-relief-3d');
    if (reliefBtn && ctx.startGuidedRecovery) {
      reliefBtn.addEventListener('click', () => {
        const activePains = getActivePainEntries(ctx.appState);
        const zones = [];
        activePains.forEach(p => (p.zone.recoveryZones || []).forEach(rz => { if (!zones.includes(rz)) zones.push(rz); }));
        ctx.startGuidedRecovery('recovery', zones.length ? zones : ['back', 'shoulders'], 'today', {
          title: 'Déblocage Anti-Douleur 3D'
        });
      });
    }

    document.querySelectorAll('.ci-opt-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.checkinForm[btn.dataset.ck] = btn.dataset.cv;
        ctx.rerenderToday();
      });
    });

    const applyBtn = document.getElementById('btn-apply-coach-checkin');
    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        const res = computeWeeklyAdaptation(ctx.appState, uiState.checkinForm);
        applyWeeklyAdaptation(ctx.appState, ctx.EXERCISES, res, uiState.checkinForm);
        uiState.checkinOpen = false;
        ctx.saveState();
        if (ctx.soundSetDone) ctx.soundSetDone();
        ctx.rerenderToday();
      });
    }

    document.querySelectorAll('.coach-lvl-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const lv = Number(btn.dataset.clvl) || 1;
        c.level = COACH_LEVELS[lv] ? lv : 1;
        c.deloadActive = false;
        c.lastSummary = `Semaine ${c.weekNumber} · ${COACH_LEVELS[c.level].badge} activé manuellement.`;
        applyCoachLevelToAllExercises(ctx.appState, ctx.EXERCISES);
        ctx.saveState();
        if (ctx.soundSetDone) ctx.soundSetDone();
        ctx.rerenderToday();
      });
    });

    // Suivi Pesée Pro (v30)
    const wiToggle = document.getElementById('btn-toggle-weighin-drawer');
    const wiClose = document.getElementById('btn-close-weighin-drawer');
    if (wiToggle) {
      wiToggle.addEventListener('click', () => {
        uiState.weighInDrawerOpen = !uiState.weighInDrawerOpen;
        if (uiState.weighInDrawerOpen) {
          uiState.checkinOpen = false;
          uiState.painDrawerOpen = false;
        }
        ctx.rerenderToday();
      });
    }
    if (wiClose) {
      wiClose.addEventListener('click', () => {
        uiState.weighInDrawerOpen = false;
        ctx.rerenderToday();
      });
    }

    document.querySelectorAll('.wi-freq-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = Number(btn.dataset.wfreq);
        if ([7, 14, 30].includes(d)) {
          c.weighInFreqDays = d;
          ctx.saveState();
          ctx.rerenderToday();
        }
      });
    });

    document.querySelectorAll('.wi-day-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = Number(btn.dataset.wday);
        if (!Number.isNaN(d) && d >= 0 && d <= 6) {
          c.weighInDay = d;
          ctx.saveState();
          ctx.rerenderToday();
        }
      });
    });

    const saveWiBtn = document.getElementById('btn-save-coach-weighin');
    if (saveWiBtn) {
      saveWiBtn.addEventListener('click', () => {
        const kgVal = document.getElementById('input-coach-weighin-kg')?.value;
        const waistVal = document.getElementById('input-coach-weighin-waist')?.value;
        const res = logProWeighIn(ctx.appState, kgVal, waistVal);
        if (res) {
          uiState.weighInDrawerOpen = false;
          if (ctx.markTodayActive) ctx.markTodayActive();
          ctx.saveState();
          if (ctx.soundSetDone) ctx.soundSetDone();
          ctx.rerenderToday();
        }
      });
    }

    const wiIcsBtn = document.getElementById('btn-weighin-ics');
    if (wiIcsBtn) {
      wiIcsBtn.addEventListener('click', () => {
        downloadWeighInCalendarIcs(c.weighInFreqDays, c.weighInDay);
      });
    }
  }

  return {
    COACH_LEVELS,
    SEVERITY_META,
    PAIN_ZONES,
    WEIGH_IN_FREQS,
    WEIGH_IN_DAYS,
    ensureCoachState,
    getWeighInStatus,
    logProWeighIn,
    downloadWeighInCalendarIcs,
    getActivePainEntries,
    getRecommendedModeForExercise,
    getDropStageCount,
    getExercisePainAdaptation,
    applyCoachLevelToAllExercises,
    computeWeeklyAdaptation,
    applyWeeklyAdaptation,
    renderCoachHomeCard,
    bindCoachHomeEvents
  };
})();
