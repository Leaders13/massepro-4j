/* FORGE — Module Nutrition complet v12 :
   Menu 7j adaptable (Halal / Petit budget / Express / Sans lactose / Végé),
   Budget hebdo & nombre de personnes (1–6), Rayon Boucherie Halal dédié,
   Remplacement d'articles + prix promo manuel + recherche promos multi-enseignes,
   Scanner Photo IA (Gemini Vision clé locale privée) & Code-barres Open Food Facts */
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

  // Ephemeral UI state for the Nutrition tab
  let activeSubTab = 'plan'; // 'plan' | 'grocery' | 'scanner'
  let selectedDayIndex = new Date().getDay();
  const expandedMeals = new Set();
  let activeGroceryPanel = null; // { key: string, mode: 'swap' | 'promo' }
  let promoCatalogOpen = false;
  let lastBudgetToast = '';
  let keyPanelOpen = false;
  let showKeyPlain = false;
  const livePriceCache = {}; // { [opTag]: { items: [...], fetchedAt, error? } }
  const livePriceLoading = {}; // { [opTag]: boolean }

  // Scanner ephemeral state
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
      INGREDIENT_PRICES: {}, INGREDIENT_SWAPS: {}, PROMO_STORES: [],
      estimateIngredientPrice: () => 0,
      computePackPurchase: (name, qty, unit) => ({ packs: 1, buyLabel: `${qty} ${unit}`, packPrice: 0, totalPrice: 0, pantry: false, opTag: null, bonialSlug: name })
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

  function generateWeekPlan(filters, previousPlan = null) {
    const { SLOTS } = getMealsDb();
    const plan = {};
    const lastPickedBySlot = {};

    WEEK_ORDER.forEach(({ dayIndex }) => {
      plan[dayIndex] = {};
      SLOTS.forEach(slot => {
        const pool = filterMeals(slot.id, filters);
        if (!pool.length) return;
        const prevSameDay = previousPlan && previousPlan[dayIndex] ? previousPlan[dayIndex][slot.id] : null;
        const lastPicked = lastPickedBySlot[slot.id];
        let candidates = pool.filter(m => m.id !== lastPicked && m.id !== prevSameDay);
        if (!candidates.length) candidates = pool.filter(m => m.id !== lastPicked);
        if (!candidates.length) candidates = pool;
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        plan[dayIndex][slot.id] = pick.id;
        lastPickedBySlot[slot.id] = pick.id;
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
      n.filters = { halal: true, budget: false, fast: false, dairyFree: false, veg: false };
    }
    if (typeof n.filters.halal !== 'boolean') n.filters.halal = true;
    if (typeof n.filters.budget !== 'boolean') n.filters.budget = false;
    if (typeof n.filters.fast !== 'boolean') n.filters.fast = false;
    if (typeof n.filters.dairyFree !== 'boolean') n.filters.dairyFree = false;
    if (typeof n.filters.veg !== 'boolean') n.filters.veg = false;
    if (!n.weekPlan || typeof n.weekPlan !== 'object' || Object.keys(n.weekPlan).length < 7) {
      n.weekPlan = generateWeekPlan(n.filters);
    }
    if (!n.eatenByDate || typeof n.eatenByDate !== 'object') n.eatenByDate = {};
    if (!n.groceryChecked || typeof n.groceryChecked !== 'object') n.groceryChecked = {};
    if (!n.grocerySwaps || typeof n.grocerySwaps !== 'object') n.grocerySwaps = {};
    if (!n.pantryOwned || typeof n.pantryOwned !== 'object') n.pantryOwned = {};
    if (n.groceryScope !== 'week' && n.groceryScope !== '3days') n.groceryScope = 'week';
    if (typeof n.householdSize !== 'number' || n.householdSize < 1 || n.householdSize > 6) n.householdSize = 1;
    if (typeof n.weeklyBudget !== 'number' || n.weeklyBudget < 15) n.weeklyBudget = 65;
    if (!Array.isArray(n.preferredStores) || !n.preferredStores.length) {
      n.preferredStores = ['bonial', 'leclerc', 'carrefour', 'lidl'];
    }
    if (!n.geminiModel) n.geminiModel = 'gemini-3.5-flash-lite';
    return n;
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
    const metrics = ctx.calcProfileMetrics();
    const targetKcal = Math.max(1400, Number(metrics.targetKcal) || 2100);
    const proteinG = Math.max(90, Number(metrics.proteinG) || 150);
    const fatG = Math.max(45, Math.round((targetKcal * 0.27) / 9));
    const carbsG = Math.max(60, Math.round((targetKcal - proteinG * 4 - fatG * 9) / 4));
    const scaleFactor = Math.min(1.48, Math.max(0.72, targetKcal / 2200));
    return { targetKcal, proteinG, carbsG, fatG, scaleFactor };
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

  function computeDayConsumed(n, dayIdx, dateIso, scaleFactor) {
    const log = getDayLog(n, dateIso);
    const planDay = n.weekPlan[dayIdx] || {};
    let kcal = 0, p = 0, c = 0, f = 0;
    const { SLOTS } = getMealsDb();

    SLOTS.forEach(slot => {
      if (log.planned[slot.id]) {
        const meal = scaleMeal(getMealById(planDay[slot.id]), scaleFactor);
        if (meal) {
          kcal += meal.kcal;
          p += meal.p;
          c += meal.c;
          f += meal.f;
        }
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
    const consumed = computeDayConsumed(n, todayDow, todayIso, targets.scaleFactor);
    const daily = ctx.getTodayDailyLog();
    if (consumed.p >= Math.round(targets.proteinG * 0.85)) {
      daily.protein = true;
    }
    if (consumed.kcal >= 1000 && consumed.kcal <= targets.targetKcal + 120) {
      daily.deficit = true;
    }
  }

  function buildGroceryList(n, scaleFactor) {
    const { AISLES, SLOTS, computePackPurchase } = getMealsDb();
    const todayDow = new Date().getDay();
    const persons = Math.max(1, Math.min(6, Number(n.householdSize) || 1));
    let dayIndices;
    if (n.groceryScope === '3days') {
      dayIndices = [0, 1, 2].map(offset => (todayDow + offset) % 7);
    } else {
      dayIndices = WEEK_ORDER.map(d => d.dayIndex);
    }

    const map = new Map();
    dayIndices.forEach(dIdx => {
      const dayPlan = n.weekPlan[dIdx] || {};
      SLOTS.forEach(slot => {
        const scaled = scaleMeal(getMealById(dayPlan[slot.id]), scaleFactor);
        if (!scaled) return;
        scaled.ingredients.forEach(ing => {
          const normUnit = ing.unit === 'pièces' ? 'pièce' : ing.unit;
          const origKey = `${ing.aisle}::${ing.name.toLowerCase()}::${normUnit}`;
          if (!map.has(origKey)) {
            map.set(origKey, {
              key: origKey,
              origName: ing.name,
              name: ing.name,
              unit: normUnit,
              origAisle: ing.aisle,
              aisle: ing.aisle,
              qty: 0,
              swapped: false,
              customPrice: null,
              storeLabel: ''
            });
          }
          map.get(origKey).qty += ing.scaledQty * persons;
        });
      });
    });

    const groups = AISLES.map(a => ({
      ...a,
      displayLabel: (a.id === 'halal_butcher' && n.filters && !n.filters.halal && a.labelNonHalal) ? a.labelNonHalal : a.label,
      items: [],
      subtotal: 0
    }));
    const groupById = Object.fromEntries(groups.map(g => [g.id, g]));

    let grandTotal = 0;
    let origGrandTotal = 0;
    let pantrySaved = 0;
    let pantryCount = 0;
    let ownedPantryCount = 0;

    for (const item of map.values()) {
      item.qty = Math.round(item.qty * 2) / 2;
      const origPack = computePackPurchase(item.origName, item.qty, item.unit);
      item.origPrice = origPack.totalPrice;

      const swap = (n.grocerySwaps || {})[item.key];
      if (swap) {
        if (swap.name && swap.name !== item.origName) {
          item.name = swap.name;
          item.swapped = true;
        }
        if (swap.aisle && groupById[swap.aisle]) {
          item.aisle = swap.aisle;
        }
        if (swap.storeLabel) {
          item.storeLabel = String(swap.storeLabel);
        }
      }

      const activePack = computePackPurchase(item.name, item.qty, item.unit);
      item.packs = activePack.packs;
      item.buyLabel = activePack.buyLabel;
      item.packPrice = activePack.packPrice;
      item.pantry = activePack.pantry;
      item.opTag = activePack.opTag || origPack.opTag;
      item.bonialSlug = activePack.bonialSlug || origPack.bonialSlug;
      item.owned = Boolean((n.pantryOwned || {})[item.key]);

      if (item.pantry) pantryCount++;
      if (item.owned) ownedPantryCount++;

      let rawPrice = activePack.totalPrice;
      if (swap && typeof swap.customPrice === 'number' && !Number.isNaN(swap.customPrice) && swap.customPrice >= 0) {
        item.customPrice = +swap.customPrice.toFixed(2);
        rawPrice = item.customPrice;
      }

      item.rawPrice = rawPrice;
      if (item.owned) {
        pantrySaved += rawPrice;
        item.price = 0;
      } else {
        item.price = rawPrice;
        origGrandTotal += item.origPrice;
        grandTotal += item.price;
      }

      const grp = groupById[item.aisle] || groups[groups.length - 1];
      if (grp) {
        grp.items.push(item);
        grp.subtotal = +(grp.subtotal + item.price).toFixed(2);
      }
    }

    groups.forEach(g => g.items.sort((a, b) => Number(a.owned) - Number(b.owned) || b.price - a.price || a.name.localeCompare(b.name, 'fr')));
    const nonEmpty = groups.filter(g => g.items.length > 0);
    nonEmpty.totalCost = +grandTotal.toFixed(2);
    nonEmpty.origTotalCost = +origGrandTotal.toFixed(2);
    nonEmpty.savings = +Math.max(0, origGrandTotal - grandTotal).toFixed(2);
    nonEmpty.pantrySaved = +pantrySaved.toFixed(2);
    nonEmpty.pantryCount = pantryCount;
    nonEmpty.ownedPantryCount = ownedPantryCount;
    nonEmpty.persons = persons;
    return nonEmpty;
  }

  function optimizeGroceryBudget(n, scaleFactor) {
    const { INGREDIENT_SWAPS, computePackPurchase } = getMealsDb();
    const groups = buildGroceryList(n, scaleFactor);
    let swappedCount = 0;
    let savedTotal = 0;

    groups.forEach(g => {
      g.items.forEach(it => {
        if (it.owned) return;
        const swaps = INGREDIENT_SWAPS[it.origName];
        if (!swaps || !swaps.length) return;
        let best = null;
        let bestPrice = it.price;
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
          savedTotal += (it.price - bestPrice);
          n.grocerySwaps[it.key] = { name: best.name, aisle: best.aisle || it.origAisle, customPrice: null, storeLabel: '' };
          swappedCount++;
        }
      });
    });

    return { swappedCount, savedTotal: +savedTotal.toFixed(2) };
  }

  async function fetchLiveFrenchPrices(opTag) {
    if (!opTag) return { items: [], error: '' };
    const cached = livePriceCache[opTag];
    if (cached && (Date.now() - cached.fetchedAt) < 15 * 60 * 1000) return cached;

    livePriceLoading[opTag] = true;
    try {
      const url = `https://prices.openfoodfacts.org/api/v1/prices?currency=EUR&location_osm_address_country=France&order_by=-date&size=18&product__categories_tags__contains=${encodeURIComponent(opTag)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('API Open Prices temporairement indisponible.');
      const data = await res.json();
      const rawItems = Array.isArray(data.items) ? data.items : [];
      const MAJOR_CHAINS = /carrefour|leclerc|lidl|intermarch|auchan|aldi|super u|hyper u|monoprix|franprix|casino|cora|match|picard|biocoop/i;

      const cleaned = [];
      const seen = new Set();
      for (const row of rawItems) {
        const price = Number(row.price);
        if (!price || price <= 0 || price > 60) continue;
        const prod = row.product || {};
        const loc = row.location || {};
        const prodName = (prod.product_name || row.product_name || '').trim();
        const storeName = (loc.osm_name || '').trim();
        if (!prodName || !storeName) continue;
        const dedupKey = `${storeName.toLowerCase()}::${price.toFixed(2)}::${prodName.slice(0, 18).toLowerCase()}`;
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);
        cleaned.push({
          price: +price.toFixed(2),
          discounted: Boolean(row.price_is_discounted),
          date: (row.date || '').slice(0, 10),
          store: storeName,
          city: (loc.osm_address_city || '').trim(),
          prod: prodName,
          brand: (prod.brands || '').split(',')[0].trim(),
          qty: (prod.quantity || '').trim(),
          isMajor: MAJOR_CHAINS.test(storeName)
        });
      }

      // Prioritize promos & major French supermarkets, then lowest reasonable price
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

  function buildPromoQuery(item, isHalal) {
    let q = (item.name || '').replace(/\(.*?\)/g, '').trim();
    if (isHalal && item.aisle === 'halal_butcher' && !/halal/i.test(q)) {
      q += ' halal';
    }
    return q;
  }

  function stopBarcodeCamera() {
    barcodeLoopActive = false;
    if (barcodeStream) {
      try { barcodeStream.getTracks().forEach(t => t.stop()); } catch (e) {}
      barcodeStream = null;
    }
  }

  /* ============================================================
     IMAGE COMPRESSION + GEMINI VISION API (CLIENT-SIDE)
     ============================================================ */
  function compressImageFile(file, maxSide = 768, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Impossible de lire cette photo.'));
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

  async function analyzeMealPhotoWithGemini(base64Jpeg, preferredModel, apiKey, goalLabel) {
    const models = [...new Set([
      preferredModel || 'gemini-3.5-flash-lite',
      'gemini-3.5-flash-lite',
      'gemini-3.8-flash',
      'gemini-2.5-flash'
    ])];

    const prompt = [
      'Tu es un coach nutritionniste sportif français ultra précis.',
      `Objectif de l'utilisateur : ${goalLabel}.`,
      'Analyse cette photo de repas ou d’aliment et estime de façon réaliste les portions visibles et les macronutriments totaux.',
      'Réponds UNIQUEMENT en JSON valide (aucun texte autour) avec exactement ce schéma :',
      '{',
      '  "dishName": "Nom court en français du plat",',
      '  "portionNote": "Ex: Assiette moyenne (~380 g)",',
      '  "kcal": 540,',
      '  "protein": 38,',
      '  "carbs": 48,',
      '  "fat": 18,',
      '  "items": [{"name": "Ingrédient", "grams": 150, "kcal": 240}],',
      '  "coachTip": "1 conseil court et bienveillant en français adapté à son objectif"',
      '}',
      'Si la photo ne contient pas de nourriture, mets dishName="Aucun plat détecté", kcal=0, protein=0, carbs=0, fat=0 et explique dans coachTip.'
    ].join('\n');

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
              temperature: 0.2,
              maxOutputTokens: 600,
              responseMimeType: 'application/json'
            }
          })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = data?.error?.message || `Erreur HTTP ${res.status}`;
          if (res.status === 400 || res.status === 401 || res.status === 403) {
            if (/API key|permission|invalid/i.test(msg)) {
              throw new Error('Clé Google AI Studio invalide ou refusée. Vérifie ta clé dans le panneau ci-dessus.');
            }
          }
          if (res.status === 429) {
            lastErr = new Error('Quota Gemini atteint pour le moment. Réessaie dans 1 minute ou bascule de modèle.');
            continue;
          }
          lastErr = new Error(msg);
          continue;
        }

        const rawText = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
        const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
        const parsed = JSON.parse(cleaned);
        return {
          modelUsed: model,
          dishName: String(parsed.dishName || 'Repas scanné'),
          portionNote: String(parsed.portionNote || 'Portion estimée'),
          kcal: Math.max(0, Math.round(Number(parsed.kcal) || 0)),
          protein: Math.max(0, Math.round(Number(parsed.protein) || 0)),
          carbs: Math.max(0, Math.round(Number(parsed.carbs) || 0)),
          fat: Math.max(0, Math.round(Number(parsed.fat) || 0)),
          items: Array.isArray(parsed.items) ? parsed.items.slice(0, 8) : [],
          coachTip: String(parsed.coachTip || '')
        };
      } catch (err) {
        if (/Clé Google AI Studio invalide/i.test(err.message)) throw err;
        lastErr = err;
      }
    }
    throw lastErr || new Error('Impossible de joindre Google AI Studio. Vérifie ta connexion.');
  }

  /* ============================================================
     OPEN FOOD FACTS (100% GRATUIT, SANS CLÉ)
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
      kcal100,
      p100,
      c100,
      f100,
      grams: 100,
      image: p.image_front_small_url || p.image_thumb_url || ''
    };
  }

  async function searchOpenFoodFacts(query) {
    const q = (query || '').trim();
    if (!q) return [];
    const isBarcode = /^\d{8,14}$/.test(q);
    if (isBarcode) {
      const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(q)}.json?fields=code,product_name,product_name_fr,generic_name_fr,brands,nutriments,image_front_small_url,image_thumb_url`);
      if (!res.ok) throw new Error('Code-barres introuvable sur Open Food Facts.');
      const data = await res.json();
      if (data.status !== 1 || !data.product) return [];
      const mapped = mapOffProduct(data.product);
      return mapped ? [mapped] : [];
    }
    const url = `https://fr.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=8&fields=code,product_name,product_name_fr,generic_name_fr,brands,nutriments,image_front_small_url,image_thumb_url`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Recherche Open Food Facts indisponible pour le moment.');
    const data = await res.json();
    const list = Array.isArray(data.products) ? data.products : [];
    return list.map(mapOffProduct).filter(Boolean).slice(0, 6);
  }

  /* ============================================================
     RENDERERS (PLAN 7J · COURSES + BUDGET/PROMOS · SCANNER)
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
    const { SLOTS } = getMealsDb();
    const todayDow = new Date().getDay();
    const dateIso = isoDateForDayIndex(selectedDayIndex);
    const isToday = selectedDayIndex === todayDow;
    const dayMeta = WEEK_ORDER.find(d => d.dayIndex === selectedDayIndex) || WEEK_ORDER[0];
    const dayPlan = n.weekPlan[selectedDayIndex] || {};
    const dayLog = getDayLog(n, dateIso);

    let plannedTotalKcal = 0, plannedTotalP = 0, plannedTotalCost = 0;
    const scaledBySlot = {};
    SLOTS.forEach(s => {
      const m = scaleMeal(getMealById(dayPlan[s.id]), targets.scaleFactor);
      scaledBySlot[s.id] = m;
      if (m) {
        plannedTotalKcal += m.kcal;
        plannedTotalP += m.p;
        plannedTotalCost += m.estCost;
      }
    });

    return `
      <!-- Diet & Budget Filters + Regenerate Week -->
      <div class="card card-compact stack-sm">
        <div class="row-between">
          <span class="eyebrow">Préférences du menu</span>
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

      <!-- 7-Day Selector -->
      <div class="day-strip">
        ${WEEK_ORDER.map(d => {
          const dIso = isoDateForDayIndex(d.dayIndex);
          const dLog = n.eatenByDate[dIso];
          const eatenCount = dLog ? Object.values(dLog.planned || {}).filter(Boolean).length : 0;
          const active = d.dayIndex === selectedDayIndex;
          const todayCls = d.dayIndex === todayDow ? 'is-today' : '';
          return `
            <button type="button" class="day-pill nutrition-day-btn ${active ? 'active' : ''} ${todayCls}" data-day="${d.dayIndex}">
              <span>${d.short}</span>
              <span class="day-dot" style="background:${eatenCount >= 4 ? 'var(--success)' : eatenCount > 0 ? 'var(--warning)' : (d.dayIndex === todayDow ? 'var(--primary)' : 'var(--border-strong)')};"></span>
            </button>
          `;
        }).join('')}
      </div>

      <!-- Day Summary Header -->
      <div class="row-between" style="padding:0 2px;">
        <div class="min-w-0">
          <div class="h3">${dayMeta.full} ${isToday ? '<span class="badge" style="margin-left:6px; font-size:10px; padding:2px 7px;">Aujourd’hui</span>' : ''}</div>
          <div class="text-xs muted tabular">~${plannedTotalKcal} kcal · ${plannedTotalP} g prot · ~${formatEuro(plannedTotalCost)}/pers</div>
        </div>
        <button id="btn-go-grocery" type="button" class="btn-ghost" style="padding:6px 10px; font-size:11px; white-space:nowrap;">🛒 Budget →</button>
      </div>

      <!-- 4 Meals of the Selected Day -->
      <div class="stack-sm">
        ${SLOTS.map(slot => {
          const meal = scaledBySlot[slot.id];
          if (!meal) return '';
          const eaten = Boolean(dayLog.planned[slot.id]);
          const expKey = `${selectedDayIndex}:${slot.id}`;
          const isOpen = expandedMeals.has(expKey);
          return `
            <article class="card card-compact meal-card ${eaten ? 'is-eaten' : ''}">
              <div class="meal-card-top">
                ${meal.img ? `
                  <button type="button" class="meal-thumb-btn meal-recipe-btn" data-exp="${expKey}" aria-label="Voir la photo et la recette de ${escapeHtml(meal.name)}">
                    <img src="${escapeHtml(meal.img)}" alt="${escapeHtml(meal.name)}" class="meal-thumb-img" loading="lazy" decoding="async" />
                  </button>
                ` : ''}
                <div class="min-w-0" style="flex:1;">
                  <div class="row-between" style="gap:6px; align-items:center; margin-bottom:4px;">
                    <span class="badge" style="font-size:10px; padding:2px 7px;">${slot.icon} ${slot.label}</span>
                    <button type="button" class="meal-check-btn ${eaten ? 'done' : ''}" data-slot="${slot.id}" title="${eaten ? 'Retirer du journal' : 'Marquer comme mangé'}">
                      ${eaten ? '✓ Mangé' : '+ Mangé'}
                    </button>
                  </div>
                  <div class="text-sm" style="font-weight:800; line-height:1.28;">${escapeHtml(meal.name)}</div>
                  <div class="meal-macros-line tabular">
                    <span style="color:var(--fg); font-weight:800;">${meal.kcal} kcal</span>
                    <span>•</span>
                    <span style="color:#4ade80; font-weight:700;">P ${meal.p}g</span>
                    <span>G ${meal.c}g</span>
                    <span>L ${meal.f}g</span>
                  </div>
                  <div class="text-xs muted tabular" style="font-size:11px; margin-top:2px;">
                    ⏱ ${meal.prepMin} min · ~${formatEuro(meal.estCost)}/pers
                  </div>
                </div>
              </div>

              <div class="row-between" style="margin-top:10px; padding-top:8px; border-top:1px solid var(--border); gap:6px;">
                <button type="button" class="btn-ghost meal-recipe-btn" data-exp="${expKey}" style="padding:6px 10px; font-size:11px; flex:1;">
                  ${isOpen ? '▲ Masquer la recette' : '📖 Photo & recette'}
                </button>
                <button type="button" class="btn-ghost meal-swap-btn" data-slot="${slot.id}" style="padding:6px 10px; font-size:11px;">
                  🎲 Changer
                </button>
              </div>

              ${isOpen ? `
                <div class="subpanel stack-sm" style="margin-top:10px; padding:10px;">
                  ${meal.img ? `<img src="${escapeHtml(meal.img)}" alt="${escapeHtml(meal.name)}" class="meal-hero-photo" loading="lazy" decoding="async" />` : ''}
                  <div class="eyebrow" style="font-size:10px;">Ingrédients (dosés pour 1 pers.)</div>
                  <ul class="meal-ing-list">
                    ${meal.ingredients.map(ing => `
                      <li>
                        <span>${escapeHtml(ing.name)}</span>
                        <strong class="tabular">${escapeHtml(formatQty(ing.scaledQty, ing.unit))}</strong>
                      </li>
                    `).join('')}
                  </ul>
                  <div class="eyebrow" style="font-size:10px; margin-top:4px;">Préparation rapide</div>
                  <ol class="meal-steps-list">
                    ${meal.steps.map(st => `<li>${escapeHtml(st)}</li>`).join('')}
                  </ol>
                </div>
              ` : ''}
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderGrocerySubTab(ctx, n, targets) {
    const { INGREDIENT_SWAPS, PROMO_STORES, computePackPurchase } = getMealsDb();
    const groups = buildGroceryList(n, targets.scaleFactor);
    const totalItems = groups.reduce((s, g) => s + g.items.length, 0);
    const checkedItems = groups.reduce((s, g) => s + g.items.filter(it => n.groceryChecked[it.key]).length, 0);
    const persons = groups.persons;
    const totalCost = groups.totalCost;
    const budgetTarget = n.groceryScope === '3days' ? Math.round((n.weeklyBudget * 3) / 7) : n.weeklyBudget;
    const diffBudget = +(budgetTarget - totalCost).toFixed(2);
    const budgetPct = budgetTarget > 0 ? Math.min(100, Math.round((totalCost / budgetTarget) * 100)) : 0;
    const overBudget = totalCost > budgetTarget;
    const swapCount = Object.keys(n.grocerySwaps || {}).length;
    const allPantryOwned = groups.pantryCount > 0 && groups.ownedPantryCount >= groups.pantryCount;

    return `
      <!-- 1. BUDGET & HOUSEHOLD CARD -->
      <section class="card card-compact stack-sm">
        <div class="row-between">
          <div>
            <div class="eyebrow">Budget caisse (packs réels)</div>
            <div class="h3 tabular" style="margin-top:2px;">
              ~${formatEuro(totalCost)} <span class="muted" style="font-size:12px; font-weight:700;">/ ${budgetTarget} €</span>
            </div>
          </div>
          <span class="badge ${overBudget ? 'badge-warning' : 'badge-success'} tabular">
            ${overBudget ? `+${formatEuro(Math.abs(diffBudget))} au-dessus` : `−${formatEuro(diffBudget)} sous budget ✓`}
          </span>
        </div>

        <div class="macro-mini-track" style="height:9px;">
          <div class="macro-mini-fill" style="width:${budgetPct}%; background:${overBudget ? 'var(--warning)' : 'var(--success)'};"></div>
        </div>

        <div class="row-between text-xs muted tabular" style="flex-wrap:wrap; gap:4px;">
          <span>${persons > 1 ? `Soit ~${formatEuro(totalCost / persons)} / pers.` : 'Vrais formats vendus en magasin'}</span>
          ${(groups.savings > 0 || groups.pantrySaved > 0) ? `
            <span class="text-success" style="font-weight:800;">
              ${groups.savings > 0 ? `💸 −${formatEuro(groups.savings)}` : ''}${groups.savings > 0 && groups.pantrySaved > 0 ? ' · ' : ''}${groups.pantrySaved > 0 ? `🏠 −${formatEuro(groups.pantrySaved)} placard` : ''}
            </span>
          ` : `<span>Appuie sur 🏷️ pour prix réels</span>`}
        </div>

        <!-- Household & Budget Steppers -->
        <div class="grid-2" style="gap:8px; margin-top:2px;">
          <div class="subpanel stack-sm" style="padding:8px; gap:5px;">
            <span class="text-xs muted" style="font-weight:700; font-size:11px;">👥 Personnes</span>
            <div class="stepper" style="padding:3px;">
              <button id="btn-pers-minus" type="button" class="stepper-btn" style="width:28px; height:28px; font-size:15px;">−</button>
              <span class="stepper-val tabular" style="font-size:13px; min-width:44px;">${persons} pers.</span>
              <button id="btn-pers-plus" type="button" class="stepper-btn" style="width:28px; height:28px; font-size:15px;">+</button>
            </div>
          </div>
          <div class="subpanel stack-sm" style="padding:8px; gap:5px;">
            <span class="text-xs muted" style="font-weight:700; font-size:11px;">💰 Budget / sem.</span>
            <div class="stepper" style="padding:3px;">
              <button id="btn-budget-minus" type="button" class="stepper-btn" style="width:28px; height:28px; font-size:15px;">−</button>
              <span class="stepper-val tabular" style="font-size:13px; min-width:44px;">${n.weeklyBudget} €</span>
              <button id="btn-budget-plus" type="button" class="stepper-btn" style="width:28px; height:28px; font-size:15px;">+</button>
            </div>
          </div>
        </div>

        <!-- 1-tap Pantry Toggle + Budget Optimizer -->
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button id="btn-toggle-pantry-all" type="button" class="btn-ghost" style="flex:1; padding:8px 9px; font-size:11.5px; ${allPantryOwned ? 'border-color:rgba(56,189,248,0.6); color:#7dd3fc;' : ''}">
            ${allPantryOwned ? '🏠 Placards exclus (0 €) ✓' : `🏠 J’ai déjà mes placards (${groups.pantryCount})`}
          </button>
        </div>

        <div style="display:flex; gap:6px;">
          <button id="btn-optimize-budget" type="button" class="btn ${overBudget ? 'btn-primary' : 'btn-ghost'}" style="flex:1; padding:9px 10px; font-size:12px;">
            ⚡ Optimiser mon budget (éco + Halal)
          </button>
          ${swapCount > 0 ? `
            <button id="btn-reset-swaps" type="button" class="btn-ghost" style="padding:9px 10px; font-size:11px; white-space:nowrap;" title="Rétablir tous les articles d'origine">
              ↩ (${swapCount})
            </button>
          ` : ''}
        </div>

        ${lastBudgetToast ? `<div class="coach-banner badge-success" style="font-size:11.5px;">${escapeHtml(lastBudgetToast)}</div>` : ''}
      </section>

      <!-- 2. PROMO CATALOGS & LIVE SEARCH -->
      <section class="card card-compact stack-sm">
        <div class="row-between">
          <div>
            <div class="eyebrow">Tickets réels France + Catalogues</div>
            <div class="h3">🏷️ Vrais prix & Promos (Bonial…)</div>
          </div>
          <button id="btn-toggle-promo-bar" type="button" class="btn-ghost" style="padding:5px 9px; font-size:11px;">
            ${promoCatalogOpen ? '▲ Fermer' : 'Aide ▾'}
          </button>
        </div>

        <div style="display:flex; gap:6px;">
          <input id="input-promo-search" type="text" class="form-input" style="padding:8px 10px; font-size:12px;" placeholder="Ex. miel, poulet halal, skyr, riz…" />
          <button id="btn-promo-search-go" type="button" class="btn-ghost" style="white-space:nowrap; background:var(--primary); border-color:var(--primary); color:#fff; padding:0 12px; font-size:12px;">
            🔎 Bonial
          </button>
        </div>

        <div class="promo-chips-row">
          ${PROMO_STORES.map(st => `
            <a href="${st.homeUrl}" target="_blank" rel="noopener noreferrer" class="promo-store-link">
              <span>${st.icon}</span>
              <span>${escapeHtml(st.name)}</span>
            </a>
          `).join('')}
        </div>

        ${promoCatalogOpen ? `
          <div class="subpanel text-xs muted" style="font-size:11.5px; line-height:1.45;">
            💡 Appuie sur <strong>🏷️</strong> à droite de n’importe quel article (ex. <em>Miel</em>, <em>Skyr</em>, <em>Poulet</em>) pour charger <strong>en direct les vrais prix relevés sur tickets en France</strong> (Carrefour, Leclerc, Lidl, Intermarché…) + ouvrir les catalogues Bonial en 1 clic ! Appuie sur <strong>🏠</strong> si tu as déjà l’article dans ton placard (0 €).
          </div>
        ` : ''}
      </section>

      <!-- 3. SCOPE + SHARE CONTROLS -->
      <div class="card card-compact stack-sm">
        <div class="row-between">
          <div class="text-xs muted tabular" style="font-weight:700;">${checkedItems} / ${totalItems} articles dans ton panier</div>
          <span class="badge ${checkedItems === totalItems && totalItems > 0 ? 'badge-success' : ''}">${Math.round(totalItems ? (checkedItems / totalItems) * 100 : 0)} %</span>
        </div>

        <div class="grid-2" style="gap:6px;">
          <button type="button" class="chip grocery-scope-btn ${n.groceryScope === 'week' ? 'active' : ''}" data-scope="week" style="padding:8px; text-align:center;">📅 Semaine (7 jours)</button>
          <button type="button" class="chip grocery-scope-btn ${n.groceryScope === '3days' ? 'active' : ''}" data-scope="3days" style="padding:8px; text-align:center;">⚡ 3 prochains jours</button>
        </div>

        <div class="grid-2" style="gap:6px;">
          <button id="btn-share-grocery" type="button" class="btn btn-primary" style="padding:10px; font-size:12px;">📋 Copier / Partager</button>
          <button id="btn-uncheck-grocery" type="button" class="btn-ghost" style="padding:10px; font-size:12px;">↺ Tout décocher</button>
        </div>
      </div>

      <!-- 4. AISLES (INCLUDING DEDICATED 🕌 BOUCHERIE HALAL) -->
      ${groups.map(group => `
        <section class="card card-compact stack-sm ${group.id === 'halal_butcher' ? 'aisle-halal-card' : ''}">
          <div class="row-between">
            <div class="text-sm" style="font-weight:800;">${escapeHtml(group.displayLabel)}</div>
            <span class="text-xs muted tabular" style="font-weight:700;">
              ${formatEuro(group.subtotal)} · ${group.items.filter(it => n.groceryChecked[it.key]).length}/${group.items.length}
            </span>
          </div>
          <div class="stack-sm" style="gap:6px;">
            ${group.items.map(it => {
              const checked = Boolean(n.groceryChecked[it.key]);
              const isSwapOpen = activeGroceryPanel && activeGroceryPanel.key === it.key && activeGroceryPanel.mode === 'swap';
              const isPromoOpen = activeGroceryPanel && activeGroceryPanel.key === it.key && activeGroceryPanel.mode === 'promo';
              const swaps = INGREDIENT_SWAPS[it.origName] || [];
              const promoQ = buildPromoQuery(it, n.filters.halal);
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
                          ${it.storeLabel ? `<span class="store-source-tag">${escapeHtml(it.storeLabel)}</span>` : ''}
                        </div>
                        <div class="text-xs muted tabular" style="font-size:11px;">
                          ${it.owned
                            ? `<span>Déjà en stock · <strong style="color:#7dd3fc;">0,00 €</strong></span>`
                            : `<span><strong>${escapeHtml(it.buyLabel)}</strong>${showNeedHint ? ` <span style="opacity:0.75;">(recette : ${escapeHtml(needText)})</span>` : ''} · <strong style="color:${it.customPrice !== null ? '#4ade80' : 'var(--fg)'};">${it.customPrice !== null ? '🏷️ ' : '~'}${formatEuro(it.price)}</strong></span>`
                          }
                        </div>
                      </div>
                    </button>
                    <div class="grocery-item-actions">
                      ${it.pantry ? `<button type="button" class="grocery-mini-btn pantry-mini-btn ${it.owned ? 'active' : ''}" data-gkey="${escapeHtml(it.key)}" title="${it.owned ? 'Remettre dans la liste à acheter' : 'Déjà dans mon placard (0 €)'}">🏠</button>` : ''}
                      <button type="button" class="grocery-mini-btn ${isSwapOpen ? 'active' : ''}" data-action="swap" data-gkey="${escapeHtml(it.key)}" title="Remplacer l'article ou modifier le prix">🔄</button>
                      <button type="button" class="grocery-mini-btn ${isPromoOpen ? 'active' : ''}" data-action="promo" data-gkey="${escapeHtml(it.key)}" data-optag="${escapeHtml(it.opTag || '')}" title="Voir les vrais prix relevés en France & promos Bonial">🏷️</button>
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
                        <div class="text-xs muted" style="font-weight:700; font-size:11px;">Ou personnaliser (autre article / vrai prix en rayon) :</div>
                        <div style="display:flex; gap:6px;">
                          <input type="text" class="form-input custom-swap-name" style="padding:7px 9px; font-size:12px; flex:1;" value="${escapeHtml(it.name)}" placeholder="Nom du produit…" />
                          <input type="number" step="0.05" min="0" max="500" class="form-input tabular custom-swap-price" style="width:76px; padding:7px 8px; font-size:12px;" value="${it.rawPrice.toFixed(2)}" placeholder="€" />
                        </div>
                        <div style="display:flex; gap:6px;">
                          <button type="button" class="btn btn-primary apply-custom-swap-btn" data-gkey="${escapeHtml(it.key)}" data-aisle="${escapeHtml(it.aisle)}" style="flex:1; padding:8px; font-size:11.5px;">✓ Appliquer</button>
                          ${(it.swapped || it.customPrice !== null) ? `
                            <button type="button" class="btn-ghost restore-item-btn" data-gkey="${escapeHtml(it.key)}" style="padding:8px 10px; font-size:11.5px;">↩ Origine</button>
                          ` : ''}
                        </div>
                      </div>
                    </div>
                  ` : ''}

                  ${isPromoOpen ? `
                    <div class="grocery-drawer stack-sm">
                      <div class="row-between">
                        <span class="eyebrow" style="font-size:10px;">🧾 Vrais prix France · ${escapeHtml(it.name)}</span>
                        <button type="button" class="text-xs muted close-gdrawer-btn" style="font-weight:700;">✕</button>
                      </div>

                      <!-- LIVE OPEN PRICES FRANCE TICKETS -->
                      ${isLiveLoading ? `
                        <div class="text-xs muted" style="padding:6px 0;">⏳ Recherche des derniers tickets Carrefour, Leclerc, Lidl, Intermarché…</div>
                      ` : liveState && liveState.items && liveState.items.length ? `
                        <div class="stack-sm" style="gap:5px;">
                          ${liveState.items.slice(0, 4).map(tk => {
                            const totalForPacks = +(tk.price * it.packs).toFixed(2);
                            const shortStore = tk.store.replace(/^Centre commercial\s+/i, '').slice(0, 20);
                            return `
                              <div class="live-ticket-row ${tk.discounted ? 'is-promo' : ''}">
                                <div class="min-w-0" style="flex:1;">
                                  <div class="text-xs truncate" style="font-weight:800; color:var(--fg);">
                                    ${tk.discounted ? `<span class="live-promo-pill">PROMO</span>` : ''}${escapeHtml(tk.prod)}${tk.qty ? ` · ${escapeHtml(tk.qty)}` : ''}
                                  </div>
                                  <div class="text-xs muted truncate" style="font-size:10.5px;">
                                    ${escapeHtml(shortStore)}${tk.city ? ` (${escapeHtml(tk.city)})` : ''} · ${escapeHtml(tk.date)}
                                  </div>
                                </div>
                                <button type="button" class="btn-ghost apply-live-price-btn tabular"
                                  data-gkey="${escapeHtml(it.key)}"
                                  data-aisle="${escapeHtml(it.aisle)}"
                                  data-name="${escapeHtml(it.name)}"
                                  data-price="${totalForPacks.toFixed(2)}"
                                  data-store="${escapeHtml(shortStore)}"
                                  style="padding:5px 8px; font-size:11px; white-space:nowrap; border-color:rgba(34,197,94,0.5); color:#4ade80;">
                                  ${formatEuro(tk.price)} ✓
                                </button>
                              </div>
                            `;
                          }).join('')}
                        </div>
                        <div class="text-xs muted" style="font-size:10px;">
                          Source : tickets de caisse réels Open Prices France${it.packs > 1 ? ` (×${it.packs} packs appliqués au clic)` : ''}.
                        </div>
                      ` : `
                        <div class="text-xs muted" style="font-size:11px;">
                          ${liveState && liveState.error ? escapeHtml(liveState.error) : 'Aucun ticket récent trouvé pour cette catégorie — consulte les catalogues promos ci-dessous.'}
                        </div>
                      `}

                      <div class="eyebrow" style="font-size:10px; padding-top:6px; border-top:1px solid var(--border);">Catalogues promos en cours</div>
                      <div class="promo-chips-row">
                        ${PROMO_STORES.map(st => `
                          <a href="${st.searchUrl(promoQ, it.bonialSlug)}" target="_blank" rel="noopener noreferrer" class="promo-store-link">
                            <span>${st.icon}</span>
                            <span>${escapeHtml(st.name)} ↗</span>
                          </a>
                        `).join('')}
                        <a href="https://www.google.com/search?q=${encodeURIComponent(promoQ + ' promo prix')}" target="_blank" rel="noopener noreferrer" class="promo-store-link">
                          <span>🔍</span>
                          <span>Google Promos ↗</span>
                        </a>
                      </div>
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </section>
      `).join('')}
    `;
  }

  function renderScannerSubTab(ctx, n, targets) {
    const apiKey = getLocalGeminiKey();
    const hasKey = apiKey.length > 10;
    const hasBarcodeApi = typeof window !== 'undefined' && 'BarcodeDetector' in window;
    const todayIso = ctx.todayIsoKey();
    const todayDow = new Date().getDay();
    const todayLog = getDayLog(n, todayIso);
    const { SLOTS } = getMealsDb();

    const plannedTodayItems = SLOTS.filter(s => todayLog.planned[s.id]).map(s => {
      const m = scaleMeal(getMealById((n.weekPlan[todayDow] || {})[s.id]), targets.scaleFactor);
      return m ? { slotId: s.id, label: s.label, icon: s.icon, ...m } : null;
    }).filter(Boolean);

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
          Prends ton assiette en photo : Gemini Vision estime les calories, protéines, glucides et lipides automatiquement (photo compressée ~90 Ko).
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
              ${photoAnalysis.items && photoAnalysis.items.length ? `
                <div class="text-xs muted" style="padding-top:4px;">
                  ${photoAnalysis.items.map(it => `${escapeHtml(it.name)} (~${Math.round(Number(it.grams) || 0)}g · ${Math.round(Number(it.kcal) || 0)} kcal)`).join(' · ')}
                </div>
              ` : ''}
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
                  ${[50, 100, 150, 200].map(g => `
                    <button type="button" class="chip off-gram-btn ${offSelected.grams === g ? 'active' : ''}" data-grams="${g}" style="padding:4px 8px; font-size:11px;">${g}g</button>
                  `).join('')}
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
                <button type="button" class="btn-ghost remove-planned-btn" data-slot="${it.slotId}" style="padding:5px 8px; font-size:11px; color:#f87171;" title="Retirer">✕</button>
              </div>
            `).join('')}
            ${todayLog.extras.map(ex => `
              <div class="subpanel row-between" style="padding:9px 10px;">
                <div class="min-w-0">
                  <div class="text-xs truncate" style="font-weight:800;">${ex.source === 'gemini' ? '📸' : ex.source === 'off' ? '🏷️' : '➕'} ${escapeHtml(ex.name)}</div>
                  <div class="text-xs muted tabular" style="font-size:11px;">${ex.kcal} kcal · P ${ex.p}g · G ${ex.c}g · L ${ex.f}g</div>
                </div>
                <button type="button" class="btn-ghost remove-extra-btn" data-eid="${escapeHtml(ex.id)}" style="padding:5px 8px; font-size:11px; color:#f87171;" title="Supprimer">🗑️</button>
              </div>
            `).join('')}
          </div>
        `}
      </section>
    `;
  }

  /* ============================================================
     MAIN RENDER ENTRYPOINT
     ============================================================ */
  function renderNutritionView(ctx) {
    stopBarcodeCamera();
    const n = ensureNutritionState(ctx.appState);
    const targets = computeMacroTargets(ctx);
    const goal = ctx.getActiveGoal();
    const goalShort = goal.short || goal.label || 'Objectif';
    const todayDow = new Date().getDay();
    const todayIso = ctx.todayIsoKey();
    const todayConsumed = computeDayConsumed(n, todayDow, todayIso, targets.scaleFactor);
    const remainKcal = targets.targetKcal - todayConsumed.kcal;

    ctx.headerTitleEl.textContent = 'Repas';
    ctx.headerSubtitleEl.textContent = `${goalShort} · ${targets.targetKcal} kcal/j`;
    ctx.setNavState('nutrition', true);

    ctx.mainEl.innerHTML = `
      <!-- HERO DAILY MACROS CARD -->
      <section class="card stack-sm">
        <div class="row-between">
          <div>
            <div class="eyebrow">Bilan du jour · ${escapeHtml(goalShort)}</div>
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

      <!-- SUB-TAB SWITCHER -->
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
    // Subtab switcher
    document.querySelectorAll('.subtab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeSubTab = btn.dataset.subtab;
        lastBudgetToast = '';
        renderNutritionView(ctx);
      });
    });

    /* --- PLAN 7J EVENTS --- */
    if (activeSubTab === 'plan') {
      document.querySelectorAll('.diet-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.filter;
          n.filters[key] = !n.filters[key];
          n.weekPlan = generateWeekPlan(n.filters, n.weekPlan);
          n.groceryChecked = {};
          n.grocerySwaps = {};
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      const regenBtn = document.getElementById('btn-regen-week');
      if (regenBtn) {
        regenBtn.addEventListener('click', () => {
          n.weekPlan = generateWeekPlan(n.filters, n.weekPlan);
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

    /* --- GROCERY + BUDGET + SWAPS + PROMOS EVENTS --- */
    if (activeSubTab === 'grocery') {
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
          const groups = buildGroceryList(n, targets.scaleFactor);
          const turnOff = groups.pantryCount > 0 && groups.ownedPantryCount >= groups.pantryCount;
          groups.forEach(g => {
            g.items.forEach(it => {
              if (!it.pantry) return;
              if (turnOff) delete n.pantryOwned[it.key];
              else n.pantryOwned[it.key] = true;
            });
          });
          lastBudgetToast = turnOff
            ? '🛒 Tous les produits de placard ont été remis dans la liste à acheter.'
            : '🏠 Placards exclus (miel, huile, avoine, riz…) : ton budget affiche uniquement le frais à acheter !';
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      const optBtn = document.getElementById('btn-optimize-budget');
      if (optBtn) {
        optBtn.addEventListener('click', () => {
          const res = optimizeGroceryBudget(n, targets.scaleFactor);
          if (res.swappedCount > 0) {
            lastBudgetToast = `⚡ ${res.swappedCount} article(s) optimisés en mode éco/Halal (−${formatEuro(res.savedTotal)} économisés) !`;
          } else {
            lastBudgetToast = '✓ Ta liste est déjà au tarif le plus économique ! Active aussi « 💸 Petit budget » dans Menu 7j.';
          }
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

      const togglePromoBar = document.getElementById('btn-toggle-promo-bar');
      if (togglePromoBar) {
        togglePromoBar.addEventListener('click', () => {
          promoCatalogOpen = !promoCatalogOpen;
          renderNutritionView(ctx);
        });
      }

      const promoSearchBtn = document.getElementById('btn-promo-search-go');
      const promoSearchInput = document.getElementById('input-promo-search');
      const openPromoSearch = () => {
        const q = (promoSearchInput?.value || '').trim();
        const slug = q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        const url = slug
          ? `https://www.bonial.fr/Promos/${encodeURIComponent(slug)}`
          : 'https://www.bonial.fr/Categories/Supermarches';
        window.open(url, '_blank', 'noopener,noreferrer');
      };
      if (promoSearchBtn) promoSearchBtn.addEventListener('click', openPromoSearch);
      if (promoSearchInput) {
        promoSearchInput.addEventListener('keydown', e => {
          if (e.key === 'Enter') { e.preventDefault(); openPromoSearch(); }
        });
      }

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

      document.querySelectorAll('.apply-live-price-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.gkey;
          const price = Number(btn.dataset.price);
          const store = btn.dataset.store || '';
          const name = btn.dataset.name || '';
          if (Number.isNaN(price) || price < 0) return;
          delete n.pantryOwned[key];
          n.grocerySwaps[key] = {
            name,
            aisle: btn.dataset.aisle,
            customPrice: +price.toFixed(2),
            storeLabel: store
          };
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
          n.grocerySwaps[key] = {
            name: btn.dataset.swname,
            aisle: btn.dataset.swaisle,
            customPrice: null,
            storeLabel: ''
          };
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
          const groups = buildGroceryList(n, targets.scaleFactor);
          const scopeLbl = n.groceryScope === '3days' ? '3 prochains jours' : 'Semaine (7 jours)';
          const lines = [
            `🛒 LISTE DE COURSES FORGE (${scopeLbl} · ${groups.persons} pers.)`,
            `💰 Estimé caisse (packs réels) : ~${formatEuro(groups.totalCost)} (Budget : ${n.weeklyBudget} €/sem)`,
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
            if (navigator.share) {
              await navigator.share({ title: 'Liste de courses FORGE', text });
              return;
            }
            if (navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(text);
              shareBtn.textContent = '✓ Liste copiée !';
              setTimeout(() => { shareBtn.textContent = '📋 Copier / Partager'; }, 2000);
              return;
            }
          } catch (e) {}
        });
      }
    }

    /* --- SCANNER & JOURNAL EVENTS --- */
    if (activeSubTab === 'scanner') {
      const toggleKeyBtn = document.getElementById('btn-toggle-gemini-key');
      if (toggleKeyBtn) {
        toggleKeyBtn.addEventListener('click', () => {
          keyPanelOpen = !keyPanelOpen;
          renderNutritionView(ctx);
        });
      }

      const eyeBtn = document.getElementById('btn-toggle-key-eye');
      if (eyeBtn) {
        eyeBtn.addEventListener('click', () => {
          showKeyPlain = !showKeyPlain;
          renderNutritionView(ctx);
        });
      }

      document.querySelectorAll('.gemini-model-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          n.geminiModel = btn.dataset.model;
          ctx.saveState();
          renderNutritionView(ctx);
        });
      });

      const saveKeyBtn = document.getElementById('btn-save-gemini-key');
      if (saveKeyBtn) {
        saveKeyBtn.addEventListener('click', () => {
          const inp = document.getElementById('input-gemini-key');
          setLocalGeminiKey(inp ? inp.value : '');
          keyPanelOpen = false;
          photoError = '';
          renderNutritionView(ctx);
        });
      }

      const clearKeyBtn = document.getElementById('btn-clear-gemini-key');
      if (clearKeyBtn) {
        clearKeyBtn.addEventListener('click', () => {
          setLocalGeminiKey('');
          keyPanelOpen = true;
          renderNutritionView(ctx);
        });
      }

      const handlePhotoFile = async (file) => {
        if (!file) return;
        const apiKey = getLocalGeminiKey();
        if (!apiKey) {
          keyPanelOpen = true;
          photoError = 'Ajoute d’abord ta clé Google AI Studio juste au-dessus pour activer l’analyse photo IA.';
          renderNutritionView(ctx);
          return;
        }
        photoBusy = true;
        photoError = '';
        renderNutritionView(ctx);
        try {
          const comp = await compressImageFile(file, 768, 0.8);
          const gObj = ctx.getActiveGoal();
          const goalLabel = gObj.short || gObj.label || 'Sèche';
          const result = await analyzeMealPhotoWithGemini(comp.base64, n.geminiModel, apiKey, goalLabel);
          photoAnalysis = {
            ...result,
            previewUrl: comp.dataUrl,
            sizeKb: comp.sizeKb
          };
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
      if (discardPhotoBtn) {
        discardPhotoBtn.addEventListener('click', () => {
          photoAnalysis = null;
          renderNutritionView(ctx);
        });
      }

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

      // Open Food Facts search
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
          if (offResults.length === 1) {
            offSelected = { ...offResults[0] };
          } else if (offResults.length === 0) {
            offError = 'Aucun produit trouvé. Essaie un autre nom ou code-barres.';
          }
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
      if (offInput) {
        offInput.addEventListener('keydown', e => {
          if (e.key === 'Enter') { e.preventDefault(); runOffSearch(); }
        });
      }

      document.querySelectorAll('.off-pick-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const prod = offResults[Number(btn.dataset.idx)];
          if (prod) {
            offSelected = { ...prod };
            renderNutritionView(ctx);
          }
        });
      });

      const clearOffSel = document.getElementById('btn-clear-off-sel');
      if (clearOffSel) {
        clearOffSel.addEventListener('click', () => {
          offSelected = null;
          renderNutritionView(ctx);
        });
      }

      document.querySelectorAll('.off-gram-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          if (!offSelected) return;
          offSelected.grams = Number(btn.dataset.grams) || 100;
          renderNutritionView(ctx);
        });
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
          offSelected = null;
          offResults = [];
          offQuery = '';
          syncDailyHabitsFromNutrition(ctx, targets);
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      // Live Camera BarcodeDetector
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
      if (stopCamBtn && camBox) {
        stopCamBtn.addEventListener('click', () => {
          stopBarcodeCamera();
          camBox.classList.add('hidden');
        });
      }

      // Quick Manual Add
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
            kcal,
            p,
            c: Math.max(0, Math.round((kcal - p * 4) * 0.55 / 4)),
            f: Math.max(0, Math.round((kcal - p * 4) * 0.45 / 9)),
            source: 'manual'
          });
          syncDailyHabitsFromNutrition(ctx, targets);
          ctx.saveState();
          renderNutritionView(ctx);
        });
      }

      // Remove Journal Entries
      document.querySelectorAll('.remove-planned-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const log = getDayLog(n, ctx.todayIsoKey());
          delete log.planned[btn.dataset.slot];
          ctx.saveState();
          renderNutritionView(ctx);
        });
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
    generateWeekPlan,
    buildGroceryList,
    optimizeGroceryBudget,
    scaleMeal,
    renderNutritionView,
    stopBarcodeCamera
  };
})();
