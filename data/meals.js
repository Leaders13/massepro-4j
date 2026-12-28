/* FORGE — Base Nutrition 7 jours & Liste de courses auto (32 repas équilibrés · Sans porc / Halal par défaut) */
window.FORGE_MEALS = (() => {
  'use strict';

  const AISLES = [
    { id: 'protein', label: '🥩 Viandes, Poissons & Protéines' },
    { id: 'fresh', label: '🥚 Œufs & Produits Frais' },
    { id: 'produce', label: '🥦 Fruits & Légumes' },
    { id: 'grocery', label: '🍚 Féculents & Épicerie' },
    { id: 'extras', label: '🥜 Oléagineux & Assaisonnements' }
  ];

  const SLOTS = [
    { id: 'breakfast', label: 'Petit-déjeuner', icon: '☀️', share: 0.23 },
    { id: 'lunch', label: 'Déjeuner', icon: '🍽️', share: 0.34 },
    { id: 'snack', label: 'Collation', icon: '⚡', share: 0.13 },
    { id: 'dinner', label: 'Dîner', icon: '🌙', share: 0.30 }
  ];

  // Macros de référence pour ~2200 kcal/jour (automatiquement mis à l'échelle selon la cible utilisateur !)
  const MEALS = [
    /* ===================== PETIT-DÉJEUNER (8) ===================== */
    {
      id: 'bf_oats_skyr',
      slot: 'breakfast',
      name: 'Porridge avoine, Skyr & banane',
      prepMin: 5,
      tags: ['halal', 'fast', 'veg'],
      kcal: 510, p: 32, c: 68, f: 11,
      ingredients: [
        { name: 'Flocons d’avoine', qty: 65, unit: 'g', aisle: 'grocery' },
        { name: 'Skyr nature 0%', qty: 180, unit: 'g', aisle: 'fresh' },
        { name: 'Banane', qty: 1, unit: 'pièce', aisle: 'produce' },
        { name: 'Amandes nature', qty: 15, unit: 'g', aisle: 'extras' }
      ],
      steps: [
        'Mélange les flocons d’avoine avec un peu d’eau chaude ou de lait (2 min au micro-ondes ou à froid).',
        'Ajoute le Skyr, la banane en rondelles et les amandes concassées.'
      ]
    },
    {
      id: 'bf_omelette_toast',
      slot: 'breakfast',
      name: 'Omelette 3 œufs, pain complet & avocat',
      prepMin: 8,
      tags: ['halal', 'fast', 'dairyFree', 'veg'],
      kcal: 520, p: 28, c: 42, f: 25,
      ingredients: [
        { name: 'Œufs', qty: 3, unit: 'pièces', aisle: 'fresh' },
        { name: 'Pain complet', qty: 75, unit: 'g', aisle: 'grocery' },
        { name: 'Avocat', qty: 0.5, unit: 'pièce', aisle: 'produce' },
        { name: 'Tomates cerises', qty: 80, unit: 'g', aisle: 'produce' }
      ],
      steps: [
        'Bats les 3 œufs avec sel, poivre et herbes, puis cuis 3 min à la poêle antiadhésive.',
        'Sers avec le pain complet grillé, l’avocat écrasé et les tomates cerises.'
      ]
    },
    {
      id: 'bf_pancakes_prot',
      slot: 'breakfast',
      name: 'Pancakes express avoine-banane-œufs',
      prepMin: 10,
      tags: ['halal', 'fast', 'dairyFree', 'veg'],
      kcal: 500, p: 27, c: 64, f: 14,
      ingredients: [
        { name: 'Flocons d’avoine', qty: 60, unit: 'g', aisle: 'grocery' },
        { name: 'Œufs', qty: 2, unit: 'pièces', aisle: 'fresh' },
        { name: 'Banane', qty: 1, unit: 'pièce', aisle: 'produce' },
        { name: 'Beurre de cacahuète 100%', qty: 15, unit: 'g', aisle: 'extras' }
      ],
      steps: [
        'Mixe ou écrase la banane avec les œufs et les flocons d’avoine jusqu’à obtenir une pâte lisse.',
        'Cuis 2 min par face à la poêle chaude et ajoute un filet de beurre de cacahuète.'
      ]
    },
    {
      id: 'bf_fb_berries',
      slot: 'breakfast',
      name: 'Bol fromage blanc 0%, muesli & fruits rouges',
      prepMin: 3,
      tags: ['halal', 'fast', 'veg'],
      kcal: 495, p: 34, c: 62, f: 10,
      ingredients: [
        { name: 'Fromage blanc 0%', qty: 250, unit: 'g', aisle: 'fresh' },
        { name: 'Muesli sans sucre ajouté', qty: 60, unit: 'g', aisle: 'grocery' },
        { name: 'Fruits rouges (frais ou surgelés)', qty: 100, unit: 'g', aisle: 'produce' },
        { name: 'Miel', qty: 10, unit: 'g', aisle: 'extras' }
      ],
      steps: [
        'Verse le fromage blanc dans un grand bol avec un filet de miel.',
        'Ajoute le muesli croquant et les fruits rouges par-dessus.'
      ]
    },
    {
      id: 'bf_wrap_eggs_turkey',
      slot: 'breakfast',
      name: 'Wrap matinal œufs brouillés & blanc de dinde',
      prepMin: 8,
      tags: ['halal', 'fast', 'dairyFree'],
      kcal: 515, p: 38, c: 46, f: 18,
      ingredients: [
        { name: 'Tortilla blé complet', qty: 1, unit: 'pièce', aisle: 'grocery' },
        { name: 'Œufs', qty: 2, unit: 'pièces', aisle: 'fresh' },
        { name: 'Blanc de dinde (tranches)', qty: 80, unit: 'g', aisle: 'protein' },
        { name: 'Épinards frais', qty: 40, unit: 'g', aisle: 'produce' }
      ],
      steps: [
        'Fais brouiller les œufs 2 min à la poêle avec les épinards et la dinde en dés.',
        'Garnis la tortilla complète tiède, roule bien serré et déguste.'
      ]
    },
    {
      id: 'bf_chia_whey',
      slot: 'breakfast',
      name: 'Shaker avoine, lait végétal, banane & chia',
      prepMin: 4,
      tags: ['halal', 'fast', 'dairyFree', 'veg'],
      kcal: 505, p: 28, c: 66, f: 14,
      ingredients: [
        { name: 'Lait de soja riche en protéines', qty: 300, unit: 'ml', aisle: 'fresh' },
        { name: 'Flocons d’avoine', qty: 55, unit: 'g', aisle: 'grocery' },
        { name: 'Banane', qty: 1, unit: 'pièce', aisle: 'produce' },
        { name: 'Graines de chia', qty: 15, unit: 'g', aisle: 'extras' },
        { name: 'Beurre de cacahuète 100%', qty: 15, unit: 'g', aisle: 'extras' }
      ],
      steps: [
        'Mets tous les ingrédients dans un blender et mixe 30 secondes.',
        'Parfait les matins pressés : se boit en 2 minutes avec un max d’énergie.'
      ]
    },
    {
      id: 'bf_shakshuka_light',
      slot: 'breakfast',
      name: 'Œufs façon chakchouka express & pain complet',
      prepMin: 12,
      tags: ['halal', 'fast', 'dairyFree', 'veg'],
      kcal: 495, p: 26, c: 54, f: 18,
      ingredients: [
        { name: 'Œufs', qty: 3, unit: 'pièces', aisle: 'fresh' },
        { name: 'Coulis de tomate', qty: 150, unit: 'g', aisle: 'grocery' },
        { name: 'Poivron', qty: 0.5, unit: 'pièce', aisle: 'produce' },
        { name: 'Pain complet', qty: 70, unit: 'g', aisle: 'grocery' }
      ],
      steps: [
        'Fais revenir les dés de poivron 3 min avec le coulis de tomate, cumin et paprika.',
        'Casse les 3 œufs dessus, couvre 4 min et sers avec le pain complet.'
      ]
    },
    {
      id: 'bf_cottage_toast',
      slot: 'breakfast',
      name: 'Tartines cottage cheese, œuf mollet & pomme',
      prepMin: 8,
      tags: ['halal', 'fast', 'veg'],
      kcal: 500, p: 32, c: 58, f: 14,
      ingredients: [
        { name: 'Pain complet', qty: 80, unit: 'g', aisle: 'grocery' },
        { name: 'Cottage cheese', qty: 150, unit: 'g', aisle: 'fresh' },
        { name: 'Œufs', qty: 2, unit: 'pièces', aisle: 'fresh' },
        { name: 'Pomme', qty: 1, unit: 'pièce', aisle: 'produce' }
      ],
      steps: [
        'Cuis les œufs 6 min dans l’eau frémissante, écale-les et coupe-les sur le pain garni de cottage cheese.',
        'Accompagne d’une pomme croquante.'
      ]
    },

    /* ===================== DÉJEUNER (10) ===================== */
    {
      id: 'ln_chicken_rice_broc',
      slot: 'lunch',
      name: 'Poulet mariné citron-paprika, riz basmati & brocolis',
      prepMin: 18,
      tags: ['halal', 'dairyFree'],
      kcal: 730, p: 54, c: 86, f: 16,
      ingredients: [
        { name: 'Escalope de poulet', qty: 180, unit: 'g', aisle: 'protein' },
        { name: 'Riz basmati (cru)', qty: 95, unit: 'g', aisle: 'grocery' },
        { name: 'Brocolis', qty: 180, unit: 'g', aisle: 'produce' },
        { name: 'Huile d’olive', qty: 10, unit: 'ml', aisle: 'extras' }
      ],
      steps: [
        'Fais cuire le riz basmati (10 min) et les brocolis à la vapeur ou à l’eau (6 min).',
        'Saisis les dés de poulet 7 min à l’huile d’olive avec paprika, ail et jus de citron.'
      ]
    },
    {
      id: 'ln_beef_sweetpot',
      slot: 'lunch',
      name: 'Bœuf haché 5 %, patate douce rôtie & haricots verts',
      prepMin: 20,
      tags: ['halal', 'dairyFree'],
      kcal: 740, p: 52, c: 82, f: 20,
      ingredients: [
        { name: 'Steak haché 5% MG', qty: 180, unit: 'g', aisle: 'protein' },
        { name: 'Patate douce', qty: 280, unit: 'g', aisle: 'produce' },
        { name: 'Haricots verts', qty: 180, unit: 'g', aisle: 'produce' },
        { name: 'Huile d’olive', qty: 10, unit: 'ml', aisle: 'extras' }
      ],
      steps: [
        'Coupe la patate douce en dés et cuis-la 15 min à la poêle couverte (ou Airfryer/four) avec un filet d’huile.',
        'Cuis le bœuf haché 5 % bien épicé avec les haricots verts sautés à l’ail.'
      ]
    },
    {
      id: 'ln_tuna_pasta_salad',
      slot: 'lunch',
      name: 'Salade pâtes complètes, thon, maïs & tomates',
      prepMin: 12,
      tags: ['halal', 'fast', 'dairyFree'],
      kcal: 720, p: 48, c: 92, f: 15,
      ingredients: [
        { name: 'Thon au naturel (boîte)', qty: 150, unit: 'g', aisle: 'protein' },
        { name: 'Pâtes complètes (crues)', qty: 95, unit: 'g', aisle: 'grocery' },
        { name: 'Tomates cerises', qty: 120, unit: 'g', aisle: 'produce' },
        { name: 'Maïs doux', qty: 60, unit: 'g', aisle: 'grocery' },
        { name: 'Huile d’olive', qty: 10, unit: 'ml', aisle: 'extras' }
      ],
      steps: [
        'Fais cuire les pâtes complètes al dente puis passe-les sous l’eau froide.',
        'Mélange avec le thon émietté, les tomates, le maïs, l’huile d’olive et du jus de citron.'
      ]
    },
    {
      id: 'ln_turkey_curry_rice',
      slot: 'lunch',
      name: 'Sauté de dinde au curry doux, riz & courgettes',
      prepMin: 15,
      tags: ['halal', 'fast', 'dairyFree'],
      kcal: 725, p: 53, c: 84, f: 17,
      ingredients: [
        { name: 'Escalope de dinde', qty: 180, unit: 'g', aisle: 'protein' },
        { name: 'Riz basmati (cru)', qty: 90, unit: 'g', aisle: 'grocery' },
        { name: 'Courgette', qty: 180, unit: 'g', aisle: 'produce' },
        { name: 'Lait de coco léger', qty: 80, unit: 'ml', aisle: 'grocery' }
      ],
      steps: [
        'Fais revenir la dinde en morceaux et les courgettes en demi-rondelles avec 1 c.à.c de curry.',
        'Verse le lait de coco léger 4 min à feu doux et sers sur le riz basmati chaud.'
      ]
    },
    {
      id: 'ln_salmon_quinoa_avo',
      slot: 'lunch',
      name: 'Poke bowl saumon, quinoa, concombre & avocat',
      prepMin: 15,
      tags: ['halal', 'fast', 'dairyFree'],
      kcal: 760, p: 44, c: 76, f: 29,
      ingredients: [
        { name: 'Pavé de saumon', qty: 150, unit: 'g', aisle: 'protein' },
        { name: 'Quinoa (cru)', qty: 90, unit: 'g', aisle: 'grocery' },
        { name: 'Concombre', qty: 120, unit: 'g', aisle: 'produce' },
        { name: 'Avocat', qty: 0.5, unit: 'pièce', aisle: 'produce' }
      ],
      steps: [
        'Cuis le quinoa 12 min et saisis le pavé de saumon 3 min par face à la poêle.',
        'Dresse dans un bol avec le concombre en dés, l’avocat et un filet de sauce soja légère.'
      ]
    },
    {
      id: 'ln_chicken_wrap_xxl',
      slot: 'lunch',
      name: '2 Wraps poulet grillé, crudités & sauce yaourt',
      prepMin: 12,
      tags: ['halal', 'fast'],
      kcal: 735, p: 54, c: 82, f: 19,
      ingredients: [
        { name: 'Escalope de poulet', qty: 180, unit: 'g', aisle: 'protein' },
        { name: 'Tortilla blé complet', qty: 2, unit: 'pièces', aisle: 'grocery' },
        { name: 'Salade verte & tomates', qty: 120, unit: 'g', aisle: 'produce' },
        { name: 'Fromage blanc 0%', qty: 70, unit: 'g', aisle: 'fresh' }
      ],
      steps: [
        'Grille les lanières de poulet épicées 6 min à la poêle.',
        'Mélange le fromage blanc avec ciboulette/ail, garnis les 2 tortillas avec poulet et crudités.'
      ]
    },
    {
      id: 'ln_beef_bolognaise',
      slot: 'lunch',
      name: 'Pâtes complètes bolognaise maigre (bœuf 5 %)',
      prepMin: 15,
      tags: ['halal', 'fast', 'dairyFree'],
      kcal: 745, p: 52, c: 92, f: 16,
      ingredients: [
        { name: 'Steak haché 5% MG', qty: 170, unit: 'g', aisle: 'protein' },
        { name: 'Pâtes complètes (crues)', qty: 100, unit: 'g', aisle: 'grocery' },
        { name: 'Coulis de tomate', qty: 160, unit: 'g', aisle: 'grocery' },
        { name: 'Oignon', qty: 0.5, unit: 'pièce', aisle: 'produce' }
      ],
      steps: [
        'Fais revenir l’oignon émincé et le bœuf haché 5 min, puis ajoute le coulis de tomate et l’origan.',
        'Mélange avec les pâtes complètes cuites al dente.'
      ]
    },
    {
      id: 'ln_shrimp_wok',
      slot: 'lunch',
      name: 'Wok crevettes sautées, riz basmati & poivrons',
      prepMin: 12,
      tags: ['halal', 'fast', 'dairyFree'],
      kcal: 710, p: 46, c: 94, f: 14,
      ingredients: [
        { name: 'Crevettes décortiquées', qty: 200, unit: 'g', aisle: 'protein' },
        { name: 'Riz basmati (cru)', qty: 100, unit: 'g', aisle: 'grocery' },
        { name: 'Poivron', qty: 1, unit: 'pièce', aisle: 'produce' },
        { name: 'Huile d’olive', qty: 10, unit: 'ml', aisle: 'extras' }
      ],
      steps: [
        'Saisis les lamelles de poivron 5 min au wok avec ail et gingembre, ajoute les crevettes 3 min.',
        'Sers sur le riz basmati avec un trait de sauce soja.'
      ]
    },
    {
      id: 'ln_lentils_eggs_bowl',
      slot: 'lunch',
      name: 'Bowl lentilles corail, œufs, riz & légumes rôtis',
      prepMin: 15,
      tags: ['halal', 'fast', 'dairyFree', 'veg'],
      kcal: 720, p: 38, c: 96, f: 18,
      ingredients: [
        { name: 'Lentilles corail (crues)', qty: 90, unit: 'g', aisle: 'grocery' },
        { name: 'Riz basmati (cru)', qty: 50, unit: 'g', aisle: 'grocery' },
        { name: 'Œufs', qty: 3, unit: 'pièces', aisle: 'fresh' },
        { name: 'Carottes', qty: 120, unit: 'g', aisle: 'produce' }
      ],
      steps: [
        'Cuis les lentilles corail (10 min) avec cumin/curcuma et le riz séparément.',
        'Ajoute les 3 œufs mollets et les carottes râpées ou sautées.'
      ]
    },
    {
      id: 'ln_chickpea_tofu_bowl',
      slot: 'lunch',
      name: 'Bowl protéines végétales : tofu grillé, pois chiches & riz',
      prepMin: 15,
      tags: ['halal', 'fast', 'dairyFree', 'veg'],
      kcal: 730, p: 40, c: 88, f: 22,
      ingredients: [
        { name: 'Tofu ferme nature', qty: 180, unit: 'g', aisle: 'protein' },
        { name: 'Pois chiches cuits', qty: 120, unit: 'g', aisle: 'grocery' },
        { name: 'Riz basmati (cru)', qty: 80, unit: 'g', aisle: 'grocery' },
        { name: 'Brocolis', qty: 150, unit: 'g', aisle: 'produce' }
      ],
      steps: [
        'Fais dorer les cubes de tofu et les pois chiches égouttés 7 min à la poêle avec paprika et sauce soja.',
        'Sers avec le riz basmati et les brocolis vapeur.'
      ]
    },

    /* ===================== COLLATION (6) ===================== */
    {
      id: 'sn_skyr_apple_almonds',
      slot: 'snack',
      name: 'Skyr 0 %, pomme & poignée d’amandes',
      prepMin: 2,
      tags: ['halal', 'fast', 'veg'],
      kcal: 295, p: 20, c: 30, f: 10,
      ingredients: [
        { name: 'Skyr nature 0%', qty: 150, unit: 'g', aisle: 'fresh' },
        { name: 'Pomme', qty: 1, unit: 'pièce', aisle: 'produce' },
        { name: 'Amandes nature', qty: 18, unit: 'g', aisle: 'extras' }
      ],
      steps: [
        'Coupe la pomme en dés dans le Skyr et ajoute les amandes croquantes.'
      ]
    },
    {
      id: 'sn_ricecakes_pb_banana',
      slot: 'snack',
      name: 'Galettes de riz, beurre de cacahuète & banane',
      prepMin: 3,
      tags: ['halal', 'fast', 'dairyFree', 'veg'],
      kcal: 305, p: 10, c: 42, f: 11,
      ingredients: [
        { name: 'Galettes de riz complet', qty: 3, unit: 'pièces', aisle: 'grocery' },
        { name: 'Beurre de cacahuète 100%', qty: 20, unit: 'g', aisle: 'extras' },
        { name: 'Banane', qty: 1, unit: 'pièce', aisle: 'produce' }
      ],
      steps: [
        'Tartine les galettes de beurre de cacahuète et dépose les rondelles de banane (top 45 min avant la séance !).'
      ]
    },
    {
      id: 'sn_fb_cocoa',
      slot: 'snack',
      name: 'Fromage blanc 0 %, cacao pur & noix',
      prepMin: 2,
      tags: ['halal', 'fast', 'veg'],
      kcal: 290, p: 22, c: 18, f: 14,
      ingredients: [
        { name: 'Fromage blanc 0%', qty: 220, unit: 'g', aisle: 'fresh' },
        { name: 'Cacao en poudre non sucré', qty: 10, unit: 'g', aisle: 'extras' },
        { name: 'Noix (cerneaux)', qty: 20, unit: 'g', aisle: 'extras' }
      ],
      steps: [
        'Mélange le fromage blanc avec le cacao non sucré et les cerneaux de noix concassés.'
      ]
    },
    {
      id: 'sn_hard_eggs_fruit',
      slot: 'snack',
      name: '2 œufs durs, pain complet & clémentines',
      prepMin: 3,
      tags: ['halal', 'fast', 'dairyFree', 'veg'],
      kcal: 300, p: 17, c: 32, f: 11,
      ingredients: [
        { name: 'Œufs', qty: 2, unit: 'pièces', aisle: 'fresh' },
        { name: 'Pain complet', qty: 40, unit: 'g', aisle: 'grocery' },
        { name: 'Clémentines ou orange', qty: 2, unit: 'pièces', aisle: 'produce' }
      ],
      steps: [
        'Collation salée ultra rassasiante : prépare les œufs durs à l’avance pour la semaine.'
      ]
    },
    {
      id: 'sn_turkey_roll_avocado',
      slot: 'snack',
      name: 'Roulés blanc de dinde, pain complet & amandes',
      prepMin: 3,
      tags: ['halal', 'fast', 'dairyFree'],
      kcal: 295, p: 27, c: 22, f: 11,
      ingredients: [
        { name: 'Blanc de dinde (tranches)', qty: 100, unit: 'g', aisle: 'protein' },
        { name: 'Pain complet', qty: 45, unit: 'g', aisle: 'grocery' },
        { name: 'Amandes nature', qty: 18, unit: 'g', aisle: 'extras' }
      ],
      steps: [
        'Prêt en 30 secondes au boulot ou après la salle : plein de protéines propres.'
      ]
    },
    {
      id: 'sn_soy_shake_oats',
      slot: 'snack',
      name: 'Yaourt soja nature, flocons d’avoine & fruits rouges',
      prepMin: 2,
      tags: ['halal', 'fast', 'dairyFree', 'veg'],
      kcal: 285, p: 16, c: 36, f: 8,
      ingredients: [
        { name: 'Yaourt soja nature', qty: 200, unit: 'g', aisle: 'fresh' },
        { name: 'Flocons d’avoine', qty: 35, unit: 'g', aisle: 'grocery' },
        { name: 'Fruits rouges (frais ou surgelés)', qty: 80, unit: 'g', aisle: 'produce' }
      ],
      steps: [
        'Mélange simplement dans un bol — digeste et 100 % sans lactose.'
      ]
    },

    /* ===================== DÎNER (8) ===================== */
    {
      id: 'dn_cod_potatoes_courgette',
      slot: 'dinner',
      name: 'Dos de cabillaud, pommes de terre & courgettes',
      prepMin: 18,
      tags: ['halal', 'dairyFree'],
      kcal: 640, p: 46, c: 74, f: 16,
      ingredients: [
        { name: 'Dos de cabillaud', qty: 200, unit: 'g', aisle: 'protein' },
        { name: 'Pommes de terre', qty: 300, unit: 'g', aisle: 'produce' },
        { name: 'Courgette', qty: 200, unit: 'g', aisle: 'produce' },
        { name: 'Huile d’olive', qty: 12, unit: 'ml', aisle: 'extras' }
      ],
      steps: [
        'Cuis les pommes de terre en dés et les courgettes 14 min à la vapeur ou à la poêle.',
        'Poêle le cabillaud 3 min par face avec citron, persil et filet d’huile d’olive.'
      ]
    },
    {
      id: 'dn_chicken_ratatouille',
      slot: 'dinner',
      name: 'Poulet grillé aux herbes, ratatouille & semoule',
      prepMin: 15,
      tags: ['halal', 'fast', 'dairyFree'],
      kcal: 655, p: 50, c: 76, f: 15,
      ingredients: [
        { name: 'Escalope de poulet', qty: 180, unit: 'g', aisle: 'protein' },
        { name: 'Semoule complète (crue)', qty: 80, unit: 'g', aisle: 'grocery' },
        { name: 'Ratatouille (légumes cuisinés)', qty: 220, unit: 'g', aisle: 'grocery' },
        { name: 'Huile d’olive', qty: 10, unit: 'ml', aisle: 'extras' }
      ],
      steps: [
        'Gonfle la semoule 4 min avec le même volume d’eau bouillante et un filet d’huile.',
        'Grille le poulet aux herbes de Provence et réchauffe la ratatouille.'
      ]
    },
    {
      id: 'dn_salmon_rice_spinach',
      slot: 'dinner',
      name: 'Saumon au four, riz basmati & épinards à l’ail',
      prepMin: 18,
      tags: ['halal', 'dairyFree'],
      kcal: 675, p: 42, c: 68, f: 25,
      ingredients: [
        { name: 'Pavé de saumon', qty: 160, unit: 'g', aisle: 'protein' },
        { name: 'Riz basmati (cru)', qty: 80, unit: 'g', aisle: 'grocery' },
        { name: 'Épinards frais', qty: 180, unit: 'g', aisle: 'produce' }
      ],
      steps: [
        'Enfourne le saumon 12 min à 190 °C (ou 8 min à la poêle) avec citron et poivre.',
        'Fais tomber les épinards 3 min à la poêle avec une pointe d’ail et sers avec le riz.'
      ]
    },
    {
      id: 'dn_omelette_potatoes',
      slot: 'dinner',
      name: 'Omelette baveuse 4 œufs, pommes de terre & salade',
      prepMin: 12,
      tags: ['halal', 'fast', 'dairyFree', 'veg'],
      kcal: 645, p: 36, c: 62, f: 27,
      ingredients: [
        { name: 'Œufs', qty: 4, unit: 'pièces', aisle: 'fresh' },
        { name: 'Pommes de terre', qty: 260, unit: 'g', aisle: 'produce' },
        { name: 'Salade verte & tomates', qty: 150, unit: 'g', aisle: 'produce' },
        { name: 'Huile d’olive', qty: 10, unit: 'ml', aisle: 'extras' }
      ],
      steps: [
        'Fais dorer les petits dés de pommes de terre 10 min à la poêle couverte.',
        'Verse les 4 œufs battus dessus, cuis 3 min et sers avec la salade.'
      ]
    },
    {
      id: 'dn_beef_fajitas_bowl',
      slot: 'dinner',
      name: 'Assiette façon fajitas bœuf 5 %, riz & poivrons',
      prepMin: 15,
      tags: ['halal', 'fast', 'dairyFree'],
      kcal: 660, p: 48, c: 76, f: 17,
      ingredients: [
        { name: 'Steak haché 5% MG', qty: 170, unit: 'g', aisle: 'protein' },
        { name: 'Riz basmati (cru)', qty: 80, unit: 'g', aisle: 'grocery' },
        { name: 'Poivron', qty: 1, unit: 'pièce', aisle: 'produce' },
        { name: 'Haricots rouges cuits', qty: 80, unit: 'g', aisle: 'grocery' }
      ],
      steps: [
        'Fais sauter les poivrons, le bœuf haché et les haricots rouges avec épices mexicaines (paprika, cumin).',
        'Sers bien chaud avec le riz basmati.'
      ]
    },
    {
      id: 'dn_turkey_sweetpot_green',
      slot: 'dinner',
      name: 'Escalope de dinde, purée patate douce & brocolis',
      prepMin: 18,
      tags: ['halal', 'dairyFree'],
      kcal: 640, p: 50, c: 76, f: 14,
      ingredients: [
        { name: 'Escalope de dinde', qty: 180, unit: 'g', aisle: 'protein' },
        { name: 'Patate douce', qty: 280, unit: 'g', aisle: 'produce' },
        { name: 'Brocolis', qty: 180, unit: 'g', aisle: 'produce' },
        { name: 'Huile d’olive', qty: 10, unit: 'ml', aisle: 'extras' }
      ],
      steps: [
        'Cuis la patate douce à l’eau 12 min puis écrase-la à la fourchette avec un filet d’huile d’olive.',
        'Sers avec l’escalope de dinde grillée et les brocolis croquants.'
      ]
    },
    {
      id: 'dn_tuna_avocado_toast',
      slot: 'dinner',
      name: 'Grande salade protéinée thon, œufs, avocat & pain',
      prepMin: 10,
      tags: ['halal', 'fast', 'dairyFree'],
      kcal: 650, p: 48, c: 54, f: 25,
      ingredients: [
        { name: 'Thon au naturel (boîte)', qty: 140, unit: 'g', aisle: 'protein' },
        { name: 'Œufs', qty: 2, unit: 'pièces', aisle: 'fresh' },
        { name: 'Avocat', qty: 0.5, unit: 'pièce', aisle: 'produce' },
        { name: 'Salade verte & tomates', qty: 180, unit: 'g', aisle: 'produce' },
        { name: 'Pain complet', qty: 85, unit: 'g', aisle: 'grocery' }
      ],
      steps: [
        'Assemble la salade, les tomates, le thon égoutté, les 2 œufs durs et l’avocat.',
        'Accompagne du pain complet grillé — idéal les soirs sans envie de cuisiner.'
      ]
    },
    {
      id: 'dn_lentil_curry_rice',
      slot: 'dinner',
      name: 'Dahl de lentilles corail coco-tomate & riz basmati',
      prepMin: 18,
      tags: ['halal', 'dairyFree', 'veg'],
      kcal: 660, p: 32, c: 96, f: 15,
      ingredients: [
        { name: 'Lentilles corail (crues)', qty: 100, unit: 'g', aisle: 'grocery' },
        { name: 'Riz basmati (cru)', qty: 65, unit: 'g', aisle: 'grocery' },
        { name: 'Coulis de tomate', qty: 120, unit: 'g', aisle: 'grocery' },
        { name: 'Lait de coco léger', qty: 80, unit: 'ml', aisle: 'grocery' }
      ],
      steps: [
        'Fais mijoter les lentilles corail 12 min avec le coulis de tomate, le lait de coco, curry et 200 ml d’eau.',
        'Sers bien onctueux sur le riz basmati.'
      ]
    }
  ];

  return { AISLES, SLOTS, MEALS };
})();
