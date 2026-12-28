/* FORGE — Base Nutrition 7 jours & Liste de courses auto (32 repas équilibrés · Sans porc / Halal par défaut) */
window.FORGE_MEALS = (() => {
  'use strict';

  const AISLES = [
    { id: 'halal_butcher', label: '🕌 Boucherie Halal', labelNonHalal: '🥩 Boucherie & Volaille' },
    { id: 'protein', label: '🐟 Poissonnerie & Protéines' },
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

  // Viandes automatiquement classées dans le rayon dédié "🕌 Boucherie Halal"
  const HALAL_MEAT_NAMES = new Set([
    'Escalope de poulet',
    'Escalope de dinde',
    'Blanc de dinde (tranches)',
    'Steak haché 5% MG',
    'Cuisses de poulet désossées (Halal)',
    'Steak haché 10% MG (Halal)',
    'Filet de poulet (Halal)'
  ]);

  // Prix & conditionnements RÉELS en supermarché France (Carrefour, Leclerc, Lidl, Intermarché, Boucherie Halal)
  // rate/base = coût par portion sur Menu 7j ; packSize/packLabel/packPrice = vrai format acheté en caisse ;
  // pantry = fond de placard (marquable "🏠 Déjà chez moi = 0 €") ; opTag = catégorie Open Prices France (tickets réels)
  const INGREDIENT_PRICES = {
    'Escalope de poulet': { rate: 10.8, base: 'kg', packSize: 500, packLabel: 'barquette 500 g', packPrice: 5.40, opTag: 'en:chicken-breasts', bonial: 'Poulet' },
    'Escalope de dinde': { rate: 11.4, base: 'kg', packSize: 500, packLabel: 'barquette 500 g', packPrice: 5.70, opTag: 'en:turkey-breasts', bonial: 'Dinde' },
    'Blanc de dinde (tranches)': { rate: 14.5, base: 'kg', packSize: 160, packLabel: 'paquet 4 tranches (160 g)', packPrice: 2.35, opTag: 'en:turkey-breasts', bonial: 'Blanc-de-dinde' },
    'Steak haché 5% MG': { rate: 16.5, base: 'kg', packSize: 300, packLabel: 'barquette 300 g (×3)', packPrice: 4.95, opTag: 'en:beef-steaks', bonial: 'Steak-hache' },
    'Cuisses de poulet désossées (Halal)': { rate: 7.2, base: 'kg', packSize: 600, packLabel: 'barquette 600 g', packPrice: 4.30, opTag: 'en:chicken-breasts', bonial: 'Poulet' },
    'Steak haché 10% MG (Halal)': { rate: 12.5, base: 'kg', packSize: 300, packLabel: 'barquette 300 g (×3)', packPrice: 3.75, opTag: 'en:beef-steaks', bonial: 'Steak-hache' },
    'Filet de poulet (Halal)': { rate: 10.2, base: 'kg', packSize: 500, packLabel: 'barquette 500 g', packPrice: 5.10, opTag: 'en:chicken-breasts', bonial: 'Poulet' },

    'Pavé de saumon': { rate: 23.6, base: 'kg', packSize: 250, packLabel: 'lot 2 pavés (250 g)', packPrice: 5.90, opTag: 'en:salmons', bonial: 'Saumon' },
    'Dos de cabillaud': { rate: 19.6, base: 'kg', packSize: 250, packLabel: 'lot 2 dos (250 g)', packPrice: 4.90, opTag: 'en:cods', bonial: 'Cabillaud' },
    'Crevettes décortiquées': { rate: 22.0, base: 'kg', packSize: 180, packLabel: 'barquette 180 g', packPrice: 3.95, opTag: 'en:shrimps', bonial: 'Crevettes' },
    'Thon au naturel (boîte)': { rate: 12.2, base: 'kg', packSize: 160, packLabel: 'boîte 160 g', packPrice: 1.95, opTag: 'en:tunas', bonial: 'Thon' },
    'Filet de maquereau (boîte)': { rate: 10.5, base: 'kg', packSize: 170, packLabel: 'boîte 170 g', packPrice: 1.80, opTag: 'en:mackerels', bonial: 'Maquereau' },
    'Sardines au naturel (boîte)': { rate: 10.0, base: 'kg', packSize: 135, packLabel: 'boîte 135 g', packPrice: 1.35, opTag: 'en:sardines', bonial: 'Sardines' },
    'Colin d’Alaska surgelé': { rate: 9.0, base: 'kg', packSize: 400, packLabel: 'boîte surgelée 400 g', packPrice: 3.60, opTag: 'en:alaska-pollock', bonial: 'Colin' },
    'Tofu ferme nature': { rate: 7.8, base: 'kg', packSize: 200, packLabel: 'paquet 200 g', packPrice: 1.65, opTag: 'en:tofu', bonial: 'Tofu' },

    'Œufs': { rate: 0.32, base: 'unit', packSize: 6, packLabel: 'boîte de 6', packPrice: 1.95, opTag: 'en:eggs', bonial: 'Oeufs' },
    'Skyr nature 0%': { rate: 5.0, base: 'kg', packSize: 450, packLabel: 'pot 450 g', packPrice: 2.25, opTag: 'en:skyrs', bonial: 'Skyr' },
    'Fromage blanc 0%': { rate: 2.35, base: 'kg', packSize: 1000, packLabel: 'pot 1 kg', packPrice: 2.35, opTag: 'fr:fromages-blancs', bonial: 'Fromage-blanc' },
    'Cottage cheese': { rate: 7.8, base: 'kg', packSize: 200, packLabel: 'pot 200 g', packPrice: 1.60, opTag: 'en:cottage-cheeses', bonial: 'Cottage-cheese' },
    'Yaourt nature 0%': { rate: 2.6, base: 'kg', packSize: 500, packLabel: 'pack 4×125 g', packPrice: 1.30, opTag: 'fr:fromages-blancs', bonial: 'Yaourt' },
    'Yaourt soja nature': { rate: 3.5, base: 'kg', packSize: 400, packLabel: 'pack 4×100 g', packPrice: 1.45, opTag: 'en:skyrs', bonial: 'Yaourt-soja' },
    'Lait de soja riche en protéines': { rate: 1.75, base: 'L', packSize: 1000, packLabel: 'brique 1 L', packPrice: 1.75, opTag: 'en:skyrs', bonial: 'Lait-de-soja' },
    'Lait demi-écrémé': { rate: 1.15, base: 'L', packSize: 1000, packLabel: 'brique 1 L', packPrice: 1.15, opTag: 'en:eggs', bonial: 'Lait' },

    'Avocat': { rate: 1.45, base: 'unit', packSize: 1, packLabel: 'pièce', packPrice: 1.45, opTag: 'en:avocados', bonial: 'Avocat' },
    'Banane': { rate: 0.35, base: 'unit', packSize: 1, packLabel: 'pièce', packPrice: 0.35, opTag: 'en:bananas', bonial: 'Banane' },
    'Pomme': { rate: 0.45, base: 'unit', packSize: 1, packLabel: 'pièce', packPrice: 0.45, opTag: 'en:apples', bonial: 'Pomme' },
    'Clémentines ou orange': { rate: 0.40, base: 'unit', packSize: 1, packLabel: 'pièce', packPrice: 0.40, opTag: 'en:clementines', bonial: 'Clementines' },
    'Poivron': { rate: 1.15, base: 'unit', packSize: 1, packLabel: 'pièce', packPrice: 1.15, opTag: 'en:sweet-peppers', bonial: 'Poivron' },
    'Oignon': { rate: 0.35, base: 'unit', packSize: 1, packLabel: 'pièce', packPrice: 0.35, opTag: 'en:onions', bonial: 'Oignon' },
    'Brocolis': { rate: 3.3, base: 'kg', packSize: 500, packLabel: 'tête ~500 g', packPrice: 1.65, opTag: 'en:broccoli', bonial: 'Brocoli' },
    'Brocolis surgelés': { rate: 2.2, base: 'kg', packSize: 1000, packLabel: 'sachet surgelé 1 kg', packPrice: 2.20, opTag: 'en:broccoli', bonial: 'Brocoli' },
    'Carottes': { rate: 1.7, base: 'kg', packSize: 1000, packLabel: 'sachet 1 kg', packPrice: 1.70, opTag: 'en:carrots', bonial: 'Carottes' },
    'Concombre': { rate: 1.20, base: 'kg', packSize: 350, packLabel: '1 concombre (~350 g)', packPrice: 1.15, opTag: 'en:cucumbers', bonial: 'Concombre' },
    'Courgette': { rate: 2.6, base: 'kg', packSize: 500, packLabel: 'lot 500 g (2 pcs)', packPrice: 1.30, opTag: 'en:zucchini', bonial: 'Courgette' },
    'Épinards frais': { rate: 5.5, base: 'kg', packSize: 300, packLabel: 'sachet 300 g', packPrice: 1.75, opTag: 'en:green-beans', bonial: 'Epinards' },
    'Épinards surgelés': { rate: 2.5, base: 'kg', packSize: 1000, packLabel: 'sachet surgelé 1 kg', packPrice: 2.50, opTag: 'en:green-beans', bonial: 'Epinards' },
    'Fruits rouges (frais ou surgelés)': { rate: 8.5, base: 'kg', packSize: 450, packLabel: 'sachet surgelé 450 g', packPrice: 3.85, opTag: 'en:berries', bonial: 'Fruits-rouges' },
    'Compote sans sucre ajouté': { rate: 3.0, base: 'kg', packSize: 400, packLabel: 'pack 4×100 g', packPrice: 1.25, opTag: 'en:apple-compotes', bonial: 'Compote' },
    'Haricots verts': { rate: 3.2, base: 'kg', packSize: 500, packLabel: 'sachet 500 g', packPrice: 1.65, opTag: 'en:green-beans', bonial: 'Haricots-verts' },
    'Haricots verts surgelés': { rate: 2.1, base: 'kg', packSize: 1000, packLabel: 'sachet surgelé 1 kg', packPrice: 2.10, opTag: 'en:green-beans', bonial: 'Haricots-verts' },
    'Patate douce': { rate: 3.4, base: 'kg', packSize: 500, packLabel: 'lot 500 g', packPrice: 1.70, opTag: 'en:sweet-potatoes', bonial: 'Patate-douce' },
    'Pommes de terre': { rate: 1.7, base: 'kg', packSize: 1500, packLabel: 'filet 1,5 kg', packPrice: 2.55, opTag: 'en:potatoes', bonial: 'Pommes-de-terre' },
    'Salade verte & tomates': { rate: 4.0, base: 'kg', packSize: 500, packLabel: 'salade + 2 tomates', packPrice: 2.10, opTag: 'en:cherry-tomatoes', bonial: 'Salade' },
    'Tomates cerises': { rate: 5.5, base: 'kg', packSize: 250, packLabel: 'barquette 250 g', packPrice: 1.45, opTag: 'en:cherry-tomatoes', bonial: 'Tomates-cerises' },
    'Tomates grappe': { rate: 2.9, base: 'kg', packSize: 500, packLabel: 'lot 500 g', packPrice: 1.45, opTag: 'en:cherry-tomatoes', bonial: 'Tomates' },
    'Légumes surgelés poêlée': { rate: 2.6, base: 'kg', packSize: 750, packLabel: 'sachet surgelé 750 g', packPrice: 1.95, opTag: 'en:green-beans', bonial: 'Legumes-surgeles' },

    'Flocons d’avoine': { rate: 2.2, base: 'kg', packSize: 500, packLabel: 'paquet 500 g', packPrice: 1.15, pantry: true, opTag: 'en:rolled-oats', bonial: 'Flocons-d-avoine' },
    'Muesli sans sucre ajouté': { rate: 6.2, base: 'kg', packSize: 500, packLabel: 'paquet 500 g', packPrice: 3.10, pantry: true, opTag: 'en:mueslis', bonial: 'Muesli' },
    'Pain complet': { rate: 4.2, base: 'kg', packSize: 500, packLabel: 'pain 500 g', packPrice: 2.15, opTag: 'en:wholemeal-breads', bonial: 'Pain-complet' },
    'Pain de mie complet': { rate: 3.0, base: 'kg', packSize: 500, packLabel: 'paquet 500 g', packPrice: 1.50, opTag: 'en:wholemeal-breads', bonial: 'Pain-de-mie' },
    'Riz basmati (cru)': { rate: 2.6, base: 'kg', packSize: 1000, packLabel: 'sachet 1 kg', packPrice: 2.60, pantry: true, opTag: 'en:basmati-rices', bonial: 'Riz-basmati' },
    'Riz long blanc (cru)': { rate: 1.85, base: 'kg', packSize: 1000, packLabel: 'sachet 1 kg', packPrice: 1.85, pantry: true, opTag: 'en:basmati-rices', bonial: 'Riz' },
    'Pâtes complètes (crues)': { rate: 2.4, base: 'kg', packSize: 500, packLabel: 'paquet 500 g', packPrice: 1.25, pantry: true, opTag: 'en:pastas', bonial: 'Pates' },
    'Semoule complète (crue)': { rate: 2.4, base: 'kg', packSize: 500, packLabel: 'boîte 500 g', packPrice: 1.25, pantry: true, opTag: 'en:couscous', bonial: 'Semoule' },
    'Quinoa (cru)': { rate: 7.4, base: 'kg', packSize: 400, packLabel: 'sachet 400 g', packPrice: 2.95, pantry: true, opTag: 'en:quinoa', bonial: 'Quinoa' },
    'Lentilles corail (crues)': { rate: 3.5, base: 'kg', packSize: 500, packLabel: 'sachet 500 g', packPrice: 1.75, pantry: true, opTag: 'en:red-lentils', bonial: 'Lentilles' },
    'Lentilles vertes (boîte)': { rate: 2.5, base: 'kg', packSize: 400, packLabel: 'boîte 400 g', packPrice: 1.05, opTag: 'en:lentils', bonial: 'Lentilles' },
    'Pois chiches cuits': { rate: 2.8, base: 'kg', packSize: 400, packLabel: 'boîte 400 g', packPrice: 1.15, opTag: 'en:chickpeas', bonial: 'Pois-chiches' },
    'Haricots rouges cuits': { rate: 2.7, base: 'kg', packSize: 400, packLabel: 'boîte 400 g', packPrice: 1.10, opTag: 'en:red-beans', bonial: 'Haricots-rouges' },
    'Maïs doux': { rate: 3.8, base: 'kg', packSize: 285, packLabel: 'boîte 285 g', packPrice: 1.10, opTag: 'en:sweet-corn', bonial: 'Mais' },
    'Coulis de tomate': { rate: 2.8, base: 'kg', packSize: 500, packLabel: 'brique 500 g', packPrice: 1.40, opTag: 'en:tomato-purees', bonial: 'Coulis-de-tomate' },
    'Ratatouille (légumes cuisinés)': { rate: 3.4, base: 'kg', packSize: 650, packLabel: 'bocal 650 g', packPrice: 2.25, opTag: 'en:ratatouille', bonial: 'Ratatouille' },
    'Lait de coco léger': { rate: 4.5, base: 'L', packSize: 400, packLabel: 'boîte 400 ml', packPrice: 1.65, opTag: 'en:coconut-milks', bonial: 'Lait-de-coco' },
    'Tortilla blé complet': { rate: 0.42, base: 'unit', packSize: 6, packLabel: 'paquet de 6', packPrice: 2.35, opTag: 'en:tortillas', bonial: 'Tortillas' },
    'Galettes de riz complet': { rate: 0.14, base: 'unit', packSize: 16, packLabel: 'paquet de 16', packPrice: 1.35, opTag: 'en:puffed-rice-cakes', bonial: 'Galettes-de-riz' },

    'Amandes nature': { rate: 14.5, base: 'kg', packSize: 250, packLabel: 'sachet 250 g', packPrice: 3.65, pantry: true, opTag: 'en:almonds', bonial: 'Amandes' },
    'Noix (cerneaux)': { rate: 16.0, base: 'kg', packSize: 200, packLabel: 'sachet 200 g', packPrice: 3.25, pantry: true, opTag: 'en:walnuts', bonial: 'Noix' },
    'Cacahuètes nature non salées': { rate: 5.5, base: 'kg', packSize: 250, packLabel: 'sachet 250 g', packPrice: 1.45, pantry: true, opTag: 'en:peanuts', bonial: 'Cacahuetes' },
    'Graines de tournesol': { rate: 5.2, base: 'kg', packSize: 250, packLabel: 'sachet 250 g', packPrice: 1.35, pantry: true, opTag: 'en:sunflower-seeds', bonial: 'Graines' },
    'Graines de chia': { rate: 12.5, base: 'kg', packSize: 250, packLabel: 'sachet 250 g', packPrice: 3.15, pantry: true, opTag: 'en:chia', bonial: 'Graines-de-chia' },
    'Graines de lin moulues': { rate: 6.0, base: 'kg', packSize: 250, packLabel: 'sachet 250 g', packPrice: 1.55, pantry: true, opTag: 'en:chia', bonial: 'Graines-de-lin' },
    'Beurre de cacahuète 100%': { rate: 9.5, base: 'kg', packSize: 350, packLabel: 'pot 350 g', packPrice: 3.35, pantry: true, opTag: 'en:peanut-butters', bonial: 'Beurre-de-cacahuete' },
    'Huile d’olive': { rate: 10.0, base: 'L', packSize: 750, packLabel: 'bouteille 75 cl', packPrice: 7.45, pantry: true, opTag: 'en:olive-oils', bonial: 'Huile-d-olive' },
    'Huile de colza': { rate: 3.2, base: 'L', packSize: 1000, packLabel: 'bouteille 1 L', packPrice: 3.20, pantry: true, opTag: 'en:rapeseed-oils', bonial: 'Huile-de-colza' },
    'Miel': { rate: 13.2, base: 'kg', packSize: 375, packLabel: 'pot 375 g', packPrice: 4.95, pantry: true, opTag: 'en:honeys', bonial: 'Miel' },
    'Cacao en poudre non sucré': { rate: 12.4, base: 'kg', packSize: 250, packLabel: 'boîte 250 g', packPrice: 3.10, pantry: true, opTag: 'en:cocoa-powders', bonial: 'Cacao' }
  };

  // Remplacements intelligents (moins chers, Halal ou équivalents dispo en rayon)
  const INGREDIENT_SWAPS = {
    'Pavé de saumon': [
      { name: 'Filet de maquereau (boîte)', aisle: 'protein', badge: '💸 −60 % · Oméga-3' },
      { name: 'Sardines au naturel (boîte)', aisle: 'protein', badge: '💸 −62 % · Protéines' },
      { name: 'Colin d’Alaska surgelé', aisle: 'protein', badge: '💸 −62 % · Maigre' },
      { name: 'Escalope de poulet', aisle: 'halal_butcher', badge: '🕌 Halal · −55 %' }
    ],
    'Dos de cabillaud': [
      { name: 'Colin d’Alaska surgelé', aisle: 'protein', badge: '💸 −54 % · Même goût' },
      { name: 'Thon au naturel (boîte)', aisle: 'protein', badge: '💸 −41 % · Express' },
      { name: 'Escalope de poulet', aisle: 'halal_butcher', badge: '🕌 Halal · −46 %' }
    ],
    'Crevettes décortiquées': [
      { name: 'Colin d’Alaska surgelé', aisle: 'protein', badge: '💸 −60 %' },
      { name: 'Thon au naturel (boîte)', aisle: 'protein', badge: '💸 −48 %' },
      { name: 'Escalope de poulet', aisle: 'halal_butcher', badge: '🕌 Halal · −52 %' }
    ],
    'Steak haché 5% MG': [
      { name: 'Steak haché 10% MG (Halal)', aisle: 'halal_butcher', badge: '🕌 Halal · −24 %' },
      { name: 'Escalope de poulet', aisle: 'halal_butcher', badge: '🕌 Halal · −35 %' },
      { name: 'Cuisses de poulet désossées (Halal)', aisle: 'halal_butcher', badge: '💸 −56 % · Halal' },
      { name: 'Lentilles corail (crues)', aisle: 'grocery', badge: '🌱 Végé · −75 %' }
    ],
    'Escalope de poulet': [
      { name: 'Cuisses de poulet désossées (Halal)', aisle: 'halal_butcher', badge: '💸 −33 % · Halal' },
      { name: 'Escalope de dinde', aisle: 'halal_butcher', badge: '🕌 Halal · Équivalent' },
      { name: 'Thon au naturel (boîte)', aisle: 'protein', badge: '⚡ Sans cuisson' }
    ],
    'Escalope de dinde': [
      { name: 'Cuisses de poulet désossées (Halal)', aisle: 'halal_butcher', badge: '💸 −37 % · Halal' },
      { name: 'Escalope de poulet', aisle: 'halal_butcher', badge: '🕌 Halal · −5 %' },
      { name: 'Tofu ferme nature', aisle: 'protein', badge: '🌱 Végé · −32 %' }
    ],
    'Blanc de dinde (tranches)': [
      { name: 'Escalope de poulet', aisle: 'halal_butcher', badge: '💸 −25 % · Halal' },
      { name: 'Thon au naturel (boîte)', aisle: 'protein', badge: '💸 −18 % · Express' }
    ],
    'Skyr nature 0%': [
      { name: 'Fromage blanc 0%', aisle: 'fresh', badge: '💸 −53 % · Même prot' },
      { name: 'Yaourt nature 0%', aisle: 'fresh', badge: '💸 −48 %' },
      { name: 'Yaourt soja nature', aisle: 'fresh', badge: '🥛 Sans lactose' }
    ],
    'Cottage cheese': [
      { name: 'Fromage blanc 0%', aisle: 'fresh', badge: '💸 −68 %' },
      { name: 'Skyr nature 0%', aisle: 'fresh', badge: '💸 −35 %' }
    ],
    'Quinoa (cru)': [
      { name: 'Riz basmati (cru)', aisle: 'grocery', badge: '💸 −65 %' },
      { name: 'Semoule complète (crue)', aisle: 'grocery', badge: '💸 −72 %' },
      { name: 'Pâtes complètes (crues)', aisle: 'grocery', badge: '💸 −70 %' }
    ],
    'Muesli sans sucre ajouté': [
      { name: 'Flocons d’avoine', aisle: 'grocery', badge: '💸 −63 % · Top sèche' }
    ],
    'Riz basmati (cru)': [
      { name: 'Riz long blanc (cru)', aisle: 'grocery', badge: '💸 −29 %' },
      { name: 'Semoule complète (crue)', aisle: 'grocery', badge: '💸 −19 %' },
      { name: 'Pâtes complètes (crues)', aisle: 'grocery', badge: '💸 −15 %' }
    ],
    'Pain complet': [
      { name: 'Pain de mie complet', aisle: 'grocery', badge: '💸 −30 %' },
      { name: 'Flocons d’avoine', aisle: 'grocery', badge: '💸 −45 %' }
    ],
    'Amandes nature': [
      { name: 'Cacahuètes nature non salées', aisle: 'extras', badge: '💸 −60 % · +Protéines' },
      { name: 'Graines de tournesol', aisle: 'extras', badge: '💸 −63 %' }
    ],
    'Noix (cerneaux)': [
      { name: 'Cacahuètes nature non salées', aisle: 'extras', badge: '💸 −55 %' },
      { name: 'Graines de tournesol', aisle: 'extras', badge: '💸 −58 %' }
    ],
    'Graines de chia': [
      { name: 'Graines de lin moulues', aisle: 'extras', badge: '💸 −51 % · Oméga-3' }
    ],
    'Fruits rouges (frais ou surgelés)': [
      { name: 'Compote sans sucre ajouté', aisle: 'produce', badge: '💸 −65 %' }
    ],
    'Patate douce': [
      { name: 'Pommes de terre', aisle: 'produce', badge: '💸 −50 %' }
    ],
    'Tomates cerises': [
      { name: 'Tomates grappe', aisle: 'produce', badge: '💸 −47 %' }
    ],
    'Épinards frais': [
      { name: 'Épinards surgelés', aisle: 'produce', badge: '💸 −54 %' }
    ],
    'Brocolis': [
      { name: 'Brocolis surgelés', aisle: 'produce', badge: '💸 −33 %' },
      { name: 'Légumes surgelés poêlée', aisle: 'produce', badge: '💸 −22 % · Express' }
    ],
    'Haricots verts': [
      { name: 'Haricots verts surgelés', aisle: 'produce', badge: '💸 −34 %' }
    ],
    'Huile d’olive': [
      { name: 'Huile de colza', aisle: 'extras', badge: '💸 −57 % · Oméga-3' }
    ]
  };

  function slugForBonial(text) {
    return String(text || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'Promos';
  }

  // Enseignes & catalogues promos France (URLs vérifiées HTTP 200)
  const PROMO_STORES = [
    { id: 'bonial', name: 'Bonial Promos', icon: '🏷️', desc: 'Catalogues promos autour de toi', searchUrl: (q, slug) => `https://www.bonial.fr/Promos/${encodeURIComponent(slug || slugForBonial(q))}`, homeUrl: 'https://www.bonial.fr/Categories/Supermarches' },
    { id: 'leclerc', name: 'E.Leclerc', icon: '🔵', desc: 'Drive & prix bas', searchUrl: q => `https://www.e.leclerc/recherche?q=${encodeURIComponent(q)}`, homeUrl: 'https://www.e.leclerc/cat/promotions' },
    { id: 'carrefour', name: 'Carrefour', icon: '🔴', desc: 'Promos & rayon Halal', searchUrl: q => `https://www.carrefour.fr/s?q=${encodeURIComponent(q)}`, homeUrl: 'https://www.carrefour.fr/promotions' },
    { id: 'lidl', name: 'Lidl', icon: '🟡', desc: 'Offres & arrivages', searchUrl: q => `https://www.lidl.fr/q/search?q=${encodeURIComponent(q)}`, homeUrl: 'https://www.lidl.fr/c/offres-de-la-semaine/s10008785' },
    { id: 'auchan', name: 'Auchan', icon: '🟢', desc: 'Courses & promos', searchUrl: q => `https://www.auchan.fr/recherche?text=${encodeURIComponent(q)}`, homeUrl: 'https://www.auchan.fr/promotions' },
    { id: 'intermarche', name: 'Intermarché', icon: '🟠', desc: 'Promos producteurs', searchUrl: q => `https://www.intermarche.com/recherche/${encodeURIComponent(q)}`, homeUrl: 'https://www.intermarche.com/bons-plans' },
    { id: 'anticrise', name: 'Anti-Crise', icon: '💥', desc: 'Bons plans & catalogues', searchUrl: q => `https://www.anti-crise.fr/?s=${encodeURIComponent(q)}`, homeUrl: 'https://www.anti-crise.fr/catalogues/' }
  ];

  // Coût proportionnel (pour estimer le coût d'un repas seul sur Menu 7j)
  function estimateIngredientPrice(name, qty, unit) {
    const entry = INGREDIENT_PRICES[name];
    if (!entry) {
      if (unit === 'g') return +((qty / 1000) * 5.0).toFixed(2);
      if (unit === 'ml') return +((qty / 1000) * 3.0).toFixed(2);
      return +(qty * 0.7).toFixed(2);
    }
    if (entry.base === 'kg') return +((qty / 1000) * entry.rate).toFixed(2);
    if (entry.base === 'L') return +((qty / 1000) * entry.rate).toFixed(2);
    return +(qty * entry.rate).toFixed(2);
  }

  // Coût RÉEL en caisse au vrai conditionnement vendu en supermarché (ex. 1 pot 375 g de miel = 4,95 €, jamais 72 g = 0,76 €)
  function computePackPurchase(name, neededQty, unit) {
    const entry = INGREDIENT_PRICES[name];
    if (!entry || !entry.packSize || !entry.packPrice) {
      const est = estimateIngredientPrice(name, neededQty, unit);
      return {
        packs: 1,
        buyLabel: `${neededQty} ${unit}`,
        packPrice: est,
        totalPrice: est,
        pantry: false,
        opTag: null,
        bonialSlug: slugForBonial(name)
      };
    }

    const packs = Math.max(1, Math.ceil(neededQty / entry.packSize));
    const totalPrice = +(packs * entry.packPrice).toFixed(2);
    let buyLabel;
    if (entry.packLabel === 'pièce') {
      buyLabel = `${packs} ${packs > 1 ? 'pièces' : 'pièce'}`;
    } else if (packs === 1) {
      buyLabel = `1 ${entry.packLabel}`;
    } else {
      buyLabel = `${packs} × ${entry.packLabel}`;
    }

    return {
      packs,
      buyLabel,
      packPrice: entry.packPrice,
      totalPrice,
      pantry: Boolean(entry.pantry),
      opTag: entry.opTag || null,
      bonialSlug: entry.bonial || slugForBonial(name)
    };
  }

  // Enrichit automatiquement chaque repas : photo WebP + rayon Boucherie Halal + coût estimé + tag 'budget'
  const BUDGET_CAPS = { breakfast: 1.95, lunch: 3.40, snack: 1.46, dinner: 3.65 };
  MEALS.forEach(meal => {
    meal.img = `assets/meals/${meal.id}.webp`;
    let total = 0;
    meal.ingredients.forEach(ing => {
      if (HALAL_MEAT_NAMES.has(ing.name)) ing.aisle = 'halal_butcher';
      total += estimateIngredientPrice(ing.name, ing.qty, ing.unit);
    });
    meal.estCost = +total.toFixed(2);
    if (meal.estCost <= (BUDGET_CAPS[meal.slot] || 2.5) && !meal.tags.includes('budget')) {
      meal.tags.push('budget');
    }
  });

  return {
    AISLES,
    SLOTS,
    MEALS,
    HALAL_MEAT_NAMES,
    INGREDIENT_PRICES,
    INGREDIENT_SWAPS,
    PROMO_STORES,
    estimateIngredientPrice,
    computePackPurchase
  };
})();


