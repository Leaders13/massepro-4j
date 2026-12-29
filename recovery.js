/* FORGE — Module Anti-Courbatures, Échauffement & Mobilité Guidée (v23) :
   - Diagnostic SOS Courbatures par zones douloureuses + intensité (Légères / Moyennes / Fortes reprise)
   - Détection automatique des conflits avec la séance du jour ou de demain (tous programmes : 4j, 3j, PPL 5j, Femme 3j)
   - Checklist anti-courbatures reliée à l'hydratation et au jeûne/OMAD
   - Lecteur guidé Plein Écran (chrono, voix coach, bascule Gauche/Droite auto, posture SVG animée, rythme respiratoire)
   - Utilisable en 3 modes : Échauffement express (2 min), Retour au calme post-séance (3 min), SOS Courbatures (4-5 min) */
window.FORGE_RECOVERY = (() => {
  'use strict';

  const ZONES = [
    { id: 'quads', icon: '🦵', label: 'Cuisses', full: 'Quadriceps & hanches' },
    { id: 'glutes_hams', icon: '🍑', label: 'Fessiers / Ischios', full: 'Fessiers & ischio-jambiers' },
    { id: 'chest', icon: '🫁', label: 'Pecs', full: 'Pectoraux & cage thoracique' },
    { id: 'back', icon: '🧗', label: 'Dos', full: 'Grand dorsal & lombaires' },
    { id: 'shoulders', icon: '💪', label: 'Épaules', full: 'Deltoïdes & coiffe' },
    { id: 'arms', icon: '🦾', label: 'Bras', full: 'Biceps, triceps & avant-bras' },
    { id: 'calves', icon: '🦶', label: 'Mollets', full: 'Mollets & chevilles' }
  ];

  const INTENSITIES = [
    { id: 'mild', icon: '🙂', label: 'Légères', desc: 'Petite raideur normale — feu vert pour bouger.' },
    { id: 'moderate', icon: '😣', label: 'Moyennes', desc: 'Muscle tendu — mobilité douce + flux sanguin recommandés.' },
    { id: 'severe', icon: '🔥', label: 'Fortes (reprise)', desc: 'Grosses courbatures — zéro étirement forcé, priorité circulation & récup !' }
  ];

  const PROTOCOL_CHECKS = [
    { id: 'rec_walk', icon: '🚶', label: '10 min de marche douce (relance la circulation sanguine)' },
    { id: 'rec_shower', icon: '🚿', label: 'Douche contrastée : 1 min chaud / 30 s frais (×3)' },
    { id: 'rec_elect', icon: '💧', label: 'Eau + pincée de sel / magnésium (anti-crampes)' },
    { id: 'rec_massage', icon: '🎾', label: 'Auto-massage lent 2 min sur la zone (sans forcer)' }
  ];

  const MOVES = {
    // --- WARMUP DYNAMIC MOVES ---
    wu_shoulders: {
      id: 'wu_shoulders', zone: 'shoulders', kind: 'warmup', bilateral: false, durationSec: 35,
      name: 'Rotations épaules & ouvertures',
      target: 'Épaules · Pectoraux · Omoplates',
      img: 'assets/img/rec_wu_shoulders.webp?v=24',
      primaryMuscles: ['Deltoïdes', 'Pectoraux'],
      secondaryMuscles: ['Omoplates', 'Coiffe'],
      phases: ['Fermeture avant', 'Ouverture poitrine'],
      cue: 'Grands cercles contrôlés vers l’arrière (15 s) puis ouvertures bras écartés pour réveiller les pectoraux.',
      breath: 'Respiration fluide et régulière'
    },
    wu_scapula: {
      id: 'wu_scapula', zone: 'back', kind: 'warmup', bilateral: false, durationSec: 35,
      name: 'Tirages à vide & omoplates',
      target: 'Grand dorsal · Trapèzes · Biceps',
      img: 'assets/img/rec_wu_scapula.webp?v=24',
      primaryMuscles: ['Grand dorsal', 'Rhomboïdes'],
      secondaryMuscles: ['Deltoïdes post.', 'Trapèzes'],
      phases: ['Bras relâchés', 'Tirage coudes arrière'],
      cue: 'Buste légèrement penché, tire les coudes en arrière en serrant fort les omoplates 1 seconde à chaque rep.',
      breath: 'Expire en tirant les coudes'
    },
    wu_hips: {
      id: 'wu_hips', zone: 'glutes_hams', kind: 'warmup', bilateral: false, durationSec: 35,
      name: 'Cercles de hanches & chevilles',
      target: 'Hanches · Fessiers · Chevilles',
      img: 'assets/img/rec_wu_hips.webp?v=24',
      primaryMuscles: ['Fléchisseurs hanche', 'Fessiers'],
      secondaryMuscles: ['Lombaires', 'Gainage'],
      phases: ['Bascule gauche', 'Rotation droite'],
      cue: 'Mains sur les hanches, fais de grands cercles lents du bassin dans les deux sens puis déroule les chevilles.',
      breath: 'Respiration calme, relâche les lombaires'
    },
    wu_squats: {
      id: 'wu_squats', zone: 'quads', kind: 'warmup', bilateral: false, durationSec: 35,
      name: '10 Squats lents au poids du corps',
      target: 'Quadriceps · Genoux · Fessiers',
      img: 'assets/img/rec_wu_squats.webp?v=24',
      primaryMuscles: ['Quadriceps', 'Fessiers'],
      secondaryMuscles: ['Mollets', 'Gainage'],
      phases: ['Debout gainé', 'Descente contrôlée'],
      cue: 'Descends doucement sur 2 secondes, genoux alignés aux pointes de pieds, remonte sans à-coup pour lubrifier les genoux.',
      breath: 'Inspire en descendant · Expire en remontant'
    },
    wu_arms: {
      id: 'wu_arms', zone: 'arms', kind: 'warmup', bilateral: false, durationSec: 30,
      name: 'Flexions coudes & poignets',
      target: 'Coudes · Biceps · Triceps · Poignets',
      img: 'assets/img/rec_wu_arms.webp?v=24',
      primaryMuscles: ['Biceps', 'Avant-bras'],
      secondaryMuscles: ['Triceps', 'Coudes'],
      phases: ['Extension basse', 'Flexion coudes'],
      cue: 'Rotations douces des poignets puis flexions/extensions rapides à vide pour chauffer les tendons des coudes.',
      breath: 'Fluide et relâché'
    },

    // --- RECOVERY / COOLDOWN MOVES (GENTLE MOBILITY & CIRCULATION) ---
    rec_quads: {
      id: 'rec_quads', zone: 'quads', kind: 'recovery', bilateral: true, durationSec: 35,
      name: 'Fente du chevalier (poussée douce)',
      target: 'Quadriceps · Fléchisseurs de hanche',
      img: 'assets/img/rec_knight_lunge.webp?v=24',
      primaryMuscles: ['Quadriceps', 'Psoas / Hanche'],
      secondaryMuscles: ['Fessiers'],
      phases: ['Position départ', 'Poussée douce bassin'],
      cue: 'Un genou au sol (sur tapis), contracte légèrement le fessier et avance le bassin sans cambrer le bas du dos. Étirement doux à 5/10.',
      breath: 'Inspire 4 s · Expire 6 s en relâchant la hanche'
    },
    rec_glutes: {
      id: 'rec_glutes', zone: 'glutes_hams', kind: 'recovery', bilateral: true, durationSec: 40,
      name: 'Posture du 4 au sol (Fessiers)',
      target: 'Fessiers · Piriforme · Bas du dos',
      img: 'assets/img/rec_figure_four.webp?v=24',
      primaryMuscles: ['Grand fessier', 'Piriforme'],
      secondaryMuscles: ['Lombaires'],
      phases: ['Cheville sur genou', 'Traction douce cuisse'],
      cue: 'Allongé sur le dos, pose une cheville sur le genou opposé et ramène doucement la cuisse vers toi. Zéro douleur dans le genou.',
      breath: 'Inspire 4 s · Expire 6 s pour relâcher le fessier'
    },
    rec_hams: {
      id: 'rec_hams', zone: 'glutes_hams', kind: 'recovery', bilateral: true, durationSec: 35,
      name: 'Bascule ischios douce (talon avant)',
      target: 'Ischio-jambiers · Chaîne postérieure',
      img: 'assets/img/rec_hamstring_hinge.webp?v=24',
      primaryMuscles: ['Ischio-jambiers'],
      secondaryMuscles: ['Mollets', 'Fessiers'],
      phases: ['Talon avant droit', 'Bascule dos plat'],
      cue: 'Debout ou assis au bord d’un banc, jambe tendue devant talon au sol, penche le buste DOS PLAT jusqu’à sentir un étirement doux.',
      breath: 'Expire doucement en allongeant la nuque'
    },
    rec_chest: {
      id: 'rec_chest', zone: 'chest', kind: 'recovery', bilateral: true, durationSec: 35,
      name: 'Ouverture pectorale au mur',
      target: 'Pectoraux · Deltoïde antérieur',
      img: 'assets/img/rec_wall_pec.webp?v=24',
      primaryMuscles: ['Pectoraux'],
      secondaryMuscles: ['Deltoïde antérieur'],
      phases: ['Appui coude 90°', 'Rotation douce buste'],
      cue: 'Avant-bras posé contre un mur ou montant de porte (coude à 90°), tourne doucement le buste à l’opposé sans forcer sur l’épaule.',
      breath: 'Inspire en ouvrant la cage · Expire lentement'
    },
    rec_back_child: {
      id: 'rec_back_child', zone: 'back', kind: 'recovery', bilateral: false, durationSec: 45,
      name: 'Posture de l’enfant étirée',
      target: 'Grand dorsal · Lombaires · Épaules',
      img: 'assets/img/rec_child_pose.webp?v=24',
      primaryMuscles: ['Grand dorsal', 'Lombaires'],
      secondaryMuscles: ['Épaules'],
      phases: ['À genoux mains avant', 'Étirement complet sol'],
      cue: 'À genoux, fesses vers les talons, avance les mains loin devant au sol et laisse la poitrine fondre doucement vers le tapis.',
      breath: 'Inspire dans les côtes · Expire 6 s à fond'
    },
    rec_back_catcow: {
      id: 'rec_back_catcow', zone: 'back', kind: 'recovery', bilateral: false, durationSec: 40,
      name: 'Chat / Vache lent (décompression)',
      target: 'Colonne vertébrale · Lombaires · Dos',
      img: 'assets/img/rec_cat_cow.webp?v=24',
      primaryMuscles: ['Colonne', 'Lombaires'],
      secondaryMuscles: ['Abdos', 'Trapèzes'],
      phases: ['Dos rond (Chat)', 'Dos creux doux (Vache)'],
      cue: 'À quatre pattes, arrondis doucement le dos en expirant puis creuse légèrement en inspirant. Idéal pour débloquer le dos courbaturé.',
      breath: 'Synchronise chaque mouvement sur ta respiration'
    },
    rec_shoulders: {
      id: 'rec_shoulders', zone: 'shoulders', kind: 'recovery', bilateral: true, durationSec: 30,
      name: 'Bras croisé & épaule basse',
      target: 'Deltoïde postérieur · Trapèzes',
      img: 'assets/img/rec_cross_shoulder.webp?v=24',
      primaryMuscles: ['Deltoïde postérieur'],
      secondaryMuscles: ['Trapèzes'],
      phases: ['Bras tendu devant', 'Pression douce poitrine'],
      cue: 'Passe un bras devant ta poitrine, maintiens-le doucement avec l’autre avant-bras tout en gardant l’épaule bien basse.',
      breath: 'Relâche la nuque à chaque expiration'
    },
    rec_arms_triceps: {
      id: 'rec_arms_triceps', zone: 'arms', kind: 'recovery', bilateral: true, durationSec: 30,
      name: 'Relâchement Triceps & Biceps',
      target: 'Triceps · Biceps · Avant-bras',
      img: 'assets/img/rec_arm_stretch.webp?v=24',
      primaryMuscles: ['Triceps', 'Biceps'],
      secondaryMuscles: ['Avant-bras'],
      phases: ['Triceps nuque (15 s)', 'Biceps paume avant (15 s)'],
      cue: 'Main derrière la nuque (coude vers le ciel) pendant 15 s puis bras tendu devant paume ouverte vers le bas 15 s.',
      breath: 'Respire calmement sans bloquer les épaules'
    },
    rec_calves: {
      id: 'rec_calves', zone: 'calves', kind: 'recovery', bilateral: true, durationSec: 35,
      name: 'Étirement mollet en appui mur',
      target: 'Mollets · Tendon d’Achille · Chevilles',
      img: 'assets/img/rec_calf_wall.webp?v=24',
      primaryMuscles: ['Mollets (Gastrocnémien)'],
      secondaryMuscles: ['Tendon d’Achille'],
      phases: ['Appui mur départ', 'Poussée hanches avant'],
      cue: 'Mains contre un mur, une jambe reculée talon plaqué au sol : pousse doucement les hanches vers l’avant. Parfait après le tapis 15 % !',
      breath: 'Inspire 4 s · Expire 6 s talon ancré'
    },
    rec_flush: {
      id: 'rec_flush', zone: 'quads', kind: 'recovery', bilateral: false, durationSec: 40,
      name: 'Secousses & mobilisation douce',
      target: 'Circulation sanguine · Drainage courbatures',
      img: 'assets/img/rec_gentle_march.webp?v=24',
      primaryMuscles: ['Quadriceps', 'Hanches'],
      secondaryMuscles: ['Mollets', 'Circulation'],
      phases: ['Montée genou gauche', 'Montée genou droit'],
      cue: 'Marche sur place souplement en balançant les bras et secouant doucement les cuisses pour faire circuler le sang neuf.',
      breath: 'Ample, détendue, zéro tension'
    }
  };

  // Active player state (ephemeral)
  let player = null;
  let playerInterval = null;
  let playerCtx = null;

  function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function ensureRecoveryState(appState) {
    if (!appState.recovery || typeof appState.recovery !== 'object') {
      appState.recovery = {};
    }
    const rec = appState.recovery;
    if (!Array.isArray(rec.soreZones)) rec.soreZones = [];
    if (!['mild', 'moderate', 'severe'].includes(rec.intensity)) rec.intensity = 'moderate';
    if (typeof rec.updatedAt !== 'number') rec.updatedAt = null;
    if (!rec.checksByDate || typeof rec.checksByDate !== 'object') rec.checksByDate = {};
    if (typeof rec.sessionsDone !== 'number') rec.sessionsDone = 0;
    if (!Array.isArray(rec.history)) rec.history = [];

    // Expire soreness automatically after 72h so stale warnings don't linger forever
    if (rec.updatedAt && (Date.now() - rec.updatedAt) > 72 * 3600000) {
      rec.soreZones = [];
      rec.updatedAt = null;
    }
    return rec;
  }

  function stopPlayer() {
    if (playerInterval) {
      clearInterval(playerInterval);
      playerInterval = null;
    }
    player = null;
  }

  /** Detect which recovery zones a workout day targets across ALL programs (4j, 3j, PPL, Femme) */
  function detectPlanZones(dayObj, EXERCISES) {
    if (!dayObj || !Array.isArray(dayObj.exercises)) return ['quads', 'back'];
    const found = new Set();
    dayObj.exercises.forEach(item => {
      const ex = EXERCISES && EXERCISES[item.exerciseId];
      const id = item.exerciseId || '';
      const txt = `${id} ${ex ? `${ex.category} ${(ex.primaryMuscles || []).join(' ')}` : ''}`.toLowerCase();
      if (txt.includes('squat') || txt.includes('leg_press') || txt.includes('leg_extension') || txt.includes('quadriceps') || txt.includes('lunge')) {
        found.add('quads');
      }
      if (txt.includes('romanian') || txt.includes('leg_curl') || txt.includes('lunge') || txt.includes('fessier') || txt.includes('ischio') || txt.includes('squat')) {
        found.add('glutes_hams');
      }
      if (txt.includes('bench') || txt.includes('incline') || txt.includes('fly') || txt.includes('pector')) {
        found.add('chest');
      }
      if (txt.includes('row') || txt.includes('pullup') || txt.includes('pulldown') || txt.includes('dorsal') || txt.includes('dos')) {
        found.add('back');
      }
      if (txt.includes('overhead') || txt.includes('épaule') || txt.includes('delto')) {
        found.add('shoulders');
      }
      if (txt.includes('biceps') || txt.includes('triceps') || (txt.includes('curl') && !txt.includes('leg_curl'))) {
        found.add('arms');
      }
      if (txt.includes('calf') || txt.includes('mollet')) {
        found.add('calves');
      }
    });
    return found.size ? Array.from(found) : ['quads', 'back'];
  }

  /** Build smart sequence of guided steps for Warmup (2 min), Cooldown (3 min) or SOS Courbatures (4-5 min) */
  function buildSequence(mode, zoneIds) {
    const zones = (Array.isArray(zoneIds) && zoneIds.length) ? zoneIds : ['quads', 'glutes_hams', 'back'];
    const rawMoves = [];
    const seen = new Set();
    const pushMove = (m) => {
      if (!m || seen.has(m.id)) return;
      seen.add(m.id);
      rawMoves.push(m);
    };

    if (mode === 'warmup') {
      const hasUpper = zones.some(z => ['chest', 'back', 'shoulders', 'arms'].includes(z));
      const hasLower = zones.some(z => ['quads', 'glutes_hams', 'calves'].includes(z));
      if (hasUpper) {
        pushMove(MOVES.wu_shoulders);
        pushMove(MOVES.wu_scapula);
        if (!hasLower) pushMove(MOVES.wu_arms);
      }
      if (hasLower) {
        pushMove(MOVES.wu_hips);
        pushMove(MOVES.wu_squats);
      }
      if (rawMoves.length < 3) pushMove(MOVES.wu_shoulders);
    } else if (mode === 'cooldown') {
      // Max 4 gentle targeted moves (~3 min)
      const map = {
        quads: MOVES.rec_quads,
        glutes_hams: MOVES.rec_glutes,
        chest: MOVES.rec_chest,
        back: MOVES.rec_back_child,
        shoulders: MOVES.rec_shoulders,
        arms: MOVES.rec_arms_triceps,
        calves: MOVES.rec_calves
      };
      zones.forEach(z => { if (rawMoves.length < 3) pushMove(map[z]); });
      if (rawMoves.length < 3) pushMove(MOVES.rec_back_child);
      if (rawMoves.length < 3) pushMove(MOVES.rec_calves);
    } else {
      // SOS Courbatures: start with gentle circulation flush, then targeted gentle mobility
      pushMove(MOVES.rec_flush);
      const map = {
        quads: [MOVES.rec_quads],
        glutes_hams: [MOVES.rec_glutes, MOVES.rec_hams],
        chest: [MOVES.rec_chest],
        back: [MOVES.rec_back_child, MOVES.rec_back_catcow],
        shoulders: [MOVES.rec_shoulders],
        arms: [MOVES.rec_arms_triceps],
        calves: [MOVES.rec_calves]
      };
      zones.forEach(z => {
        (map[z] || []).forEach(m => { if (rawMoves.length < 6) pushMove(m); });
      });
      if (rawMoves.length < 3) pushMove(MOVES.rec_back_catcow);
    }

    // Expand bilateral moves into explicit Left / Right steps for hands-free coaching
    const steps = [];
    rawMoves.forEach(m => {
      if (m.bilateral) {
        const sideSec = mode === 'cooldown' ? Math.min(30, m.durationSec) : m.durationSec;
        steps.push({ ...m, side: 'Côté gauche', durationSec: sideSec });
        steps.push({ ...m, side: 'Côté droit', durationSec: sideSec });
      } else {
        steps.push({ ...m, side: 'Deux côtés', durationSec: m.durationSec });
      }
    });
    return steps;
  }

  /** Get coach warning when active soreness overlaps a specific workout day */
  function getWorkoutSorenessAdvice(appState, dayObj, EXERCISES) {
    const rec = ensureRecoveryState(appState);
    if (!rec.soreZones.length || !dayObj || dayObj.type !== 'workout') return null;
    const planZones = detectPlanZones(dayObj, EXERCISES);
    const overlap = rec.soreZones.filter(z => planZones.includes(z));
    if (!overlap.length) return null;

    const names = overlap.map(id => ZONES.find(z => z.id === id)?.label || id).join(', ');
    if (rec.intensity === 'severe') {
      return {
        level: 'severe',
        overlap,
        title: `🔥 Courbatures fortes détectées (${names})`,
        text: 'Tu viens de reprendre ou les muscles brûlent encore : prolonge l’échauffement (+2 min) et démarre 10–15 % plus léger sur la 1re série (ou privilégie la mobilité douce aujourd’hui).'
      };
    }
    if (rec.intensity === 'moderate') {
      return {
        level: 'moderate',
        overlap,
        title: `🩹 Courbatures moyennes sur ${names}`,
        text: 'Fais bien les 2 min d’échauffement guidé avant de charger : une fois le sang arrivé dans le muscle, la raideur va nettement diminuer.'
      };
    }
    return {
      level: 'mild',
      overlap,
      title: `🙂 Petites courbatures sur ${names}`,
      text: 'Feu vert pour ta séance ! L’échauffement progressif va vite réveiller les fibres.'
    };
  }

  /** Check today & tomorrow's workout in active program for SOS Courbatures coaching box */
  function getUpcomingConflictAdvice(appState, weekPlan, EXERCISES) {
    const rec = ensureRecoveryState(appState);
    if (!rec.soreZones.length || !Array.isArray(weekPlan)) return null;
    const todayIdx = new Date().getDay();
    const tomorrowIdx = (todayIdx + 1) % 7;
    const todayPlan = weekPlan.find(d => d.dayIndex === todayIdx);
    const tomorrowPlan = weekPlan.find(d => d.dayIndex === tomorrowIdx);

    const checkDay = (plan, whenLabel) => {
      if (!plan || plan.type !== 'workout') return null;
      const pZones = detectPlanZones(plan, EXERCISES);
      const overlap = rec.soreZones.filter(z => pZones.includes(z));
      if (!overlap.length) return null;
      const names = overlap.map(id => ZONES.find(z => z.id === id)?.label || id).join(' · ');
      if (rec.intensity === 'severe') {
        return {
          level: 'warn',
          text: `⚠️ ${whenLabel} (${plan.title}) sollicite ${names} : si ça tire encore fort, baisse tes charges de 10–15 % ou décale d’un jour — en reprise, c’est comme ça qu’on progresse sans se blesser !`
        };
      }
      if (rec.intensity === 'moderate') {
        return {
          level: 'info',
          text: `💡 ${whenLabel} (${plan.title}) travaille ${names} : garde bien les 2 min d’échauffement articulaire et reste fluide sur les premières séries.`
        };
      }
      return {
        level: 'ok',
        text: `✅ ${whenLabel} (${plan.title}) : petites courbatures sur ${names}, aucun souci pour t’entraîner normalement.`
      };
    };

    return checkDay(todayPlan, 'Ta séance d’aujourd’hui') || checkDay(tomorrowPlan, 'Ta séance de demain') || {
      level: 'ok',
      text: rec.intensity === 'severe'
        ? '✅ Bonne nouvelle : les muscles très courbaturés ne sont pas au programme immédiat. Profite de la mobilité douce + eau + magnésium !'
        : '✅ Aucun conflit avec ta prochaine séance — fais la routine mobilité douce de 4 min pour accélérer la récup.'
    };
  }

  /** Clean, dark-studio animated SVG posture visualizer (100% offline, sharp on mobile) */
  function renderPoseSvg(poseKey) {
    const glow = '#f43f5e';
    const body = '#e2e8f0';
    const dim = '#64748b';
    const accent = '#38bdf8';

    const drawings = {
      knight_lunge: `
        <line x1="20" y1="126" x2="200" y2="126" stroke="${dim}" stroke-width="2" stroke-dasharray="4 4"/>
        <g class="rec-anim-sway">
          <circle cx="110" cy="36" r="11" fill="none" stroke="${body}" stroke-width="3.5"/>
          <line x1="110" y1="47" x2="108" y2="86" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <path d="M108 58 L126 78 L112 88" fill="none" stroke="${body}" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M108 86 L146 86 L146 124" fill="none" stroke="${body}" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M108 86 L82 122 L52 122" fill="none" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>
          <circle cx="95" cy="103" r="11" fill="${glow}" opacity="0.28" class="rec-pulse-dot"/>
        </g>
        <path d="M118 76 L136 76" stroke="${accent}" stroke-width="2.5" stroke-linecap="round" marker-end="url(#recArrow)"/>`,
      figure_four: `
        <line x1="18" y1="124" x2="202" y2="124" stroke="${dim}" stroke-width="2"/>
        <g class="rec-anim-breathe">
          <circle cx="48" cy="110" r="10" fill="none" stroke="${body}" stroke-width="3.5"/>
          <line x1="58" y1="114" x2="112" y2="116" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <path d="M112 116 L136 80 L172 90" fill="none" stroke="${body}" stroke-width="4.2" stroke-linecap="round"/>
          <path d="M112 116 L128 96 L152 82" fill="none" stroke="${glow}" stroke-width="4.8" stroke-linecap="round"/>
          <path d="M74 114 L118 92" fill="none" stroke="${body}" stroke-width="3" stroke-linecap="round"/>
          <circle cx="118" cy="108" r="12" fill="${glow}" opacity="0.3" class="rec-pulse-dot"/>
        </g>`,
      hamstring_hinge: `
        <line x1="20" y1="126" x2="200" y2="126" stroke="${dim}" stroke-width="2"/>
        <g class="rec-anim-sway">
          <circle cx="132" cy="54" r="10" fill="none" stroke="${body}" stroke-width="3.5"/>
          <line x1="125" y1="62" x2="92" y2="82" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <path d="M92 82 L84 106 L88 125" fill="none" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <path d="M92 82 L148 123" fill="none" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>
          <path d="M114 70 L132 98" fill="none" stroke="${body}" stroke-width="3" stroke-linecap="round"/>
          <circle cx="120" cy="102" r="11" fill="${glow}" opacity="0.28" class="rec-pulse-dot"/>
        </g>`,
      wall_pec: `
        <line x1="160" y1="20" x2="160" y2="128" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
        <g class="rec-anim-sway">
          <circle cx="104" cy="38" r="10" fill="none" stroke="${body}" stroke-width="3.5"/>
          <line x1="104" y1="48" x2="104" y2="90" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <path d="M104 58 L142 58 L158 38" fill="none" stroke="${glow}" stroke-width="4.8" stroke-linecap="round"/>
          <path d="M104 58 L82 78" fill="none" stroke="${body}" stroke-width="3.4" stroke-linecap="round"/>
          <path d="M104 90 L92 126 M104 90 L118 126" fill="none" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <circle cx="122" cy="58" r="11" fill="${glow}" opacity="0.3" class="rec-pulse-dot"/>
        </g>`,
      child_pose: `
        <line x1="18" y1="122" x2="202" y2="122" stroke="${dim}" stroke-width="2"/>
        <g class="rec-anim-breathe">
          <circle cx="118" cy="108" r="9.5" fill="none" stroke="${body}" stroke-width="3.5"/>
          <path d="M58 118 L82 118 L76 96 Q98 84 120 100" fill="none" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>
          <path d="M114 98 L168 118" fill="none" stroke="${body}" stroke-width="3.8" stroke-linecap="round"/>
          <circle cx="96" cy="94" r="12" fill="${glow}" opacity="0.28" class="rec-pulse-dot"/>
        </g>`,
      cat_cow: `
        <line x1="20" y1="124" x2="200" y2="124" stroke="${dim}" stroke-width="2"/>
        <g class="rec-anim-breathe">
          <circle cx="152" cy="76" r="10" fill="none" stroke="${body}" stroke-width="3.5"/>
          <path d="M74 84 Q110 56 144 82" fill="none" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>
          <line x1="74" y1="84" x2="72" y2="122" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <line x1="140" y1="84" x2="140" y2="122" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <circle cx="110" cy="72" r="12" fill="${glow}" opacity="0.28" class="rec-pulse-dot"/>
        </g>`,
      cross_shoulder: `
        <g class="rec-anim-breathe">
          <circle cx="110" cy="36" r="11" fill="none" stroke="${body}" stroke-width="3.5"/>
          <line x1="110" y1="47" x2="110" y2="96" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <path d="M90 58 L138 64" fill="none" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>
          <path d="M130 58 L120 76 L112 62" fill="none" stroke="${body}" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M110 96 L96 126 M110 96 L124 126" fill="none" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <circle cx="94" cy="59" r="11" fill="${glow}" opacity="0.32" class="rec-pulse-dot"/>
        </g>`,
      arm_stretch: `
        <g class="rec-anim-breathe">
          <circle cx="110" cy="40" r="10.5" fill="none" stroke="${body}" stroke-width="3.5"/>
          <line x1="110" y1="51" x2="110" y2="98" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <path d="M94 58 L92 24 L112 36" fill="none" stroke="${glow}" stroke-width="4.8" stroke-linecap="round"/>
          <path d="M126 58 L120 26 L96 24" fill="none" stroke="${body}" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M110 98 L98 126 M110 98 L122 126" fill="none" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <circle cx="92" cy="38" r="10" fill="${glow}" opacity="0.3" class="rec-pulse-dot"/>
        </g>`,
      calf_wall: `
        <line x1="164" y1="20" x2="164" y2="128" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
        <line x1="20" y1="126" x2="170" y2="126" stroke="${dim}" stroke-width="2"/>
        <g class="rec-anim-sway">
          <circle cx="122" cy="44" r="10" fill="none" stroke="${body}" stroke-width="3.5"/>
          <line x1="118" y1="54" x2="104" y2="88" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <path d="M116 62 L162 62" fill="none" stroke="${body}" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M104 88 L128 102 L124 125" fill="none" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <path d="M104 88 L66 125" fill="none" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>
          <circle cx="78" cy="113" r="11" fill="${glow}" opacity="0.32" class="rec-pulse-dot"/>
        </g>`,
      shoulder_circles: `
        <g class="rec-anim-sway">
          <circle cx="110" cy="36" r="11" fill="none" stroke="${body}" stroke-width="3.5"/>
          <line x1="110" y1="47" x2="110" y2="96" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <path d="M62 58 L158 58" fill="none" stroke="${glow}" stroke-width="4.5" stroke-linecap="round"/>
          <circle cx="74" cy="58" r="14" fill="none" stroke="${accent}" stroke-width="2" stroke-dasharray="4 3"/>
          <circle cx="146" cy="58" r="14" fill="none" stroke="${accent}" stroke-width="2" stroke-dasharray="4 3"/>
          <path d="M110 96 L96 126 M110 96 L124 126" fill="none" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
        </g>`,
      air_rows: `
        <g class="rec-anim-sway">
          <circle cx="132" cy="46" r="10" fill="none" stroke="${body}" stroke-width="3.5"/>
          <line x1="126" y1="55" x2="96" y2="86" stroke="${glow}" stroke-width="4.8" stroke-linecap="round"/>
          <path d="M116 66 L90 58 L108 78" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
          <path d="M96 86 L92 125 M96 86 L112 125" fill="none" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <circle cx="112" cy="68" r="11" fill="${glow}" opacity="0.28" class="rec-pulse-dot"/>
        </g>`,
      hip_circles: `
        <g class="rec-anim-sway">
          <circle cx="110" cy="34" r="10.5" fill="none" stroke="${body}" stroke-width="3.5"/>
          <line x1="110" y1="45" x2="110" y2="86" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <ellipse cx="110" cy="86" rx="26" ry="8" fill="none" stroke="${accent}" stroke-width="2.5" stroke-dasharray="4 3"/>
          <path d="M110 86 L94 126 M110 86 L126 126" fill="none" stroke="${glow}" stroke-width="4.5" stroke-linecap="round"/>
          <circle cx="110" cy="86" r="10" fill="${glow}" opacity="0.28" class="rec-pulse-dot"/>
        </g>`,
      bodyweight_squat: `
        <line x1="20" y1="126" x2="200" y2="126" stroke="${dim}" stroke-width="2"/>
        <g class="rec-anim-breathe">
          <circle cx="112" cy="48" r="10" fill="none" stroke="${body}" stroke-width="3.5"/>
          <line x1="110" y1="58" x2="94" y2="92" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <path d="M108 66 L146 66" fill="none" stroke="${body}" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M94 92 L128 96 L118 125" fill="none" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>
          <circle cx="112" cy="95" r="11" fill="${glow}" opacity="0.3" class="rec-pulse-dot"/>
        </g>`,
      arm_prep: `
        <g class="rec-anim-sway">
          <circle cx="110" cy="36" r="10.5" fill="none" stroke="${body}" stroke-width="3.5"/>
          <line x1="110" y1="47" x2="110" y2="96" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <path d="M92 56 L70 74 L86 52 M128 56 L150 74 L134 52" fill="none" stroke="${glow}" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M110 96 L96 126 M110 96 L124 126" fill="none" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
        </g>`,
      gentle_march: `
        <line x1="20" y1="126" x2="200" y2="126" stroke="${dim}" stroke-width="2"/>
        <g class="rec-anim-sway">
          <circle cx="110" cy="34" r="10.5" fill="none" stroke="${body}" stroke-width="3.5"/>
          <line x1="110" y1="45" x2="110" y2="88" stroke="${body}" stroke-width="4" stroke-linecap="round"/>
          <path d="M110 56 L84 74 M110 56 L136 70" fill="none" stroke="${accent}" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M110 88 L96 125 M110 88 L128 102 L124 122" fill="none" stroke="${glow}" stroke-width="4.6" stroke-linecap="round"/>
          <circle cx="110" cy="88" r="12" fill="${accent}" opacity="0.22" class="rec-pulse-dot"/>
        </g>`
    };

    return `
      <svg viewBox="0 0 220 140" class="rec-pose-svg" role="img" aria-label="Posture de mobilité guidée">
        <defs>
          <marker id="recArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="${accent}"/>
          </marker>
        </defs>
        ${drawings[poseKey] || drawings.gentle_march}
      </svg>
    `;
  }

  /** Render the SOS Courbatures card inside Routine tab */
  function renderRoutineRecoveryCard(appState, todayIso, waterMl, waterGoalMl, weekPlan, EXERCISES) {
    const rec = ensureRecoveryState(appState);
    const hasSore = rec.soreZones.length > 0;
    const checksToday = rec.checksByDate[todayIso] || {};
    const conflict = getUpcomingConflictAdvice(appState, weekPlan, EXERCISES);
    const seq = buildSequence('recovery', rec.soreZones);
    const totalMin = Math.max(2, Math.round(seq.reduce((s, st) => s + st.durationSec, 0) / 60));
    const waterLeftMl = Math.max(0, waterGoalMl - waterMl);
    const isFasting = Boolean(appState.routine && appState.routine.fasting && appState.routine.fasting.active);
    const rhythm = appState.nutrition && appState.nutrition.mealRhythm;

    return `
      <section class="card card-compact stack-sm rec-sos-card">
        <div class="row-between">
          <div>
            <div class="eyebrow" style="color:#fb7185;">🩹 SOS Courbatures & Mobilité</div>
            <div class="h3">Récupération ciblée</div>
          </div>
          <span class="badge ${hasSore ? 'badge-primary' : 'badge-success'}">
            ${hasSore ? `${rec.soreZones.length} zone${rec.soreZones.length > 1 ? 's' : ''}` : 'Frais ✓'}
          </span>
        </div>

        <div class="text-xs muted">
          Sélectionne les muscles tendus ou courbaturés pour obtenir ton protocole anti-courbatures et ta mobilité douce guidée :
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:5px;">
          ${ZONES.map(z => {
            const active = rec.soreZones.includes(z.id);
            return `
              <button type="button" class="chip rec-zone-btn ${active ? 'active' : ''}" data-rzone="${z.id}" style="padding:5px 9px; font-size:11px;">
                ${z.icon} ${z.label}
              </button>
            `;
          }).join('')}
        </div>

        ${hasSore ? `
          <div class="grid-3" style="gap:5px;">
            ${INTENSITIES.map(it => `
              <button type="button" class="chip rec-int-btn ${rec.intensity === it.id ? 'active' : ''}" data-rint="${it.id}" style="padding:6px 4px; font-size:10.5px; text-align:center;">
                ${it.icon} ${it.label}
              </button>
            `).join('')}
          </div>

          ${conflict ? `
            <div class="cal-advice-box ${conflict.level === 'warn' ? 'cal-advice-warn' : conflict.level === 'ok' ? 'cal-advice-ok' : ''}" style="font-size:11.5px;">
              ${escapeHtml(conflict.text)}
            </div>
          ` : ''}

          <div class="subpanel stack-sm" style="padding:9px 10px; gap:6px; background:rgba(15,23,42,0.55);">
            <div class="row-between">
              <span class="text-xs" style="font-weight:800;">⚡ Réflexes anti-courbatures du jour</span>
              ${waterLeftMl > 0
                ? `<span class="text-xs" style="color:#38bdf8; font-weight:700;">Encore ${(waterLeftMl / 1000).toFixed(2).replace('.', ',')} L d’eau</span>`
                : `<span class="text-xs text-success" style="font-weight:700;">Eau OK ✓</span>`}
            </div>
            ${(isFasting || rhythm === 'omad') ? `
              <div class="text-xs" style="color:#fde047; line-height:1.35;">
                ⏳ <strong>Jeûne / OMAD actif :</strong> les courbatures tirent plus sans minéraux — prends bien sel + magnésium (0 kcal) et charge en protéines sur ton repas.
              </div>
            ` : ''}
            <div class="stack-sm" style="gap:5px;">
              ${PROTOCOL_CHECKS.map(ch => {
                const done = Boolean(checksToday[ch.id]);
                return `
                  <button type="button" class="grocery-check-zone rec-proto-btn ${done ? 'checked' : ''}" data-rchk="${ch.id}" style="width:100%; padding:6px 8px; border-radius:9px; background:rgba(255,255,255,0.03); border:1px solid ${done ? 'rgba(34,197,94,0.4)' : 'var(--border)'};">
                    <span class="grocery-box">${done ? '✓' : ''}</span>
                    <span class="text-xs" style="text-align:left; flex:1; font-weight:700;">${ch.icon} ${escapeHtml(ch.label)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div style="display:flex; gap:6px;">
            <button id="btn-start-sos-mobility" type="button" class="btn btn-primary" style="flex:1; padding:10px; font-size:12.5px;">
              🧘 Lancer Mobilité Douce (${totalMin} min)
            </button>
            <button id="btn-clear-soreness" type="button" class="btn-ghost" style="width:auto; flex-shrink:0; padding:10px 11px; font-size:11.5px;" title="Plus de courbatures">
              ✓ Fini
            </button>
          </div>
        ` : `
          <div style="display:flex; gap:6px; align-items:center;">
            <button id="btn-start-general-mobility" type="button" class="btn-ghost" style="flex:1; padding:9px; font-size:12px; border-color:rgba(56,189,248,0.35); color:#7dd3fc;">
              🧘 Mobilité générale & décompression (4 min)
            </button>
          </div>
        `}
      </section>
    `;
  }

  function bindRoutineRecoveryEvents(ctx, todayIso) {
    const rec = ensureRecoveryState(ctx.appState);

    document.querySelectorAll('.rec-zone-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const z = btn.dataset.rzone;
        const idx = rec.soreZones.indexOf(z);
        if (idx >= 0) rec.soreZones.splice(idx, 1);
        else rec.soreZones.push(z);
        rec.updatedAt = rec.soreZones.length ? Date.now() : null;
        ctx.saveState();
        ctx.rerenderRoutine();
      });
    });

    document.querySelectorAll('.rec-int-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        rec.intensity = btn.dataset.rint;
        rec.updatedAt = Date.now();
        ctx.saveState();
        ctx.rerenderRoutine();
      });
    });

    document.querySelectorAll('.rec-proto-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.rchk;
        if (!rec.checksByDate[todayIso]) rec.checksByDate[todayIso] = {};
        rec.checksByDate[todayIso][id] = !rec.checksByDate[todayIso][id];
        if (rec.checksByDate[todayIso][id] && ctx.markTodayActive) ctx.markTodayActive();
        ctx.saveState();
        ctx.rerenderRoutine();
      });
    });

    const clearBtn = document.getElementById('btn-clear-soreness');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        rec.soreZones = [];
        rec.updatedAt = null;
        ctx.saveState();
        ctx.rerenderRoutine();
      });
    }

    const startSos = document.getElementById('btn-start-sos-mobility');
    if (startSos) {
      startSos.addEventListener('click', () => {
        if (ctx.startGuidedRecovery) ctx.startGuidedRecovery('recovery', rec.soreZones.slice(), 'routine');
      });
    }
    const startGen = document.getElementById('btn-start-general-mobility');
    if (startGen) {
      startGen.addEventListener('click', () => {
        if (ctx.startGuidedRecovery) ctx.startGuidedRecovery('recovery', ['quads', 'back', 'chest'], 'routine');
      });
    }
  }

  /* ============================================================
     FULL-FOCUS GUIDED MOBILITY / RECOVERY PLAYER
     Modes: 'warmup' | 'cooldown' | 'recovery'
     ============================================================ */
  function startPlayer(options, ctx) {
    stopPlayer();
    playerCtx = ctx;
    const mode = options.mode || 'recovery';
    const zones = options.zones || ['quads', 'back'];
    const steps = buildSequence(mode, zones);

    const titles = {
      warmup: 'Échauffement Mobilité',
      cooldown: 'Retour au Calme',
      recovery: 'SOS Courbatures'
    };

    player = {
      mode,
      title: options.title || titles[mode] || 'Mobilité Guidée',
      subtitle: options.subtitle || `${steps.length} étapes · Respiration lente`,
      zones,
      steps,
      stepIdx: 0,
      secLeft: steps[0].durationSec,
      running: true,
      done: false,
      lastTickAt: Date.now(),
      onExit: options.onExit || null,
      onComplete: options.onComplete || null
    };

    if (ctx.setNavState) ctx.setNavState(options.tab || 'routine', false);
    if (ctx.headerTitleEl) ctx.headerTitleEl.textContent = player.title;
    if (ctx.headerSubtitleEl) ctx.headerSubtitleEl.textContent = player.subtitle;

    announceStep(steps[0], mode);
    renderPlayerView();
    startPlayerLoop();
  }

  function announceStep(step, mode) {
    if (!playerCtx || !playerCtx.speakFr || !step) return;
    const sideTxt = step.bilateral ? `, ${step.side.toLowerCase()}` : '';
    const prefix = mode === 'warmup' ? 'Échauffement : ' : '';
    playerCtx.speakFr(`${prefix}${step.name}${sideTxt}. ${step.durationSec} secondes.`);
  }

  function startPlayerLoop() {
    if (playerInterval) clearInterval(playerInterval);
    if (!player) return;
    player.lastTickAt = Date.now();
    playerInterval = setInterval(() => {
      if (!player || !player.running || player.done) return;
      const now = Date.now();
      const deltaSec = Math.floor((now - player.lastTickAt) / 1000);
      if (deltaSec < 1) return;
      player.lastTickAt += deltaSec * 1000;
      player.secLeft = Math.max(0, player.secLeft - deltaSec);

      if (player.secLeft > 0 && player.secLeft <= 3 && playerCtx && playerCtx.soundTick) {
        playerCtx.soundTick();
      }

      if (player.secLeft === 0) {
        advanceStep();
      } else {
        updatePlayerLiveDom();
      }
    }, 250);
  }

  function advanceStep() {
    if (!player) return;
    if (player.stepIdx + 1 < player.steps.length) {
      player.stepIdx += 1;
      player.secLeft = player.steps[player.stepIdx].durationSec;
      player.lastTickAt = Date.now();
      if (playerCtx && playerCtx.soundSetDone) playerCtx.soundSetDone();
      announceStep(player.steps[player.stepIdx], player.mode);
      renderPlayerView();
    } else {
      completePlayer();
    }
  }

  function completePlayer() {
    if (!player) return;
    player.done = true;
    player.running = false;
    if (playerInterval) { clearInterval(playerInterval); playerInterval = null; }
    if (playerCtx && playerCtx.soundTimerDone) playerCtx.soundTimerDone();
    if (playerCtx && playerCtx.speakFr) {
      playerCtx.speakFr(player.mode === 'warmup'
        ? 'Échauffement terminé ! Tes articulations sont prêtes, bonne séance !'
        : 'Bravo ! Séance mobilité terminée, tes muscles vont beaucoup mieux récupérer.');
    }

    // Persist stats & auto-check stretch habit in Routine
    if (playerCtx && playerCtx.appState) {
      const rec = ensureRecoveryState(playerCtx.appState);
      rec.sessionsDone = (rec.sessionsDone || 0) + 1;
      rec.history.unshift({ mode: player.mode, zones: player.zones, at: Date.now() });
      rec.history = rec.history.slice(0, 20);
      const todayIso = playerCtx.todayIsoKey ? playerCtx.todayIsoKey() : new Date().toISOString().slice(0, 10);
      if (playerCtx.appState.routine) {
        if (!playerCtx.appState.routine.habitsDoneByDate) playerCtx.appState.routine.habitsDoneByDate = {};
        if (!playerCtx.appState.routine.habitsDoneByDate[todayIso]) playerCtx.appState.routine.habitsDoneByDate[todayIso] = {};
        playerCtx.appState.routine.habitsDoneByDate[todayIso].hab_stretch = true;
      }
      if (playerCtx.markTodayActive) playerCtx.markTodayActive();
      if (playerCtx.saveState) playerCtx.saveState();
    }
    renderPlayerView();
  }

  function updatePlayerLiveDom() {
    if (!player || player.done) return;
    const step = player.steps[player.stepIdx];
    const clockEl = document.getElementById('rec-player-clock');
    const barEl = document.getElementById('rec-player-step-fill');
    if (clockEl) clockEl.textContent = `00:${String(player.secLeft).padStart(2, '0')}`;
    if (barEl && step) {
      const pct = Math.min(100, Math.max(0, Math.round(((step.durationSec - player.secLeft) / Math.max(1, step.durationSec)) * 100)));
      barEl.style.width = `${pct}%`;
    }
  }

  function renderPlayerView() {
    if (!player || !playerCtx || !playerCtx.mainEl) return;
    const mainEl = playerCtx.mainEl;

    if (player.done) {
      const isWarmup = player.mode === 'warmup';
      mainEl.innerHTML = `
        <div class="view-enter stack-md">
          <section class="card stack-md" style="text-align:center; border-color:rgba(34,197,94,0.5);">
            <div style="width:62px; height:62px; margin:0 auto; border-radius:18px; display:flex; align-items:center; justify-content:center; font-size:30px;" class="badge-success">
              ${isWarmup ? '🔥' : '🧘'}
            </div>
            <div>
              <h2 class="h2">${isWarmup ? 'Articulations prêtes !' : 'Mobilité validée ✓'}</h2>
              <p class="text-xs muted" style="margin:6px 0 0;">
                ${isWarmup
                  ? 'Ton corps est chaud et lubrifié : tu vas soulever plus proprement et limiter les courbatures.'
                  : 'Super réflexe ! La circulation sanguine est relancée et ton habitude mobilité du jour a été cochée automatiquement.'}
              </p>
            </div>
            <div class="subpanel text-xs" style="text-align:left; line-height:1.45;">
              💧 <strong>Pense à boire un grand verre d’eau</strong> maintenant pour aider tes fibres musculaires à récupérer.
            </div>
            <button id="btn-rec-done-exit" type="button" class="btn btn-primary">
              ${isWarmup ? 'Attaquer la séance →' : 'Terminer et revenir'}
            </button>
          </section>
        </div>
      `;
      document.getElementById('btn-rec-done-exit').addEventListener('click', () => {
        const cb = player.onComplete || player.onExit;
        stopPlayer();
        if (cb) cb();
      });
      return;
    }

    const step = player.steps[player.stepIdx];
    const nextStep = player.steps[player.stepIdx + 1] || null;
    const stepPct = Math.min(100, Math.max(0, Math.round(((step.durationSec - player.secLeft) / Math.max(1, step.durationSec)) * 100)));
    const totalPct = Math.round(((player.stepIdx) / Math.max(1, player.steps.length)) * 100);

    mainEl.innerHTML = `
      <div class="view-enter stack-md">
        <div class="row-between">
          <button id="btn-rec-exit" type="button" class="btn-ghost muted">← Quitter</button>
          <span class="badge tabular">Étape ${player.stepIdx + 1} / ${player.steps.length}</span>
        </div>

        <div class="progress-track" style="height:6px;">
          <div class="progress-fill success" style="width:${totalPct}%"></div>
        </div>

        <section class="card stack-md" style="border-color:rgba(56,189,248,0.4);">
          <div class="row-between" style="gap:6px;">
            <span class="badge badge-primary">${escapeHtml(step.side)}</span>
            <span class="text-xs muted truncate">${escapeHtml(step.target)}</span>
          </div>

          <div>
            <h2 class="h2">${escapeHtml(step.name)}</h2>
          </div>

          <div id="rec-studio-demo-slot"></div>

          <div style="text-align:center;">
            <div class="rec-breath-pill" style="display:inline-block; margin-bottom:8px;">🌬️ ${escapeHtml(step.breath)}</div>
            <div id="rec-player-clock" class="tabular" style="font-size:44px; font-weight:900; line-height:1; letter-spacing:-0.02em;">
              00:${String(player.secLeft).padStart(2, '0')}
            </div>
            <div class="progress-track" style="height:8px; margin-top:10px;">
              <div id="rec-player-step-fill" class="progress-fill" style="width:${stepPct}%; background:#38bdf8;"></div>
            </div>
          </div>

          <div class="subpanel text-xs" style="line-height:1.45;">
            <strong style="color:var(--fg);">Consigne douce :</strong> ${escapeHtml(step.cue)}
          </div>

          <div class="grid-3" style="gap:7px;">
            <button id="btn-rec-prev" type="button" class="btn-ghost" ${player.stepIdx === 0 ? 'disabled style="opacity:0.4;"' : ''}>← Préc.</button>
            <button id="btn-rec-pause" type="button" class="btn btn-primary" style="padding:10px;">
              ${player.running ? '⏸ Pause' : '▶ Reprendre'}
            </button>
            <button id="btn-rec-next" type="button" class="btn-ghost">Suiv. →</button>
          </div>

          ${nextStep ? `
            <div class="text-xs muted" style="text-align:center;">
              Ensuite : <strong style="color:var(--fg);">${escapeHtml(nextStep.name)}</strong> (${escapeHtml(nextStep.side)})
            </div>
          ` : `
            <div class="text-xs text-success" style="text-align:center; font-weight:700;">
              Dernière étape — relâche bien !
            </div>
          `}
        </section>
      </div>
    `;

    // Mount the real 3D studio 2-phase animated demo player
    const demoSlot = document.getElementById('rec-studio-demo-slot');
    if (playerCtx.clearStudioPlayers) playerCtx.clearStudioPlayers();
    if (demoSlot && playerCtx.mountStudioDemo && step.img) {
      playerCtx.mountStudioDemo(demoSlot, {
        img: step.img,
        machine: `${step.side} · Démo 3D anatomique`,
        primaryMuscles: step.primaryMuscles || [step.target],
        secondaryMuscles: step.secondaryMuscles || ['Mobilité'],
        phases: step.phases || ['Phase 1', 'Phase 2'],
        tempo: null,
        alt: step.name
      });
    }

    document.getElementById('btn-rec-exit').addEventListener('click', () => {
      const cb = player.onExit;
      stopPlayer();
      if (cb) cb();
    });
    document.getElementById('btn-rec-pause').addEventListener('click', () => {
      player.running = !player.running;
      player.lastTickAt = Date.now();
      renderPlayerView();
    });
    document.getElementById('btn-rec-prev').addEventListener('click', () => {
      if (player.stepIdx > 0) {
        player.stepIdx -= 1;
        player.secLeft = player.steps[player.stepIdx].durationSec;
        player.lastTickAt = Date.now();
        announceStep(player.steps[player.stepIdx], player.mode);
        renderPlayerView();
      }
    });
    document.getElementById('btn-rec-next').addEventListener('click', () => advanceStep());
  }

  return {
    ZONES,
    INTENSITIES,
    MOVES,
    ensureRecoveryState,
    detectPlanZones,
    buildSequence,
    getWorkoutSorenessAdvice,
    getUpcomingConflictAdvice,
    renderRoutineRecoveryCard,
    bindRoutineRecoveryEvents,
    startPlayer,
    stopPlayer
  };
})();
