/* FORGE — Module Nutrition complet v16 :
   - Objectif calories libre (ex. 1500 / 2000 kcal) + avis intelligent du coach selon poids/taille/objectif
   - Rythmes de repas : 1 repas (OMAD), 2 repas (16/8), 3 repas ou 4 repas
   - Mode Couple (1 seule casserole au Midi ou au Soir, switch 1 clic) + portions Toi/Elle & courses exactes
   - Partage de lien « Menu & Courses uniquement » (#mealshare=) sans jamais partager le sport ni le profil
   - Courses en 3 vues (Par rayon Halal · Stock du Mois ÷4 · Par magasin) + Scanner tickets/Bonial + Base Prix Perso */
window.FORGE_NUTRITION = (() => {
  'use strict';

  const GEMINI_KEY_STORAGE = 'forge_gemini_api_key_local';
  const WEEK_ORDER = [
    { dayIndex: 1, short: 'Lun', full: 'Lundi' },
    { dayIndex: 2, short: 'Mar', full: 'Mardi' },
    { dayIndex: 3, short: 'Mer', full: 'Mercredi' },
    { dayIndex: 4, short: 'Jeu', full: 'Jeudi' },
    { dayIndex: 5, short: 'Ven', full: 'Vendredi' },
    { dayIndex: 6, short: 'Sam', full: 'Samedi' },
    { dayIndex: 0, short: 'Dim', full: 'Dimanche' }
  ];

  const RHYTHMS = [
    { id: 'omad', icon: '⚡', label: '1 repas (OMAD)', short: 'OMAD' },
    { id: 'if16', icon: '⏱', label: '2 repas (16/8)', short: '2 repas' },
    { id: '3meals', icon: '🍽️', label: '3 repas', short: '3 repas' },
    { id: '4meals', icon: '🥗', label: '4 repas', short: '4 repas' }
  ];

  // Ephemeral UI state
  let activeSubTab = 'plan'; // 'plan' | 'grocery' | 'scanner'
  let groceryView = 'aisle'; // 'aisle' | 'monthly' | 'store'
  let selectedDayIndex = new Date().getDay();
  const expandedMeals = new Set();
  let activeGroceryPanel = null; // { key: string, mode: 'swap' | 'promo' }
  let priceScannerOpen = false;
  let priceBookOpen = false;
  let lastBudgetToast = '';
  let lastPlanToast = '';
  let pendingMealImport = null; // Decoded #mealshare= payload awaiting user confirmation
  let keyPanelOpen = false;
  let showKeyPlain = false;

  // Live Open Prices France cache
  const livePriceCache = {}; // { [opTag]: { items: [...], fetchedAt, error? } }
  const livePriceLoading = {};
  let compareAllBusy = false;

  // Price / Receipt / Bonial screenshot OCR state
  let receiptBusy = false;
  let receiptError = '';
  let receiptResult = null; // { previewUrl, sizeKb, store, date, items: [{ checked, name, matchedIngredient, packLabel, price, promo, promoNote, validUntil }] }

  // Meal Photo & Open Food Facts scanner state
  let photoAnalysis = null;
  let photoBusy = false;
  let photoError = '';
  let offBusy = false;
  let offError = '';
  let offResults = [];
  let offSelected = null;
  let offQuery = '';
  let barcodeStream = null;
  let barcodeLoopActive = false;

  function getMealsDb() {
    return window.FORGE_MEALS || {
      AISLES: [], SLOTS: [], MEALS: [],
      INGREDIENT_PRICES: {}, INGREDIENT_SWAPS: {}, MONTHLY_BULK: {},
      FRENCH_STORES: [], DEFAULT_STORE_BY_AISLE: {},
      estimateIngredientPrice: () => 0,
      computePackPurchase: (name, qty, unit) => ({ packs: 1, buyLabel: `${qty} ${unit}`, packPrice: 0, totalPrice: 0, pantry: false, opTag: null })
    };
  }

  function getMealById(id) {
    return getMealsDb().MEALS.find(m => m.id === id) || null;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function formatEuro(val) {
    const num = Math.max(0, Number(val) || 0);
    return `${num.toFixed(2).replace('.', ',')} €`;
  }

  function normKey(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function isoDateForDayIndex(dayIdx) {
    const now = new Date();
    const todayDow = now.getDay();
    const toMon = d => (d === 0 ? 6 : d - 1);
    const diff = toMon(dayIdx) - toMon(todayDow);
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function getLocalGeminiKey() {
    try { return (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim(); } catch (e) { return ''; }
  }

  function setLocalGeminiKey(val) {
    try {
      const clean = (val || '').trim();
      if (clean) localStorage.setItem(GEMINI_KEY_STORAGE, clean);
      else localStorage.removeItem(GEMINI_KEY_STORAGE);
    } catch (e) {}
  }

  /* ============================================================
     SMART BUDGET-COHERENT WEEKLY PLANNER (0 GASPILLAGE, ŒUFS PLAFONNÉS)
     ============================================================ */
  function countMealEggs(meal) {
    if (!meal || !Array.isArray(meal.ingredients)) return 0;
    return meal.ingredients.reduce((sum, ing) => sum + (ing.name === 'Œufs' ? Number(ing.qty) || 0 : 0), 0);
  }

  function filterMeals(slotId, filters) {
    const { MEALS } = getMealsDb();
    const bySlot = MEALS.filter(m => m.slot === slotId);
    const strict = bySlot.filter(m => {
      if (filters.halal && !m.tags.includes('halal')) return false;
      if (filters.budget && !m.tags.includes('budget')) return false;
      if (filters.fast && !m.tags.includes('fast')) return false;
      if (filters.dairyFree && !m.tags.includes('dairyFree')) return false;
      if (filters.veg && !m.tags.includes('veg')) return false;
      return true;
    });
    if (strict.length > 0) return strict;
    const relaxed = bySlot.filter(m => {
      if (filters.halal && !m.tags.includes('halal')) return false;
      if (filters.veg && !m.tags.includes('veg')) return false;
      if (filters.dairyFree && !m.tags.includes('dairyFree')) return false;
      return true;
    });
    return relaxed.length > 0 ? relaxed : bySlot;
  }

  function pickCompactAnchors(pool, count, avoidIds, maxEggMeals, usedIngredients, budgetTight, filters) {
    const chosen = [];
    let eggMeals = 0;
    const remaining = [...pool];
    const preferClassic = !filters.veg && !filters.dairyFree;

    const specialtyPenalty = m => {
      if (!preferClassic) return 0;
      const hasSpecialty = m.ingredients.some(i => /tofu|soja|chia/i.test(i.name));
      return hasSpecialty ? 2.4 : 0;
    };

    while (chosen.length < count && remaining.length > 0) {
      remaining.sort((a, b) => {
        const aEggs = countMealEggs(a) > 0;
        const bEggs = countMealEggs(b) > 0;
        if (aEggs && eggMeals >= maxEggMeals && !(bEggs && eggMeals >= maxEggMeals)) return 1;
        if (bEggs && eggMeals >= maxEggMeals && !(aEggs && eggMeals >= maxEggMeals)) return -1;

        const overlap = m => m.ingredients.filter(ing => usedIngredients.has(ing.name)).length;
        const aScore = (budgetTight ? a.estCost * 1.4 : a.estCost * 0.4) + specialtyPenalty(a) - overlap(a) * 0.55 + (avoidIds.has(a.id) ? 0.45 : 0) + Math.random() * 0.35;
        const bScore = (budgetTight ? b.estCost * 1.4 : b.estCost * 0.4) + specialtyPenalty(b) - overlap(b) * 0.55 + (avoidIds.has(b.id) ? 0.45 : 0) + Math.random() * 0.35;
        return aScore - bScore;
      });
      const pick = remaining.shift();
      if (!pick) break;
      const hasEggs = countMealEggs(pick) > 0;
      if (hasEggs && eggMeals >= maxEggMeals && chosen.length > 0) continue;
      chosen.push(pick);
      if (hasEggs) eggMeals++;
      pick.ingredients.forEach(ing => usedIngredients.add(ing.name));
    }
    return chosen;
  }

  function generateWeekPlan(filters, previousPlan = null, weeklyBudget = 70, householdSize = 2) {
    const { SLOTS } = getMealsDb();
    const perPersBudget = weeklyBudget / Math.max(1, householdSize);
    const budgetTight = Boolean(filters.budget) || perPersBudget <= 42;
    const effectiveFilters = { ...filters, budget: budgetTight };

    const prevIds = new Set();
    if (previousPlan) {
      Object.values(previousPlan).forEach(day => {
        Object.values(day || {}).forEach(id => prevIds.add(id));
      });
    }

    // Shared-ingredient compact menu: 2 breakfasts, 2-3 lunches, 2 snacks, 2-3 dinners -> ~15-19 items, fits ~60-70€/wk for 2!
    const usedIngredients = new Set();
    const anchors = {
      breakfast: pickCompactAnchors(filterMeals('breakfast', effectiveFilters), 2, prevIds, 1, usedIngredients, budgetTight, filters),
      lunch: pickCompactAnchors(filterMeals('lunch', effectiveFilters), budgetTight ? 2 : 3, prevIds, 0, usedIngredients, budgetTight, filters),
      snack: pickCompactAnchors(filterMeals('snack', effectiveFilters), 2, prevIds, 0, usedIngredients, budgetTight, filters),
      dinner: pickCompactAnchors(filterMeals('dinner', effectiveFilters), budgetTight ? 2 : 3, prevIds, 0, usedIngredients, budgetTight, filters)
    };

    // Keep total eggs <= 1 boîte de 12 (1 pers.) ou <= 1 boîte de 18 (2 pers.)!
    const MAX_BASE_EGGS_PER_WEEK = householdSize >= 2 ? 7 : 10;
    let weekEggs = 0;
    const plan = {};
    const lastPickedBySlot = {};

    WEEK_ORDER.forEach(({ dayIndex }, dPos) => {
      plan[dayIndex] = {};
      SLOTS.forEach(slot => {
        const list = anchors[slot.id] || filterMeals(slot.id, effectiveFilters);
        if (!list.length) return;
        const lastId = lastPickedBySlot[slot.id];

        const fitsEggs = m => {
          const e = countMealEggs(m);
          return e === 0 || (weekEggs + e <= MAX_BASE_EGGS_PER_WEEK);
        };

        let candidates = list.filter(m => m.id !== lastId && fitsEggs(m));
        if (!candidates.length) candidates = list.filter(fitsEggs);
        if (!candidates.length) candidates = list.filter(m => m.id !== lastId);
        if (!candidates.length) candidates = list;

        const pick = candidates[dPos % candidates.length];
        plan[dayIndex][slot.id] = pick.id;
        lastPickedBySlot[slot.id] = pick.id;
        weekEggs += countMealEggs(pick);
      });
    });
    return plan;
  }

  function ensureNutritionState(appState) {
    if (!appState.nutrition || typeof appState.nutrition !== 'object') {
      appState.nutrition = {};
    }
    const n = appState.nutrition;
    if (!n.filters || typeof n.filters !== 'object') {
      n.filters = { halal: true, budget: true, fast: false, dairyFree: false, veg: false };
    }
    if (typeof n.filters.halal !== 'boolean') n.filters.halal = true;
    if (typeof n.filters.budget !== 'boolean') n.filters.budget = true;
    if (typeof n.filters.fast !== 'boolean') n.filters.fast = false;
    if (typeof n.filters.dairyFree !== 'boolean') n.filters.dairyFree = false;
    if (typeof n.filters.veg !== 'boolean') n.filters.veg = false;

    if (typeof n.householdSize !== 'number' || n.householdSize < 1 || n.householdSize > 6) n.householdSize = 2;
    if (typeof n.weeklyBudget !== 'number' || n.weeklyBudget < 20) n.weeklyBudget = 70;
    if (!n.eatenByDate || typeof n.eatenByDate !== 'object') n.eatenByDate = {};
    if (!n.groceryChecked || typeof n.groceryChecked !== 'object') n.groceryChecked = {};
    if (!n.grocerySwaps || typeof n.grocerySwaps !== 'object') n.grocerySwaps = {};
    if (!n.pantryOwned || typeof n.pantryOwned !== 'object') n.pantryOwned = {};
    if (!n.monthlyStockOwned || typeof n.monthlyStockOwned !== 'object') n.monthlyStockOwned = {};
    if (!n.priceBook || typeof n.priceBook !== 'object') n.priceBook = {};
    if (n.groceryScope !== 'week' && n.groceryScope !== '3days') n.groceryScope = 'week';
    if (!n.geminiModel) n.geminiModel = 'gemini-3.5-flash-lite';

    // v16: Free daily calorie target, eating rhythm (OMAD/16-8/3/4) & Couple Mode (Midi/Soir)
    const VALID_RHYTHMS = ['omad', 'if16', '3meals', '4meals'];
    if (n.customKcal !== null && n.customKcal !== undefined) {
      const ck = Math.round(Number(n.customKcal));
      n.customKcal = (!Number.isNaN(ck) && ck >= 1000 && ck <= 4500) ? ck : null;
    } else {
      n.customKcal = null;
    }
    if (!VALID_RHYTHMS.includes(n.mealRhythm)) n.mealRhythm = '4meals';
    if (typeof n.coupleMode !== 'boolean') n.coupleMode = false;
    if (typeof n.partnerKcal !== 'number' || Number.isNaN(n.partnerKcal) || n.partnerKcal < 1000 || n.partnerKcal > 3500) {
      n.partnerKcal = 1650;
    }
    if (!VALID_RHYTHMS.includes(n.partnerRhythm)) n.partnerRhythm = '3meals';
    if (n.sharedMealSlot !== 'lunch' && n.sharedMealSlot !== 'dinner') n.sharedMealSlot = 'dinner';

    // Upgrade older bloated menus (45+ items, 50 eggs) ONCE to the new smart budget menu (v3)
    if (!n.weekPlan || typeof n.weekPlan !== 'object' || Object.keys(n.weekPlan).length < 7 || (n.planVersion || 1) < 3) {
      n.weekPlan = generateWeekPlan(n.filters, null, n.weeklyBudget, n.householdSize);
      n.grocerySwaps = {};
      n.planVersion = 3;
    }
    return n;
  }

  /* ============================================================
     PERSONAL PRICE BOOK (HISTORIQUE + MEILLEUR MAGASIN)
     ============================================================ */
  function recordUserPrice(n, { name, store, price, packLabel = '', date = '', promo = false, promoNote = '', validUntil = '' }) {
    const cleanName = String(name || '').trim();
    const numPrice = Number(String(price).replace(',', '.'));
    if (!cleanName || Number.isNaN(numPrice) || numPrice <= 0) return null;
    const key = normKey(cleanName);
    if (!n.priceBook[key]) {
      n.priceBook[key] = { displayName: cleanName, entries: [] };
    }
    const bucket = n.priceBook[key];
    bucket.displayName = cleanName;
    const entry = {
      id: `pb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      store: String(store || 'Supermarché').trim(),
      price: +numPrice.toFixed(2),
      packLabel: String(packLabel || '').trim(),
      date: date || new Date().toISOString().slice(0, 10),
      promo: Boolean(promo),
      promoNote: String(promoNote || '').trim(),
      validUntil: String(validUntil || '').trim()
    };
    bucket.entries.unshift(entry);
    bucket.entries = bucket.entries.slice(0, 12);
    return entry;
  }

  function getPriceBookInfo(n, itemName) {
    const key = normKey(itemName);
    const bucket = (n.priceBook || {})[key];
    if (!bucket || !Array.isArray(bucket.entries) || !bucket.entries.length) return null;
    const entries = bucket.entries;
    const latest = entries[0];
    let cheapest = entries[0];
    entries.forEach(e => {
      if (e.price < cheapest.price) cheapest = e;
    });
    const prev = entries.length > 1 ? entries[1] : null;
    const diff = prev ? +(latest.price - prev.price).toFixed(2) : 0;
    return { latest, cheapest, prev, diff, count: entries.length, entries };
  }

  function getAllPriceBookItems(n) {
    return Object.entries(n.priceBook || {})
      .map(([key, b]) => {
        const info = getPriceBookInfo(n, b.displayName);
        return info ? { key, name: b.displayName, ...info } : null;
      })
      .filter(Boolean)
      .sort((a, b) => (b.latest.date || '').localeCompare(a.latest.date || ''));
  }

  function matchIngredientName(rawName) {
    const { INGREDIENT_PRICES } = getMealsDb();
    const names = Object.keys(INGREDIENT_PRICES);
    const q = normKey(rawName);
    if (!q) return '';
    // Exact or strong keyword matches
    const RULES = [
      [/oeuf|egg/, 'Œufs'],
      [/poulet|filet.*volaille|aiguillette/, 'Escalope de poulet'],
      [/cuisse.*poulet/, 'Cuisses de poulet désossées (Halal)'],
      [/escalope.*dinde|filet.*dinde/, 'Escalope de dinde'],
      [/blanc.*dinde|tranche.*dinde/, 'Blanc de dinde (tranches)'],
      [/steak.*5|hache.*5/, 'Steak haché 5% MG'],
      [/steak|boeuf.*hache|viande.*hache/, 'Steak haché 10% MG (Halal)'],
      [/saumon/, 'Pavé de saumon'],
      [/cabillaud/, 'Dos de cabillaud'],
      [/colin|lieu/, 'Colin d’Alaska surgelé'],
      [/thon/, 'Thon au naturel (boîte)'],
      [/maquereau/, 'Filet de maquereau (boîte)'],
      [/sardine/, 'Sardines au naturel (boîte)'],
      [/crevette/, 'Crevettes décortiquées'],
      [/skyr/, 'Skyr nature 0%'],
      [/fromage.*blanc/, 'Fromage blanc 0%'],
      [/cottage/, 'Cottage cheese'],
      [/yaourt.*soja/, 'Yaourt soja nature'],
      [/yaourt/, 'Yaourt nature 0%'],
      [/flocon.*avoine|avoine/, 'Flocons d’avoine'],
      [/muesli/, 'Muesli sans sucre ajouté'],
      [/riz.*basmati/, 'Riz basmati (cru)'],
      [/riz/, 'Riz long blanc (cru)'],
      [/pate|spaghetti|fusilli|penne/, 'Pâtes complètes (crues)'],
      [/semoule|couscous/, 'Semoule complète (crue)'],
      [/quinoa/, 'Quinoa (cru)'],
      [/lentille.*corail/, 'Lentilles corail (crues)'],
      [/lentille/, 'Lentilles vertes (boîte)'],
      [/pois.*chiche/, 'Pois chiches cuits'],
      [/haricot.*rouge/, 'Haricots rouges cuits'],
      [/haricot.*vert/, 'Haricots verts'],
      [/pain.*mie/, 'Pain de mie complet'],
      [/pain/, 'Pain complet'],
      [/tortilla|wrap/, 'Tortilla blé complet'],
      [/galette.*riz/, 'Galettes de riz complet'],
      [/huile.*olive/, 'Huile d’olive'],
      [/huile.*colza/, 'Huile de colza'],
      [/miel/, 'Miel'],
      [/beurre.*cacahuete|peanut/, 'Beurre de cacahuète 100%'],
      [/amande/, 'Amandes nature'],
      [/cacahuete/, 'Cacahuètes nature non salées'],
      [/noix/, 'Noix (cerneaux)'],
      [/cacao/, 'Cacao en poudre non sucré'],
      [/chia/, 'Graines de chia'],
      [/banane/, 'Banane'],
      [/pomme.*terre/, 'Pommes de terre'],
      [/patate.*douce/, 'Patate douce'],
      [/pomme/, 'Pomme'],
      [/avocat/, 'Avocat'],
      [/brocoli/, 'Brocolis'],
      [/courgette/, 'Courgette'],
      [/carotte/, 'Carottes'],
      [/tomate.*cerise/, 'Tomates cerises'],
      [/coulis|sauce.*tomate/, 'Coulis de tomate'],
      [/tomate|salade/, 'Salade verte & tomates'],
      [/poivron/, 'Poivron'],
      [/oignon/, 'Oignon'],
      [/epinard/, 'Épinards frais'],
      [/fruit.*rouge|framboise|myrtille/, 'Fruits rouges (frais ou surgelés)'],
      [/ratatouille/, 'Ratatouille (légumes cuisinés)'],
      [/coco/, 'Lait de coco léger'],
      [/mais/, 'Maïs doux'],
      [/concombre/, 'Concombre'],
      [/clementine|orange|mandarine/, 'Clémentines ou orange']
    ];
    for (const [rx, target] of RULES) {
      if (rx.test(q) && INGREDIENT_PRICES[target]) return target;
    }
    const exact = names.find(nm => normKey(nm) === q);
    return exact || '';
  }

  function getDayLog(n, dateIso) {
    if (!n.eatenByDate[dateIso]) {
      n.eatenByDate[dateIso] = { planned: {}, extras: [] };
    }
    if (!n.eatenByDate[dateIso].planned) n.eatenByDate[dateIso].planned = {};
    if (!Array.isArray(n.eatenByDate[dateIso].extras)) n.eatenByDate[dateIso].extras = [];
    return n.eatenByDate[dateIso];
  }

  function computeMacroTargets(ctx) {
    const n = ensureNutritionState(ctx.appState);
    const metrics = ctx.calcProfileMetrics();
    const p = ctx.appState.profile || {};
    const w = Math.max(35, Number(p.weightKg) || 80);
    const h = Math.max(120, Number(p.heightCm) || 175);
    const bmr = Math.max(1100, Number(metrics.bmr) || 1700);
    const tdee = Math.max(1400, Number(metrics.tdee) || 2400);
    const coachKcal = Math.max(1300, Number(metrics.targetKcal) || 2100);
    const coachProteinG = Math.max(90, Number(metrics.proteinG) || 150);

    const isCustomKcal = typeof n.customKcal === 'number' && !Number.isNaN(n.customKcal);
    const targetKcal = isCustomKcal ? Math.max(1000, Math.min(4500, Math.round(n.customKcal))) : coachKcal;

    // Keep protein high to protect muscle even at low calories (e.g. 1500 kcal)
    const proteinG = Math.max(85, Math.min(coachProteinG, Math.round((targetKcal * 0.42) / 4)));
    const fatG = Math.max(35, Math.round((targetKcal * 0.27) / 9));
    const carbsG = Math.max(35, Math.round((targetKcal - proteinG * 4 - fatG * 9) / 4));
    const scaleFactor = Math.min(1.6, Math.max(0.5, targetKcal / 2200));

    const goalId = ctx.appState.goalId || 'cut';
    const deficit = tdee - targetKcal;
    let coachAdvice;
    if (targetKcal < Math.round(bmr * 0.96) || deficit > 850) {
      coachAdvice = {
        level: 'warn',
        text: `⚠️ Pour ${w} kg / ${h} cm, ${targetKcal} kcal/j est bas (métabolisme de base ${bmr} kcal · maintien ${tdee} kcal). Le coach préconise ${coachKcal} kcal/j pour éviter fatigue et fonte musculaire — mais tu restes libre : tes plats & courses s’adaptent à ${targetKcal} kcal.`
      };
    } else if (goalId === 'cut' && targetKcal >= tdee - 80) {
      coachAdvice = {
        level: 'info',
        text: `💡 Pour maigrir (maintien estimé ${tdee} kcal), le coach recommande ~${coachKcal} kcal/j. À ${targetKcal} kcal/j, tu es proche du maintien ou en surplus.`
      };
    } else if (isCustomKcal) {
      coachAdvice = {
        level: 'ok',
        text: `✅ Objectif perso ${targetKcal} kcal/j actif (reco coach : ${coachKcal} kcal · maintien ${tdee} kcal). Portions, macros & courses calibrés dessus.`
      };
    } else {
      coachAdvice = {
        level: 'ok',
        text: `✅ Recommandation coach : ${coachKcal} kcal/j pour ${w} kg / ${h} cm (maintien ${tdee} kcal). Ajuste librement avec − / + si tu veux tester un autre déficit.`
      };
    }

    return {
      targetKcal,
      coachKcal,
      bmr,
      tdee,
      isCustomKcal,
      proteinG,
      carbsG,
      fatG,
      scaleFactor,
      coachAdvice
    };
  }

  function getSlotShares(rhythm, sharedSlot = 'dinner') {
    const mainSlot = sharedSlot === 'lunch' ? 'lunch' : 'dinner';
    if (rhythm === 'omad') return { [mainSlot]: 0.76, snack: 0.24 };
    if (rhythm === 'if16') return { lunch: 0.48, dinner: 0.52 };
    if (rhythm === '3meals') return { breakfast: 0.27, lunch: 0.38, dinner: 0.35 };
    return { breakfast: 0.23, lunch: 0.34, snack: 0.13, dinner: 0.30 };
  }

  function roundQty(qty, unit) {
    if (unit === 'g' || unit === 'ml') {
      if (qty >= 100) return Math.max(10, Math.round(qty / 10) * 10);
      if (qty >= 20) return Math.max(5, Math.round(qty / 5) * 5);
      return Math.max(5, Math.round(qty));
    }
    if (unit === 'c.à.s') return Math.max(0.5, Math.round(qty * 2) / 2);
    if (unit === 'pièce' || unit === 'pièces' || unit === 'pot') {
      if (qty < 1.25) return Math.max(0.5, Math.round(qty * 2) / 2);
      return Math.max(1, Math.round(qty));
    }
    return Math.max(1, Math.round(qty));
  }

  function formatQty(qty, unit) {
    if (unit === 'g' && qty >= 1000) {
      return `${(qty / 1000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',')} kg`;
    }
    if (unit === 'ml' && qty >= 1000) {
      return `${(qty / 1000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',')} L`;
    }
    const cleanNum = Number.isInteger(qty) ? String(qty) : String(qty).replace('.', ',');
    if (unit === 'pièce' || unit === 'pièces') {
      return `${cleanNum} ${qty > 1 ? 'pièces' : 'pièce'}`;
    }
    return `${cleanNum} ${unit}`;
  }

  function scaleMeal(meal, scaleFactor) {
    if (!meal) return null;
    const { estimateIngredientPrice } = getMealsDb();
    const kcal = Math.round(meal.kcal * scaleFactor);
    const p = Math.round(meal.p * scaleFactor);
    const c = Math.round(meal.c * scaleFactor);
    const f = Math.round(meal.f * scaleFactor);
    let estCost = 0;
    const ingredients = meal.ingredients.map(ing => {
      const scaledQty = roundQty(ing.qty * scaleFactor, ing.unit);
      estCost += estimateIngredientPrice(ing.name, scaledQty, ing.unit);
      return { ...ing, scaledQty };
    });
    return { ...meal, kcal, p, c, f, estCost: +estCost.toFixed(2), ingredients };
  }

  function scaleMealToKcal(meal, desiredKcal) {
    if (!meal || !desiredKcal || desiredKcal <= 0) return null;
    const factor = Math.min(2.35, Math.max(0.42, desiredKcal / Math.max(120, meal.kcal)));
    return scaleMeal(meal, factor);
  }

  function normalizeTargetKcal(targetsOrScale) {
    if (targetsOrScale && typeof targetsOrScale === 'object' && Number(targetsOrScale.targetKcal) > 0) {
      return Math.round(Number(targetsOrScale.targetKcal));
    }
    const sf = Number(targetsOrScale) || 1;
    return Math.round(2200 * sf);
  }

  function resolveDaySlots(n, dayIdx, targetsOrScale) {
    const { SLOTS } = getMealsDb();
    const slotById = Object.fromEntries(SLOTS.map(s => [s.id, s]));
    const dayPlan = (n.weekPlan || {})[dayIdx] || {};
    const myKcal = normalizeTargetKcal(targetsOrScale);
    const partnerKcal = Math.max(1000, Math.min(3500, Number(n.partnerKcal) || 1650));
    const sharedSlot = n.sharedMealSlot === 'lunch' ? 'lunch' : 'dinner';
    const myShares = getSlotShares(n.mealRhythm, sharedSlot);
    const partnerShares = n.coupleMode ? getSlotShares(n.partnerRhythm, sharedSlot) : {};

    // Put OMAD dessert/side right under the OMAD main meal (dinner -> snack at end; lunch -> snack right after lunch)
    const orderedIds = (n.mealRhythm === 'omad' && sharedSlot === 'dinner')
      ? ['breakfast', 'lunch', 'dinner', 'snack']
      : ['breakfast', 'lunch', 'snack', 'dinner'];

    const entries = [];
    orderedIds.forEach(slotId => {
      const slot = slotById[slotId];
      if (!slot) return;
      const myShare = myShares[slotId] || 0;
      const herShare = partnerShares[slotId] || 0;
      if (myShare <= 0 && herShare <= 0) return;

      const baseMeal = getMealById(dayPlan[slotId]);
      if (!baseMeal) return;

      const myMeal = myShare > 0 ? scaleMealToKcal(baseMeal, Math.round(myKcal * myShare)) : null;
      const partnerMeal = herShare > 0 ? scaleMealToKcal(baseMeal, Math.round(partnerKcal * herShare)) : null;
      const mode = (myMeal && partnerMeal) ? 'both' : (myMeal ? 'me' : 'partner');
      const isSharedMain = Boolean(n.coupleMode && mode === 'both' && slotId === sharedSlot);
      const isOmadMain = Boolean(n.mealRhythm === 'omad' && slotId === sharedSlot && myMeal);
      const isOmadSide = Boolean(n.mealRhythm === 'omad' && slotId === 'snack' && myMeal);

      let combinedIngredients = null;
      if (mode === 'both') {
        combinedIngredients = baseMeal.ingredients.map((ing, idx) => {
          const myQty = myMeal.ingredients[idx].scaledQty;
          const herQty = partnerMeal.ingredients[idx].scaledQty;
          const totalQty = Math.round((myQty + herQty) * 2) / 2;
          return { name: ing.name, unit: ing.unit, aisle: ing.aisle, myQty, herQty, totalQty };
        });
      }

      entries.push({
        slot,
        baseMeal,
        myMeal,
        partnerMeal,
        mode,
        isSharedMain,
        isOmadMain,
        isOmadSide,
        combinedIngredients
      });
    });

    return entries;
  }

  function computeDayConsumed(n, dayIdx, dateIso, targetsOrScale) {
    const log = getDayLog(n, dateIso);
    const slots = resolveDaySlots(n, dayIdx, targetsOrScale);
    let kcal = 0, p = 0, c = 0, f = 0;

    slots.forEach(entry => {
      if (entry.myMeal && log.planned[entry.slot.id]) {
        kcal += entry.myMeal.kcal;
        p += entry.myMeal.p;
        c += entry.myMeal.c;
        f += entry.myMeal.f;
      }
    });
    log.extras.forEach(ex => {
      kcal += Number(ex.kcal) || 0;
      p += Number(ex.p) || 0;
      c += Number(ex.c) || 0;
      f += Number(ex.f) || 0;
    });
    return { kcal: Math.round(kcal), p: Math.round(p), c: Math.round(c), f: Math.round(f) };
  }

  function syncDailyHabitsFromNutrition(ctx, targets) {
    const n = ensureNutritionState(ctx.appState);
    const todayDow = new Date().getDay();
    const todayIso = ctx.todayIsoKey();
    const consumed = computeDayConsumed(n, todayDow, todayIso, targets);
    const daily = ctx.getTodayDailyLog();
    if (consumed.p >= Math.round(targets.proteinG * 0.85)) daily.protein = true;
    if (consumed.kcal >= 900 && consumed.kcal <= targets.targetKcal + 120) daily.deficit = true;
  }

  /* ============================================================
     PARTAGE MENU & COURSES UNIQUEMENT (#mealshare= — 0 SPORT, 0 CLÉ IA)
     ============================================================ */
  function toBase64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64Url(b64) {
    const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function encodeMealShare(n) {
    // Strictly nutrition-only payload: NEVER includes profile, workouts, programId, history, or Gemini API key!
    const compactPriceBook = {};
    Object.entries(n.priceBook || {}).slice(0, 18).forEach(([k, b]) => {
      if (b && Array.isArray(b.entries) && b.entries.length) {
        compactPriceBook[k] = { displayName: b.displayName, entries: b.entries.slice(0, 2) };
      }
    });
    const payload = {
      v: 1,
      f: n.filters,
      w: n.weekPlan,
      b: n.weeklyBudget,
      h: n.householdSize,
      cm: Boolean(n.coupleMode),
      mr: n.mealRhythm,
      ck: n.customKcal,
      pr: n.partnerRhythm,
      pk: n.partnerKcal,
      ss: n.sharedMealSlot,
      sw: n.grocerySwaps || {},
      po: n.pantryOwned || {},
      ms: n.monthlyStockOwned || {},
      pb: compactPriceBook
    };
    return toBase64Url(JSON.stringify(payload));
  }

  function decodeMealShare(hashStr) {
    const raw = String(hashStr || '');
    const m = raw.match(/#?mealshare=([A-Za-z0-9\-_]+)/);
    if (!m || !m[1]) return null;
    try {
      const parsed = JSON.parse(fromBase64Url(m[1]));
      if (!parsed || parsed.v !== 1 || !parsed.w || typeof parsed.w !== 'object' || Object.keys(parsed.w).length < 7) {
        return null;
      }
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function buildMealShareUrl(n) {
    const token = encodeMealShare(n);
    const base = (typeof window !== 'undefined' && window.location)
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://leaders13.github.io/massepro-4j/';
    return `${base}#mealshare=${token}`;
  }

  function checkIncomingMealShare() {
    if (typeof window === 'undefined' || !window.location) return false;
    const decoded = decodeMealShare(window.location.hash);
    if (!decoded) return false;
    pendingMealImport = decoded;
    activeSubTab = 'plan';
    return true;
  }

  function clearMealShareHash() {
    try {
      if (typeof window !== 'undefined' && window.history && window.location && window.location.hash.includes('mealshare=')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } catch (e) {}
  }

  function applyMealSharePayload(n, payload) {
    if (!payload || !payload.w) return false;
    const VALID_RHYTHMS = ['omad', 'if16', '3meals', '4meals'];
    if (payload.f && typeof payload.f === 'object') {
      n.filters = {
        halal: Boolean(payload.f.halal),
        budget: Boolean(payload.f.budget),
        fast: Boolean(payload.f.fast),
        dairyFree: Boolean(payload.f.dairyFree),
        veg: Boolean(payload.f.veg)
      };
    }
    n.weekPlan = payload.w;
    n.planVersion = 3;
    if (typeof payload.b === 'number' && payload.b >= 20 && payload.b <= 500) n.weeklyBudget = payload.b;
    if (typeof payload.h === 'number' && payload.h >= 1 && payload.h <= 6) n.householdSize = payload.h;
    n.coupleMode = Boolean(payload.cm);
    if (VALID_RHYTHMS.includes(payload.mr)) n.mealRhythm = payload.mr;
    n.customKcal = (typeof payload.ck === 'number' && payload.ck >= 1000 && payload.ck <= 4500) ? Math.round(payload.ck) : null;
    if (VALID_RHYTHMS.includes(payload.pr)) n.partnerRhythm = payload.pr;
    if (typeof payload.pk === 'number' && payload.pk >= 1000 && payload.pk <= 3500) n.partnerKcal = Math.round(payload.pk);
    n.sharedMealSlot = payload.ss === 'lunch' ? 'lunch' : 'dinner';
    if (payload.sw && typeof payload.sw === 'object') n.grocerySwaps = payload.sw;
    if (payload.po && typeof payload.po === 'object') n.pantryOwned = payload.po;
    if (payload.ms && typeof payload.ms === 'object') n.monthlyStockOwned = payload.ms;
    if (payload.pb && typeof payload.pb === 'object') {
      // Merge incoming prices into existing priceBook without losing local entries
      n.priceBook = { ...payload.pb, ...(n.priceBook || {}) };
    }
    n.groceryChecked = {};
    return true;
  }

  /* ============================================================
     GROCERY ENGINE : EXACT COUPLE/RHYTHM + ZERO DUPLICATES + STOCK MOIS
     ============================================================ */
  function buildGroceryList(n, targetsOrScale) {
    const { AISLES, MONTHLY_BULK, DEFAULT_STORE_BY_AISLE, computePackPurchase } = getMealsDb();
    const todayDow = new Date().getDay();
    const persons = n.coupleMode ? 2 : Math.max(1, Math.min(6, Number(n.householdSize) || 2));
    const dayIndices = n.groceryScope === '3days'
      ? [0, 1, 2].map(offset => (todayDow + offset) % 7)
      : WEEK_ORDER.map(d => d.dayIndex);

    // Step 1: Collect exact ingredients for active rhythm & couple slots (no blind x2 on solo meals!)
    const rawMap = new Map();
    const addMealIngredients = (meal, mult) => {
      if (!meal || mult <= 0) return;
      meal.ingredients.forEach(ing => {
        const normUnit = ing.unit === 'pièces' ? 'pièce' : ing.unit;
        const origKey = `${ing.aisle}::${ing.name.toLowerCase()}::${normUnit}`;
        if (!rawMap.has(origKey)) {
          rawMap.set(origKey, { origKey, origName: ing.name, unit: normUnit, origAisle: ing.aisle, qty: 0 });
        }
        rawMap.get(origKey).qty += ing.scaledQty * mult;
      });
    };

    dayIndices.forEach(dIdx => {
      const slots = resolveDaySlots(n, dIdx, targetsOrScale);
      slots.forEach(entry => {
        if (n.coupleMode) {
          if (entry.myMeal) addMealIngredients(entry.myMeal, 1);
          if (entry.partnerMeal) addMealIngredients(entry.partnerMeal, 1);
        } else if (entry.myMeal) {
          addMealIngredients(entry.myMeal, persons);
        }
      });
    });

    // Step 2: Merge swapped items that share the SAME final (aisle, name, unit) -> ZERO duplicate rows!
    const mergedMap = new Map();
    for (const raw of rawMap.values()) {
      const swap = (n.grocerySwaps || {})[raw.origKey];
      const finalName = (swap && swap.name) ? swap.name : raw.origName;
      const finalAisle = (swap && swap.aisle) ? swap.aisle : raw.origAisle;
      const mergeId = `${finalAisle}::${normKey(finalName)}::${raw.unit}`;
      if (!mergedMap.has(mergeId)) {
        mergedMap.set(mergeId, {
          key: raw.origKey,
          origKeys: [raw.origKey],
          origName: raw.origName,
          name: finalName,
          unit: raw.unit,
          origAisle: raw.origAisle,
          aisle: finalAisle,
          qty: 0,
          swapped: Boolean(swap && swap.name && swap.name !== raw.origName),
          customPrice: (swap && typeof swap.customPrice === 'number') ? swap.customPrice : null,
          storeLabel: (swap && swap.storeLabel) ? String(swap.storeLabel) : ''
        });
      } else {
        const ex = mergedMap.get(mergeId);
        ex.origKeys.push(raw.origKey);
        if (swap && swap.name && swap.name !== raw.origName) ex.swapped = true;
      }
      mergedMap.get(mergeId).qty += raw.qty;
    }

    const groups = AISLES.map(a => ({
      ...a,
      displayLabel: (a.id === 'halal_butcher' && n.filters && !n.filters.halal && a.labelNonHalal) ? a.labelNonHalal : a.label,
      items: [],
      subtotal: 0
    }));
    const groupById = Object.fromEntries(groups.map(g => [g.id, g]));

    const monthlyItems = [];
    let freshTotal = 0;
    let monthlyTotalFull = 0;
    let monthlyAmortizedWeek = 0;
    let origGrandTotal = 0;
    let pantrySaved = 0;
    let pantryCount = 0;
    let ownedPantryCount = 0;

    for (const item of mergedMap.values()) {
      item.qty = Math.round(item.qty * 2) / 2;
      const origPack = computePackPurchase(item.origName, item.qty, item.unit);
      const activePack = computePackPurchase(item.name, item.qty, item.unit);
      item.origPrice = origPack.totalPrice;
      item.packs = activePack.packs;
      item.buyLabel = activePack.buyLabel;
      item.packPrice = activePack.packPrice;
      item.pantry = activePack.pantry;
      item.opTag = activePack.opTag || origPack.opTag;
      item.owned = item.origKeys.some(k => Boolean((n.pantryOwned || {})[k]));

      // Check Personal Price Book first, then live Open Prices France cache, then default store
      const pbInfo = getPriceBookInfo(n, item.name);
      const liveInfo = item.opTag && livePriceCache[item.opTag] && livePriceCache[item.opTag].items && livePriceCache[item.opTag].items[0]
        ? livePriceCache[item.opTag].items[0]
        : null;

      item.priceBook = pbInfo;
      item.priceSource = 'est';
      let rawPrice = activePack.totalPrice;
      let recommendedStore = DEFAULT_STORE_BY_AISLE[item.aisle] || 'Lidl';

      if (item.customPrice !== null && !Number.isNaN(item.customPrice)) {
        rawPrice = +item.customPrice.toFixed(2);
        item.priceSource = 'custom';
        if (item.storeLabel) recommendedStore = item.storeLabel;
      } else if (pbInfo) {
        // Use user's cheapest recorded real price!
        rawPrice = +(pbInfo.cheapest.price * item.packs).toFixed(2);
        item.priceSource = 'pricebook';
        recommendedStore = pbInfo.cheapest.store;
        item.storeLabel = pbInfo.cheapest.store;
      } else if (liveInfo) {
        recommendedStore = liveInfo.storeShort || liveInfo.store;
        item.liveBest = liveInfo;
      }
      item.recommendedStore = recommendedStore;

      // Monthly bulk item?
      const bulkDef = MONTHLY_BULK[item.name];
      item.isMonthlyBulk = Boolean(bulkDef);
      if (bulkDef) {
        const monthlyQty = item.qty * 4;
        const bulkPacks = Math.max(1, Math.round(monthlyQty / bulkDef.size));
        const bulkTotal = +(bulkPacks * bulkDef.price).toFixed(2);
        const monthlyOwned = Boolean((n.monthlyStockOwned || {})[item.key]);
        const weekShare = monthlyOwned ? 0 : +(bulkTotal / 4).toFixed(2);
        monthlyItems.push({
          key: item.key,
          name: item.name,
          aisle: item.aisle,
          bulkPacks,
          bulkLabel: bulkPacks === 1 ? bulkDef.label : `${bulkPacks} × ${bulkDef.label}`,
          monthlyNeed: formatQty(monthlyQty, item.unit),
          bulkTotal,
          weekShare,
          store: (pbInfo ? pbInfo.cheapest.store : bulkDef.store),
          tip: bulkDef.tip,
          owned: monthlyOwned
        });
        if (!monthlyOwned) {
          monthlyTotalFull += bulkTotal;
          monthlyAmortizedWeek += weekShare;
        }
      }

      if (item.pantry) pantryCount++;
      if (item.owned) ownedPantryCount++;

      item.rawPrice = rawPrice;
      if (item.owned) {
        pantrySaved += rawPrice;
        item.price = 0;
      } else {
        item.price = rawPrice;
        origGrandTotal += item.origPrice;
        // For weekly register estimate: if it's a monthly bulk item & user uses monthly stock, show amortized share in total; else fresh full price
        if (bulkDef) {
          const mOwned = Boolean((n.monthlyStockOwned || {})[item.key]);
          if (!mOwned) {
            // Counted in monthlyAmortizedWeek
          }
        } else {
          freshTotal += item.price;
        }
      }

      const grp = groupById[item.aisle] || groups[groups.length - 1];
      if (grp) {
        grp.items.push(item);
        grp.subtotal = +(grp.subtotal + item.price).toFixed(2);
      }
    }

    groups.forEach(g => g.items.sort((a, b) => Number(a.owned) - Number(b.owned) || b.price - a.price || a.name.localeCompare(b.name, 'fr')));
    const nonEmpty = groups.filter(g => g.items.length > 0);

    // Group by cheapest store for "🗺️ Par magasin" view
    const storeMap = new Map();
    nonEmpty.forEach(g => {
      g.items.forEach(it => {
        if (it.owned) return;
        const st = it.recommendedStore || 'Lidl';
        if (!storeMap.has(st)) storeMap.set(st, { store: st, items: [], subtotal: 0 });
        const bucket = storeMap.get(st);
        bucket.items.push(it);
        bucket.subtotal = +(bucket.subtotal + it.price).toFixed(2);
      });
    });
    const byStore = [...storeMap.values()].sort((a, b) => b.subtotal - a.subtotal);

    const effectiveWeeklyCost = +(freshTotal + monthlyAmortizedWeek).toFixed(2);
    const fullRegisterIfAllBoughtToday = +(nonEmpty.reduce((s, g) => s + g.subtotal, 0)).toFixed(2);

    nonEmpty.freshTotal = +freshTotal.toFixed(2);
    nonEmpty.monthlyTotalFull = +monthlyTotalFull.toFixed(2);
    nonEmpty.monthlyAmortizedWeek = +monthlyAmortizedWeek.toFixed(2);
    nonEmpty.totalCost = effectiveWeeklyCost;
    nonEmpty.fullRegisterToday = fullRegisterIfAllBoughtToday;
    nonEmpty.origTotalCost = +origGrandTotal.toFixed(2);
    nonEmpty.savings = +Math.max(0, origGrandTotal - fullRegisterIfAllBoughtToday).toFixed(2);
    nonEmpty.pantrySaved = +pantrySaved.toFixed(2);
    nonEmpty.pantryCount = pantryCount;
    nonEmpty.ownedPantryCount = ownedPantryCount;
    nonEmpty.monthlyItems = monthlyItems.sort((a, b) => Number(a.owned) - Number(b.owned) || b.bulkTotal - a.bulkTotal);
    nonEmpty.byStore = byStore;
    nonEmpty.persons = persons;
    nonEmpty.coupleMode = Boolean(n.coupleMode);
    return nonEmpty;
  }

  function optimizeGroceryBudget(n, targetsOrScale) {
    const { INGREDIENT_SWAPS, computePackPurchase } = getMealsDb();
    const groups = buildGroceryList(n, targetsOrScale);
    let swappedCount = 0;
    let savedTotal = 0;

    groups.forEach(g => {
      g.items.forEach(it => {
        if (it.owned) return;
        const swaps = INGREDIENT_SWAPS[it.origName];
        if (!swaps || !swaps.length) return;
        let best = null;
        let bestPrice = it.rawPrice;
        swaps.forEach(sw => {
          if (n.filters.veg && sw.aisle === 'halal_butcher') return;
          if (n.filters.dairyFree && /fromage|yaourt nature|skyr|cottage/i.test(sw.name)) return;
          const pack = computePackPurchase(sw.name, it.qty, it.unit);
          if (pack.totalPrice < bestPrice - 0.25) {
            bestPrice = pack.totalPrice;
            best = sw;
          }
        });
        if (best) {
          savedTotal += (it.rawPrice - bestPrice);
          it.origKeys.forEach(k => {
            n.grocerySwaps[k] = { name: best.name, aisle: best.aisle || it.origAisle, customPrice: null, storeLabel: '' };
          });
          swappedCount++;
        }
      });
    });

    return { swappedCount, savedTotal: +savedTotal.toFixed(2) };
  }

  /* ============================================================
     LIVE OPEN PRICES FRANCE (STRICTEMENT FILTRÉ FRANCE)
     ============================================================ */
  function normalizeFrenchChain(storeName) {
    const s = String(storeName || '');
    if (/lidl/i.test(s)) return 'Lidl';
    if (/carrefour/i.test(s)) return 'Carrefour';
    if (/leclerc/i.test(s)) return 'E.Leclerc';
    if (/intermarch/i.test(s)) return 'Intermarché';
    if (/auchan/i.test(s)) return 'Auchan';
    if (/aldi/i.test(s)) return 'Aldi';
    if (/super u|hyper u|système u|u express/i.test(s)) return 'Super U';
    if (/monoprix|franprix|casino|cora|match/i.test(s)) return s.replace(/^Centre commercial\s+/i, '').slice(0, 16);
    return s.replace(/^Centre commercial\s+/i, '').slice(0, 18);
  }

  async function fetchLiveFrenchPrices(opTag) {
    if (!opTag) return { items: [], error: '' };
    const cached = livePriceCache[opTag];
    if (cached && (Date.now() - cached.fetchedAt) < 15 * 60 * 1000) return cached;

    livePriceLoading[opTag] = true;
    try {
      const url = `https://prices.openfoodfacts.org/api/v1/prices?currency=EUR&order_by=-date&size=45&product__categories_tags__contains=${encodeURIComponent(opTag)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('API Open Prices indisponible.');
      const data = await res.json();
      const rawItems = Array.isArray(data.items) ? data.items : [];
      const MAJOR_FR = /carrefour|leclerc|lidl|intermarch|auchan|aldi|super u|hyper u|monoprix|franprix|casino|cora|match|picard|biocoop|utile/i;

      const cleaned = [];
      const seen = new Set();
      for (const row of rawItems) {
        const price = Number(row.price);
        if (!price || price <= 0 || price > 45) continue;
        const loc = row.location || {};
        const country = String(loc.osm_address_country || '').toLowerCase();
        const countryCode = String(loc.osm_address_country_code || '').toUpperCase();
        const isFrance = country.includes('france') || countryCode === 'FR';
        if (!isFrance) continue;

        const prod = row.product || {};
        const prodName = (prod.product_name || row.product_name || '').trim();
        const storeRaw = (loc.osm_name || '').trim();
        if (!prodName || !storeRaw) continue;

        const storeShort = normalizeFrenchChain(storeRaw);
        const dedupKey = `${storeShort.toLowerCase()}::${price.toFixed(2)}::${prodName.slice(0, 16).toLowerCase()}`;
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);

        cleaned.push({
          price: +price.toFixed(2),
          discounted: Boolean(row.price_is_discounted),
          date: (row.date || '').slice(0, 10),
          store: storeRaw,
          storeShort,
          city: (loc.osm_address_city || '').trim(),
          prod: prodName,
          qty: (prod.quantity || '').trim(),
          isMajor: MAJOR_FR.test(storeRaw)
        });
      }

      cleaned.sort((a, b) =>
        Number(b.discounted) - Number(a.discounted) ||
        Number(b.isMajor) - Number(a.isMajor) ||
        a.price - b.price
      );

      const entry = { items: cleaned.slice(0, 5), fetchedAt: Date.now(), error: '' };
      livePriceCache[opTag] = entry;
      return entry;
    } catch (err) {
      const entry = { items: [], fetchedAt: Date.now(), error: 'Impossible de charger les tickets France (vérifie ta connexion).' };
      livePriceCache[opTag] = entry;
      return entry;
    } finally {
      livePriceLoading[opTag] = false;
    }
  }

  function stopBarcodeCamera() {
    barcodeLoopActive = false;
    if (barcodeStream) {
      try { barcodeStream.getTracks().forEach(t => t.stop()); } catch (e) {}
      barcodeStream = null;
    }
  }

  /* ============================================================
     IMAGE COMPRESSION + GEMINI VISION (MEAL & RECEIPT/BONIAL OCR)
     ============================================================ */
  function compressImageFile(file, maxSide = 768, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Impossible de lire cette image.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Format d’image non reconnu.'));
        img.onload = () => {
          const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * ratio));
          const h = Math.max(1, Math.round(img.height * ratio));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const c2d = canvas.getContext('2d');
          c2d.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          const base64 = dataUrl.split(',')[1];
          const sizeKb = Math.max(1, Math.round((base64.length * 3) / 4 / 1024));
          resolve({ dataUrl, base64, sizeKb, width: w, height: h });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function callGeminiVisionJson(base64Jpeg, prompt, preferredModel, apiKey, maxOutputTokens = 700) {
    const models = [...new Set([
      preferredModel || 'gemini-3.5-flash-lite',
      'gemini-3.5-flash-lite',
      'gemini-3.8-flash',
      'gemini-2.5-flash'
    ])];

    let lastErr = null;
    for (const model of models) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [
                { text: prompt },
                { inline_data: { mime_type: 'image/jpeg', data: base64Jpeg } }
              ]
            }],
            generationConfig: {
              temperature: 0.15,
              maxOutputTokens,
              responseMimeType: 'application/json'
            }
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = data?.error?.message || `Erreur HTTP ${res.status}`;
          if ((res.status === 400 || res.status === 401 || res.status === 403) && /API key|permission|invalid/i.test(msg)) {
            throw new Error('Clé Google AI Studio invalide ou refusée. Vérifie ta clé dans 📸 Scanner.');
          }
          if (res.status === 429) {
            lastErr = new Error('Quota Gemini atteint pour le moment. Réessaie dans 1 minute.');
            continue;
          }
          lastErr = new Error(msg);
          continue;
        }
        const rawText = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
        const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
        return { modelUsed: model, parsed: JSON.parse(cleaned) };
      } catch (err) {
        if (/Clé Google AI Studio invalide/i.test(err.message)) throw err;
        lastErr = err;
      }
    }
    throw lastErr || new Error('Impossible de joindre Google AI Studio.');
  }

  async function analyzePriceImageWithGemini(base64Jpeg, preferredModel, apiKey) {
    const prompt = [
      'Tu es un expert en lecture de tickets de caisse, étiquettes de supermarché et captures de catalogues promos (Bonial, Carrefour, Lidl, Intermarché, E.Leclerc, Auchan, Boucherie Halal).',
      'Extrait TOUS les produits alimentaires avec leur prix clairement lisible sur cette image (jusqu’à 15 articles).',
      'Réponds UNIQUEMENT en JSON valide :',
      '{',
      '  "store": "Nom de l’enseigne si visible (ex: Carrefour, Intermarché, Lidl, E.Leclerc, Auchan, Boucherie Halal, ou Supermarché)",',
      '  "date": "YYYY-MM-DD si visible sinon vide",',
      '  "items": [',
      '    {',
      '      "name": "Nom court français du produit (ex: Œufs frais plein air)",',
      '      "packLabel": "Format/poids (ex: boîte de 18, 500 g, 1 L)",',
      '      "price": 4.69,',
      '      "promo": true,',
      '      "promoNote": "Ex: -30% sur le 2e ou -15% Mardi PASS (ou vide)",',
      '      "validUntil": "Ex: 10/01 (ou vide)"',
      '    }',
      '  ]',
      '}',
      'Ignore les totaux, TVA, sous-totaux et articles non alimentaires.'
    ].join('\n');

    const { modelUsed, parsed } = await callGeminiVisionJson(base64Jpeg, prompt, preferredModel, apiKey, 1200);
    const store = normalizeFrenchChain(parsed.store || 'Supermarché');
    const date = (parsed.date && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)) ? parsed.date : new Date().toISOString().slice(0, 10);
    const items = (Array.isArray(parsed.items) ? parsed.items : [])
      .filter(it => Number(it.price) > 0)
      .slice(0, 15)
      .map(it => {
        const nm = String(it.name || 'Article').trim();
        return {
          checked: true,
          name: nm,
          matchedIngredient: matchIngredientName(nm),
          packLabel: String(it.packLabel || '').trim(),
          price: +Number(it.price).toFixed(2),
          promo: Boolean(it.promo),
          promoNote: String(it.promoNote || '').trim(),
          validUntil: String(it.validUntil || '').trim()
        };
      });
    return { modelUsed, store, date, items };
  }

  async function analyzeMealPhotoWithGemini(base64Jpeg, preferredModel, apiKey, goalLabel) {
    const prompt = [
      'Tu es un coach nutritionniste sportif français ultra précis.',
      `Objectif de l'utilisateur : ${goalLabel}.`,
      'Analyse cette photo de repas ou d’aliment et estime de façon réaliste les portions visibles et les macronutriments totaux.',
      'Réponds UNIQUEMENT en JSON valide :',
      '{',
      '  "dishName": "Nom court en français du plat",',
      '  "portionNote": "Ex: Assiette moyenne (~380 g)",',
      '  "kcal": 540, "protein": 38, "carbs": 48, "fat": 18,',
      '  "items": [{"name": "Ingrédient", "grams": 150, "kcal": 240}],',
      '  "coachTip": "1 conseil court et bienveillant en français adapté à son objectif"',
      '}'
    ].join('\n');

    const { modelUsed, parsed } = await callGeminiVisionJson(base64Jpeg, prompt, preferredModel, apiKey, 650);
    return {
      modelUsed,
      dishName: String(parsed.dishName || 'Repas scanné'),
      portionNote: String(parsed.portionNote || 'Portion estimée'),
      kcal: Math.max(0, Math.round(Number(parsed.kcal) || 0)),
      protein: Math.max(0, Math.round(Number(parsed.protein) || 0)),
      carbs: Math.max(0, Math.round(Number(parsed.carbs) || 0)),
      fat: Math.max(0, Math.round(Number(parsed.fat) || 0)),
      items: Array.isArray(parsed.items) ? parsed.items.slice(0, 8) : [],
      coachTip: String(parsed.coachTip || '')
    };
  }

  /* ============================================================
     OPEN FOOD FACTS (100 % GRATUIT, SANS CLÉ)
     ============================================================ */
  function mapOffProduct(p) {
    if (!p) return null;
    const n = p.nutriments || {};
    const kcal100 = Math.round(
      Number(n['energy-kcal_100g']) ||
      (Number(n['energy-kj_100g']) ? Number(n['energy-kj_100g']) / 4.184 : 0) ||
      0
    );
    const p100 = +(Number(n.proteins_100g) || 0).toFixed(1);
    const c100 = +(Number(n.carbohydrates_100g) || 0).toFixed(1);
    const f100 = +(Number(n.fat_100g) || 0).toFixed(1);
    const name = (p.product_name_fr || p.product_name || p.generic_name_fr || '').trim();
    if (!name && kcal100 === 0) return null;
    return {
      code: p.code || '',
      name: name || 'Produit Open Food Facts',
      brand: (p.brands || '').split(',')[0].trim(),
      kcal100, p100, c100, f100, grams: 100,
      image: p.image_front_small_url || p.image_thumb_url || ''
    };
  }

  async function searchOpenFoodFacts(query) {
    const q = (query || '').trim();
    if (!q) return [];
    const isBarcode = /^\d{8,14}$/.test(q);
    if (isBarcode) {
      const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(q)}.json?fields=code,product_name,product_name_fr,generic_name_fr,brands,nutriments,image_front_small_url,image_thumb_url`);
      if (!res.ok) throw new Error('Code-barres introuvable.');
      const data = await res.json();
      if (data.status !== 1 || !data.product) return [];
      const mapped = mapOffProduct(data.product);
      return mapped ? [mapped] : [];
    }
    const url = `https://fr.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=8&fields=code,product_name,product_name_fr,generic_name_fr,brands,nutriments,image_front_small_url,image_thumb_url`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Recherche Open Food Facts indisponible.');
    const data = await res.json();
    const list = Array.isArray(data.products) ? data.products : [];
    return list.map(mapOffProduct).filter(Boolean).slice(0, 6);
  }

  /* ============================================================
     RENDERERS (MENU 7J · COURSES + STOCK MOIS + BASE PRIX · SCANNER)
     ============================================================ */
  function renderMacroBar(label, val, target, colorVar, unit = 'g') {
    const pct = target > 0 ? Math.min(100, Math.round((val / target) * 100)) : 0;
    const over = val > target * 1.08;
    return `
      <div class="macro-bar-row">
        <div class="row-between" style="font-size:11px;">
          <span style="font-weight:800;">${label}</span>
          <span class="tabular ${over ? 'text-warning' : 'muted'}" style="font-weight:700;">
            <strong style="color:var(--fg);">${val}</strong> / ${target} ${unit}
          </span>
        </div>
        <div class="macro-mini-track">
          <div class="macro-mini-fill" style="width:${pct}%; background:${over ? 'var(--warning)' : colorVar};"></div>
        </div>
      </div>
    `;
  }

  function renderPlanSubTab(ctx, n, targets) {
    const todayDow = new Date().getDay();
    const dateIso = isoDateForDayIndex(selectedDayIndex);
    const isToday = selectedDayIndex === todayDow;
    const dayMeta = WEEK_ORDER.find(d => d.dayIndex === selectedDayIndex) || WEEK_ORDER[0];
    const dayLog = getDayLog(n, dateIso);
    const daySlots = resolveDaySlots(n, selectedDayIndex, targets);

    let myPlannedKcal = 0, myPlannedP = 0, myPlannedCost = 0;
    let herPlannedKcal = 0, herPlannedCost = 0;
    daySlots.forEach(entry => {
      if (entry.myMeal) {
        myPlannedKcal += entry.myMeal.kcal;
        myPlannedP += entry.myMeal.p;
        myPlannedCost += entry.myMeal.estCost;
      }
      if (entry.partnerMeal) {
        herPlannedKcal += entry.partnerMeal.kcal;
        herPlannedCost += entry.partnerMeal.estCost;
      }
    });

    const adviceCls = targets.coachAdvice.level === 'warn'
      ? 'cal-advice-warn'
      : targets.coachAdvice.level === 'info'
        ? 'cal-advice-info'
        : 'cal-advice-ok';

    return `
      <!-- 1. OBJECTIF CALORIES LIBRE + RYTHME (OMAD / 16-8 / 3 / 4) + MODE COUPLE -->
      <section class="card card-compact stack-sm">
        <div class="row-between" style="gap:6px;">
          <div>
            <div class="eyebrow">Objectif calories / jour</div>
            <div class="text-xs muted tabular" style="font-size:11px;">Reco coach : <strong>${targets.coachKcal} kcal</strong> · Maintien : ${targets.tdee}</div>
          </div>
          ${targets.isCustomKcal ? `
            <button id="btn-reset-kcal" type="button" class="btn-ghost" style="padding:5px 9px; font-size:11px; white-space:nowrap;">
              ↺ Reco (${targets.coachKcal})
            </button>
          ` : `<span class="badge badge-success" style="font-size:10px;">Auto coach</span>`}
        </div>

        <div class="cal-control-row">
          <button id="btn-kcal-minus" type="button" class="stepper-btn" style="width:36px; height:36px; font-size:16px;" aria-label="Diminuer de 50 kcal">−50</button>
          <div class="cal-input-wrap">
            <input id="input-custom-kcal" type="number" min="1000" max="4500" step="50" class="form-input tabular cal-num-input" value="${targets.targetKcal}" aria-label="Objectif calories par jour" />
            <span class="text-xs muted" style="font-weight:800;">kcal / j</span>
          </div>
          <button id="btn-kcal-plus" type="button" class="stepper-btn" style="width:36px; height:36px; font-size:16px;" aria-label="Augmenter de 50 kcal">+50</button>
        </div>

        <div class="cal-advice-box ${adviceCls}">
          ${escapeHtml(targets.coachAdvice.text)}
        </div>

        <!-- RYTHME ALIMENTAIRE -->
        <div class="stack-sm" style="gap:5px; padding-top:4px; border-top:1px solid var(--border);">
          <div class="eyebrow" style="font-size:10px;">Ton rythme de repas</div>
          <div class="rhythm-grid">
            ${RHYTHMS.map(r => `
              <button type="button" class="chip rhythm-btn ${n.mealRhythm === r.id ? 'active' : ''}" data-rhythm="${r.id}" style="padding:7px 6px; font-size:11px; text-align:center;">
                ${r.icon} ${r.label}
              </button>
            `).join('')}
          </div>
          ${n.mealRhythm === 'omad' ? `
            <div class="text-xs muted" style="font-size:11px;">
              ⚡ <strong>Mode OMAD actif</strong> : ton apport (${targets.targetKcal} kcal) est concentré sur <strong>1 grand plat principal + 1 complément protéiné</strong> pris au même repas.
            </div>
          ` : ''}
        </div>

        <!-- MODE COUPLE + PARTAGE MENU & COURSES SANS SPORT -->
        <div class="grid-2" style="gap:6px; padding-top:6px; border-top:1px solid var(--border);">
          <button id="btn-toggle-couple" type="button" class="btn ${n.coupleMode ? 'btn-primary' : 'btn-ghost'}" style="padding:9px 8px; font-size:11.5px;">
            👫 Mode Couple ${n.coupleMode ? 'ON ✓' : 'OFF'}
          </button>
          <button id="btn-share-meal-link" type="button" class="btn-ghost" style="padding:9px 8px; font-size:11.5px; border-color:rgba(56,189,248,0.45); color:#7dd3fc;">
            📲 Partager repas
          </button>
        </div>

        ${n.coupleMode ? `
          <div class="couple-panel stack-sm">
            <div class="row-between" style="gap:6px;">
              <div>
                <div class="eyebrow" style="font-size:10px; color:#c4b5fd;">Cuisine ensemble · 1 seule casserole</div>
                <div class="text-xs muted" style="font-size:11px;">Quand cuisinez-vous le plat commun ?</div>
              </div>
              <span class="badge couple-pill" style="font-size:10px;">Toi + Elle</span>
            </div>

            <div class="grid-2" style="gap:6px;">
              <button type="button" class="shared-slot-btn ${n.sharedMealSlot === 'lunch' ? 'active' : ''}" data-sslot="lunch">
                ☀️ Repas commun : Midi
              </button>
              <button type="button" class="shared-slot-btn ${n.sharedMealSlot === 'dinner' ? 'active' : ''}" data-sslot="dinner">
                🌙 Repas commun : Soir
              </button>
            </div>

            <div class="row-between" style="gap:8px; padding-top:4px; border-top:1px dashed rgba(167,139,250,0.3);">
              <div class="min-w-0">
                <div class="text-xs" style="font-weight:800;">👩 Ses calories / jour</div>
                <div class="text-xs muted" style="font-size:10.5px;">Ajuste ses portions & les courses</div>
              </div>
              <div class="stepper" style="padding:3px;">
                <button id="btn-pkcal-minus" type="button" class="stepper-btn" style="width:28px; height:28px; font-size:14px;">−</button>
                <span class="stepper-val tabular" style="font-size:12px; min-width:62px;">${n.partnerKcal} kcal</span>
                <button id="btn-pkcal-plus" type="button" class="stepper-btn" style="width:28px; height:28px; font-size:14px;">+</button>
              </div>
            </div>

            <div class="stack-sm" style="gap:4px;">
              <div class="text-xs muted" style="font-size:10.5px; font-weight:700;">Son rythme à elle :</div>
              <div style="display:flex; flex-wrap:wrap; gap:5px;">
                ${RHYTHMS.map(r => `
                  <button type="button" class="chip partner-rhythm-btn ${n.partnerRhythm === r.id ? 'active' : ''}" data-prhythm="${r.id}" style="padding:4px 8px; font-size:10.5px;">
                    ${r.icon} ${r.short}
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="text-xs muted" style="font-size:10.5px; line-height:1.35;">
              💡 Elle peut basculer <strong>Midi ↔ Soir</strong> en 1 clic selon l’heure où elle cuisine. Ses repas en solo sont comptés pour <strong>1 pers.</strong> dans les courses (0 gaspillage), et votre lien <strong>📲 Partager repas</strong> n’envoie <strong>que les menus & courses</strong> (chacun garde son propre sport).
            </div>
          </div>
        ` : ''}

        ${lastPlanToast ? `<div class="coach-banner badge-success" style="font-size:11.5px;">${escapeHtml(lastPlanToast)}</div>` : ''}
      </section>

      <!-- 2. FILTRES MENU MALIN -->
      <div class="card card-compact stack-sm">
        <div class="row-between">
          <span class="eyebrow">Menu malin · 0 gaspillage</span>
          <button id="btn-regen-week" type="button" class="btn-ghost" style="padding:5px 10px; font-size:11px; color:#ff8080; border-color:rgba(229,57,53,0.4);">
            🔀 Nouvelle semaine
          </button>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:6px;">
          <button type="button" class="chip diet-filter-btn ${n.filters.halal ? 'active' : ''}" data-filter="halal">🕌 Halal</button>
          <button type="button" class="chip diet-filter-btn ${n.filters.budget ? 'active' : ''}" data-filter="budget">💸 Petit budget</button>
          <button type="button" class="chip diet-filter-btn ${n.filters.fast ? 'active' : ''}" data-filter="fast">⚡ ≤ 15 min</button>
          <button type="button" class="chip diet-filter-btn ${n.filters.dairyFree ? 'active' : ''}" data-filter="dairyFree">🥛 Sans lactose</button>
          <button type="button" class="chip diet-filter-btn ${n.filters.veg ? 'active' : ''}" data-filter="veg">🌱 Végé</button>
        </div>
      </div>

      <!-- 3. SÉLECTEUR DE JOUR -->
      <div class="day-strip">
        ${WEEK_ORDER.map(d => {
          const dIso = isoDateForDayIndex(d.dayIndex);
          const dLog = n.eatenByDate[dIso];
          const mySlotsCount = resolveDaySlots(n, d.dayIndex, targets).filter(e => Boolean(e.myMeal)).length;
          const eatenCount = dLog ? Object.values(dLog.planned || {}).filter(Boolean).length : 0;
          const active = d.dayIndex === selectedDayIndex;
          const todayCls = d.dayIndex === todayDow ? 'is-today' : '';
          return `
            <button type="button" class="day-pill nutrition-day-btn ${active ? 'active' : ''} ${todayCls}" data-day="${d.dayIndex}">
              <span>${d.short}</span>
              <span class="day-dot" style="background:${mySlotsCount > 0 && eatenCount >= mySlotsCount ? 'var(--success)' : eatenCount > 0 ? 'var(--warning)' : (d.dayIndex === todayDow ? 'var(--primary)' : 'var(--border-strong)')};"></span>
            </button>
          `;
        }).join('')}
      </div>

      <div class="row-between" style="padding:0 2px;">
        <div class="min-w-0">
          <div class="h3">${dayMeta.full} ${isToday ? '<span class="badge" style="margin-left:6px; font-size:10px; padding:2px 7px;">Aujourd’hui</span>' : ''}</div>
          <div class="text-xs muted tabular">
            Toi : ~${myPlannedKcal} kcal · ${myPlannedP} g prot
            ${n.coupleMode ? ` · Elle : ~${herPlannedKcal} kcal` : ` · ~${formatEuro(myPlannedCost)}/j`}
          </div>
        </div>
        <button id="btn-go-grocery" type="button" class="btn-ghost" style="padding:6px 10px; font-size:11px; white-space:nowrap;">🛒 Courses →</button>
      </div>

      <!-- 4. CARTES REPAS DU JOUR (ADAPTÉES OMAD & MODE COUPLE) -->
      <div class="stack-sm">
        ${daySlots.map(entry => {
          const { slot, baseMeal, myMeal, partnerMeal, mode, isSharedMain, isOmadMain, isOmadSide, combinedIngredients } = entry;
          const displayMeal = myMeal || partnerMeal;
          if (!displayMeal) return '';
          const eaten = Boolean(myMeal && dayLog.planned[slot.id]);
          const expKey = `${selectedDayIndex}:${slot.id}`;
          const isOpen = expandedMeals.has(expKey);

          let slotBadgeText = `${slot.icon} ${slot.label}`;
          if (isOmadMain) slotBadgeText = `⚡ Repas OMAD (${slot.id === 'lunch' ? 'Midi' : 'Soir'})`;
          else if (isOmadSide) slotBadgeText = `🍮 Complément OMAD (même repas)`;

          const cardClass = eaten
            ? 'is-eaten'
            : mode === 'both'
              ? 'is-couple-shared'
              : mode === 'partner'
                ? 'is-partner-only'
                : '';

          return `
            <article class="card card-compact meal-card ${cardClass}">
              <div class="meal-card-top">
                ${baseMeal.img ? `
                  <button type="button" class="meal-thumb-btn meal-recipe-btn" data-exp="${expKey}" aria-label="Voir la photo et la recette de ${escapeHtml(baseMeal.name)}">
                    <img src="${escapeHtml(baseMeal.img)}" alt="${escapeHtml(baseMeal.name)}" class="meal-thumb-img" loading="lazy" decoding="async" />
                  </button>
                ` : ''}
                <div class="min-w-0" style="flex:1;">
                  <div class="row-between" style="gap:6px; align-items:center; margin-bottom:4px;">
                    <span class="badge" style="font-size:10px; padding:2px 7px;">${slotBadgeText}</span>
                    ${myMeal ? `
                      <button type="button" class="meal-check-btn ${eaten ? 'done' : ''}" data-slot="${slot.id}" title="${eaten ? 'Retirer du journal' : 'Marquer ta part comme mangée'}">
                        ${eaten ? '✓ Mangé' : '+ Mangé'}
                      </button>
                    ` : `
                      <span class="couple-tag-her">👩 Pour elle</span>
                    `}
                  </div>

                  ${n.coupleMode && mode === 'both' ? `
                    <div class="couple-shared-ribbon">
                      👫 ${isSharedMain ? 'Cuisiné ensemble (1 casserole)' : 'Commun Toi + Elle'}
                    </div>
                  ` : ''}

                  <div class="text-sm" style="font-weight:800; line-height:1.28;">${escapeHtml(baseMeal.name)}</div>

                  ${mode === 'both' ? `
                    <div class="meal-macros-line tabular">
                      <span style="color:var(--fg); font-weight:800;">Toi : ${myMeal.kcal} kcal</span>
                      <span style="color:#4ade80; font-weight:700;">P ${myMeal.p}g</span>
                      <span>·</span>
                      <span style="color:#c4b5fd; font-weight:800;">Elle : ${partnerMeal.kcal} kcal</span>
                    </div>
                  ` : `
                    <div class="meal-macros-line tabular">
                      <span style="color:var(--fg); font-weight:800;">${displayMeal.kcal} kcal</span>
                      <span>•</span>
                      <span style="color:#4ade80; font-weight:700;">P ${displayMeal.p}g</span>
                      <span>G ${displayMeal.c}g</span>
                      <span>L ${displayMeal.f}g</span>
                    </div>
                  `}

                  <div class="text-xs muted tabular" style="font-size:11px; margin-top:2px;">
                    ⏱ ${baseMeal.prepMin} min · ~${formatEuro(mode === 'both' ? (myMeal.estCost + partnerMeal.estCost) : displayMeal.estCost)}${mode === 'both' ? ' (les 2)' : ' (1 pers.)'}
                  </div>
                </div>
              </div>

              <div class="row-between" style="margin-top:10px; padding-top:8px; border-top:1px solid var(--border); gap:6px;">
                <button type="button" class="btn-ghost meal-recipe-btn" data-exp="${expKey}" style="padding:6px 10px; font-size:11px; flex:1;">
                  ${isOpen ? '▲ Masquer la recette' : (mode === 'both' ? '🍲 Quantités cuisine (Toi + Elle)' : '📖 Photo & recette')}
                </button>
                <button type="button" class="btn-ghost meal-swap-btn" data-slot="${slot.id}" style="padding:6px 10px; font-size:11px;">
                  🎲 Changer
                </button>
              </div>

              ${isOpen ? `
                <div class="subpanel stack-sm" style="margin-top:10px; padding:10px;">
                  ${baseMeal.img ? `<img src="${escapeHtml(baseMeal.img)}" alt="${escapeHtml(baseMeal.name)}" class="meal-hero-photo" loading="lazy" decoding="async" />` : ''}
                  ${mode === 'both' && combinedIngredients ? `
                    <div class="row-between">
                      <div class="eyebrow" style="font-size:10px; color:#c4b5fd;">🍲 Total à cuisiner ensemble (1 casserole)</div>
                      <span class="text-xs muted tabular" style="font-size:10.5px;">Toi + Elle</span>
                    </div>
                    <ul class="meal-ing-list">
                      ${combinedIngredients.map(ing => `
                        <li style="flex-direction:column; align-items:stretch; gap:2px;">
                          <div class="row-between">
                            <span style="font-weight:700;">${escapeHtml(ing.name)}</span>
                            <strong class="tabular" style="color:var(--fg);">${escapeHtml(formatQty(ing.totalQty, ing.unit))}</strong>
                          </div>
                          <div class="plating-split tabular">
                            <span>🍽️ Service →</span>
                            <strong>Toi : ${escapeHtml(formatQty(ing.myQty, ing.unit))}</strong>
                            <span>·</span>
                            <span style="color:#c4b5fd; font-weight:700;">Elle : ${escapeHtml(formatQty(ing.herQty, ing.unit))}</span>
                          </div>
                        </li>
                      `).join('')}
                    </ul>
                  ` : `
                    <div class="eyebrow" style="font-size:10px;">
                      ${mode === 'partner' ? 'Ingrédients (pour elle · 1 pers.)' : `Ingrédients (dosés pour toi · ${displayMeal.kcal} kcal)`}
                    </div>
                    <ul class="meal-ing-list">
                      ${displayMeal.ingredients.map(ing => `
                        <li>
                          <span>${escapeHtml(ing.name)}</span>
                          <strong class="tabular">${escapeHtml(formatQty(ing.scaledQty, ing.unit))}</strong>
                        </li>
                      `).join('')}
                    </ul>
                  `}
                  <div class="eyebrow" style="font-size:10px; margin-top:4px;">Préparation rapide</div>
                  <ol class="meal-steps-list">
                    ${baseMeal.steps.map(st => `<li>${escapeHtml(st)}</li>`).join('')}
                  </ol>
                </div>
              ` : ''}
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderGroceryRow(it, n, swaps, computePackPurchase, FRENCH_STORES) {
    const checked = Boolean(n.groceryChecked[it.key]);
    const isSwapOpen = activeGroceryPanel && activeGroceryPanel.key === it.key && activeGroceryPanel.mode === 'swap';
    const isPromoOpen = activeGroceryPanel && activeGroceryPanel.key === it.key && activeGroceryPanel.mode === 'promo';
    const liveState = it.opTag ? livePriceCache[it.opTag] : null;
    const isLiveLoading = it.opTag ? Boolean(livePriceLoading[it.opTag]) : false;
    const needText = formatQty(it.qty, it.unit);
    const showNeedHint = it.buyLabel !== needText;

    return `
      <div class="grocery-item-wrap">
        <div class="grocery-row-shell ${checked ? 'checked' : ''} ${it.owned ? 'pantry-owned' : ''}">
          <button type="button" class="grocery-check-zone" data-gkey="${escapeHtml(it.key)}">
            <span class="grocery-box">${checked ? '✓' : ''}</span>
            <div class="min-w-0" style="flex:1; text-align:left;">
              <div class="truncate" style="font-weight:700; font-size:13px;">
                ${escapeHtml(it.name)}
                ${it.owned ? `<span class="pantry-tag">🏠 chez moi</span>` : ''}
                ${it.swapped ? `<span class="swap-tag">remplacé</span>` : ''}
                ${it.priceSource === 'pricebook' || it.storeLabel ? `<span class="store-source-tag">${escapeHtml(it.storeLabel || it.recommendedStore)}</span>` : ''}
              </div>
              <div class="text-xs muted tabular" style="font-size:11px;">
                ${it.owned
                  ? `<span>Déjà en stock · <strong style="color:#7dd3fc;">0,00 €</strong></span>`
                  : `<span><strong>${escapeHtml(it.buyLabel)}</strong>${showNeedHint ? ` <span style="opacity:0.75;">(recette : ${escapeHtml(needText)})</span>` : ''} · <strong style="color:${it.priceSource !== 'est' ? '#4ade80' : 'var(--fg)'};">${it.priceSource !== 'est' ? '✓ ' : '~'}${formatEuro(it.price)}</strong></span>`
                }
              </div>
            </div>
          </button>
          <div class="grocery-item-actions">
            ${it.pantry ? `<button type="button" class="grocery-mini-btn pantry-mini-btn ${it.owned ? 'active' : ''}" data-gkey="${escapeHtml(it.key)}" title="${it.owned ? 'Remettre à acheter' : 'Déjà dans mon placard (0 €)'}">🏠</button>` : ''}
            <button type="button" class="grocery-mini-btn ${isSwapOpen ? 'active' : ''}" data-action="swap" data-gkey="${escapeHtml(it.key)}" title="Remplacer l'article">🔄</button>
            <button type="button" class="grocery-mini-btn ${isPromoOpen ? 'active' : ''}" data-action="promo" data-gkey="${escapeHtml(it.key)}" data-optag="${escapeHtml(it.opTag || '')}" title="Prix réels France & ma Base Prix">🏷️</button>
          </div>
        </div>

        ${isSwapOpen ? `
          <div class="grocery-drawer stack-sm">
            <div class="row-between">
              <span class="eyebrow" style="font-size:10px;">Remplacer « ${escapeHtml(it.origName)} »</span>
              <button type="button" class="text-xs muted close-gdrawer-btn" style="font-weight:700;">✕</button>
            </div>
            ${swaps.length ? `
              <div class="stack-sm" style="gap:5px;">
                ${swaps.map(sw => {
                  const swPack = computePackPurchase(sw.name, it.qty, it.unit);
                  const delta = +(it.origPrice - swPack.totalPrice).toFixed(2);
                  return `
                    <button type="button" class="swap-option-btn" data-gkey="${escapeHtml(it.key)}" data-swname="${escapeHtml(sw.name)}" data-swaisle="${escapeHtml(sw.aisle || it.origAisle)}">
                      <div class="min-w-0" style="text-align:left;">
                        <div class="text-xs truncate" style="font-weight:800; color:var(--fg);">${escapeHtml(sw.name)}</div>
                        <div class="text-xs muted" style="font-size:10.5px;">${escapeHtml(swPack.buyLabel)} · ${escapeHtml(sw.badge)}</div>
                      </div>
                      <div class="tabular" style="text-align:right; flex-shrink:0;">
                        <div class="text-xs" style="font-weight:800; color:var(--fg);">~${formatEuro(swPack.totalPrice)}</div>
                        ${delta > 0.15 ? `<div style="font-size:10px; font-weight:800; color:#4ade80;">−${formatEuro(delta)}</div>` : ''}
                      </div>
                    </button>
                  `;
                }).join('')}
              </div>
            ` : ''}
            <div class="stack-sm" style="gap:6px; padding-top:6px; border-top:1px solid var(--border);">
              <div class="text-xs muted" style="font-weight:700; font-size:11px;">Ou remplacer librement :</div>
              <div style="display:flex; gap:6px;">
                <input type="text" class="form-input custom-swap-name" style="padding:7px 9px; font-size:12px; flex:1;" value="${escapeHtml(it.name)}" placeholder="Nom du produit…" />
                <input type="number" step="0.05" min="0" max="500" class="form-input tabular custom-swap-price" style="width:76px; padding:7px 8px; font-size:12px;" value="${it.rawPrice.toFixed(2)}" placeholder="€" />
              </div>
              <div style="display:flex; gap:6px;">
                <button type="button" class="btn btn-primary apply-custom-swap-btn" data-gkey="${escapeHtml(it.key)}" data-aisle="${escapeHtml(it.aisle)}" style="flex:1; padding:8px; font-size:11.5px;">✓ Appliquer</button>
                ${(it.swapped || it.customPrice !== null) ? `<button type="button" class="btn-ghost restore-item-btn" data-gkey="${escapeHtml(it.key)}" style="padding:8px 10px; font-size:11.5px;">↩ Origine</button>` : ''}
              </div>
            </div>
          </div>
        ` : ''}

        ${isPromoOpen ? `
          <div class="grocery-drawer stack-sm">
            <div class="row-between">
              <span class="eyebrow" style="font-size:10px;">🏷️ Prix réels · ${escapeHtml(it.name)}</span>
              <button type="button" class="text-xs muted close-gdrawer-btn" style="font-weight:700;">✕</button>
            </div>

            <!-- 1. USER'S OWN RECORDED PRICES FOR THIS ITEM -->
            ${it.priceBook ? `
              <div class="subpanel stack-sm" style="padding:8px; border-color:rgba(34,197,94,0.4);">
                <div class="row-between">
                  <span class="text-xs" style="font-weight:800; color:#4ade80;">🗂️ Ma Base Prix (meilleur : ${escapeHtml(it.priceBook.cheapest.store)})</span>
                  <strong class="text-xs tabular" style="color:#4ade80;">${formatEuro(it.priceBook.cheapest.price)}</strong>
                </div>
                ${it.priceBook.entries.slice(0, 3).map(e => `
                  <div class="row-between text-xs muted" style="font-size:11px;">
                    <span class="truncate">${e.promo ? '🔥 ' : ''}${escapeHtml(e.store)}${e.packLabel ? ` · ${escapeHtml(e.packLabel)}` : ''} (${escapeHtml(e.date)})</span>
                    <strong class="tabular" style="color:var(--fg);">${formatEuro(e.price)}</strong>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            <!-- 2. QUICK SAVE REAL PRICE TO PRICE BOOK -->
            <div class="stack-sm" style="gap:5px;">
              <div class="text-xs muted" style="font-weight:700; font-size:11px;">Noter ton vrai prix vu en magasin (enregistré dans ta base) :</div>
              <div style="display:flex; gap:5px;">
                <select class="form-select quick-pb-store" style="flex:1; padding:6px 8px; font-size:11.5px;">
                  ${FRENCH_STORES.map(st => `<option value="${escapeHtml(st.id)}" ${st.id === it.recommendedStore ? 'selected' : ''}>${st.icon} ${escapeHtml(st.id)}</option>`).join('')}
                </select>
                <input type="number" step="0.01" min="0.1" max="200" class="form-input tabular quick-pb-price" style="width:78px; padding:6px 8px; font-size:12px;" value="${it.packPrice.toFixed(2)}" placeholder="€" />
                <button type="button" class="btn btn-success quick-pb-save-btn" data-gkey="${escapeHtml(it.key)}" data-name="${escapeHtml(it.name)}" data-pack="${escapeHtml(it.buyLabel)}" style="padding:6px 10px; font-size:11.5px; white-space:nowrap;">💾 OK</button>
              </div>
            </div>

            <!-- 3. LIVE OPEN PRICES FRANCE TICKETS (100% FRANCE FILTERED) -->
            <div class="eyebrow" style="font-size:10px; padding-top:6px; border-top:1px solid var(--border);">🧾 Tickets réels relevés en France (Open Prices)</div>
            ${isLiveLoading ? `
              <div class="text-xs muted" style="padding:4px 0;">⏳ Chargement des derniers tickets France (Lidl, Carrefour, Leclerc, Intermarché)…</div>
            ` : liveState && liveState.items && liveState.items.length ? `
              <div class="stack-sm" style="gap:5px;">
                ${liveState.items.slice(0, 4).map(tk => `
                  <div class="live-ticket-row ${tk.discounted ? 'is-promo' : ''}">
                    <div class="min-w-0" style="flex:1;">
                      <div class="text-xs truncate" style="font-weight:800; color:var(--fg);">
                        ${tk.discounted ? `<span class="live-promo-pill">PROMO</span>` : ''}${escapeHtml(tk.prod)}${tk.qty ? ` · ${escapeHtml(tk.qty)}` : ''}
                      </div>
                      <div class="text-xs muted truncate" style="font-size:10.5px;">
                        ${escapeHtml(tk.storeShort)}${tk.city ? ` (${escapeHtml(tk.city)})` : ''} · ${escapeHtml(tk.date)}
                      </div>
                    </div>
                    <button type="button" class="btn-ghost apply-live-price-btn tabular"
                      data-gkey="${escapeHtml(it.key)}"
                      data-name="${escapeHtml(it.name)}"
                      data-pack="${escapeHtml(tk.qty || it.buyLabel)}"
                      data-price="${tk.price.toFixed(2)}"
                      data-store="${escapeHtml(tk.storeShort)}"
                      data-promo="${tk.discounted ? '1' : '0'}"
                      style="padding:5px 8px; font-size:11px; white-space:nowrap; border-color:rgba(34,197,94,0.5); color:#4ade80;">
                      ${formatEuro(tk.price)} ✓
                    </button>
                  </div>
                `).join('')}
              </div>
            ` : `
              <div class="text-xs muted" style="font-size:11px;">
                ${liveState && liveState.error ? escapeHtml(liveState.error) : 'Aucun ticket récent France pour cette catégorie — note ton prix juste au-dessus ou scanne ton ticket !'}
              </div>
            `}
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderGrocerySubTab(ctx, n, targets) {
    const { INGREDIENT_SWAPS, INGREDIENT_PRICES, FRENCH_STORES, computePackPurchase } = getMealsDb();
    const groups = buildGroceryList(n, targets);
    const totalItems = groups.reduce((s, g) => s + g.items.length, 0);
    const checkedItems = groups.reduce((s, g) => s + g.items.filter(it => n.groceryChecked[it.key]).length, 0);
    const persons = groups.persons;
    const personsLabel = n.coupleMode ? '👫 Couple (Toi + Elle)' : `${persons} pers.`;
    const weeklyTotal = groups.totalCost; // fresh + monthly/4
    const monthlyProjection = Math.round(weeklyTotal * 4);
    const budgetTarget = n.groceryScope === '3days' ? Math.round((n.weeklyBudget * 3) / 7) : n.weeklyBudget;
    const diffBudget = +(budgetTarget - weeklyTotal).toFixed(2);
    const budgetPct = budgetTarget > 0 ? Math.min(100, Math.round((weeklyTotal / budgetTarget) * 100)) : 0;
    const overBudget = weeklyTotal > budgetTarget;
    const swapCount = Object.keys(n.grocerySwaps || {}).length;
    const allPantryOwned = groups.pantryCount > 0 && groups.ownedPantryCount >= groups.pantryCount;
    const pbList = getAllPriceBookItems(n);
    const hasGeminiKey = getLocalGeminiKey().length > 10;
    const allIngredientNames = Object.keys(INGREDIENT_PRICES).sort((a, b) => a.localeCompare(b, 'fr'));

    return `
      <!-- 1. REALISTIC BUDGET & HOUSEHOLD CARD (SEMAINE + MOIS) -->
      <section class="card card-compact stack-sm">
        <div class="row-between">
          <div>
            <div class="eyebrow">Budget réel · ${personsLabel} (${totalItems} articles)</div>
            <div class="h3 tabular" style="margin-top:2px;">
              ~${formatEuro(weeklyTotal)}<span class="muted" style="font-size:12px; font-weight:700;">/sem · ~${monthlyProjection} €/mois</span>
            </div>
          </div>
          <span class="badge ${overBudget ? 'badge-warning' : 'badge-success'} tabular">
            ${overBudget ? `+${formatEuro(Math.abs(diffBudget))}` : `Sous budget ✓`}
          </span>
        </div>

        <div class="macro-mini-track" style="height:9px;">
          <div class="macro-mini-fill" style="width:${budgetPct}%; background:${overBudget ? 'var(--warning)' : 'var(--success)'};"></div>
        </div>

        <div class="grid-2 text-xs tabular" style="gap:6px;">
          <div class="subpanel" style="padding:7px 9px;">
            <div class="muted" style="font-size:10.5px;">🥬 Frais cette semaine</div>
            <strong style="font-size:13px;">~${formatEuro(groups.freshTotal)}</strong>
          </div>
          <div class="subpanel" style="padding:7px 9px;">
            <div class="muted" style="font-size:10.5px;">📦 Part Stock Mois (÷4)</div>
            <strong style="font-size:13px;">~${formatEuro(groups.monthlyAmortizedWeek)}</strong>
            <span class="muted" style="font-size:10px;"> (${formatEuro(groups.monthlyTotalFull)}/mois)</span>
          </div>
        </div>

        <div class="grid-2" style="gap:8px;">
          ${n.coupleMode ? `
            <div class="subpanel stack-sm" style="padding:8px; gap:4px; border-color:rgba(167,139,250,0.4);">
              <span class="text-xs" style="font-weight:800; font-size:11px; color:#c4b5fd;">👫 Mode Couple exact</span>
              <div class="text-xs muted tabular" style="font-size:10.5px; line-height:1.25;">
                Toi ${targets.targetKcal} · Elle ${n.partnerKcal} kcal<br/>
                Commun : <strong>${n.sharedMealSlot === 'lunch' ? '☀️ Midi' : '🌙 Soir'}</strong>
              </div>
            </div>
          ` : `
            <div class="subpanel stack-sm" style="padding:8px; gap:5px;">
              <span class="text-xs muted" style="font-weight:700; font-size:11px;">👥 Personnes</span>
              <div class="stepper" style="padding:3px;">
                <button id="btn-pers-minus" type="button" class="stepper-btn" style="width:28px; height:28px; font-size:15px;">−</button>
                <span class="stepper-val tabular" style="font-size:13px; min-width:44px;">${persons} pers.</span>
                <button id="btn-pers-plus" type="button" class="stepper-btn" style="width:28px; height:28px; font-size:15px;">+</button>
              </div>
            </div>
          `}
          <div class="subpanel stack-sm" style="padding:8px; gap:5px;">
            <span class="text-xs muted" style="font-weight:700; font-size:11px;">💰 Budget / sem.</span>
            <div class="stepper" style="padding:3px;">
              <button id="btn-budget-minus" type="button" class="stepper-btn" style="width:28px; height:28px; font-size:15px;">−</button>
              <span class="stepper-val tabular" style="font-size:13px; min-width:44px;">${n.weeklyBudget} €</span>
              <button id="btn-budget-plus" type="button" class="stepper-btn" style="width:28px; height:28px; font-size:15px;">+</button>
            </div>
          </div>
        </div>

        <div style="display:flex; gap:6px;">
          <button id="btn-optimize-budget" type="button" class="btn ${overBudget ? 'btn-primary' : 'btn-ghost'}" style="flex:1; padding:9px 10px; font-size:12px;">
            ⚡ Optimiser éco + Halal
          </button>
          <button id="btn-toggle-pantry-all" type="button" class="btn-ghost" style="padding:9px 10px; font-size:11.5px; ${allPantryOwned ? 'border-color:rgba(56,189,248,0.6); color:#7dd3fc;' : ''}" title="Exclure les produits déjà dans tes placards">
            🏠 ${allPantryOwned ? 'Placards 0 € ✓' : 'Placards'}
          </button>
          ${swapCount > 0 ? `<button id="btn-reset-swaps" type="button" class="btn-ghost" style="padding:9px 9px; font-size:11px;">↩</button>` : ''}
        </div>

        ${lastBudgetToast ? `<div class="coach-banner badge-success" style="font-size:11.5px;">${escapeHtml(lastBudgetToast)}</div>` : ''}
      </section>

      <!-- 2. RECEIPT / BONIAL SCREENSHOT SCANNER + PERSONAL PRICE BOOK -->
      <section class="card card-compact stack-sm">
        <div class="grid-2" style="gap:6px;">
          <button id="btn-toggle-price-scanner" type="button" class="btn ${priceScannerOpen ? 'btn-primary' : 'btn-ghost'}" style="padding:9px 8px; font-size:11.5px;">
            📸 Scanner ticket / Bonial
          </button>
          <button id="btn-toggle-price-book" type="button" class="btn ${priceBookOpen ? 'btn-primary' : 'btn-ghost'}" style="padding:9px 8px; font-size:11.5px;">
            🗂️ Ma Base Prix (${pbList.length})
          </button>
        </div>

        ${priceScannerOpen ? `
          <div class="subpanel stack-sm">
            <div class="eyebrow" style="font-size:10px;">Photo étiquette, ticket de caisse ou capture Bonial / Carrefour</div>
            <p class="text-xs muted" style="margin:0; font-size:11.5px;">
              Prends en photo une étiquette en rayon, tout ton ticket de caisse ou importe une capture d’écran Bonial/Carrefour : l’IA extrait tous les prix et remplit ta Base Prix automatiquement.
            </p>
            ${!hasGeminiKey ? `
              <div class="text-xs text-warning" style="font-weight:700;">
                🔑 Pour l’analyse auto par photo, ajoute ta clé Google AI Studio dans l’onglet <strong>📸 Scanner</strong> (ou note tes prix à la main dans Ma Base Prix).
              </div>
            ` : ''}
            <input id="input-receipt-cam" type="file" accept="image/*" capture="environment" class="hidden" />
            <input id="input-receipt-gal" type="file" accept="image/*" class="hidden" />
            <div class="grid-2" style="gap:6px;">
              <button id="btn-receipt-cam" type="button" class="btn btn-primary" style="padding:10px; font-size:12px;" ${receiptBusy ? 'disabled' : ''}>
                ${receiptBusy ? '⏳ Lecture IA…' : '📷 Photo ticket / prix'}
              </button>
              <button id="btn-receipt-gal" type="button" class="btn-ghost" style="padding:10px; font-size:12px;" ${receiptBusy ? 'disabled' : ''}>
                🖼️ Capture Bonial / Drive
              </button>
            </div>
            ${receiptError ? `<div class="text-xs text-warning" style="font-weight:700;">⚠️ ${escapeHtml(receiptError)}</div>` : ''}

            ${receiptResult ? `
              <div class="stack-sm" style="padding-top:8px; border-top:1px solid var(--border);">
                <div class="row-between">
                  <span class="badge badge-success" style="font-size:10px;">✨ ${receiptResult.items.length} prix lus (${receiptResult.sizeKb} Ko)</span>
                  <button id="btn-discard-receipt" type="button" class="text-xs muted" style="font-weight:700;">✕</button>
                </div>
                <div style="display:flex; gap:6px; align-items:center;">
                  <span class="text-xs muted">Enseigne :</span>
                  <select id="receipt-store-select" class="form-select" style="flex:1; padding:6px 8px; font-size:12px;">
                    ${FRENCH_STORES.map(st => `<option value="${escapeHtml(st.id)}" ${st.id === receiptResult.store ? 'selected' : ''}>${st.icon} ${escapeHtml(st.id)}</option>`).join('')}
                    ${!FRENCH_STORES.some(st => st.id === receiptResult.store) ? `<option value="${escapeHtml(receiptResult.store)}" selected>${escapeHtml(receiptResult.store)}</option>` : ''}
                  </select>
                </div>
                ${receiptResult.items.length === 0 ? `
                  <div class="text-xs muted">Aucun prix alimentaire lisible détecté. Essaie une photo plus nette ou plus proche.</div>
                ` : `
                  <div class="stack-sm" style="gap:5px;">
                    ${receiptResult.items.map((ri, idx) => `
                      <div class="live-ticket-row ${ri.promo ? 'is-promo' : ''}" style="flex-direction:column; align-items:stretch; gap:5px;">
                        <div class="row-between" style="gap:6px;">
                          <label style="display:flex; align-items:center; gap:6px; flex:1; min-width:0; font-size:12px; font-weight:800;">
                            <input type="checkbox" class="receipt-item-chk" data-ridx="${idx}" ${ri.checked ? 'checked' : ''} />
                            <span class="truncate">${ri.promo ? '🔥 ' : ''}${escapeHtml(ri.name)}${ri.packLabel ? ` (${escapeHtml(ri.packLabel)})` : ''}</span>
                          </label>
                          <input type="number" step="0.01" class="form-input tabular receipt-item-price" data-ridx="${idx}" style="width:72px; padding:4px 6px; font-size:12px;" value="${ri.price.toFixed(2)}" />
                        </div>
                        <div style="display:flex; gap:6px; align-items:center;">
                          <span class="text-xs muted" style="font-size:10.5px;">Lier à :</span>
                          <select class="form-select receipt-item-match" data-ridx="${idx}" style="flex:1; padding:4px 6px; font-size:11px;">
                            <option value="">(Garder « ${escapeHtml(ri.name)} »)</option>
                            ${allIngredientNames.map(nm => `<option value="${escapeHtml(nm)}" ${nm === ri.matchedIngredient ? 'selected' : ''}>${escapeHtml(nm)}</option>`).join('')}
                          </select>
                        </div>
                        ${ri.promoNote || ri.validUntil ? `<div class="text-xs text-warning" style="font-size:10.5px;">${escapeHtml(ri.promoNote)}${ri.validUntil ? ` · fin ${escapeHtml(ri.validUntil)}` : ''}</div>` : ''}
                      </div>
                    `).join('')}
                  </div>
                  <button id="btn-save-receipt-items" type="button" class="btn btn-success" style="padding:10px; font-size:12px;">
                    ✓ Enregistrer dans Ma Base Prix
                  </button>
                `}
              </div>
            ` : ''}
          </div>
        ` : ''}

        ${priceBookOpen ? `
          <div class="subpanel stack-sm">
            <div class="row-between">
              <span class="eyebrow" style="font-size:10px;">🗂️ Ma Base Prix Perso (prioritaire sur ton budget)</span>
              <span class="text-xs muted">${pbList.length} produit(s)</span>
            </div>
            <!-- Manual quick add to Price Book -->
            <div class="stack-sm" style="gap:5px; padding-bottom:8px; border-bottom:1px solid var(--border);">
              <select id="pb-add-ing" class="form-select" style="padding:7px 8px; font-size:12px;">
                ${allIngredientNames.map(nm => `<option value="${escapeHtml(nm)}">${escapeHtml(nm)}</option>`).join('')}
              </select>
              <div style="display:flex; gap:5px;">
                <select id="pb-add-store" class="form-select" style="flex:1; padding:7px 8px; font-size:12px;">
                  ${FRENCH_STORES.map(st => `<option value="${escapeHtml(st.id)}">${st.icon} ${escapeHtml(st.id)}</option>`).join('')}
                </select>
                <input id="pb-add-price" type="number" step="0.01" min="0.1" max="200" class="form-input tabular" style="width:78px; padding:7px 8px; font-size:12px;" placeholder="Prix €" />
                <button id="btn-pb-manual-save" type="button" class="btn btn-primary" style="padding:7px 11px; font-size:12px;">+ OK</button>
              </div>
            </div>

            ${pbList.length === 0 ? `
              <div class="text-xs muted" style="text-align:center; padding:8px;">
                Ta base est encore vide. Scanne une capture Bonial / un ticket ou ajoute un prix ci-dessus : FORGE retiendra toujours ton meilleur magasin !
              </div>
            ` : `
              <div class="stack-sm" style="gap:5px; max-height:240px; overflow-y:auto;">
                ${pbList.map(item => `
                  <div class="live-ticket-row">
                    <div class="min-w-0" style="flex:1;">
                      <div class="text-xs truncate" style="font-weight:800;">
                        ${escapeHtml(item.name)}
                        ${item.cheapest.promo ? `<span class="live-promo-pill">PROMO</span>` : ''}
                      </div>
                      <div class="text-xs muted truncate" style="font-size:10.5px;">
                        Meilleur : <strong>${escapeHtml(item.cheapest.store)}</strong> · ${escapeHtml(item.cheapest.date)}
                        ${item.diff < 0 ? ` · <span style="color:#4ade80;">📉 ${formatEuro(Math.abs(item.diff))}</span>` : item.diff > 0 ? ` · <span style="color:var(--warning);">📈 +${formatEuro(item.diff)}</span>` : ''}
                      </div>
                    </div>
                    <strong class="text-xs tabular" style="color:#4ade80;">${formatEuro(item.cheapest.price)}</strong>
                    <button type="button" class="btn-ghost pb-del-btn" data-pbkey="${escapeHtml(item.key)}" style="padding:4px 7px; font-size:11px; color:#f87171;">🗑️</button>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        ` : ''}
      </section>

      <!-- 3. VIEW MODE SWITCHER : PAR RAYON · STOCK DU MOIS · PAR MAGASIN -->
      <div class="subtab-bar" role="tablist">
        <button type="button" class="subtab-btn grocery-view-btn ${groceryView === 'aisle' ? 'active' : ''}" data-gview="aisle">🥬 Par rayon</button>
        <button type="button" class="subtab-btn grocery-view-btn ${groceryView === 'monthly' ? 'active' : ''}" data-gview="monthly">📦 Stock Mois</button>
        <button type="button" class="subtab-btn grocery-view-btn ${groceryView === 'store' ? 'active' : ''}" data-gview="store">🗺️ Par magasin</button>
      </div>

      <!-- VIEW A : PAR RAYON (DEFAULT) -->
      ${groceryView === 'aisle' ? `
        <div class="card card-compact stack-sm">
          <div class="row-between">
            <div class="text-xs muted tabular" style="font-weight:700;">${checkedItems} / ${totalItems} articles dans ton panier</div>
            <div style="display:flex; gap:6px;">
              <button type="button" class="chip grocery-scope-btn ${n.groceryScope === 'week' ? 'active' : ''}" data-scope="week" style="padding:4px 8px; font-size:11px;">7j</button>
              <button type="button" class="chip grocery-scope-btn ${n.groceryScope === '3days' ? 'active' : ''}" data-scope="3days" style="padding:4px 8px; font-size:11px;">3j</button>
            </div>
          </div>
          <div style="display:flex; gap:6px;">
            <button id="btn-share-grocery" type="button" class="btn btn-primary" style="flex:1; padding:9px 8px; font-size:11.5px;">📋 Liste texte</button>
            <button id="btn-share-meal-link-groc" type="button" class="btn-ghost" style="flex:1; padding:9px 8px; font-size:11.5px; border-color:rgba(56,189,248,0.45); color:#7dd3fc;">📲 Lien Repas</button>
            <button id="btn-uncheck-grocery" type="button" class="btn-ghost" style="padding:9px 10px; font-size:11.5px;" title="Tout décocher">↺</button>
          </div>
        </div>

        ${groups.map(group => `
          <section class="card card-compact stack-sm ${group.id === 'halal_butcher' ? 'aisle-halal-card' : ''}">
            <div class="row-between">
              <div class="text-sm" style="font-weight:800;">${escapeHtml(group.displayLabel)}</div>
              <span class="text-xs muted tabular" style="font-weight:700;">
                ${formatEuro(group.subtotal)} · ${group.items.filter(it => n.groceryChecked[it.key]).length}/${group.items.length}
              </span>
            </div>
            <div class="stack-sm" style="gap:6px;">
              ${group.items.map(it => renderGroceryRow(it, n, INGREDIENT_SWAPS[it.origName] || [], computePackPurchase, FRENCH_STORES)).join('')}
            </div>
          </section>
        `).join('')}
      ` : ''}

      <!-- VIEW B : STOCK DU MOIS (ACHATS EN GROS -25% À -40% AU KILO) -->
      ${groceryView === 'monthly' ? `
        <section class="card card-compact stack-sm">
          <div class="row-between">
            <div>
              <div class="eyebrow">Achats en gros · 1× par mois</div>
              <div class="h3 tabular">~${formatEuro(groups.monthlyTotalFull)} <span class="muted text-xs" style="font-weight:700;">(soit ~${formatEuro(groups.monthlyAmortizedWeek)}/sem)</span></div>
            </div>
            <span class="badge badge-success">Éco en gros</span>
          </div>
          <p class="text-xs muted" style="margin:0;">
            Achète ces produits 1 fois par mois en grand format (sac de riz 5 kg, colis poulet Halal à congeler, lots de thon/avoine) pour économiser jusqu’à 35 %. Appuie sur <strong>🏠</strong> dès que tu l’as en stock pour le mois.
          </p>
        </section>

        <section class="card card-compact stack-sm">
          ${groups.monthlyItems.length === 0 ? `
            <div class="text-xs muted" style="text-align:center; padding:12px;">Aucun produit de stock mensuel dans ce menu.</div>
          ` : `
            <div class="stack-sm" style="gap:7px;">
              ${groups.monthlyItems.map(mi => `
                <div class="grocery-row-shell ${mi.owned ? 'pantry-owned' : ''}">
                  <button type="button" class="grocery-check-zone monthly-stock-btn" data-mkey="${escapeHtml(mi.key)}">
                    <span class="grocery-box" style="${mi.owned ? 'background:#38bdf8; border-color:#38bdf8;' : ''}">${mi.owned ? '🏠' : ''}</span>
                    <div class="min-w-0" style="flex:1; text-align:left;">
                      <div class="truncate" style="font-weight:800; font-size:13px;">
                        ${escapeHtml(mi.name)}
                        <span class="store-source-tag">${escapeHtml(mi.store)}</span>
                      </div>
                      <div class="text-xs muted tabular" style="font-size:11px;">
                        <strong>${escapeHtml(mi.bulkLabel)}</strong> · <strong style="color:${mi.owned ? '#7dd3fc' : 'var(--fg)'};">${mi.owned ? 'En stock (0 €)' : `~${formatEuro(mi.bulkTotal)}`}</strong>
                        ${!mi.owned ? ` <span style="opacity:0.75;">(÷4 = ${formatEuro(mi.weekShare)}/sem)</span>` : ''}
                      </div>
                      <div class="text-xs muted" style="font-size:10.5px; opacity:0.85;">💡 ${escapeHtml(mi.tip)}</div>
                    </div>
                  </button>
                </div>
              `).join('')}
            </div>
          `}
        </section>
      ` : ''}

      <!-- VIEW C : PAR MAGASIN LE MOINS CHER -->
      ${groceryView === 'store' ? `
        <section class="card card-compact stack-sm">
          <div class="row-between">
            <div>
              <div class="eyebrow">Tournée courses optimisée</div>
              <div class="h3">🗺️ Où acheter le moins cher</div>
            </div>
            <button id="btn-compare-openprices" type="button" class="btn-ghost" style="padding:6px 9px; font-size:11px; border-color:rgba(34,197,94,0.45); color:#4ade80;" ${compareAllBusy ? 'disabled' : ''}>
              ${compareAllBusy ? '⏳ Comparaison…' : '📡 Tickets France'}
            </button>
          </div>
          <p class="text-xs muted" style="margin:0;">
            Tes prix scannés dans <strong>Ma Base Prix</strong> sont prioritaires. Appuie sur <strong>📡 Tickets France</strong> pour comparer aussi avec les derniers tickets Lidl, Carrefour, Leclerc et Intermarché.
          </p>
        </section>

        ${groups.byStore.map(bucket => {
          const stMeta = FRENCH_STORES.find(s => s.id.toLowerCase() === bucket.store.toLowerCase());
          const icon = stMeta ? stMeta.icon : '🏪';
          return `
            <section class="card card-compact stack-sm ${bucket.store === 'Boucherie Halal' ? 'aisle-halal-card' : ''}">
              <div class="row-between">
                <div class="text-sm" style="font-weight:800;">${icon} ${escapeHtml(bucket.store)}</div>
                <span class="badge tabular" style="font-size:11px;">${bucket.items.length} art. · ~${formatEuro(bucket.subtotal)}</span>
              </div>
              <div class="stack-sm" style="gap:6px;">
                ${bucket.items.map(it => renderGroceryRow(it, n, INGREDIENT_SWAPS[it.origName] || [], computePackPurchase, FRENCH_STORES)).join('')}
              </div>
            </section>
          `;
        }).join('')}
      ` : ''}
    `;
  }

  function renderScannerSubTab(ctx, n, targets) {
    const apiKey = getLocalGeminiKey();
    const hasKey = apiKey.length > 10;
    const hasBarcodeApi = typeof window !== 'undefined' && 'BarcodeDetector' in window;
    const todayIso = ctx.todayIsoKey();
    const todayDow = new Date().getDay();
    const todayLog = getDayLog(n, todayIso);
    const plannedTodayItems = resolveDaySlots(n, todayDow, targets)
      .filter(entry => entry.myMeal && todayLog.planned[entry.slot.id])
      .map(entry => ({
        slotId: entry.slot.id,
        label: entry.slot.label,
        icon: entry.slot.icon,
        ...entry.myMeal
      }));

    return `
      <!-- 1. PHOTO SCANNER (GEMINI VISION AI) -->
      <section class="card stack-sm">
        <div class="row-between">
          <div>
            <div class="eyebrow">Intelligence Artificielle</div>
            <div class="h3">📸 Photo de ton assiette</div>
          </div>
          <button id="btn-toggle-gemini-key" type="button" class="badge ${hasKey ? 'badge-success' : 'badge-warning'}" style="cursor:pointer;">
            ${hasKey ? '🔑 Clé IA prête' : '⚙ Configurer clé IA'}
          </button>
        </div>

        <p class="text-xs muted" style="margin:0;">
          Prends ton assiette en photo : Gemini Vision estime les calories et macros automatiquement (photo compressée ~90 Ko). Cette même clé sert aussi pour scanner tes tickets de caisse & captures Bonial dans <strong>🛒 Courses</strong>.
        </p>

        ${(keyPanelOpen || !hasKey) ? `
          <div class="subpanel stack-sm">
            <div class="row-between">
              <span class="text-xs" style="font-weight:800;">Ta clé Google AI Studio (privée)</span>
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" class="text-xs text-primary" style="font-weight:700; text-decoration:none;">Obtenir une clé ↗</a>
            </div>
            <div style="display:flex; gap:6px;">
              <input id="input-gemini-key" type="${showKeyPlain ? 'text' : 'password'}" class="form-input" style="padding:8px 10px; font-size:12px;" placeholder="Colle ta clé AIza…" value="${escapeHtml(apiKey)}" autocomplete="off" />
              <button id="btn-toggle-key-eye" type="button" class="btn-ghost" style="padding:8px 10px;" title="Afficher/masquer">${showKeyPlain ? '🙈' : '👁️'}</button>
            </div>
            <div class="grid-2" style="gap:6px;">
              <button type="button" class="chip gemini-model-btn ${n.geminiModel === 'gemini-3.5-flash-lite' ? 'active' : ''}" data-model="gemini-3.5-flash-lite" style="padding:7px; text-align:center; font-size:11px;">⚡ Flash-Lite (Éco)</button>
              <button type="button" class="chip gemini-model-btn ${n.geminiModel === 'gemini-3.8-flash' ? 'active' : ''}" data-model="gemini-3.8-flash" style="padding:7px; text-align:center; font-size:11px;">🎯 Flash (Précis)</button>
            </div>
            <div class="row-between" style="gap:6px;">
              <button id="btn-save-gemini-key" type="button" class="btn btn-primary" style="padding:9px 12px; font-size:12px; flex:1;">💾 Enregistrer sur ce téléphone</button>
              ${hasKey ? `<button id="btn-clear-gemini-key" type="button" class="btn-ghost" style="padding:9px 10px; font-size:12px; color:#f87171;">🗑️</button>` : ''}
            </div>
            <div class="text-xs muted" style="font-size:11px;">
              🔒 Stockée uniquement dans ton téléphone (jamais envoyée sur GitHub ni incluse dans les sauvegardes JSON).
            </div>
          </div>
        ` : ''}

        <input id="input-meal-photo" type="file" accept="image/*" capture="environment" class="hidden" />
        <input id="input-meal-gallery" type="file" accept="image/*" class="hidden" />

        <div class="grid-2" style="gap:8px;">
          <button id="btn-take-meal-photo" type="button" class="btn btn-primary" style="padding:12px; font-size:13px;" ${photoBusy ? 'disabled' : ''}>
            ${photoBusy ? '⏳ Analyse IA…' : '📷 Prendre une photo'}
          </button>
          <button id="btn-pick-meal-gallery" type="button" class="btn-ghost" style="padding:12px; font-size:12px;" ${photoBusy ? 'disabled' : ''}>
            🖼️ Galerie photo
          </button>
        </div>

        ${photoError ? `<div class="coach-banner text-warning" style="font-size:12px;">⚠️ ${escapeHtml(photoError)}</div>` : ''}

        ${photoAnalysis ? `
          <div class="subpanel stack-sm" style="border-color:rgba(34,197,94,0.45);">
            <div class="row-between">
              <span class="badge badge-success" style="font-size:10px;">✨ Analyse Gemini · ${photoAnalysis.sizeKb} Ko</span>
              <button id="btn-discard-photo" type="button" class="text-xs muted" style="font-weight:700;">✕ Fermer</button>
            </div>
            ${photoAnalysis.previewUrl ? `<img src="${photoAnalysis.previewUrl}" alt="Photo du repas" class="scanner-preview-img" />` : ''}
            <div class="stack-sm" style="gap:6px;">
              <input id="ai-dish-name" type="text" class="form-input" style="padding:8px 10px; font-size:13px; font-weight:700;" value="${escapeHtml(photoAnalysis.dishName)}" />
              ${photoAnalysis.portionNote ? `<div class="text-xs muted">${escapeHtml(photoAnalysis.portionNote)}</div>` : ''}
              <div class="grid-2" style="gap:6px;">
                <label class="text-xs muted">Calories (kcal)
                  <input id="ai-kcal" type="number" min="0" max="4000" class="form-input tabular" style="padding:7px 9px; margin-top:2px;" value="${photoAnalysis.kcal}" />
                </label>
                <label class="text-xs muted">Protéines (g)
                  <input id="ai-p" type="number" min="0" max="300" class="form-input tabular" style="padding:7px 9px; margin-top:2px;" value="${photoAnalysis.protein}" />
                </label>
                <label class="text-xs muted">Glucides (g)
                  <input id="ai-c" type="number" min="0" max="500" class="form-input tabular" style="padding:7px 9px; margin-top:2px;" value="${photoAnalysis.carbs}" />
                </label>
                <label class="text-xs muted">Lipides (g)
                  <input id="ai-f" type="number" min="0" max="250" class="form-input tabular" style="padding:7px 9px; margin-top:2px;" value="${photoAnalysis.fat}" />
                </label>
              </div>
              ${photoAnalysis.coachTip ? `<div class="coach-banner" style="font-size:12px;">💡 ${escapeHtml(photoAnalysis.coachTip)}</div>` : ''}
              <button id="btn-confirm-ai-meal" type="button" class="btn btn-success" style="padding:11px; font-size:13px;">
                ✓ Ajouter au journal d’aujourd’hui
              </button>
            </div>
          </div>
        ` : ''}
      </section>

      <!-- 2. OPEN FOOD FACTS (BARCODE & PRODUCT SEARCH — 100% FREE) -->
      <section class="card card-compact stack-sm">
        <div class="row-between">
          <div>
            <div class="eyebrow">100 % gratuit · Sans clé IA</div>
            <div class="h3">🏷️ Code-barres & Produits</div>
          </div>
          <span class="badge badge-success" style="font-size:10px;">Open Food Facts</span>
        </div>

        <div style="display:flex; gap:6px;">
          <input id="input-off-query" type="text" class="form-input" style="padding:9px 10px; font-size:12px;" placeholder="Code-barres ou nom (ex. Skyr, pain complet…)" value="${escapeHtml(offQuery)}" />
          <button id="btn-off-search" type="button" class="btn-ghost" style="white-space:nowrap; background:var(--primary); border-color:var(--primary); color:#fff; padding:0 12px;" ${offBusy ? 'disabled' : ''}>
            ${offBusy ? '…' : 'Chercher'}
          </button>
        </div>

        ${hasBarcodeApi ? `
          <button id="btn-start-barcode-cam" type="button" class="btn-ghost" style="padding:9px; font-size:12px;">
            📷 Scanner un code-barres avec la caméra
          </button>
          <div id="barcode-cam-box" class="subpanel hidden stack-sm" style="padding:8px;">
            <video id="barcode-video" autoplay playsinline muted style="width:100%; border-radius:10px; max-height:200px; object-fit:cover; background:#000;"></video>
            <button id="btn-stop-barcode-cam" type="button" class="btn-ghost" style="padding:7px; font-size:12px;">✕ Fermer la caméra</button>
          </div>
        ` : ''}

        ${offError ? `<div class="text-xs text-warning" style="font-weight:700;">⚠️ ${escapeHtml(offError)}</div>` : ''}

        ${offSelected ? (() => {
          const factor = (Number(offSelected.grams) || 100) / 100;
          const kcal = Math.round(offSelected.kcal100 * factor);
          const p = Math.round(offSelected.p100 * factor);
          const c = Math.round(offSelected.c100 * factor);
          const f = Math.round(offSelected.f100 * factor);
          return `
            <div class="subpanel stack-sm" style="border-color:rgba(229,57,53,0.45);">
              <div class="row-between">
                <div class="min-w-0">
                  <div class="text-sm truncate" style="font-weight:800;">${escapeHtml(offSelected.name)}</div>
                  ${offSelected.brand ? `<div class="text-xs muted truncate">${escapeHtml(offSelected.brand)}</div>` : ''}
                </div>
                <button id="btn-clear-off-sel" type="button" class="text-xs muted" style="font-weight:700;">✕</button>
              </div>
              <div class="row-between" style="gap:6px;">
                <span class="text-xs muted">Portion (g) :</span>
                <div style="display:flex; gap:5px; align-items:center;">
                  ${[50, 100, 150, 200].map(g => `<button type="button" class="chip off-gram-btn ${offSelected.grams === g ? 'active' : ''}" data-grams="${g}" style="padding:4px 8px; font-size:11px;">${g}g</button>`).join('')}
                  <input id="input-off-grams" type="number" min="5" max="1500" class="form-input tabular" style="width:62px; padding:5px 6px; font-size:12px; text-align:center;" value="${offSelected.grams}" />
                </div>
              </div>
              <div class="meal-macros-line tabular">
                <strong style="color:var(--fg);">${kcal} kcal</strong>
                <span>•</span>
                <span style="color:#4ade80; font-weight:700;">P ${p}g</span>
                <span>G ${c}g</span>
                <span>L ${f}g</span>
              </div>
              <button id="btn-add-off-selected" type="button" class="btn btn-success" style="padding:10px; font-size:12px;">
                ✓ Ajouter (${offSelected.grams} g) au journal
              </button>
            </div>
          `;
        })() : ''}

        ${!offSelected && offResults.length > 0 ? `
          <div class="stack-sm" style="gap:6px;">
            ${offResults.map((prod, idx) => `
              <button type="button" class="grocery-row off-pick-btn" data-idx="${idx}" style="align-items:center;">
                <div class="min-w-0" style="flex:1; text-align:left;">
                  <div class="text-xs truncate" style="font-weight:800; color:var(--fg);">${escapeHtml(prod.name)}</div>
                  <div class="text-xs muted truncate" style="font-size:11px;">${escapeHtml(prod.brand || 'Produit')} · ${prod.kcal100} kcal / 100g · P ${prod.p100}g</div>
                </div>
                <span class="badge" style="font-size:10px;">Choisir</span>
              </button>
            `).join('')}
          </div>
        ` : ''}
      </section>

      <!-- 3. QUICK MANUAL ADD -->
      <section class="card card-compact stack-sm">
        <div class="h3">➕ Ajout rapide manuel</div>
        <div class="stack-sm" style="gap:6px;">
          <input id="manual-name" type="text" class="form-input" style="padding:8px 10px; font-size:12px;" placeholder="Ex. Poulet riz maison, Shaker Whey, Pomme…" />
          <div class="grid-3" style="gap:6px;">
            <input id="manual-kcal" type="number" min="0" max="3000" class="form-input tabular" style="padding:8px; font-size:12px;" placeholder="kcal" />
            <input id="manual-p" type="number" min="0" max="250" class="form-input tabular" style="padding:8px; font-size:12px;" placeholder="Prot (g)" />
            <button id="btn-manual-add" type="button" class="btn btn-primary" style="padding:8px; font-size:12px;">+ Ajouter</button>
          </div>
        </div>
      </section>

      <!-- 4. TODAY'S FOOD JOURNAL -->
      <section class="card card-compact stack-sm">
        <div class="row-between">
          <div class="h3">📓 Journal d’aujourd’hui</div>
          <span class="text-xs muted tabular">${plannedTodayItems.length + todayLog.extras.length} entrée(s)</span>
        </div>
        ${(plannedTodayItems.length === 0 && todayLog.extras.length === 0) ? `
          <div class="subpanel text-xs muted" style="text-align:center; padding:14px;">
            Rien d’enregistré aujourd’hui. Coche un plat dans <strong>Menu 7j</strong> ou scanne ton assiette ci-dessus !
          </div>
        ` : `
          <div class="stack-sm" style="gap:6px;">
            ${plannedTodayItems.map(it => `
              <div class="subpanel row-between" style="padding:9px 10px;">
                <div class="min-w-0">
                  <div class="text-xs truncate" style="font-weight:800;">${it.icon} ${escapeHtml(it.name)}</div>
                  <div class="text-xs muted tabular" style="font-size:11px;">${it.kcal} kcal · P ${it.p}g · G ${it.c}g · L ${it.f}g</div>
                </div>
                <button type="button" class="btn-ghost remove-planned-btn" data-slot="${it.slotId}" style="padding:5px 8px; font-size:11px; color:#f87171;">✕</button>
              </div>
            `).join('')}
            ${todayLog.extras.map(ex => `
              <div class="subpanel row-between" style="padding:9px 10px;">
                <div class="min-w-0">
                  <div class="text-xs truncate" style="font-weight:800;">${ex.source === 'gemini' ? '📸' : ex.source === 'off' ? '🏷️' : '➕'} ${escapeHtml(ex.name)}</div>
                  <div class="text-xs muted tabular" style="font-size:11px;">${ex.kcal} kcal · P ${ex.p}g · G ${ex.c}g · L ${ex.f}g</div>
                </div>
                <button type="button" class="btn-ghost remove-extra-btn" data-eid="${escapeHtml(ex.id)}" style="padding:5px 8px; font-size:11px; color:#f87171;">🗑️</button>
              </div>
            `).join('')}
          </div>
        `}
      </section>
    `;
  }

  /* ============================================================
     MAIN RENDER & EVENT BINDINGS
     ============================================================ */
  async function triggerShareMealLink(n, targets, onStatus) {
    const url = buildMealShareUrl(n);
    const groups = buildGroceryList(n, targets);
    const rhythmObj = RHYTHMS.find(r => r.id === n.mealRhythm) || RHYTHMS[3];
    const sharedText = n.sharedMealSlot === 'lunch' ? '☀️ Midi' : '🌙 Soir';
    const summaryLines = [
      `🍽️ FORGE — Menu & Courses de la semaine`,
      n.coupleMode
        ? `👫 Mode Couple · Repas commun : ${sharedText} (Toi ${targets.targetKcal} kcal · Elle ${n.partnerKcal} kcal)`
        : `⚡ ${rhythmObj.label} · ${targets.targetKcal} kcal/j`,
      `🛒 Budget courses : ~${formatEuro(groups.totalCost)}/sem (Frais ${formatEuro(groups.freshTotal)} + Stock mois ÷4 ${formatEuro(groups.monthlyAmortizedWeek)})`,
      `🔒 Lien Repas & Courses uniquement (ton programme sport ne change pas) :`,
      url
    ].join('\n');

    try {
      if (navigator.share) {
        await navigator.share({ title: 'Menu & Courses FORGE', text: summaryLines });
        onStatus('📲 Lien « Menu & Courses » partagé (0 donnée sport envoyée) !');
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(summaryLines);
        onStatus('📋 Lien « Menu & Courses » copié ! Colle-le sur WhatsApp (0 donnée sport partagée).');
        return;
      }
    } catch (e) {}

    onStatus(`🔗 Lien prêt : ${url.slice(0, 64)}…`);
  }

  function renderNutritionView(ctx) {
    stopBarcodeCamera();
    const n = ensureNutritionState(ctx.appState);
    const targets = computeMacroTargets(ctx);
    const goal = ctx.getActiveGoal();
    const goalShort = goal.short || goal.label || 'Objectif';
    const todayDow = new Date().getDay();
    const todayIso = ctx.todayIsoKey();
    const todayConsumed = computeDayConsumed(n, todayDow, todayIso, targets);
    const remainKcal = targets.targetKcal - todayConsumed.kcal;
    const rhythmObj = RHYTHMS.find(r => r.id === n.mealRhythm) || RHYTHMS[3];

    ctx.headerTitleEl.textContent = 'Repas';
    ctx.headerSubtitleEl.textContent = `${targets.targetKcal} kcal/j · ${rhythmObj.short}${n.coupleMode ? ' · 👫 Couple' : ''}`;
    ctx.setNavState('nutrition', true);

    const importBannerHtml = pendingMealImport ? (() => {
      const imp = pendingMealImport;
      const impSlotLabel = imp.ss === 'lunch' ? '☀️ Midi' : '🌙 Soir';
      const impBudget = imp.b ? `${imp.b} €/sem` : '70 €/sem';
      return `
        <section class="card card-compact stack-sm share-import-banner">
          <div class="row-between">
            <span class="eyebrow" style="color:#7dd3fc;">📲 Menu & Courses reçus !</span>
            <span class="badge" style="font-size:10px;">${imp.cm ? `👫 Couple · ${impSlotLabel}` : '🍽️ Menu 7j'}</span>
          </div>
          <div class="text-xs" style="line-height:1.4;">
            <strong>Veux-tu importer ce menu 7j et cette liste de courses</strong> (budget ${escapeHtml(impBudget)}${imp.cm ? `, repas commun : ${impSlotLabel}` : ''}) ?
          </div>
          <div class="text-xs muted" style="font-size:11px;">
            🔒 <strong>Sport 100 % séparé</strong> : ton programme d’entraînement, ton profil et tes séances ne seront PAS modifiés.
          </div>
          <div class="grid-2" style="gap:6px;">
            <button id="btn-accept-meal-import" type="button" class="btn btn-success" style="padding:9px; font-size:12px;">✓ Importer repas & courses</button>
            <button id="btn-ignore-meal-import" type="button" class="btn-ghost" style="padding:9px; font-size:12px;">✕ Ignorer</button>
          </div>
        </section>
      `;
    })() : '';

    ctx.mainEl.innerHTML = `
      ${importBannerHtml}

      <section class="card stack-sm">
        <div class="row-between">
          <div>
            <div class="eyebrow">Bilan du jour · ${escapeHtml(goalShort)}${n.mealRhythm === 'omad' ? ' · ⚡ OMAD' : ''}</div>
            <div class="h2 tabular" style="margin-top:2px;">
              ${todayConsumed.kcal} <span class="muted" style="font-size:14px; font-weight:700;">/ ${targets.targetKcal} kcal</span>
            </div>
          </div>
          <span class="badge ${remainKcal >= 0 ? 'badge-success' : 'badge-warning'} tabular">
            ${remainKcal >= 0 ? `Reste ${remainKcal} kcal` : `+${Math.abs(remainKcal)} kcal`}
          </span>
        </div>

        <div class="stack-sm" style="gap:7px; margin-top:2px;">
          ${renderMacroBar('Protéines', todayConsumed.p, targets.proteinG, 'var(--success)')}
          <div class="grid-2" style="gap:10px;">
            ${renderMacroBar('Glucides', todayConsumed.c, targets.carbsG, '#38bdf8')}
            ${renderMacroBar('Lipides', todayConsumed.f, targets.fatG, '#f59e0b')}
          </div>
        </div>
      </section>

      <div class="subtab-bar" role="tablist">
        <button type="button" class="subtab-btn ${activeSubTab === 'plan' ? 'active' : ''}" data-subtab="plan">📅 Menu 7j</button>
        <button type="button" class="subtab-btn ${activeSubTab === 'grocery' ? 'active' : ''}" data-subtab="grocery">🛒 Courses</button>
        <button type="button" class="subtab-btn ${activeSubTab === 'scanner' ? 'active' : ''}" data-subtab="scanner">📸 Scanner</button>
      </div>

      ${activeSubTab === 'plan' ? renderPlanSubTab(ctx, n, targets) : ''}
      ${activeSubTab === 'grocery' ? renderGrocerySubTab(ctx, n, targets) : ''}
      ${activeSubTab === 'scanner' ? renderScannerSubTab(ctx, n, targets) : ''}
    `;

    bindNutritionEvents(ctx, n, targets);
  }

  function bindNutritionEvents(ctx, n, targets) {
    // Incoming #mealshare= import banner actions
    const acceptImpBtn = document.getElementById('btn-accept-meal-import');
    const ignoreImpBtn = document.getElementById('btn-ignore-meal-import');
    if (acceptImpBtn && pendingMealImport) {
      acceptImpBtn.addEventListener('click', () => {
        applyMealSharePayload(n, pendingMealImport);
        pendingMealImport = null;
        clearMealShareHash();
        lastPlanToast = '✅ Menu 7j & courses importés ! Ton sport et ton profil n’ont pas bougé.';
        ctx.saveState();
        renderNutritionView(ctx);
      });
    }
    if (ignoreImpBtn) {
      ignoreImpBtn.addEventListener('click', () => {
        pendingMealImport = null;
        clearMealShareHash();
        renderNutritionView(ctx);
      });
    }

    document.querySelectorAll('.subtab-btn[data-subtab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeSubTab = btn.dataset.subtab;
        lastBudgetToast = '';
        lastPlanToast = '';
        renderNutritionView(ctx);
      });
    });

    /* --- PLAN 7J --- */
    if (activeSubTab === 'plan') {
      // Free daily calorie target controls
      const kcalMinus = document.getElementById('btn-kcal-minus');
      const kcalPlus = document.getElementById('btn-kcal-plus');
      const kcalInput = document.getElementById('input-custom-kcal');
      const kcalReset = document.getElementById('btn-reset-kcal');

      if (kcalMinus) {
        kcalMinus.addEventListener('click', () => {
          n.customKcal = Math.max(1000, Math.round((targets.targetKcal - 50) / 50) * 50);
          lastPlanToast = '';
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }
      if (kcalPlus) {
        kcalPlus.addEventListener('click', () => {
          n.customKcal = Math.min(4500, Math.round((targets.targetKcal + 50) / 50) * 50);
          lastPlanToast = '';
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }
      if (kcalInput) {
        kcalInput.addEventListener('change', () => {
          const v = Math.round(Number(kcalInput.value));
          if (!Number.isNaN(v) && v >= 1000 && v <= 4500) {
            n.customKcal = v;
            lastPlanToast = '';
            ctx.saveState();
            renderNutritionView(ctx);
          }
        });
      }
      if (kcalReset) {
        kcalReset.addEventListener('click', () => {
          n.customKcal = null;
          lastPlanToast = `↺ Retour à la recommandation coach (${targets.coachKcal} kcal/j).`;
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      // Eating rhythm selector (OMAD / 16-8 / 3 / 4)
      document.querySelectorAll('.rhythm-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          n.mealRhythm = btn.dataset.rhythm;
          lastPlanToast = '';
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      // Couple mode toggle + Midi/Soir switch + partner settings
      const coupleBtn = document.getElementById('btn-toggle-couple');
      if (coupleBtn) {
        coupleBtn.addEventListener('click', () => {
          n.coupleMode = !n.coupleMode;
          lastPlanToast = n.coupleMode
            ? '👫 Mode Couple activé : 1 seule casserole au repas commun, et ses autres repas comptés pour 1 pers. !'
            : '';
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      document.querySelectorAll('.shared-slot-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          n.sharedMealSlot = btn.dataset.sslot === 'lunch' ? 'lunch' : 'dinner';
          lastPlanToast = n.sharedMealSlot === 'lunch'
            ? '☀️ Repas commun basculé sur le MIDI — portions & cuisine mises à jour !'
            : '🌙 Repas commun basculé sur le SOIR — portions & cuisine mises à jour !';
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      const pkMinus = document.getElementById('btn-pkcal-minus');
      const pkPlus = document.getElementById('btn-pkcal-plus');
      if (pkMinus) {
        pkMinus.addEventListener('click', () => {
          n.partnerKcal = Math.max(1000, n.partnerKcal - 50);
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }
      if (pkPlus) {
        pkPlus.addEventListener('click', () => {
          n.partnerKcal = Math.min(3500, n.partnerKcal + 50);
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      document.querySelectorAll('.partner-rhythm-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          n.partnerRhythm = btn.dataset.prhythm;
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      // Share Meal & Grocery-Only Link (#mealshare=)
      const shareMealBtn = document.getElementById('btn-share-meal-link');
      if (shareMealBtn) {
        shareMealBtn.addEventListener('click', () => {
          triggerShareMealLink(n, targets, msg => {
            lastPlanToast = msg;
            renderNutritionView(ctx);
          });
        });
      }

      document.querySelectorAll('.diet-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.filter;
          n.filters[key] = !n.filters[key];
          n.weekPlan = generateWeekPlan(n.filters, n.weekPlan, n.weeklyBudget, n.householdSize);
          n.groceryChecked = {};
          n.grocerySwaps = {};
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      const regenBtn = document.getElementById('btn-regen-week');
      if (regenBtn) {
        regenBtn.addEventListener('click', () => {
          n.weekPlan = generateWeekPlan(n.filters, n.weekPlan, n.weeklyBudget, n.householdSize);
          n.groceryChecked = {};
          n.grocerySwaps = {};
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      document.querySelectorAll('.nutrition-day-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedDayIndex = Number(btn.dataset.day);
          renderNutritionView(ctx);
        });
      });

      const goGroceryBtn = document.getElementById('btn-go-grocery');
      if (goGroceryBtn) {
        goGroceryBtn.addEventListener('click', () => {
          activeSubTab = 'grocery';
          renderNutritionView(ctx);
        });
      }

      document.querySelectorAll('.meal-check-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const slotId = btn.dataset.slot;
          const dateIso = isoDateForDayIndex(selectedDayIndex);
          const log = getDayLog(n, dateIso);
          log.planned[slotId] = !log.planned[slotId];
          syncDailyHabitsFromNutrition(ctx, targets);
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      document.querySelectorAll('.meal-swap-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const slotId = btn.dataset.slot;
          const currentId = (n.weekPlan[selectedDayIndex] || {})[slotId];
          const pool = filterMeals(slotId, n.filters);
          const others = pool.filter(m => m.id !== currentId);
          const pick = others.length ? others[Math.floor(Math.random() * others.length)] : pool[0];
          if (pick) {
            if (!n.weekPlan[selectedDayIndex]) n.weekPlan[selectedDayIndex] = {};
            n.weekPlan[selectedDayIndex][slotId] = pick.id;
            ctx.saveState();
            renderNutritionView(ctx);
          }
        });
      });

      document.querySelectorAll('.meal-recipe-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.exp;
          if (expandedMeals.has(k)) expandedMeals.delete(k);
          else expandedMeals.add(k);
          renderNutritionView(ctx);
        });
      });
    }

    /* --- COURSES + STOCK MOIS + BASE PRIX + PAR MAGASIN --- */
    if (activeSubTab === 'grocery') {
      document.querySelectorAll('.grocery-view-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          groceryView = btn.dataset.gview;
          activeGroceryPanel = null;
          renderNutritionView(ctx);
        });
      });

      const persMinus = document.getElementById('btn-pers-minus');
      const persPlus = document.getElementById('btn-pers-plus');
      if (persMinus) {
        persMinus.addEventListener('click', () => {
          if (n.householdSize > 1) {
            const perPersBudget = Math.round(n.weeklyBudget / n.householdSize);
            n.householdSize--;
            n.weeklyBudget = Math.max(25, Math.round((perPersBudget * n.householdSize) / 5) * 5);
            lastBudgetToast = '';
            ctx.saveState();
            renderNutritionView(ctx);
          }
        });
      }
      if (persPlus) {
        persPlus.addEventListener('click', () => {
          if (n.householdSize < 6) {
            const perPersBudget = Math.round(n.weeklyBudget / n.householdSize);
            n.householdSize++;
            n.weeklyBudget = Math.max(25, Math.round((perPersBudget * n.householdSize) / 5) * 5);
            lastBudgetToast = '';
            ctx.saveState();
            renderNutritionView(ctx);
          }
        });
      }

      const budMinus = document.getElementById('btn-budget-minus');
      const budPlus = document.getElementById('btn-budget-plus');
      if (budMinus) {
        budMinus.addEventListener('click', () => {
          n.weeklyBudget = Math.max(20, n.weeklyBudget - 5);
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }
      if (budPlus) {
        budPlus.addEventListener('click', () => {
          n.weeklyBudget = Math.min(500, n.weeklyBudget + 5);
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      const togglePantryAllBtn = document.getElementById('btn-toggle-pantry-all');
      if (togglePantryAllBtn) {
        togglePantryAllBtn.addEventListener('click', () => {
          const groups = buildGroceryList(n, targets);
          const turnOff = groups.pantryCount > 0 && groups.ownedPantryCount >= groups.pantryCount;
          groups.forEach(g => {
            g.items.forEach(it => {
              if (!it.pantry) return;
              it.origKeys.forEach(k => {
                if (turnOff) delete n.pantryOwned[k];
                else n.pantryOwned[k] = true;
              });
            });
          });
          lastBudgetToast = turnOff
            ? '🛒 Produits de placard remis dans la liste à acheter.'
            : '🏠 Placards exclus (0 €) : ton budget affiche uniquement le reste à acheter !';
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      const optBtn = document.getElementById('btn-optimize-budget');
      if (optBtn) {
        optBtn.addEventListener('click', () => {
          const res = optimizeGroceryBudget(n, targets);
          lastBudgetToast = res.swappedCount > 0
            ? `⚡ ${res.swappedCount} article(s) optimisés éco/Halal (−${formatEuro(res.savedTotal)} économisés) !`
            : '✓ Ta liste est déjà au tarif le plus économique ! Pense aussi à l’onglet « 📦 Stock Mois » pour acheter en gros.';
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      const resetSwapsBtn = document.getElementById('btn-reset-swaps');
      if (resetSwapsBtn) {
        resetSwapsBtn.addEventListener('click', () => {
          n.grocerySwaps = {};
          lastBudgetToast = '';
          activeGroceryPanel = null;
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      // Toggle Receipt Scanner & Price Book
      const toggleScannerBtn = document.getElementById('btn-toggle-price-scanner');
      if (toggleScannerBtn) {
        toggleScannerBtn.addEventListener('click', () => {
          priceScannerOpen = !priceScannerOpen;
          if (priceScannerOpen) priceBookOpen = false;
          renderNutritionView(ctx);
        });
      }
      const toggleBookBtn = document.getElementById('btn-toggle-price-book');
      if (toggleBookBtn) {
        toggleBookBtn.addEventListener('click', () => {
          priceBookOpen = !priceBookOpen;
          if (priceBookOpen) priceScannerOpen = false;
          renderNutritionView(ctx);
        });
      }

      // Receipt / Bonial screenshot OCR upload
      const handleReceiptFile = async (file) => {
        if (!file) return;
        const apiKey = getLocalGeminiKey();
        if (!apiKey) {
          receiptError = 'Ajoute d’abord ta clé Google AI Studio dans l’onglet 📸 Scanner.';
          renderNutritionView(ctx);
          return;
        }
        receiptBusy = true;
        receiptError = '';
        renderNutritionView(ctx);
        try {
          const comp = await compressImageFile(file, 1200, 0.84);
          const res = await analyzePriceImageWithGemini(comp.base64, n.geminiModel, apiKey);
          receiptResult = { ...res, previewUrl: comp.dataUrl, sizeKb: comp.sizeKb };
        } catch (err) {
          receiptError = err.message || 'Erreur lors de la lecture du ticket/catalogue.';
        } finally {
          receiptBusy = false;
          renderNutritionView(ctx);
        }
      };

      const rCamBtn = document.getElementById('btn-receipt-cam');
      const rGalBtn = document.getElementById('btn-receipt-gal');
      const rCamInp = document.getElementById('input-receipt-cam');
      const rGalInp = document.getElementById('input-receipt-gal');
      if (rCamBtn && rCamInp) rCamBtn.addEventListener('click', () => rCamInp.click());
      if (rGalBtn && rGalInp) rGalBtn.addEventListener('click', () => rGalInp.click());
      if (rCamInp) rCamInp.addEventListener('change', e => handleReceiptFile(e.target.files?.[0]));
      if (rGalInp) rGalInp.addEventListener('change', e => handleReceiptFile(e.target.files?.[0]));

      const discardReceiptBtn = document.getElementById('btn-discard-receipt');
      if (discardReceiptBtn) {
        discardReceiptBtn.addEventListener('click', () => {
          receiptResult = null;
          renderNutritionView(ctx);
        });
      }

      const saveReceiptBtn = document.getElementById('btn-save-receipt-items');
      if (saveReceiptBtn && receiptResult) {
        saveReceiptBtn.addEventListener('click', () => {
          const store = document.getElementById('receipt-store-select')?.value || receiptResult.store || 'Supermarché';
          let savedCount = 0;
          receiptResult.items.forEach((ri, idx) => {
            const chk = document.querySelector(`.receipt-item-chk[data-ridx="${idx}"]`);
            if (chk && !chk.checked) return;
            const priceInp = document.querySelector(`.receipt-item-price[data-ridx="${idx}"]`);
            const matchSel = document.querySelector(`.receipt-item-match[data-ridx="${idx}"]`);
            const finalPrice = Number(priceInp?.value || ri.price);
            const targetName = (matchSel?.value || '').trim() || ri.name;
            if (finalPrice > 0) {
              recordUserPrice(n, {
                name: targetName,
                store,
                price: finalPrice,
                packLabel: ri.packLabel,
                date: receiptResult.date,
                promo: ri.promo,
                promoNote: ri.promoNote,
                validUntil: ri.validUntil
              });
              savedCount++;
            }
          });
          receiptResult = null;
          priceScannerOpen = false;
          lastBudgetToast = `🗂️ ${savedCount} prix réel(s) enregistrés chez ${store} dans ta Base Prix !`;
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      // Manual Price Book Add & Delete
      const pbManualBtn = document.getElementById('btn-pb-manual-save');
      if (pbManualBtn) {
        pbManualBtn.addEventListener('click', () => {
          const name = document.getElementById('pb-add-ing')?.value || '';
          const store = document.getElementById('pb-add-store')?.value || 'Lidl';
          const price = Number(String(document.getElementById('pb-add-price')?.value || '').replace(',', '.'));
          if (!name || Number.isNaN(price) || price <= 0) return;
          recordUserPrice(n, { name, store, price });
          lastBudgetToast = `🗂️ Prix enregistré : ${name} à ${formatEuro(price)} chez ${store}.`;
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      document.querySelectorAll('.pb-del-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          delete n.priceBook[btn.dataset.pbkey];
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      // Compare ALL items against Open Prices France
      const compareAllBtn = document.getElementById('btn-compare-openprices');
      if (compareAllBtn) {
        compareAllBtn.addEventListener('click', async () => {
          const groups = buildGroceryList(n, targets);
          const tags = [...new Set(groups.flatMap(g => g.items.map(it => it.opTag)).filter(Boolean))].slice(0, 12);
          compareAllBusy = true;
          renderNutritionView(ctx);
          await Promise.all(tags.map(t => fetchLiveFrenchPrices(t)));
          compareAllBusy = false;
          lastBudgetToast = `📡 Comparaison effectuée sur ${tags.length} catégories avec les derniers tickets France !`;
          renderNutritionView(ctx);
        });
      }

      // Monthly Stock toggle
      document.querySelectorAll('.monthly-stock-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.mkey;
          if (n.monthlyStockOwned[k]) delete n.monthlyStockOwned[k];
          else n.monthlyStockOwned[k] = true;
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      document.querySelectorAll('.grocery-scope-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          n.groceryScope = btn.dataset.scope;
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      document.querySelectorAll('.grocery-check-zone[data-gkey]').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.gkey;
          n.groceryChecked[key] = !n.groceryChecked[key];
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      document.querySelectorAll('.pantry-mini-btn[data-gkey]').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.gkey;
          if (n.pantryOwned[key]) delete n.pantryOwned[key];
          else n.pantryOwned[key] = true;
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      document.querySelectorAll('.grocery-mini-btn[data-action]').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.gkey;
          const mode = btn.dataset.action;
          const opTag = btn.dataset.optag || '';
          if (activeGroceryPanel && activeGroceryPanel.key === key && activeGroceryPanel.mode === mode) {
            activeGroceryPanel = null;
            renderNutritionView(ctx);
            return;
          }
          activeGroceryPanel = { key, mode };
          if (mode === 'promo' && opTag && !livePriceCache[opTag] && !livePriceLoading[opTag]) {
            livePriceLoading[opTag] = true;
            renderNutritionView(ctx);
            fetchLiveFrenchPrices(opTag).then(() => {
              if (activeSubTab === 'grocery' && activeGroceryPanel && activeGroceryPanel.key === key && activeGroceryPanel.mode === 'promo') {
                renderNutritionView(ctx);
              }
            });
          } else {
            renderNutritionView(ctx);
          }
        });
      });

      // Quick save real price inside item 🏷️ drawer -> saves to Price Book!
      document.querySelectorAll('.quick-pb-save-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const drawer = btn.closest('.grocery-drawer');
          const store = drawer?.querySelector('.quick-pb-store')?.value || 'Carrefour';
          const price = Number(String(drawer?.querySelector('.quick-pb-price')?.value || '').replace(',', '.'));
          const name = btn.dataset.name || '';
          const pack = btn.dataset.pack || '';
          if (!name || Number.isNaN(price) || price <= 0) return;
          recordUserPrice(n, { name, store, price, packLabel: pack });
          delete n.pantryOwned[btn.dataset.gkey];
          activeGroceryPanel = null;
          lastBudgetToast = `🗂️ Enregistré : ${name} à ${formatEuro(price)} (${store}) !`;
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      // Apply live Open Prices ticket -> also saves to Price Book!
      document.querySelectorAll('.apply-live-price-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const price = Number(btn.dataset.price);
          const store = btn.dataset.store || 'Supermarché';
          const name = btn.dataset.name || '';
          const pack = btn.dataset.pack || '';
          const promo = btn.dataset.promo === '1';
          if (Number.isNaN(price) || price <= 0) return;
          recordUserPrice(n, { name, store, price, packLabel: pack, promo });
          delete n.pantryOwned[btn.dataset.gkey];
          activeGroceryPanel = null;
          lastBudgetToast = `🏷️ Prix réel appliqué : ${formatEuro(price)} (${store}) pour « ${name} ».`;
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      document.querySelectorAll('.close-gdrawer-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          activeGroceryPanel = null;
          renderNutritionView(ctx);
        });
      });

      document.querySelectorAll('.swap-option-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.gkey;
          n.grocerySwaps[key] = { name: btn.dataset.swname, aisle: btn.dataset.swaisle, customPrice: null, storeLabel: '' };
          activeGroceryPanel = null;
          lastBudgetToast = `🔄 Article remplacé par « ${btn.dataset.swname} ».`;
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      document.querySelectorAll('.apply-custom-swap-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.gkey;
          const drawer = btn.closest('.grocery-drawer');
          const nameVal = (drawer?.querySelector('.custom-swap-name')?.value || '').trim();
          const priceRaw = drawer?.querySelector('.custom-swap-price')?.value;
          const parsedPrice = priceRaw !== '' && priceRaw != null ? Number(String(priceRaw).replace(',', '.')) : null;
          if (!nameVal) return;
          delete n.pantryOwned[key];
          n.grocerySwaps[key] = {
            name: nameVal,
            aisle: btn.dataset.aisle,
            customPrice: (parsedPrice !== null && !Number.isNaN(parsedPrice) && parsedPrice >= 0) ? +parsedPrice.toFixed(2) : null,
            storeLabel: 'Perso'
          };
          activeGroceryPanel = null;
          lastBudgetToast = `✓ « ${nameVal} » enregistré dans ta liste.`;
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      document.querySelectorAll('.restore-item-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          delete n.grocerySwaps[btn.dataset.gkey];
          activeGroceryPanel = null;
          lastBudgetToast = '';
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      const uncheckBtn = document.getElementById('btn-uncheck-grocery');
      if (uncheckBtn) {
        uncheckBtn.addEventListener('click', () => {
          n.groceryChecked = {};
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      const shareBtn = document.getElementById('btn-share-grocery');
      if (shareBtn) {
        shareBtn.addEventListener('click', async () => {
          const groups = buildGroceryList(n, targets);
          const lines = [
            `🛒 LISTE DE COURSES FORGE (${n.coupleMode ? 'Couple Toi + Elle' : `${groups.persons} pers.`})`,
            `💰 Budget hebdo : ~${formatEuro(groups.totalCost)} (Frais ${formatEuro(groups.freshTotal)} + Part Stock Mois ${formatEuro(groups.monthlyAmortizedWeek)})`,
            ''
          ];
          groups.forEach(g => {
            const toBuy = g.items.filter(it => !it.owned);
            if (!toBuy.length) return;
            lines.push(`${g.displayLabel} (~${formatEuro(g.subtotal)})`);
            toBuy.forEach(it => {
              const mark = n.groceryChecked[it.key] ? '☑' : '☐';
              lines.push(`${mark} ${it.name} — ${it.buyLabel} (~${formatEuro(it.price)})`);
            });
            lines.push('');
          });
          const text = lines.join('\n').trim();
          try {
            if (navigator.share) { await navigator.share({ title: 'Liste de courses FORGE', text }); return; }
            if (navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(text);
              shareBtn.textContent = '✓ Copiée !';
              setTimeout(() => { shareBtn.textContent = '📋 Liste texte'; }, 2000);
            }
          } catch (e) {}
        });
      }

      const shareLinkGrocBtn = document.getElementById('btn-share-meal-link-groc');
      if (shareLinkGrocBtn) {
        shareLinkGrocBtn.addEventListener('click', () => {
          triggerShareMealLink(n, targets, msg => {
            lastBudgetToast = msg;
            renderNutritionView(ctx);
          });
        });
      }
    }

    /* --- SCANNER & JOURNAL --- */
    if (activeSubTab === 'scanner') {
      const toggleKeyBtn = document.getElementById('btn-toggle-gemini-key');
      if (toggleKeyBtn) toggleKeyBtn.addEventListener('click', () => { keyPanelOpen = !keyPanelOpen; renderNutritionView(ctx); });

      const eyeBtn = document.getElementById('btn-toggle-key-eye');
      if (eyeBtn) eyeBtn.addEventListener('click', () => { showKeyPlain = !showKeyPlain; renderNutritionView(ctx); });

      document.querySelectorAll('.gemini-model-btn').forEach(btn => {
        btn.addEventListener('click', () => { n.geminiModel = btn.dataset.model; ctx.saveState(); renderNutritionView(ctx); });
      });

      const saveKeyBtn = document.getElementById('btn-save-gemini-key');
      if (saveKeyBtn) {
        saveKeyBtn.addEventListener('click', () => {
          setLocalGeminiKey(document.getElementById('input-gemini-key')?.value || '');
          keyPanelOpen = false;
          photoError = '';
          renderNutritionView(ctx);
        });
      }

      const clearKeyBtn = document.getElementById('btn-clear-gemini-key');
      if (clearKeyBtn) {
        clearKeyBtn.addEventListener('click', () => { setLocalGeminiKey(''); keyPanelOpen = true; renderNutritionView(ctx); });
      }

      const handlePhotoFile = async (file) => {
        if (!file) return;
        const apiKey = getLocalGeminiKey();
        if (!apiKey) {
          keyPanelOpen = true;
          photoError = 'Ajoute d’abord ta clé Google AI Studio juste au-dessus.';
          renderNutritionView(ctx);
          return;
        }
        photoBusy = true;
        photoError = '';
        renderNutritionView(ctx);
        try {
          const comp = await compressImageFile(file, 768, 0.8);
          const gObj = ctx.getActiveGoal();
          const result = await analyzeMealPhotoWithGemini(comp.base64, n.geminiModel, apiKey, gObj.short || gObj.label || 'Sèche');
          photoAnalysis = { ...result, previewUrl: comp.dataUrl, sizeKb: comp.sizeKb };
        } catch (err) {
          photoError = err.message || 'Erreur lors de l’analyse photo.';
        } finally {
          photoBusy = false;
          renderNutritionView(ctx);
        }
      };

      const camInput = document.getElementById('input-meal-photo');
      const galInput = document.getElementById('input-meal-gallery');
      const camBtn = document.getElementById('btn-take-meal-photo');
      const galBtn = document.getElementById('btn-pick-meal-gallery');
      if (camBtn && camInput) camBtn.addEventListener('click', () => camInput.click());
      if (galBtn && galInput) galBtn.addEventListener('click', () => galInput.click());
      if (camInput) camInput.addEventListener('change', e => handlePhotoFile(e.target.files?.[0]));
      if (galInput) galInput.addEventListener('change', e => handlePhotoFile(e.target.files?.[0]));

      const discardPhotoBtn = document.getElementById('btn-discard-photo');
      if (discardPhotoBtn) discardPhotoBtn.addEventListener('click', () => { photoAnalysis = null; renderNutritionView(ctx); });

      const confirmAiBtn = document.getElementById('btn-confirm-ai-meal');
      if (confirmAiBtn && photoAnalysis) {
        confirmAiBtn.addEventListener('click', () => {
          const name = (document.getElementById('ai-dish-name')?.value || photoAnalysis.dishName).trim();
          const kcal = Math.max(0, Math.round(Number(document.getElementById('ai-kcal')?.value) || 0));
          const p = Math.max(0, Math.round(Number(document.getElementById('ai-p')?.value) || 0));
          const c = Math.max(0, Math.round(Number(document.getElementById('ai-c')?.value) || 0));
          const f = Math.max(0, Math.round(Number(document.getElementById('ai-f')?.value) || 0));
          const log = getDayLog(n, ctx.todayIsoKey());
          log.extras.unshift({ id: `ai_${Date.now()}`, name, kcal, p, c, f, source: 'gemini' });
          photoAnalysis = null;
          syncDailyHabitsFromNutrition(ctx, targets);
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      const runOffSearch = async (qOverride) => {
        const inp = document.getElementById('input-off-query');
        offQuery = (qOverride !== undefined ? qOverride : (inp ? inp.value : '')).trim();
        if (!offQuery) return;
        offBusy = true;
        offError = '';
        offSelected = null;
        renderNutritionView(ctx);
        try {
          offResults = await searchOpenFoodFacts(offQuery);
          if (offResults.length === 1) offSelected = { ...offResults[0] };
          else if (offResults.length === 0) offError = 'Aucun produit trouvé.';
        } catch (err) {
          offError = err.message || 'Impossible de contacter Open Food Facts.';
        } finally {
          offBusy = false;
          renderNutritionView(ctx);
        }
      };

      const offBtn = document.getElementById('btn-off-search');
      const offInput = document.getElementById('input-off-query');
      if (offBtn) offBtn.addEventListener('click', () => runOffSearch());
      if (offInput) offInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); runOffSearch(); } });

      document.querySelectorAll('.off-pick-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const prod = offResults[Number(btn.dataset.idx)];
          if (prod) { offSelected = { ...prod }; renderNutritionView(ctx); }
        });
      });

      const clearOffSel = document.getElementById('btn-clear-off-sel');
      if (clearOffSel) clearOffSel.addEventListener('click', () => { offSelected = null; renderNutritionView(ctx); });

      document.querySelectorAll('.off-gram-btn').forEach(btn => {
        btn.addEventListener('click', () => { if (offSelected) { offSelected.grams = Number(btn.dataset.grams) || 100; renderNutritionView(ctx); } });
      });

      const gramsInp = document.getElementById('input-off-grams');
      if (gramsInp && offSelected) {
        gramsInp.addEventListener('change', () => {
          offSelected.grams = Math.max(5, Math.min(2000, Math.round(Number(gramsInp.value) || 100)));
          renderNutritionView(ctx);
        });
      }

      const addOffBtn = document.getElementById('btn-add-off-selected');
      if (addOffBtn && offSelected) {
        addOffBtn.addEventListener('click', () => {
          const factor = (Number(offSelected.grams) || 100) / 100;
          const log = getDayLog(n, ctx.todayIsoKey());
          log.extras.unshift({
            id: `off_${Date.now()}`,
            name: `${offSelected.name} (${offSelected.grams} g)`,
            kcal: Math.round(offSelected.kcal100 * factor),
            p: Math.round(offSelected.p100 * factor),
            c: Math.round(offSelected.c100 * factor),
            f: Math.round(offSelected.f100 * factor),
            source: 'off'
          });
          offSelected = null; offResults = []; offQuery = '';
          syncDailyHabitsFromNutrition(ctx, targets);
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      const startCamBtn = document.getElementById('btn-start-barcode-cam');
      const stopCamBtn = document.getElementById('btn-stop-barcode-cam');
      const camBox = document.getElementById('barcode-cam-box');
      const videoEl = document.getElementById('barcode-video');
      if (startCamBtn && camBox && videoEl && 'BarcodeDetector' in window) {
        startCamBtn.addEventListener('click', async () => {
          try {
            barcodeStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
            videoEl.srcObject = barcodeStream;
            camBox.classList.remove('hidden');
            const detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
            barcodeLoopActive = true;
            const scanTick = async () => {
              if (!barcodeLoopActive) return;
              try {
                const codes = await detector.detect(videoEl);
                if (codes && codes.length && codes[0].rawValue) {
                  const codeVal = codes[0].rawValue;
                  stopBarcodeCamera();
                  camBox.classList.add('hidden');
                  runOffSearch(codeVal);
                  return;
                }
              } catch (e) {}
              if (barcodeLoopActive) setTimeout(scanTick, 350);
            };
            setTimeout(scanTick, 500);
          } catch (err) {
            offError = 'Autorise la caméra ou tape le code-barres ci-dessus.';
            renderNutritionView(ctx);
          }
        });
      }
      if (stopCamBtn && camBox) stopCamBtn.addEventListener('click', () => { stopBarcodeCamera(); camBox.classList.add('hidden'); });

      const manualBtn = document.getElementById('btn-manual-add');
      if (manualBtn) {
        manualBtn.addEventListener('click', () => {
          const name = (document.getElementById('manual-name')?.value || '').trim();
          const kcal = Math.max(0, Math.round(Number(document.getElementById('manual-kcal')?.value) || 0));
          const p = Math.max(0, Math.round(Number(document.getElementById('manual-p')?.value) || 0));
          if (!name && kcal === 0) return;
          const log = getDayLog(n, ctx.todayIsoKey());
          log.extras.unshift({
            id: `man_${Date.now()}`,
            name: name || 'Repas rapide',
            kcal, p,
            c: Math.max(0, Math.round((kcal - p * 4) * 0.55 / 4)),
            f: Math.max(0, Math.round((kcal - p * 4) * 0.45 / 9)),
            source: 'manual'
          });
          syncDailyHabitsFromNutrition(ctx, targets);
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      document.querySelectorAll('.remove-planned-btn').forEach(btn => {
        btn.addEventListener('click', () => { delete getDayLog(n, ctx.todayIsoKey()).planned[btn.dataset.slot]; ctx.saveState(); renderNutritionView(ctx); });
      });
      document.querySelectorAll('.remove-extra-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const log = getDayLog(n, ctx.todayIsoKey());
          log.extras = log.extras.filter(ex => ex.id !== btn.dataset.eid);
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });
    }
  }

  return {
    ensureNutritionState,
    computeMacroTargets,
    getSlotShares,
    resolveDaySlots,
    generateWeekPlan,
    buildGroceryList,
    optimizeGroceryBudget,
    recordUserPrice,
    matchIngredientName,
    scaleMeal,
    scaleMealToKcal,
    encodeMealShare,
    decodeMealShare,
    checkIncomingMealShare,
    applyMealSharePayload,
    renderNutritionView,
    stopBarcodeCamera
  };
})();
