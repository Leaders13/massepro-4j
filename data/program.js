/* ============================================================
   MASSEPRO 4J — COMPLETE EXERCISE, VARIANT & CARDIO DATABASE
   Every exercise, equipment variant & cardio finisher maps to
   its own bespoke 3D studio anatomical render in assets/img/.
   ============================================================ */

window.MASSEPRO_DATA = (() => {
  const EXERCISES = {
    bench_press: {
      id: 'bench_press',
      name: 'Développé couché',
      category: 'Haut · Pectoraux',
      primaryMuscles: ['Pectoraux (chef sternal)'],
      secondaryMuscles: ['Triceps', 'Deltoïdes ant.'],
      defaultMode: 'pyramid_up',
      tempo: '2-1-1',
      phases: ['Descente contrôlée', 'Poussée verticale'],
      variants: [
        {
          id: 'barbell',
          label: 'Barre',
          machine: 'Banc plat + barre olympique & rack',
          equipmentType: 'barbell',
          barWeight: 20,
          stepKg: 2.5,
          unitLabel: 'total',
          defaultWeight: 40,
          img: 'assets/img/exo_bench_barbell.webp',
          tips: [
            'Omoplates serrées et ancrées dans le banc, pieds bien à plat au sol.',
            'Descends la barre au bas des pectoraux en gardant les coudes ouverts à ~45°.',
            'À éviter : faire rebondir la barre sur la poitrine ou décoller les fesses.'
          ]
        },
        {
          id: 'dumbbell',
          label: '2 Haltères',
          machine: 'Banc plat + paire d’haltères',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'par haltère',
          defaultWeight: 16,
          img: 'assets/img/exo_bench_dumbbell.webp',
          tips: [
            'Idéal si les bancs à barre sont pris : plus grande amplitude et travail symétrique.',
            'Descends les haltères de chaque côté de la poitrine puis pousse en convergeant légèrement.',
            'Poids indiqué = par haltère (ex. 16 kg dans chaque main).'
          ]
        },
        {
          id: 'machine',
          label: 'Machine Chest Press',
          machine: 'Machine Chest Press assis',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'plaques',
          defaultWeight: 45,
          img: 'assets/img/exo_bench_machine.webp',
          tips: [
            'Règle la hauteur du siège pour aligner les poignées au milieu des pectoraux.',
            'Garde les épaules basses et plaquées au dossier pendant toute la poussée.',
            'Sécurité maximale pour pousser proche de l’échec sans pareur.'
          ]
        },
        {
          id: 'smith',
          label: 'Barre guidée (Smith)',
          machine: 'Smith Machine + banc plat',
          equipmentType: 'barbell',
          barWeight: 15,
          stepKg: 2.5,
          unitLabel: 'total',
          defaultWeight: 40,
          img: 'assets/img/exo_bench_smith.webp',
          tips: [
            'Aligne le banc pour que la barre guidée descende exactement au bas des pectoraux.',
            'Trajectoire guidée très stable permettant une contraction pure des pecs.',
            'Barre Smith estimée à 15 kg à vide (vérifie le poids de celle de ta salle).'
          ]
        }
      ]
    },

    barbell_row: {
      id: 'barbell_row',
      name: 'Rowing dos',
      category: 'Haut · Dos',
      primaryMuscles: ['Grand dorsal', 'Rhomboïdes'],
      secondaryMuscles: ['Trapèzes moyens', 'Biceps'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Étirement contrôlé', 'Tirage coudes arrière'],
      variants: [
        {
          id: 'barbell',
          label: 'Barre libre',
          machine: 'Barre olympique (buste penché 45°)',
          equipmentType: 'barbell',
          barWeight: 20,
          stepKg: 2.5,
          unitLabel: 'total',
          defaultWeight: 40,
          img: 'assets/img/exo_barbell_row.webp',
          tips: [
            'Buste penché à 45°, dos parfaitement plat et abdos gainés.',
            'Tire la barre vers le nombril en serrant fort les omoplates 1 seconde.',
            'À éviter : arrondir le bas du dos ou donner des à-coups.'
          ]
        },
        {
          id: 'dumbbell_row',
          label: 'Haltère 1 bras',
          machine: 'Banc plat + 1 haltère (bûcheron)',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'par haltère',
          defaultWeight: 18,
          img: 'assets/img/exo_row_dumbbell.webp',
          tips: [
            'Main et genou opposés en appui sur le banc, dos plat parallèle au sol.',
            'Tire l’haltère vers la hanche (pas vers l’épaule) pour bien recruter le grand dorsal.',
            'Excellente option quand les barres libres sont occupées.'
          ]
        },
        {
          id: 'seated_cable_row',
          label: 'Tirage horizontal poulie',
          machine: 'Poulie basse / Rowing assis',
          equipmentType: 'cable',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 45,
          img: 'assets/img/exo_row_cable.webp',
          tips: [
            'Buste droit, poitrine sortie, tire la poignée triangle vers le bas du sternum.',
            'Laisse les épaules s’étirer vers l’avant sans arrondir les lombaires.'
          ]
        }
      ]
    },

    overhead_press: {
      id: 'overhead_press',
      name: 'Développé militaire',
      category: 'Haut · Épaules',
      primaryMuscles: ['Deltoïdes ant. & moyens'],
      secondaryMuscles: ['Triceps', 'Gainage'],
      defaultMode: 'straight',
      tempo: '2-0-1',
      phases: ['Descente clavicules', 'Poussée au-dessus'],
      variants: [
        {
          id: 'barbell',
          label: 'Barre debout',
          machine: 'Barre olympique debout (rack)',
          equipmentType: 'barbell',
          barWeight: 20,
          stepKg: 2.5,
          unitLabel: 'total',
          defaultWeight: 30,
          img: 'assets/img/exo_overhead_press.webp',
          tips: [
            'Mains légèrement plus larges que les épaules, fessiers et abdos contractés.',
            'Pousse la barre bien verticale au-dessus de la tête sans cambrer les lombaires.'
          ]
        },
        {
          id: 'dumbbell_seated',
          label: '2 Haltères assis',
          machine: 'Banc dossier 80° + 2 haltères',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'par haltère',
          defaultWeight: 12,
          img: 'assets/img/exo_ohp_dumbbell.webp',
          tips: [
            'Dos plaqué au dossier quasi vertical, coudes légèrement devant l’axe des épaules.',
            'Poids indiqué = par haltère.'
          ]
        },
        {
          id: 'machine_shoulder',
          label: 'Machine Épaules',
          machine: 'Machine Shoulder Press assis',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'plaques',
          defaultWeight: 35,
          img: 'assets/img/exo_ohp_machine.webp',
          tips: [
            'Règle le siège pour démarrer poignées au niveau des épaules.',
            'Poussée guidée très sûre si la zone poids libres est pleine.'
          ]
        }
      ]
    },

    weighted_pullup: {
      id: 'weighted_pullup',
      name: 'Tractions',
      category: 'Haut · Dos',
      primaryMuscles: ['Grand dorsal', 'Grand rond'],
      secondaryMuscles: ['Biceps', 'Trapèzes inf.'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Suspension contrôlée', 'Traction poitrine haute'],
      variants: [
        {
          id: 'weighted',
          label: 'Tractions lestées / PDC',
          machine: 'Barre fixe + ceinture de lest (0 kg = PDC)',
          equipmentType: 'bodyweight',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'lest ajouté',
          defaultWeight: 5,
          img: 'assets/img/exo_weighted_pullup.webp',
          tips: [
            'Mets 0 kg si tu les fais au poids du corps, sinon indique ton lest ajouté.',
            'Tire les coudes vers les hanches pour amener le haut de la poitrine vers la barre.'
          ]
        },
        {
          id: 'assisted_machine',
          label: 'Tractions assistées',
          machine: 'Machine à tractions assistées (contrepoids)',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'assistance',
          defaultWeight: 25,
          img: 'assets/img/exo_pullup_assisted.webp',
          tips: [
            'Plus tu réduis le contrepoids d’assistance au fil des séances, plus tu deviens fort.',
            'Exécution lente et complète jusqu’à l’étirement en bas.'
          ]
        },
        {
          id: 'lat_pulldown_alt',
          label: 'Tirage poulie haute',
          machine: 'Poulie haute barre large (alternative)',
          equipmentType: 'cable',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 45,
          img: 'assets/img/exo_lat_pulldown.webp',
          tips: [
            'Alternative parfaite si la cage à tractions est occupée.',
            'Tire la barre vers le haut de la poitrine en abaissant bien les épaules.'
          ]
        }
      ]
    },

    squat: {
      id: 'squat',
      name: 'Squat',
      category: 'Bas · Quadriceps',
      primaryMuscles: ['Quadriceps', 'Fessiers'],
      secondaryMuscles: ['Ischio-jambiers', 'Gainage'],
      defaultMode: 'pyramid_up',
      tempo: '2-1-1',
      phases: ['Descente parallèle', 'Remontée puissante'],
      variants: [
        {
          id: 'barbell',
          label: 'Barre libre (rack)',
          machine: 'Rack à squat + barre olympique',
          equipmentType: 'barbell',
          barWeight: 20,
          stepKg: 2.5,
          unitLabel: 'total',
          defaultWeight: 60,
          img: 'assets/img/exo_squat.webp',
          tips: [
            'Pieds largeur épaules légèrement ouverts, barre calée sur les trapèzes.',
            'Descends les hanches sous la parallèle, buste fier et genoux dans l’axe des pieds.'
          ]
        },
        {
          id: 'hack_squat',
          label: 'Machine Hack Squat',
          machine: 'Machine Hack Squat inclinée 45°',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'charge',
          defaultWeight: 60,
          img: 'assets/img/exo_hack_squat.webp',
          tips: [
            'Dos plaqué au dossier, aucun stress lombaire : focus maximal sur les quadriceps.',
            'Descends profondément en gardant toute la plante du pied collée au plateau.'
          ]
        },
        {
          id: 'goblet',
          label: 'Goblet Squat (haltère)',
          machine: '1 haltère lourd tenu contre la poitrine',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'haltère',
          defaultWeight: 24,
          img: 'assets/img/exo_goblet_squat.webp',
          tips: [
            'Tiens l’haltère vertical contre le sternum, coudes vers le bas.',
            'Parfait quand les racks et machines jambes sont tous occupés.'
          ]
        }
      ]
    },

    romanian_deadlift: {
      id: 'romanian_deadlift',
      name: 'Soulevé de terre roumain',
      category: 'Bas · Ischios',
      primaryMuscles: ['Ischio-jambiers', 'Fessiers'],
      secondaryMuscles: ['Lombaires', 'Avant-bras'],
      defaultMode: 'pyramid_up',
      tempo: '3-1-1',
      phases: ['Hanches en arrière', 'Extension fessiers'],
      variants: [
        {
          id: 'barbell',
          label: 'Barre olympique',
          machine: 'Barre olympique libre',
          equipmentType: 'barbell',
          barWeight: 20,
          stepKg: 2.5,
          unitLabel: 'total',
          defaultWeight: 50,
          img: 'assets/img/exo_romanian_deadlift.webp',
          tips: [
            'Genoux légèrement déverrouillés, pousse les fesses loin en arrière dos parfaitement plat.',
            'Fais glisser la barre collée aux cuisses jusqu’à mi-tibias puis contracte les fessiers.'
          ]
        },
        {
          id: 'dumbbells',
          label: '2 Haltères',
          machine: 'Paire d’haltères lourds',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'par haltère',
          defaultWeight: 20,
          img: 'assets/img/exo_rdl_dumbbell.webp',
          tips: [
            'Garde les haltères collés devant les cuisses tout au long de la descente.',
            'Poids indiqué = par haltère.'
          ]
        }
      ]
    },

    leg_press: {
      id: 'leg_press',
      name: 'Presse à cuisses',
      category: 'Bas · Quadriceps',
      primaryMuscles: ['Quadriceps', 'Fessiers'],
      secondaryMuscles: ['Ischio-jambiers'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Flexion 90°', 'Poussée du chariot'],
      variants: [
        {
          id: 'press_45',
          label: 'Presse inclinée 45°',
          machine: 'Machine Presse inclinée 45° (disques)',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'charge',
          defaultWeight: 100,
          img: 'assets/img/exo_leg_press.webp',
          tips: [
            'Bas du dos et fesses collés au dossier, pieds largeur épaules au centre du plateau.',
            'Descends à ~90° puis repousse sans jamais verrouiller complètement les genoux.'
          ]
        },
        {
          id: 'press_horiz',
          label: 'Presse horizontale',
          machine: 'Machine Presse horizontale (plaques)',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'plaques',
          defaultWeight: 80,
          img: 'assets/img/exo_leg_press_horiz.webp',
          tips: [
            'Alternative directe si la presse inclinée est prise : règle le siège pour démarrer genoux à 90°.'
          ]
        },
        {
          id: 'bulgarian_alt',
          label: 'Fentes bulgares (haltères)',
          machine: 'Banc + 2 haltères (alternative libre)',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'par haltère',
          defaultWeight: 14,
          img: 'assets/img/exo_bulgarian_split.webp',
          tips: [
            'Pied arrière posé sur un banc : redoutable sur les cuisses et fessiers sans aucune machine.'
          ]
        }
      ]
    },

    calf_raise: {
      id: 'calf_raise',
      name: 'Mollets',
      category: 'Bas · Mollets',
      primaryMuscles: ['Mollets (Gastrocnémiens)'],
      secondaryMuscles: ['Soléaires'],
      defaultMode: 'straight',
      tempo: '2-2-1',
      phases: ['Étirement talon bas', 'Montée sur pointes'],
      variants: [
        {
          id: 'standing_machine',
          label: 'Machine debout',
          machine: 'Machine mollets debout (épaules)',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'plaques',
          defaultWeight: 45,
          img: 'assets/img/exo_calf_raise.webp',
          tips: [
            'Descends les talons le plus bas possible (étirement 1–2s), puis monte en pointe maximale.',
            'Contrôle le rythme sans rebondir en bas.'
          ]
        },
        {
          id: 'seated_calf',
          label: 'Machine mollets assis',
          machine: 'Machine mollets assis (genoux 90°)',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'charge',
          defaultWeight: 35,
          img: 'assets/img/exo_calf_seated.webp',
          tips: [
            'Genoux pliés à 90° : cible intensément le muscle soléaire en profondeur.'
          ]
        },
        {
          id: 'on_leg_press',
          label: 'Sur presse à cuisses',
          machine: 'Bas du plateau de la presse inclinée',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'charge',
          defaultWeight: 80,
          img: 'assets/img/exo_leg_press.webp',
          tips: [
            'Pointe des pieds en bas du plateau, genoux déverrouillés : pratique juste après la presse.'
          ]
        }
      ]
    },

    incline_db_press: {
      id: 'incline_db_press',
      name: 'Développé incliné',
      category: 'Haut · Pectoraux',
      primaryMuscles: ['Haut des pectoraux'],
      secondaryMuscles: ['Deltoïdes ant.', 'Triceps'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Descente contrôlée', 'Poussée convergente'],
      variants: [
        {
          id: 'dumbbells',
          label: '2 Haltères (30°)',
          machine: 'Banc incliné 30° + paire d’haltères',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'par haltère',
          defaultWeight: 18,
          img: 'assets/img/exo_incline_db_press.webp',
          tips: [
            'Règle le dossier à 30° (pas trop droit) pour isoler le haut des pectoraux.',
            'Poids indiqué = par haltère.'
          ]
        },
        {
          id: 'incline_barbell',
          label: 'Barre inclinée',
          machine: 'Banc incliné 30° + barre olympique',
          equipmentType: 'barbell',
          barWeight: 20,
          stepKg: 2.5,
          unitLabel: 'total',
          defaultWeight: 40,
          img: 'assets/img/exo_incline_barbell.webp',
          tips: [
            'Descends la barre sur le haut des pectoraux (juste sous les clavicules).'
          ]
        },
        {
          id: 'incline_machine',
          label: 'Machine Chest Press',
          machine: 'Machine Chest Press convergente',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'plaques',
          defaultWeight: 40,
          img: 'assets/img/exo_bench_machine.webp',
          tips: [
            'Règle le siège un cran plus bas pour cibler davantage le haut des pectoraux.'
          ]
        }
      ]
    },

    lat_pulldown: {
      id: 'lat_pulldown',
      name: 'Tirage poitrine',
      category: 'Haut · Dos',
      primaryMuscles: ['Grand dorsal'],
      secondaryMuscles: ['Biceps', 'Rhomboïdes'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Étirement bras hauts', 'Tirage clavicules'],
      variants: [
        {
          id: 'wide_bar',
          label: 'Poulie barre large',
          machine: 'Machine Poulie haute (Lat Pulldown)',
          equipmentType: 'cable',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 40,
          img: 'assets/img/exo_lat_pulldown.webp',
          tips: [
            'Cuisses bloquées sous le boudin, tire la barre vers les clavicules en abaissant les coudes.',
            'Ne tire jamais derrière la nuque.'
          ]
        },
        {
          id: 'neutral_grip',
          label: 'Prise neutre / Triangle',
          machine: 'Poulie haute + poignée triangle (V-bar)',
          equipmentType: 'cable',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 42.5,
          img: 'assets/img/exo_lat_neutral.webp',
          tips: [
            'Coudes serrés devant toi : recrutement exceptionnel du grand dorsal et très doux pour les épaules.'
          ]
        },
        {
          id: 'assisted_alt',
          label: 'Tractions assistées',
          machine: 'Machine à tractions assistées (si poulie prise)',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'assistance',
          defaultWeight: 25,
          img: 'assets/img/exo_pullup_assisted.webp',
          tips: [
            'Même schéma moteur vertical si toutes les poulies hautes sont occupées.'
          ]
        }
      ]
    },

    dumbbell_fly: {
      id: 'dumbbell_fly',
      name: 'Écartés pectoraux',
      category: 'Haut · Pectoraux',
      primaryMuscles: ['Pectoraux (étirement)'],
      secondaryMuscles: ['Deltoïdes ant.'],
      defaultMode: 'straight',
      tempo: '3-1-1',
      phases: ['Ouverture en arc', 'Fermeture poitrine'],
      variants: [
        {
          id: 'dumbbells',
          label: '2 Haltères (banc)',
          machine: 'Banc plat + paire d’haltères',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'par haltère',
          defaultWeight: 10,
          img: 'assets/img/exo_dumbbell_fly.webp',
          tips: [
            'Coudes légèrement fléchis et figés tout au long du mouvement.',
            'Ouvre doucement jusqu’à sentir l’étirement puis referme au-dessus de la poitrine.'
          ]
        },
        {
          id: 'pec_deck',
          label: 'Machine Pec Deck',
          machine: 'Machine Butterfly / Pec Deck',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'plaques',
          defaultWeight: 35,
          img: 'assets/img/exo_pec_deck.webp',
          tips: [
            'Tension continue et zéro risque pour les épaules : aligne les poignées au milieu de la poitrine.'
          ]
        },
        {
          id: 'cable_fly',
          label: 'Poulies vis-à-vis',
          machine: 'Double poulie vis-à-vis (poignées)',
          equipmentType: 'cable',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'par côté',
          defaultWeight: 10,
          img: 'assets/img/exo_cable_fly.webp',
          tips: [
            'Un pied devant pour la stabilité, ramène les mains ensemble devant le sternum avec contraction 1s.'
          ]
        }
      ]
    },

    biceps_curl: {
      id: 'biceps_curl',
      name: 'Curls biceps',
      category: 'Haut · Bras',
      primaryMuscles: ['Biceps brachial'],
      secondaryMuscles: ['Brachial', 'Avant-bras'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Descente lente', 'Flexion coudes fixes'],
      variants: [
        {
          id: 'dumbbells',
          label: '2 Haltères debout',
          machine: 'Paire d’haltères (debout)',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'par haltère',
          defaultWeight: 12,
          img: 'assets/img/exo_biceps_curl.webp',
          tips: [
            'Coudes collés aux côtes, buste immobile, tourne les paumes vers le haut en montant.',
            'Poids indiqué = par haltère.'
          ]
        },
        {
          id: 'ez_bar',
          label: 'Barre EZ',
          machine: 'Barre EZ (debout)',
          equipmentType: 'barbell',
          barWeight: 10,
          stepKg: 2.5,
          unitLabel: 'total',
          defaultWeight: 25,
          img: 'assets/img/exo_curl_ez.webp',
          tips: [
            'Prise semi-supination très confortable pour les poignets (barre EZ ~10 kg à vide).'
          ]
        },
        {
          id: 'cable_curl',
          label: 'Poulie basse',
          machine: 'Poulie basse + barre droite',
          equipmentType: 'cable',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 20,
          img: 'assets/img/exo_curl_cable.webp',
          tips: [
            'Tension constante du début à la fin, idéale en fin de séance pour la congestion.'
          ]
        }
      ]
    },

    triceps_pushdown: {
      id: 'triceps_pushdown',
      name: 'Extensions triceps',
      category: 'Haut · Bras',
      primaryMuscles: ['Triceps (chefs lat. & médial)'],
      secondaryMuscles: ['Anconé'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Retour à 90°', 'Extension vers le bas'],
      variants: [
        {
          id: 'cable_rope',
          label: 'Poulie haute corde',
          machine: 'Poulie haute + corde triceps',
          equipmentType: 'cable',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 20,
          img: 'assets/img/exo_triceps_pushdown.webp',
          tips: [
            'Coudes collés au buste, écarte les deux brins de la corde en bas pour une contraction maximale.'
          ]
        },
        {
          id: 'cable_bar',
          label: 'Poulie barre droite',
          machine: 'Poulie haute + barre droite / V-bar',
          equipmentType: 'cable',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 25,
          img: 'assets/img/exo_triceps_bar.webp',
          tips: [
            'Permet de pousser un peu plus lourd tout en gardant les coudes fixes contre les côtes.'
          ]
        },
        {
          id: 'db_overhead',
          label: 'Haltère derrière nuque',
          machine: '1 haltère derrière la tête (sans poulie)',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'haltère',
          defaultWeight: 18,
          img: 'assets/img/exo_triceps_overhead_db.webp',
          tips: [
            'Parfait si la poulie est prise : étire puissamment la longue portion du triceps.'
          ]
        }
      ]
    },

    lunges: {
      id: 'lunges',
      name: 'Fentes',
      category: 'Bas · Quadriceps & Fessiers',
      primaryMuscles: ['Quadriceps', 'Fessiers'],
      secondaryMuscles: ['Ischio-jambiers', 'Stabilisateurs'],
      defaultMode: 'straight',
      tempo: '2-0-1',
      phases: ['Descente genou 90°', 'Poussée talon avant'],
      variants: [
        {
          id: 'dumbbells',
          label: '2 Haltères (au sol)',
          machine: 'Paire d’haltères en main',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'par haltère',
          defaultWeight: 14,
          img: 'assets/img/exo_lunges.webp',
          tips: [
            'Grand pas contrôlé, buste droit, descends le genou arrière près du sol puis pousse sur le talon avant.',
            'Poids indiqué = par haltère.'
          ]
        },
        {
          id: 'bulgarian',
          label: 'Fentes bulgares (banc)',
          machine: 'Banc plat + paire d’haltères',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'par haltère',
          defaultWeight: 12,
          img: 'assets/img/exo_bulgarian_split.webp',
          tips: [
            'Pied arrière sur le banc : plus intense et aucun besoin d’espace pour marcher.'
          ]
        }
      ]
    },

    leg_curl: {
      id: 'leg_curl',
      name: 'Leg curl',
      category: 'Bas · Ischios',
      primaryMuscles: ['Ischio-jambiers'],
      secondaryMuscles: ['Mollets'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Extension contrôlée', 'Flexion fessiers'],
      variants: [
        {
          id: 'lying',
          label: 'Allongé (machine)',
          machine: 'Machine Leg Curl allongé',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 30,
          img: 'assets/img/exo_leg_curl.webp',
          tips: [
            'Boudin juste au-dessus des talons, garde les hanches collées au banc.',
            'Contracte 1s en haut puis freine la descente sur 2 secondes.'
          ]
        },
        {
          id: 'seated',
          label: 'Assis (machine)',
          machine: 'Machine Leg Curl assis',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 35,
          img: 'assets/img/exo_leg_curl_seated.webp',
          tips: [
            'Excellent étirement des ischio-jambiers en position assise : cale bien le boudin cuisses.'
          ]
        }
      ]
    },

    leg_extension: {
      id: 'leg_extension',
      name: 'Extensions de jambes',
      category: 'Bas · Quadriceps',
      primaryMuscles: ['Quadriceps (isolation)'],
      secondaryMuscles: ['Droit fémoral'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Descente contrôlée', 'Extension complète'],
      variants: [
        {
          id: 'seated_both',
          label: 'Assis (2 jambes)',
          machine: 'Machine Leg Extension assis',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 35,
          img: 'assets/img/exo_leg_extension.webp',
          tips: [
            'Aligne tes genoux avec l’axe de rotation de la machine et cale le boudin sur le bas des tibias.',
            'Marque 1 seconde de contraction jambes tendues puis descends lentement.'
          ]
        },
        {
          id: 'seated_single',
          label: 'Unilatéral (1 jambe)',
          machine: 'Machine Leg Extension (1 jambe à la fois)',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'par jambe',
          defaultWeight: 17.5,
          img: 'assets/img/exo_leg_ext_single.webp',
          tips: [
            'Équilibre la force gauche/droite et maximise la congestion du quadriceps.'
          ]
        },
        {
          id: 'goblet_alt',
          label: 'Goblet Squat (si prise)',
          machine: '1 haltère lourd (alternative libre)',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'haltère',
          defaultWeight: 20,
          img: 'assets/img/exo_goblet_squat.webp',
          tips: [
            'Super alternative libre si la machine Leg Extension est occupée.'
          ]
        }
      ]
    },

    lateral_raise: {
      id: 'lateral_raise',
      name: 'Élévations latérales',
      category: 'Haut · Épaules',
      primaryMuscles: ['Deltoïdes moyens (largeur)'],
      secondaryMuscles: ['Trapèzes sup.'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Bras le long du corps', 'Élévation en T (hauteur épaules)'],
      variants: [
        {
          id: 'dumbbells',
          label: '2 Haltères',
          machine: 'Paire d’haltères légers (debout ou assis)',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 1,
          unitLabel: 'par haltère',
          defaultWeight: 8,
          img: 'assets/img/exo_lateral_raise.webp',
          tips: [
            'Monte les coudes sur les côtés jusqu’à hauteur d’épaules (légèrement vers l’avant dans le plan de l’omoplate).',
            'Évite de balancer le buste : privilégie une charge légère et une descente contrôlée sur 2 s.'
          ]
        },
        {
          id: 'cable_one_arm',
          label: 'Poulie basse (1 bras)',
          machine: 'Poulie basse + poignée simple (unilatéral)',
          equipmentType: 'cable',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 7.5,
          img: 'assets/img/exo_lateral_raise.webp',
          tips: [
            'Tension continue dès le bas du mouvement : redoutable pour sculpter l’épaule.',
            'Passe le câble devant ou derrière les hanches et garde l’épaule basse.'
          ]
        },
        {
          id: 'machine',
          label: 'Machine épaules',
          machine: 'Machine élévations latérales assis',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 20,
          img: 'assets/img/exo_lateral_raise.webp',
          tips: [
            'Cale bien les avant-bras contre les coussins et monte sans hausser les trapèzes.'
          ]
        }
      ]
    },

    face_pull: {
      id: 'face_pull',
      name: 'Face Pull & Arrière épaule',
      category: 'Haut · Épaules',
      primaryMuscles: ['Deltoïdes postérieurs', 'Rhomboïdes'],
      secondaryMuscles: ['Coiffe des rotateurs', 'Trapèzes moyens'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Bras tendus devant', 'Tirage corde vers le front'],
      variants: [
        {
          id: 'cable_rope',
          label: 'Poulie haute (corde)',
          machine: 'Poulie haute + corde double',
          equipmentType: 'cable',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 17.5,
          img: 'assets/img/exo_face_pull.webp',
          tips: [
            'Tire la corde vers le front/les oreilles en écartant les mains et en gardant les coudes hauts.',
            'Exercice n°1 pour la posture et pour protéger tes épaules des douleurs.'
          ]
        },
        {
          id: 'reverse_pec_deck',
          label: 'Oiseau machine',
          machine: 'Machine Pec Deck inversé (Rear Delt)',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 25,
          img: 'assets/img/exo_face_pull.webp',
          tips: [
            'Poitrine plaquée au dossier, écarte les poignées en arc large sans casser les poignets.'
          ]
        },
        {
          id: 'db_rear_fly',
          label: 'Oiseau haltères',
          machine: 'Paire d’haltères légers (buste penché)',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 1,
          unitLabel: 'par haltère',
          defaultWeight: 6,
          img: 'assets/img/exo_face_pull.webp',
          tips: [
            'Idéal à la maison ou si la poulie est prise : buste penché, monte les bras sur les côtés en serrant l’arrière d’épaule.'
          ]
        }
      ]
    },

    hip_thrust: {
      id: 'hip_thrust',
      name: 'Hip Thrust (Fessiers)',
      category: 'Bas · Fessiers',
      primaryMuscles: ['Fessiers (Grand fessier)'],
      secondaryMuscles: ['Ischio-jambiers', 'Gainage'],
      defaultMode: 'pyramid_up',
      tempo: '2-2-1',
      phases: ['Descente bassin contrôlée', 'Extension hanches & contraction'],
      variants: [
        {
          id: 'barbell',
          label: 'Barre + banc',
          machine: 'Banc plat + barre olympique avec coussin',
          equipmentType: 'barbell',
          barWeight: 20,
          stepKg: 5,
          unitLabel: 'total',
          defaultWeight: 50,
          img: 'assets/img/exo_hip_thrust.webp',
          tips: [
            'Bas des omoplates calé sur le banc, tibias verticaux en haut, menton rentré vers la poitrine.',
            'Contracte fort les fessiers 1 à 2 secondes en haut sans cambrer le bas du dos.'
          ]
        },
        {
          id: 'machine',
          label: 'Machine Hip Thrust',
          machine: 'Machine Hip Thrust / Booty Builder',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'charge',
          defaultWeight: 50,
          img: 'assets/img/exo_hip_thrust.webp',
          tips: [
            'Mise en place ultra rapide et dos protégé : pousse fort sur les talons et serre les fessiers.'
          ]
        },
        {
          id: 'dumbbell_home',
          label: 'Haltère / Maison',
          machine: '1 haltère sur les hanches (banc ou tapis)',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'haltère',
          defaultWeight: 16,
          img: 'assets/img/exo_hip_thrust.webp',
          tips: [
            'Parfait à la maison ou en reprise douce : pose un haltère sur le bassin et fais des séries contrôlées de 15 reps.'
          ]
        }
      ]
    },

    hip_abduction: {
      id: 'hip_abduction',
      name: 'Abducteurs (Fessiers ext.)',
      category: 'Bas · Fessiers',
      primaryMuscles: ['Moyen fessier', 'Grand fessier'],
      secondaryMuscles: ['Stabilisateurs hanches'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Genoux fermés', 'Ouverture contrôlée'],
      variants: [
        {
          id: 'machine',
          label: 'Machine abducteurs',
          machine: 'Machine abducteurs de hanches assis',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'plaques',
          defaultWeight: 35,
          img: 'assets/img/exo_hip_abduction.webp',
          tips: [
            'Penche légèrement le buste vers l’avant pour mieux cibler le haut des fessiers.',
            'Marque 1 seconde d’arrêt jambes ouvertes puis referme doucement sans faire claquer les plaques.'
          ]
        },
        {
          id: 'cable_kickback',
          label: 'Kickback poulie',
          machine: 'Poulie basse + sangle cheville',
          equipmentType: 'cable',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 10,
          img: 'assets/img/exo_hip_abduction.webp',
          tips: [
            'Pousse la jambe vers l’arrière en contractant le fessier sans creuser les lombaires.'
          ]
        },
        {
          id: 'band_home',
          label: 'Élastique / Maison',
          machine: 'Bande élastique au-dessus des genoux',
          equipmentType: 'bodyweight',
          barWeight: 0,
          stepKg: 1,
          unitLabel: 'niveau',
          defaultWeight: 0,
          img: 'assets/img/exo_hip_abduction.webp',
          tips: [
            'Assis sur un banc ou une chaise, ouvre les genoux contre l’élastique en gardant les pieds fixes.'
          ]
        }
      ]
    },

    hip_adduction: {
      id: 'hip_adduction',
      name: 'Adducteurs (Int. cuisses)',
      category: 'Bas · Jambes',
      primaryMuscles: ['Adducteurs (Intérieur cuisses)'],
      secondaryMuscles: ['Stabilisateurs bassin'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Étirement ouvert', 'Serrage contrôlé'],
      variants: [
        {
          id: 'machine',
          label: 'Machine adducteurs',
          machine: 'Machine adducteurs assis',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'plaques',
          defaultWeight: 35,
          img: 'assets/img/exo_hip_adduction.webp',
          tips: [
            'Règle l’ouverture selon ta souplesse sans forcer sur l’aine, puis serre en contrôlant le retour.'
          ]
        },
        {
          id: 'sumo_db',
          label: 'Squat Sumo haltère',
          machine: '1 haltère lourd (pieds très écartés)',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'haltère',
          defaultWeight: 18,
          img: 'assets/img/exo_hip_adduction.webp',
          tips: [
            'Pieds larges pointés à 45°, descends droit en poussant les genoux vers l’extérieur : top à la maison.'
          ]
        }
      ]
    },

    dips: {
      id: 'dips',
      name: 'Dips (Pecs & Triceps)',
      category: 'Haut · Pectoraux',
      primaryMuscles: ['Bas des pectoraux', 'Triceps'],
      secondaryMuscles: ['Deltoïdes ant.'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Descente coudes 90°', 'Poussée complète'],
      variants: [
        {
          id: 'assisted_machine',
          label: 'Machine assistée',
          machine: 'Machine Dips / Tractions assistés',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'contrepoids',
          defaultWeight: 25,
          img: 'assets/img/exo_dips.webp',
          tips: [
            'Parfait pour maîtriser les dips proprement : plus tu baisses le contrepoids au fil des semaines, plus tu es fort !',
            'Descends jusqu’à 90° aux coudes (pas plus bas si tes épaules sont sensibles).'
          ]
        },
        {
          id: 'parallel_bars',
          label: 'Barres parallèles (PDC)',
          machine: 'Station dips barres parallèles',
          equipmentType: 'bodyweight',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'lest',
          defaultWeight: 0,
          img: 'assets/img/exo_dips.webp',
          tips: [
            'Buste légèrement penché = plus de pectoraux · Buste bien droit = plus de triceps.'
          ]
        },
        {
          id: 'bench_dips',
          label: 'Dips banc (maison)',
          machine: 'Banc plat ou chaise solide',
          equipmentType: 'bodyweight',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'lest',
          defaultWeight: 0,
          img: 'assets/img/exo_dips.webp',
          tips: [
            'Mains sur le bord du banc, descends le dos proche du banc et remonte en contractant les triceps.'
          ]
        }
      ]
    },

    cable_pullover: {
      id: 'cable_pullover',
      name: 'Pull-over poulie haute',
      category: 'Haut · Dos',
      primaryMuscles: ['Grand dorsal (largeur)'],
      secondaryMuscles: ['Grand rond', 'Abdos', 'Triceps (longue portion)'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Étirement bras hauts', 'Tirage arc vers les cuisses'],
      variants: [
        {
          id: 'cable_bar',
          label: 'Poulie haute (barre / corde)',
          machine: 'Poulie haute + barre droite ou corde',
          equipmentType: 'cable',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 22.5,
          img: 'assets/img/exo_cable_pullover.webp',
          tips: [
            'Zéro pression sur le bas du dos ! Buste légèrement penché, bras presque tendus, abaisse la barre jusqu’aux cuisses en serrant les dorsaux.'
          ]
        },
        {
          id: 'db_pullover',
          label: 'Haltère sur banc',
          machine: 'Banc plat + 1 haltère (allongé)',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'haltère',
          defaultWeight: 16,
          img: 'assets/img/exo_cable_pullover.webp',
          tips: [
            'Allongé sur le banc, descends l’haltère derrière la tête en ouvrant la cage thoracique puis ramène au-dessus du nombril.'
          ]
        }
      ]
    },

    hammer_curl: {
      id: 'hammer_curl',
      name: 'Curl marteau',
      category: 'Haut · Bras',
      primaryMuscles: ['Brachial', 'Biceps', 'Avant-bras'],
      secondaryMuscles: ['Long supinateur'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Bras tendus prise neutre', 'Flexion pouces vers épaules'],
      variants: [
        {
          id: 'dumbbells',
          label: '2 Haltères (neutre)',
          machine: 'Paire d’haltères en prise marteau',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'par haltère',
          defaultWeight: 12,
          img: 'assets/img/exo_hammer_curl.webp',
          tips: [
            'Paumes face à face (pouces vers le haut), coudes collés aux côtes : donne beaucoup d’épaisseur aux bras et soulage les poignets.'
          ]
        },
        {
          id: 'cable_rope',
          label: 'Poulie basse (corde)',
          machine: 'Poulie basse + corde double',
          equipmentType: 'cable',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 17.5,
          img: 'assets/img/exo_hammer_curl.webp',
          tips: [
            'Tension continue du début à la fin, écarte légèrement les deux extrémités de la corde en haut.'
          ]
        }
      ]
    },

    preacher_curl: {
      id: 'preacher_curl',
      name: 'Curl pupitre (Larry Scott)',
      category: 'Haut · Bras',
      primaryMuscles: ['Biceps (courte portion)'],
      secondaryMuscles: ['Brachial'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Descente contrôlée', 'Montée isolation pure'],
      variants: [
        {
          id: 'ez_bar',
          label: 'Pupitre barre EZ',
          machine: 'Banc pupitre + barre EZ',
          equipmentType: 'barbell',
          barWeight: 10,
          stepKg: 2.5,
          unitLabel: 'total',
          defaultWeight: 22.5,
          img: 'assets/img/exo_preacher_curl.webp',
          tips: [
            'Zéro triche possible : triceps plaqués sur le coussin, ne tends pas complètement les coudes à 100 % en bas pour protéger le tendon.'
          ]
        },
        {
          id: 'machine_curl',
          label: 'Machine Biceps',
          machine: 'Machine Curl Biceps pupitre guidé',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 25,
          img: 'assets/img/exo_preacher_curl.webp',
          tips: [
            'Aligne l’axe de tes coudes avec le repère rouge de la machine pour une congestion maximale.'
          ]
        },
        {
          id: 'db_one_arm',
          label: 'Pupitre haltère (1 bras)',
          machine: 'Pupitre ou banc incliné + 1 haltère',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 1,
          unitLabel: 'haltère',
          defaultWeight: 10,
          img: 'assets/img/exo_preacher_curl.webp',
          tips: [
            'Un bras à la fois : corrige les déséquilibres gauche/droite.'
          ]
        }
      ]
    },

    skull_crusher: {
      id: 'skull_crusher',
      name: 'Barre au front (Triceps)',
      category: 'Haut · Bras',
      primaryMuscles: ['Triceps (longue portion)'],
      secondaryMuscles: ['Anconé'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Descente derrière le front', 'Extension verticale'],
      variants: [
        {
          id: 'ez_bar',
          label: 'Barre EZ allongé',
          machine: 'Banc plat + barre EZ',
          equipmentType: 'barbell',
          barWeight: 10,
          stepKg: 2.5,
          unitLabel: 'total',
          defaultWeight: 22.5,
          img: 'assets/img/exo_skull_crusher.webp',
          tips: [
            'Descends la barre légèrement derrière le front (pas sur le nez) en gardant les coudes fixes et serrés.'
          ]
        },
        {
          id: 'dumbbells',
          label: '2 Haltères allongé',
          machine: 'Banc plat + paire d’haltères',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'par haltère',
          defaultWeight: 8,
          img: 'assets/img/exo_skull_crusher.webp',
          tips: [
            'Prise neutre ultra douce pour les coudes et parfait pour la maison ou quand la barre EZ est prise.'
          ]
        }
      ]
    },

    pushups: {
      id: 'pushups',
      name: 'Pompes (Poids du corps)',
      category: 'Haut · Pectoraux',
      primaryMuscles: ['Pectoraux', 'Triceps'],
      secondaryMuscles: ['Deltoïdes ant.', 'Gainage abdos'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Descente poitrine au sol', 'Poussée gainée'],
      variants: [
        {
          id: 'standard',
          label: 'Pompes classiques',
          machine: 'Au sol (poids du corps)',
          equipmentType: 'bodyweight',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'lest',
          defaultWeight: 0,
          img: 'assets/img/exo_pushups.webp',
          tips: [
            'Corps gainé en planche droite (fesses ni trop hautes ni creusées), coudes à ~45° du buste.'
          ]
        },
        {
          id: 'incline_easy',
          label: 'Pompes inclinées (reprise)',
          machine: 'Mains surélevées sur banc ou support',
          equipmentType: 'bodyweight',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'lest',
          defaultWeight: 0,
          img: 'assets/img/exo_pushups.webp',
          tips: [
            'Idéal en reprise ou pour enchaîner 15 belles répétitions propres sans forcer sur les épaules.'
          ]
        },
        {
          id: 'diamond',
          label: 'Pompes diamant (triceps)',
          machine: 'Mains rapprochées au sol',
          equipmentType: 'bodyweight',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'lest',
          defaultWeight: 0,
          img: 'assets/img/exo_pushups.webp',
          tips: [
            'Pouces et index proches sous la poitrine pour cibler intensément les triceps et le centre des pecs.'
          ]
        }
      ]
    },

    deadlift: {
      id: 'deadlift',
      name: 'Soulevé de terre (Deadlift)',
      category: 'Bas · Chaîne post.',
      primaryMuscles: ['Chaîne postérieure', 'Ischios', 'Fessiers'],
      secondaryMuscles: ['Dos complet', 'Avant-bras', 'Gainage'],
      defaultMode: 'pyramid_up',
      tempo: '2-1-1',
      phases: ['Mise en tension dos plat', 'Extension complète debout'],
      variants: [
        {
          id: 'barbell',
          label: 'Barre olympique',
          machine: 'Plateforme + barre olympique',
          equipmentType: 'barbell',
          barWeight: 20,
          stepKg: 5,
          unitLabel: 'total',
          defaultWeight: 60,
          img: 'assets/img/exo_deadlift.webp',
          tips: [
            'Barre collée aux tibias, poitrine sortie, dos 100 % verrouillé avant de pousser le sol avec les jambes.',
            'En cas de douleur lombaire, bascule sur Trap Bar ou Leg Curl / Hip Thrust.'
          ]
        },
        {
          id: 'trap_bar',
          label: 'Trap Bar (dos sécurisé)',
          machine: 'Hex Bar / Trap Bar (poignées hautes)',
          equipmentType: 'barbell',
          barWeight: 25,
          stepKg: 5,
          unitLabel: 'total',
          defaultWeight: 65,
          img: 'assets/img/exo_deadlift.webp',
          tips: [
            'Centre de gravité aligné avec le corps : beaucoup moins de stress sur le bas du dos que la barre droite.'
          ]
        },
        {
          id: 'dumbbells',
          label: '2 Haltères lourds',
          machine: 'Paire d’haltères lourds',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'par haltère',
          defaultWeight: 18,
          img: 'assets/img/exo_deadlift.webp',
          tips: [
            'Excellente option maison ou salle bondée : garde les haltères proches des cuisses.'
          ]
        }
      ]
    },

    shrugs: {
      id: 'shrugs',
      name: 'Shrugs (Trapèzes)',
      category: 'Haut · Dos',
      primaryMuscles: ['Trapèzes supérieurs'],
      secondaryMuscles: ['Avant-bras (poigne)'],
      defaultMode: 'straight',
      tempo: '2-2-1',
      phases: ['Épaules basses relâchées', 'Haussement vers les oreilles'],
      variants: [
        {
          id: 'dumbbells',
          label: '2 Haltères',
          machine: 'Paire d’haltères lourds (debout)',
          equipmentType: 'dumbbell',
          barWeight: 0,
          stepKg: 2,
          unitLabel: 'par haltère',
          defaultWeight: 18,
          img: 'assets/img/exo_shrugs.webp',
          tips: [
            'Monte les épaules bien droit vers les oreilles (sans faire de cercles), bloque 1–2 secondes en haut puis redescends doucement.'
          ]
        },
        {
          id: 'barbell_smith',
          label: 'Barre / Smith Machine',
          machine: 'Barre libre ou Smith Machine',
          equipmentType: 'barbell',
          barWeight: 20,
          stepKg: 5,
          unitLabel: 'total',
          defaultWeight: 50,
          img: 'assets/img/exo_shrugs.webp',
          tips: [
            'Prise largeur d’épaules, bras tendus, garde la nuque neutre sans pousser la tête en avant.'
          ]
        }
      ]
    },

    cable_crunch: {
      id: 'cable_crunch',
      name: 'Crunch poulie & Abdos salle',
      category: 'Abdos · Gainage',
      primaryMuscles: ['Grand droit (Abdos)'],
      secondaryMuscles: ['Obliques', 'Transverse'],
      defaultMode: 'straight',
      tempo: '2-1-1',
      phases: ['Buste redressé à genoux', 'Enroulement abdos (coudes vers cuisses)'],
      variants: [
        {
          id: 'cable_rope',
          label: 'Poulie haute (corde)',
          machine: 'Poulie haute + corde (à genoux sur tapis)',
          equipmentType: 'cable',
          barWeight: 0,
          stepKg: 2.5,
          unitLabel: 'plaques',
          defaultWeight: 25,
          img: 'assets/img/exo_cable_crunch.webp',
          tips: [
            'Garde les hanches fixes et enroule vraiment la colonne (comme pour amener tes côtes vers le bassin) en soufflant fort.'
          ]
        },
        {
          id: 'ab_machine',
          label: 'Machine Crunch Abdos',
          machine: 'Machine Crunch assis (charge réglable)',
          equipmentType: 'machine',
          barWeight: 0,
          stepKg: 5,
          unitLabel: 'plaques',
          defaultWeight: 30,
          img: 'assets/img/exo_cable_crunch.webp',
          tips: [
            'Ne tire pas avec les bras : concentre-toi uniquement sur l’enroulement des abdominaux.'
          ]
        },
        {
          id: 'hanging_raise',
          label: 'Chaise romaine / Suspendu',
          machine: 'Chaise romaine ou barre fixe',
          equipmentType: 'bodyweight',
          barWeight: 0,
          stepKg: 1,
          unitLabel: 'lest',
          defaultWeight: 0,
          img: 'assets/img/exo_cable_crunch.webp',
          tips: [
            'Enroule légèrement le bassin en haut du mouvement pour engager le bas des abdos.'
          ]
        }
      ]
    }
  };

  /* Cardio Finishers ("Encore un peu de force ?") */
  const CARDIO_FINISHERS = {
    treadmill_incline: {
      id: 'treadmill_incline',
      name: 'Tapis incliné 15 %',
      shortName: 'Tapis 15 %',
      machine: 'Tapis de course · Inclinaison 15 % · 4,0 km/h',
      primaryMuscles: ['Fessiers', 'Mollets', 'Quadriceps'],
      secondaryMuscles: ['Ischios', 'Cardio brûle-graisse'],
      phases: ['Foulée montée gauche', 'Foulée montée droite'],
      defaultDurationMin: 15,
      defaultIncline: 15,
      defaultSpeedKmh: 4.0,
      img: 'assets/img/exo_treadmill_incline.webp',
      tips: [
        'Règle l’inclinaison à 15 % et la vitesse à 4,0 km/h — sans t’accrocher aux poignées (ça divise les calories par deux !).',
        'Marche active en zone brûle-graisse : préserve ton muscle tout en puisant dans les graisses.'
      ]
    },
    elliptical: {
      id: 'elliptical',
      name: 'Vélo elliptique',
      shortName: 'Elliptique',
      machine: 'Elliptique · Résistance moyenne (si tapis pris)',
      primaryMuscles: ['Quadriceps', 'Fessiers', 'Mollets'],
      secondaryMuscles: ['Dos', 'Bras', 'Cardio'],
      phases: ['Poussée fluide', 'Tirage bras/jambes'],
      defaultDurationMin: 15,
      met: 7.5,
      img: 'assets/img/exo_elliptical.webp',
      tips: [
        'Excellente alternative sans impact articulaire si tous les tapis de course sont occupés.',
        'Pousse et tire activement avec les poignées mobiles pour engager tout le corps.'
      ]
    },
    rowing_machine: {
      id: 'rowing_machine',
      name: 'Rameur brûle-graisse',
      shortName: 'Rameur',
      machine: 'Rameur ergomètre · Allure constante',
      primaryMuscles: ['Dos', 'Quadriceps'],
      secondaryMuscles: ['Fessiers', 'Bras', 'Cardio'],
      phases: ['Attaque jambes', 'Tirage poitrine'],
      defaultDurationMin: 15,
      met: 8.5,
      img: 'assets/img/exo_rowing_machine.webp',
      tips: [
        'Pousse d’abord fort avec les jambes puis tire la poignée vers le bas des pectoraux.',
        'Garde une cadence régulière de 22 à 26 coups/min sur les 15 minutes.'
      ]
    }
  };

  /* Fitadium 4-Day Split (#som_1_2) : Lun, Mar, Jeu, Ven + Mer, Sam, Dim Repos */
  const WEEK_PLAN = [
    {
      dayIndex: 1, dayName: 'Lundi', shortDay: 'Lun', type: 'workout',
      id: 'haut_1', title: 'Haut 1 — Force', focus: 'Pectoraux · Dos · Épaules',
      tag: 'Force', durationMin: 50, restLabel: '2–3 min', metStrength: 5.5,
      exercises: [
        { exerciseId: 'bench_press', sets: 4, reps: '6–8', restSec: 150 },
        { exerciseId: 'barbell_row', sets: 4, reps: '6–8', restSec: 150 },
        { exerciseId: 'overhead_press', sets: 4, reps: '6–8', restSec: 120 },
        { exerciseId: 'weighted_pullup', sets: 4, reps: '6–8', restSec: 120 }
      ]
    },
    {
      dayIndex: 2, dayName: 'Mardi', shortDay: 'Mar', type: 'workout',
      id: 'bas_1', title: 'Bas 1 — Force', focus: 'Quadriceps · Ischios · Mollets',
      tag: 'Force', durationMin: 50, restLabel: '2–3 min', metStrength: 6.2,
      exercises: [
        { exerciseId: 'squat', sets: 4, reps: '6–8', restSec: 150 },
        { exerciseId: 'romanian_deadlift', sets: 4, reps: '6–8', restSec: 150 },
        { exerciseId: 'leg_press', sets: 4, reps: '6–8', restSec: 120 },
        { exerciseId: 'calf_raise', sets: 4, reps: '6–8', restSec: 90 }
      ]
    },
    {
      dayIndex: 3, dayName: 'Mercredi', shortDay: 'Mer', type: 'rest',
      id: 'repos_mer', title: 'Repos & Récupération', focus: 'Récupération musculaire ou cardio doux optionnel',
      tips: [
        'Sommeil : vise 7 à 9 h pour maximiser la récupération musculaire et hormonale.',
        'Perte de poids : garde tes protéines hautes (~1,8 à 2 g/kg) même les jours de repos pour préserver le muscle.',
        'Si tu as de l’énergie, tu peux lancer une session Tapis incliné 15 % ci-dessous !'
      ]
    },
    {
      dayIndex: 4, dayName: 'Jeudi', shortDay: 'Jeu', type: 'workout',
      id: 'haut_2', title: 'Haut 2 — Volume', focus: 'Pectoraux · Dos · Bras',
      tag: 'Volume', durationMin: 45, restLabel: '60–90 s', metStrength: 5.2,
      exercises: [
        { exerciseId: 'incline_db_press', sets: 3, reps: '10–15', restSec: 75 },
        { exerciseId: 'lat_pulldown', sets: 3, reps: '10–15', restSec: 75 },
        { exerciseId: 'dumbbell_fly', sets: 3, reps: '10–15', restSec: 60 },
        { exerciseId: 'biceps_curl', sets: 3, reps: '10–15', restSec: 60 },
        { exerciseId: 'triceps_pushdown', sets: 3, reps: '10–15', restSec: 60 }
      ]
    },
    {
      dayIndex: 5, dayName: 'Vendredi', shortDay: 'Ven', type: 'workout',
      id: 'bas_2', title: 'Bas 2 — Volume', focus: 'Quadriceps · Ischios · Mollets',
      tag: 'Volume', durationMin: 45, restLabel: '60–90 s', metStrength: 5.8,
      exercises: [
        { exerciseId: 'lunges', sets: 3, reps: '10–15', restSec: 75 },
        { exerciseId: 'leg_press', sets: 3, reps: '10–15', restSec: 75 },
        { exerciseId: 'leg_curl', sets: 3, reps: '10–15', restSec: 60 },
        { exerciseId: 'leg_extension', sets: 3, reps: '10–15', restSec: 60 },
        { exerciseId: 'calf_raise', sets: 3, reps: '10–15', restSec: 60 }
      ]
    },
    {
      dayIndex: 6, dayName: 'Samedi', shortDay: 'Sam', type: 'rest',
      id: 'repos_sam', title: 'Repos actif', focus: 'Marche, hydratation & récupération',
      tips: [
        'Une marche active de 20–30 min ou une session Tapis incliné 15 % aide la sèche sans fatiguer tes muscles.',
        'Bois 2 à 2,5 L d’eau sur la journée.'
      ]
    },
    {
      dayIndex: 0, dayName: 'Dimanche', shortDay: 'Dim', type: 'rest',
      id: 'repos_dim', title: 'Repos & Bilan', focus: 'Prépare tes charges de la semaine',
      tips: [
        'Fais ta pesée hebdomadaire dans l’onglet Profil pour suivre ta perte de poids.',
        'Recharge les batteries avant Lundi — Haut 1 (Force) !'
      ]
    }
  ];

  const SCHEME_LABELS = {
    pyramid_up: { short: 'Pyramidal ↑', desc: 'Monte la charge et réduis les reps à chaque série' },
    pyramid_full: { short: 'Pyramidal ↑↓', desc: 'Monte jusqu’au pic lourd puis redescends en congestion' },
    reverse_pyramid: { short: 'Dégressif ↓', desc: 'Commence au plus lourd à frais puis allège' },
    drop_set: { short: '🔥 Drop Set', desc: 'Séries lourdes + final dégressif enchaîné (−25 % → −45 %, 0 s repos)' },
    straight: { short: 'Classique', desc: 'Même charge sur toutes les séries' }
  };

  const REST_PRESETS = [45, 60, 75, 90, 120, 150, 180];

  const REST_PACES = {
    cut: {
      id: 'cut',
      label: '🔥 Sèche',
      short: '1 min',
      desc: 'Repos courts (1 min) : rythme cardio élevé pour brûler un maximum',
      forceSec: 60,
      volumeSec: 60,
      forceLabel: '1 min',
      volumeLabel: '1 min',
      durationDelta: -10
    },
    balanced: {
      id: 'balanced',
      label: '⚡ Équilibré',
      short: '1m – 1m30',
      desc: 'Idéal perte de poids + muscle (1 min 30 Force · 1 min Volume)',
      forceSec: 90,
      volumeSec: 60,
      forceLabel: '1 min 30',
      volumeLabel: '1 min',
      durationDelta: -5
    },
    strength: {
      id: 'strength',
      label: '🏋️ Force',
      short: '2–3 min',
      desc: 'Repos longs Fitadium (2 min – 2 min 30 Force · 60–75 s Volume)',
      forceSec: null,
      volumeSec: null,
      forceLabel: '2–3 min',
      volumeLabel: '60–90 s',
      durationDelta: 0
    }
  };

  /* Circuit Abdos Express 5 min (4 exercices 3D studio animés · 2 tours) */
  const ABS_CIRCUIT = {
    id: 'abs_express_5min',
    name: 'Abdos Express 5 min',
    shortName: 'Abdos 5 min',
    rounds: 2,
    workSec: 30,
    restSec: 10,
    met: 6.5,
    exercises: [
      {
        id: 'abs_plank',
        name: 'Gainage planche dynamique',
        machine: 'Tapis au sol · Avant-bras (Body Saw)',
        primaryMuscles: ['Abdos (grand droit)', 'Transverse'],
        secondaryMuscles: ['Obliques', 'Épaules'],
        phases: ['Planche alignée', 'Tension dynamique avant'],
        img: 'assets/img/exo_abs_plank.webp',
        tips: [
          'Corps parfaitement aligné des épaules aux talons, rentre le nombril et serre les fessiers.',
          'Avance et recule légèrement sur les avant-bras sans jamais creuser le bas du dos.'
        ]
      },
      {
        id: 'abs_bicycle',
        name: 'Crunch vélo (Obliques)',
        machine: 'Tapis au sol · Rotation contrôlée',
        primaryMuscles: ['Obliques', 'Grand droit'],
        secondaryMuscles: ['Fléchisseurs hanches'],
        phases: ['Coude droit → genou gauche', 'Coude gauche → genou droit'],
        img: 'assets/img/exo_abs_bicycle.webp',
        tips: [
          'Mains posées légèrement derrière les oreilles sans tirer sur la nuque.',
          'Amène l’épaule vers le genou opposé en tendant l’autre jambe à ras du sol.'
        ]
      },
      {
        id: 'abs_leg_raise',
        name: 'Relevés de jambes allongé',
        machine: 'Tapis au sol · Bas des abdos',
        primaryMuscles: ['Bas des abdos', 'Grand droit'],
        secondaryMuscles: ['Fléchisseurs hanches', 'Quadriceps'],
        phases: ['Descente ras du sol', 'Montée verticale 90°'],
        img: 'assets/img/exo_abs_leg_raise.webp',
        tips: [
          'Plaque les lombaires au sol, mains à plat le long des hanches.',
          'Freine la descente des jambes sans poser les talons au sol entre deux répétitions.'
        ]
      },
      {
        id: 'abs_mountain_climber',
        name: 'Mountain Climbers',
        machine: 'Tapis au sol · Abdos + Cardio brûle-graisse',
        primaryMuscles: ['Abdos', 'Obliques'],
        secondaryMuscles: ['Épaules', 'Quadriceps'],
        phases: ['Genou droit poitrine', 'Genou gauche poitrine'],
        img: 'assets/img/exo_abs_mountain_climber.webp',
        tips: [
          'Mains sous les épaules, bassin bas et stable : enchaîne les genoux vers la poitrine à bon rythme.',
          'Souffle court et régulier pour garder la sangle abdominale verrouillée.'
        ]
      }
    ]
  };

  /* Objectifs utilisateur (adaptent calories, jauge de poids et rythme conseillé) */
  const GOALS = {
    cut: {
      id: 'cut',
      label: '🔥 Perdre du poids',
      short: 'Sèche',
      desc: 'Déficit calorique (−400 kcal) + cardio tapis 15 % pour sécher sans perdre ton muscle.',
      kcalDelta: -400,
      proteinPerKg: 1.9,
      defaultRestPace: 'balanced',
      habitLabel: 'Déficit kcal',
      weeklyRateKg: 0.55
    },
    bulk: {
      id: 'bulk',
      label: '💪 Prendre du poids',
      short: 'Prise de masse',
      desc: 'Surplus propre (+300 kcal) + charges progressives pour prendre du muscle sec.',
      kcalDelta: 300,
      proteinPerKg: 1.85,
      defaultRestPace: 'strength',
      habitLabel: 'Surplus kcal',
      weeklyRateKg: 0.35
    },
    recomp: {
      id: 'recomp',
      label: '⚡ Remise en forme',
      short: 'Tonification',
      desc: 'Maintien calorique + musculation & abdos pour te tonifier et gagner en énergie.',
      kcalDelta: 0,
      proteinPerKg: 1.7,
      defaultRestPace: 'balanced',
      habitLabel: 'Repas équilibrés',
      weeklyRateKg: 0.35
    }
  };

  /* Programmes multi-niveaux partageables (tous 100 % compatibles avec les 47 démos 3D) */
  const PROGRAMS = {
    fitadium_4j: {
      id: 'fitadium_4j',
      name: 'Haut / Bas — 4 jours',
      shortName: '4 jours (Haut/Bas)',
      level: 'Intermédiaire · Avancé',
      schedule: 'Lun · Mar · Jeu · Ven',
      desc: 'Le programme Fitadium Force & Volume : 2 séances Haut + 2 séances Bas.',
      days: WEEK_PLAN
    },
    fullbody_3j: {
      id: 'fullbody_3j',
      name: 'Full Body — 3 jours',
      shortName: '3 jours (Full Body)',
      level: 'Débutant · Emploi du temps chargé',
      schedule: 'Lun · Mer · Ven',
      desc: 'Tout le corps travaillé 3 fois par semaine — idéal pour démarrer ou sécher vite.',
      days: [
        {
          dayIndex: 1, dayName: 'Lundi', shortDay: 'Lun', type: 'workout',
          id: 'fb_1', title: 'Full Body A — Bases', focus: 'Pectoraux · Dos · Jambes · Bras',
          tag: 'Force', durationMin: 45, restLabel: '1 min 30', metStrength: 5.8,
          exercises: [
            { exerciseId: 'squat', sets: 3, reps: '8–10', restSec: 90 },
            { exerciseId: 'bench_press', sets: 3, reps: '8–10', restSec: 90 },
            { exerciseId: 'lat_pulldown', sets: 3, reps: '10–12', restSec: 75 },
            { exerciseId: 'overhead_press', sets: 3, reps: '10–12', restSec: 75 },
            { exerciseId: 'biceps_curl', sets: 3, reps: '12–15', restSec: 60 }
          ]
        },
        {
          dayIndex: 2, dayName: 'Mardi', shortDay: 'Mar', type: 'rest',
          id: 'fb_rep_mar', title: 'Repos actif', focus: 'Récupération ou cardio / abdos optionnels',
          tips: [
            'Tes muscles récupèrent et se renforcent pendant les jours de repos.',
            'Envie de bouger ? Lance le Tapis 15 % ou Abdos Express 5 min ci-dessous.'
          ]
        },
        {
          dayIndex: 3, dayName: 'Mercredi', shortDay: 'Mer', type: 'workout',
          id: 'fb_2', title: 'Full Body B — Chaîne post.', focus: 'Ischios · Dos · Pecs · Triceps',
          tag: 'Volume', durationMin: 45, restLabel: '1 min', metStrength: 5.7,
          exercises: [
            { exerciseId: 'romanian_deadlift', sets: 3, reps: '8–10', restSec: 90 },
            { exerciseId: 'incline_db_press', sets: 3, reps: '10–12', restSec: 75 },
            { exerciseId: 'barbell_row', sets: 3, reps: '8–10', restSec: 90 },
            { exerciseId: 'lunges', sets: 3, reps: '10–12', restSec: 75 },
            { exerciseId: 'triceps_pushdown', sets: 3, reps: '12–15', restSec: 60 }
          ]
        },
        {
          dayIndex: 4, dayName: 'Jeudi', shortDay: 'Jeu', type: 'rest',
          id: 'fb_rep_jeu', title: 'Repos & Récupération', focus: 'Hydratation & mobilité',
          tips: [
            'Garde ton apport en protéines régulier même sans séance muscu.',
            'Vise 7 à 8 h de sommeil avant la dernière séance de vendredi.'
          ]
        },
        {
          dayIndex: 5, dayName: 'Vendredi', shortDay: 'Ven', type: 'workout',
          id: 'fb_3', title: 'Full Body C — Congestion', focus: 'Jambes · Pecs · Dos · Mollets',
          tag: 'Volume', durationMin: 45, restLabel: '1 min', metStrength: 5.6,
          exercises: [
            { exerciseId: 'leg_press', sets: 3, reps: '10–12', restSec: 75 },
            { exerciseId: 'dumbbell_fly', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'weighted_pullup', sets: 3, reps: '8–10', restSec: 90 },
            { exerciseId: 'leg_curl', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'calf_raise', sets: 3, reps: '12–15', restSec: 60 }
          ]
        },
        {
          dayIndex: 6, dayName: 'Samedi', shortDay: 'Sam', type: 'rest',
          id: 'fb_rep_sam', title: 'Repos actif', focus: 'Marche, abdos ou tapis doux',
          tips: ['Une petite marche active ou le circuit Abdos 5 min entretient la forme sans fatigue.']
        },
        {
          dayIndex: 0, dayName: 'Dimanche', shortDay: 'Dim', type: 'rest',
          id: 'fb_rep_dim', title: 'Repos & Bilan', focus: 'Pesée hebdomadaire & préparation',
          tips: ['Enregistre ta pesée dans Profil pour voir ta jauge avancer !']
        }
      ]
    },
    ppl_5j: {
      id: 'ppl_5j',
      name: 'Push / Pull / Legs — 5 jours',
      shortName: '5 jours (PPL)',
      level: 'Avancé · Volume maximal',
      schedule: 'Lun · Mar · Mer · Ven · Sam',
      desc: 'Découpage pro Push / Pull / Legs + rappel Haut & Bas pour exploser le volume.',
      days: [
        {
          dayIndex: 1, dayName: 'Lundi', shortDay: 'Lun', type: 'workout',
          id: 'ppl_push', title: 'Push — Pecs · Épaules · Triceps', focus: 'Poussée complète du haut du corps',
          tag: 'Force', durationMin: 50, restLabel: '1 min 30', metStrength: 5.5,
          exercises: [
            { exerciseId: 'bench_press', sets: 4, reps: '6–8', restSec: 120 },
            { exerciseId: 'incline_db_press', sets: 3, reps: '10–12', restSec: 90 },
            { exerciseId: 'overhead_press', sets: 3, reps: '8–10', restSec: 90 },
            { exerciseId: 'dumbbell_fly', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'triceps_pushdown', sets: 3, reps: '12–15', restSec: 60 }
          ]
        },
        {
          dayIndex: 2, dayName: 'Mardi', shortDay: 'Mar', type: 'workout',
          id: 'ppl_pull', title: 'Pull — Dos · Biceps', focus: 'Tirage vertical, horizontal et bras',
          tag: 'Force', durationMin: 45, restLabel: '1 min 30', metStrength: 5.4,
          exercises: [
            { exerciseId: 'weighted_pullup', sets: 4, reps: '6–8', restSec: 120 },
            { exerciseId: 'barbell_row', sets: 4, reps: '8–10', restSec: 90 },
            { exerciseId: 'lat_pulldown', sets: 3, reps: '10–12', restSec: 75 },
            { exerciseId: 'biceps_curl', sets: 4, reps: '10–15', restSec: 60 }
          ]
        },
        {
          dayIndex: 3, dayName: 'Mercredi', shortDay: 'Mer', type: 'workout',
          id: 'ppl_legs', title: 'Legs — Quadriceps · Ischios · Mollets', focus: 'Séance jambes complète',
          tag: 'Force', durationMin: 50, restLabel: '1 min 30', metStrength: 6.3,
          exercises: [
            { exerciseId: 'squat', sets: 4, reps: '6–8', restSec: 120 },
            { exerciseId: 'romanian_deadlift', sets: 4, reps: '8–10', restSec: 120 },
            { exerciseId: 'leg_press', sets: 3, reps: '10–12', restSec: 90 },
            { exerciseId: 'leg_curl', sets: 3, reps: '10–12', restSec: 60 },
            { exerciseId: 'calf_raise', sets: 4, reps: '12–15', restSec: 60 }
          ]
        },
        {
          dayIndex: 4, dayName: 'Jeudi', shortDay: 'Jeu', type: 'rest',
          id: 'ppl_rep_jeu', title: 'Repos milieu de semaine', focus: 'Recharge musculaire avant le rappel',
          tips: [
            'Après 3 jours intenses, privilégie le sommeil, l’eau et les protéines.',
            'Option douce : 5 min d’Abdos Express ou 15 min de marche inclinée.'
          ]
        },
        {
          dayIndex: 5, dayName: 'Vendredi', shortDay: 'Ven', type: 'workout',
          id: 'ppl_upper', title: 'Haut Volume — Congestion', focus: 'Pecs · Dos · Bras en séries longues',
          tag: 'Volume', durationMin: 45, restLabel: '1 min', metStrength: 5.3,
          exercises: [
            { exerciseId: 'incline_db_press', sets: 3, reps: '10–15', restSec: 75 },
            { exerciseId: 'lat_pulldown', sets: 3, reps: '10–15', restSec: 75 },
            { exerciseId: 'dumbbell_fly', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'biceps_curl', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'triceps_pushdown', sets: 3, reps: '12–15', restSec: 60 }
          ]
        },
        {
          dayIndex: 6, dayName: 'Samedi', shortDay: 'Sam', type: 'workout',
          id: 'ppl_lower', title: 'Bas Volume — Sculpture', focus: 'Fentes · Extensions · Ischios · Mollets',
          tag: 'Volume', durationMin: 45, restLabel: '1 min', metStrength: 5.9,
          exercises: [
            { exerciseId: 'lunges', sets: 3, reps: '10–12', restSec: 75 },
            { exerciseId: 'leg_extension', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'leg_curl', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'calf_raise', sets: 3, reps: '12–15', restSec: 60 }
          ]
        },
        {
          dayIndex: 0, dayName: 'Dimanche', shortDay: 'Dim', type: 'rest',
          id: 'ppl_rep_dim', title: 'Repos complet & Bilan', focus: 'Prépare ta nouvelle semaine',
          tips: ['Pesée hebdo dans Profil et repos complet pour repartir fort lundi !']
        }
      ]
    },
    femme_3j: {
      id: 'femme_3j',
      name: 'Femme · Tonus & Bas du corps — 3j',
      shortName: '3j Femme (Tonus)',
      level: 'Femme · Silhouette & Fessiers',
      schedule: 'Lun · Mer · Ven',
      desc: 'Spécial femme : fessiers, jambes galbées, dos tonique et taille fine (avec options haltères / machines guidées).',
      days: [
        {
          dayIndex: 1, dayName: 'Lundi', shortDay: 'Lun', type: 'workout',
          id: 'fem_1', title: 'Fessiers & Jambes — Galbe', focus: 'Fessiers · Ischios · Quadriceps',
          tag: 'Volume', durationMin: 40, restLabel: '1 min', metStrength: 5.8,
          exercises: [
            { exerciseId: 'squat', sets: 3, reps: '10–12', restSec: 75 },
            { exerciseId: 'romanian_deadlift', sets: 3, reps: '10–12', restSec: 75 },
            { exerciseId: 'lunges', sets: 3, reps: '10–12', restSec: 60 },
            { exerciseId: 'leg_curl', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'calf_raise', sets: 3, reps: '15', restSec: 45 }
          ]
        },
        {
          dayIndex: 2, dayName: 'Mardi', shortDay: 'Mar', type: 'rest',
          id: 'fem_rep_mar', title: 'Repos actif · Taille & Marche', focus: 'Abdos Express 5 min ou marche inclinée',
          tips: [
            'Journée récupération : le circuit Abdos Express 5 min 3D ou 15 min de tapis incliné suffisent largement.',
            'Pense à bien t’hydrater et à garder tes protéines dans tes repas.'
          ]
        },
        {
          dayIndex: 3, dayName: 'Mercredi', shortDay: 'Mer', type: 'workout',
          id: 'fem_2', title: 'Haut du corps — Posture & Tonus', focus: 'Dos · Épaules · Bras fins & fermes',
          tag: 'Volume', durationMin: 40, restLabel: '1 min', metStrength: 5.2,
          exercises: [
            { exerciseId: 'lat_pulldown', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'barbell_row', sets: 3, reps: '10–12', restSec: 75 },
            { exerciseId: 'incline_db_press', sets: 3, reps: '10–12', restSec: 60 },
            { exerciseId: 'overhead_press', sets: 3, reps: '10–12', restSec: 60 },
            { exerciseId: 'triceps_pushdown', sets: 3, reps: '12–15', restSec: 45 }
          ]
        },
        {
          dayIndex: 4, dayName: 'Jeudi', shortDay: 'Jeu', type: 'rest',
          id: 'fem_rep_jeu', title: 'Repos & Mobilité', focus: 'Récupération avant la séance de vendredi',
          tips: [
            'Le muscle se dessine au repos : vise 7 à 8 h de sommeil.',
            'Tu peux préparer tranquillement le menu de la semaine dans l’onglet Repas.'
          ]
        },
        {
          dayIndex: 5, dayName: 'Vendredi', shortDay: 'Ven', type: 'workout',
          id: 'fem_3', title: 'Full Body Sculpt — Fessiers & Cardio', focus: 'Presse · Fentes · Dos · Brûle-graisses',
          tag: 'Volume', durationMin: 40, restLabel: '1 min', metStrength: 5.9,
          exercises: [
            { exerciseId: 'leg_press', sets: 4, reps: '12–15', restSec: 60 },
            { exerciseId: 'lunges', sets: 3, reps: '10–12', restSec: 60 },
            { exerciseId: 'leg_extension', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'lat_pulldown', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'biceps_curl', sets: 3, reps: '12–15', restSec: 45 }
          ]
        },
        {
          dayIndex: 6, dayName: 'Samedi', shortDay: 'Sam', type: 'rest',
          id: 'fem_rep_sam', title: 'Repos actif', focus: 'Marche, étirements ou Abdos 5 min',
          tips: ['Félicitations pour tes 3 séances de la semaine !']
        },
        {
          dayIndex: 0, dayName: 'Dimanche', shortDay: 'Dim', type: 'rest',
          id: 'fem_rep_dim', title: 'Repos & Bilan', focus: 'Bilan forme & préparation semaine',
          tips: ['Pense à noter ton poids ou ton tour de taille dans Profil pour suivre tes progrès.']
        }
      ]
    },
    split_4j: {
      id: 'split_4j',
      name: 'Split 2 Zones — 4 jours',
      shortName: '4 jours (2 Zones)',
      level: 'Tous niveaux · Congestion ciblée',
      schedule: 'Lun · Mar · Jeu · Ven',
      desc: 'Le grand classique de salle : 2 zones musculaires par séance pour un max de sensations et 0 dispersion.',
      days: [
        {
          dayIndex: 1, dayName: 'Lundi', shortDay: 'Lun', type: 'workout',
          id: 'sp_1', title: 'Pectoraux & Triceps', focus: 'Pecs complet · Dips · Triceps',
          tag: 'Volume', durationMin: 48, restLabel: '1 min 30', metStrength: 5.5,
          exercises: [
            { exerciseId: 'bench_press', sets: 4, reps: '8–10', restSec: 90 },
            { exerciseId: 'incline_db_press', sets: 3, reps: '10–12', restSec: 75 },
            { exerciseId: 'dumbbell_fly', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'dips', sets: 3, reps: '10–12', restSec: 75 },
            { exerciseId: 'triceps_pushdown', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'skull_crusher', sets: 3, reps: '10–12', restSec: 60 }
          ]
        },
        {
          dayIndex: 2, dayName: 'Mardi', shortDay: 'Mar', type: 'workout',
          id: 'sp_2', title: 'Dos & Biceps', focus: 'Largeur · Épaisseur · Biceps',
          tag: 'Volume', durationMin: 48, restLabel: '1 min 30', metStrength: 5.6,
          exercises: [
            { exerciseId: 'lat_pulldown', sets: 4, reps: '8–12', restSec: 90 },
            { exerciseId: 'barbell_row', sets: 4, reps: '8–10', restSec: 90 },
            { exerciseId: 'cable_pullover', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'preacher_curl', sets: 3, reps: '10–12', restSec: 60 },
            { exerciseId: 'hammer_curl', sets: 3, reps: '12–15', restSec: 60 }
          ]
        },
        {
          dayIndex: 3, dayName: 'Mercredi', shortDay: 'Mer', type: 'rest',
          id: 'sp_rep_mer', title: 'Repos actif', focus: 'Cardio doux, mobilité ou Abdos 5 min',
          tips: [
            'Récupération au milieu de la semaine avant le gros bloc Jambes de jeudi.',
            'Tu peux ajouter 20 min de tapis incliné ou elliptique sans fatiguer tes muscles.'
          ]
        },
        {
          dayIndex: 4, dayName: 'Jeudi', shortDay: 'Jeu', type: 'workout',
          id: 'sp_3', title: 'Jambes & Abdos', focus: 'Quadriceps · Ischios · Fessiers · Abdos',
          tag: 'Force', durationMin: 52, restLabel: '1 min 30', metStrength: 6.2,
          exercises: [
            { exerciseId: 'leg_press', sets: 4, reps: '10–12', restSec: 90 },
            { exerciseId: 'romanian_deadlift', sets: 3, reps: '8–10', restSec: 90 },
            { exerciseId: 'leg_extension', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'leg_curl', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'calf_raise', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'cable_crunch', sets: 3, reps: '15', restSec: 45 }
          ]
        },
        {
          dayIndex: 5, dayName: 'Vendredi', shortDay: 'Ven', type: 'workout',
          id: 'sp_4', title: 'Épaules & Rappel Bras', focus: 'Deltoïdes 3D · Trapèzes · Posture',
          tag: 'Volume', durationMin: 45, restLabel: '1 min', metStrength: 5.3,
          exercises: [
            { exerciseId: 'overhead_press', sets: 4, reps: '8–10', restSec: 90 },
            { exerciseId: 'lateral_raise', sets: 4, reps: '12–15', restSec: 60 },
            { exerciseId: 'face_pull', sets: 3, reps: '15', restSec: 60 },
            { exerciseId: 'shrugs', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'biceps_curl', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'triceps_pushdown', sets: 3, reps: '12–15', restSec: 60 }
          ]
        },
        {
          dayIndex: 6, dayName: 'Samedi', shortDay: 'Sam', type: 'rest',
          id: 'sp_rep_sam', title: 'Repos actif', focus: 'Cardio libre ou sortie active',
          tips: ['Super semaine ! Profite du repos pour bien récupérer et dormir.']
        },
        {
          dayIndex: 0, dayName: 'Dimanche', shortDay: 'Dim', type: 'rest',
          id: 'sp_rep_dim', title: 'Repos & Bilan', focus: 'Pesée hebdo & check-in Coach',
          tips: ['Fais ton Bilan Coach de fin de semaine pour adapter la semaine suivante !']
        }
      ]
    },
    femme_4j: {
      id: 'femme_4j',
      name: 'Femme · Fessiers & Tonus — 4j',
      shortName: '4j Femme (Fessiers)',
      level: 'Femme · Galbe & Silhouette',
      schedule: 'Lun · Mar · Jeu · Ven',
      desc: 'Programme complet 4 jours spécial fessiers & silhouette : Hip Thrust, Abducteurs, Fentes, Dos fin & Abdos.',
      days: [
        {
          dayIndex: 1, dayName: 'Lundi', shortDay: 'Lun', type: 'workout',
          id: 'fem4_1', title: 'Fessiers & Ischios — Galbe', focus: 'Hip Thrust · Ischios · Abducteurs',
          tag: 'Volume', durationMin: 45, restLabel: '1 min 15', metStrength: 5.9,
          exercises: [
            { exerciseId: 'hip_thrust', sets: 4, reps: '10–12', restSec: 90 },
            { exerciseId: 'romanian_deadlift', sets: 3, reps: '10–12', restSec: 75 },
            { exerciseId: 'hip_abduction', sets: 4, reps: '15–20', restSec: 45 },
            { exerciseId: 'leg_curl', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'cable_crunch', sets: 3, reps: '15', restSec: 45 }
          ]
        },
        {
          dayIndex: 2, dayName: 'Mardi', shortDay: 'Mar', type: 'workout',
          id: 'fem4_2', title: 'Haut du corps — Dos & Épaules', focus: 'Posture · Dos dessiné · Bras fermes',
          tag: 'Volume', durationMin: 42, restLabel: '1 min', metStrength: 5.2,
          exercises: [
            { exerciseId: 'lat_pulldown', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'cable_pullover', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'lateral_raise', sets: 3, reps: '15', restSec: 45 },
            { exerciseId: 'face_pull', sets: 3, reps: '15', restSec: 45 },
            { exerciseId: 'triceps_pushdown', sets: 3, reps: '12–15', restSec: 45 }
          ]
        },
        {
          dayIndex: 3, dayName: 'Mercredi', shortDay: 'Mer', type: 'rest',
          id: 'fem4_rep_mer', title: 'Repos actif · Marche & Taille', focus: 'Tapis 15 % doux ou Abdos 5 min',
          tips: ['Une marche inclinée ou 5 min d’Abdos Express sculpte la taille sans fatigue nerveuse.']
        },
        {
          dayIndex: 4, dayName: 'Jeudi', shortDay: 'Jeu', type: 'workout',
          id: 'fem4_3', title: 'Jambes & Fessiers — Sculpture', focus: 'Presse · Fentes · Adducteurs · Abducteurs',
          tag: 'Volume', durationMin: 45, restLabel: '1 min 15', metStrength: 6.0,
          exercises: [
            { exerciseId: 'leg_press', sets: 4, reps: '12–15', restSec: 75 },
            { exerciseId: 'lunges', sets: 3, reps: '10–12', restSec: 75 },
            { exerciseId: 'hip_adduction', sets: 3, reps: '15', restSec: 45 },
            { exerciseId: 'hip_abduction', sets: 3, reps: '15–20', restSec: 45 },
            { exerciseId: 'calf_raise', sets: 3, reps: '15', restSec: 45 }
          ]
        },
        {
          dayIndex: 5, dayName: 'Vendredi', shortDay: 'Ven', type: 'workout',
          id: 'fem4_4', title: 'Full Body Tonus & Rappel Fessiers', focus: 'Hip Thrust · Dos · Pecs · Bras · Abdos',
          tag: 'Volume', durationMin: 45, restLabel: '1 min', metStrength: 5.7,
          exercises: [
            { exerciseId: 'hip_thrust', sets: 3, reps: '12–15', restSec: 75 },
            { exerciseId: 'incline_db_press', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'barbell_row', sets: 3, reps: '12', restSec: 60 },
            { exerciseId: 'hammer_curl', sets: 3, reps: '12–15', restSec: 45 },
            { exerciseId: 'cable_crunch', sets: 3, reps: '15', restSec: 45 }
          ]
        },
        {
          dayIndex: 6, dayName: 'Samedi', shortDay: 'Sam', type: 'rest',
          id: 'fem4_rep_sam', title: 'Repos actif', focus: 'Mobilité douce & récupération',
          tips: ['Félicitations pour tes 4 séances ! Étirements doux ou marche active si tu as envie.']
        },
        {
          dayIndex: 0, dayName: 'Dimanche', shortDay: 'Dim', type: 'rest',
          id: 'fem4_rep_dim', title: 'Repos & Bilan', focus: 'Suivi silhouette & menus de la semaine',
          tips: ['Prépare tes repas de la semaine tranquillement dans l’onglet Repas.']
        }
      ]
    },
    maison_3j: {
      id: 'maison_3j',
      name: 'Maison · Haltères & PDC — 3j',
      shortName: '3j Maison (Haltères)',
      level: 'Sans salle · À la maison / Vacances',
      schedule: 'Lun · Mer · Ven',
      desc: '100 % faisable chez toi avec juste une paire d’haltères et ton poids du corps (zéro machine requise).',
      days: [
        {
          dayIndex: 1, dayName: 'Lundi', shortDay: 'Lun', type: 'workout',
          id: 'home_1', title: 'Maison A — Poussée & Jambes', focus: 'Pompes · Squat · Épaules · Triceps',
          tag: 'Volume', durationMin: 38, restLabel: '1 min', metStrength: 5.5,
          exercises: [
            { exerciseId: 'pushups', sets: 4, reps: '10–15', restSec: 60 },
            { exerciseId: 'squat', sets: 4, reps: '12–15', restSec: 75 },
            { exerciseId: 'lateral_raise', sets: 3, reps: '15', restSec: 45 },
            { exerciseId: 'skull_crusher', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'calf_raise', sets: 3, reps: '15–20', restSec: 45 }
          ]
        },
        {
          dayIndex: 2, dayName: 'Mardi', shortDay: 'Mar', type: 'rest',
          id: 'home_rep_mar', title: 'Repos actif · Maison', focus: 'Abdos Express 5 min ou marche',
          tips: ['Lance le circuit Abdos Express 5 min 3D sur ton tapis, zéro matériel nécessaire !']
        },
        {
          dayIndex: 3, dayName: 'Mercredi', shortDay: 'Mer', type: 'workout',
          id: 'home_2', title: 'Maison B — Dos, Fessiers & Biceps', focus: 'Hip Thrust · Rowing · Arrière épaule · Bras',
          tag: 'Volume', durationMin: 38, restLabel: '1 min', metStrength: 5.6,
          exercises: [
            { exerciseId: 'hip_thrust', sets: 4, reps: '12–15', restSec: 75 },
            { exerciseId: 'barbell_row', sets: 4, reps: '10–12', restSec: 75 },
            { exerciseId: 'face_pull', sets: 3, reps: '15', restSec: 45 },
            { exerciseId: 'hammer_curl', sets: 3, reps: '12–15', restSec: 45 },
            { exerciseId: 'dips', sets: 3, reps: '12–15', restSec: 60 }
          ]
        },
        {
          dayIndex: 4, dayName: 'Jeudi', shortDay: 'Jeu', type: 'rest',
          id: 'home_rep_jeu', title: 'Repos & Mobilité', focus: 'Récupération douce 4 min',
          tips: ['Profite du module Mobilité Anti-courbatures pour garder le corps fluide.']
        },
        {
          dayIndex: 5, dayName: 'Vendredi', shortDay: 'Ven', type: 'workout',
          id: 'home_3', title: 'Maison C — Full Body Brûle-Graisse', focus: 'Fentes · Soulevé haltères · Pompes · Épaules',
          tag: 'Volume', durationMin: 40, restLabel: '1 min', metStrength: 5.8,
          exercises: [
            { exerciseId: 'lunges', sets: 3, reps: '10–12', restSec: 60 },
            { exerciseId: 'deadlift', sets: 3, reps: '10–12', restSec: 75 },
            { exerciseId: 'pushups', sets: 3, reps: '12–15', restSec: 60 },
            { exerciseId: 'overhead_press', sets: 3, reps: '10–12', restSec: 60 },
            { exerciseId: 'biceps_curl', sets: 3, reps: '12–15', restSec: 45 }
          ]
        },
        {
          dayIndex: 6, dayName: 'Samedi', shortDay: 'Sam', type: 'rest',
          id: 'home_rep_sam', title: 'Repos actif', focus: 'Marche ou Abdos 5 min',
          tips: ['Bravo pour ta semaine 100 % maison !']
        },
        {
          dayIndex: 0, dayName: 'Dimanche', shortDay: 'Dim', type: 'rest',
          id: 'home_rep_dim', title: 'Repos & Bilan', focus: 'Pesée & préparation',
          tips: ['Enregistre ta pesée dans Profil pour voir ton évolution !']
        }
      ]
    }
  };

  return { EXERCISES, CARDIO_FINISHERS, WEEK_PLAN, SCHEME_LABELS, REST_PRESETS, REST_PACES, ABS_CIRCUIT, GOALS, PROGRAMS };
})();
