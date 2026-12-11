// ─── Single source of truth for profile, budget and daily targets ────────────
// Every "within / over budget" label, every daily target and every default
// profile value in the app is read from here. Change a number once, here.

/** The program started on Monday 9 Nov 2026. Programme weeks are counted from here. */
export const PROGRAM_START = '2026-11-09';

/**
 * Food budget in ₹ per month. Round 3 (owner): ₹6,000 is a ceiling, not a target;
 * among plans that pass the safety rules and nutrient adequacy, the solver picks
 * the cheapest. `planningMax` is the most a plan may cost at the DEFAULT prices:
 * 10% under the ceiling, so a uniform 10% rise in prices (a year of food
 * inflation, or a dearer shop) still fits inside ₹6,000. Item prices are
 * estimates (±15% each), but item errors partly cancel; a shift across the
 * board is the realistic risk. Supplements are costed separately.
 * Dec 2026 (owner): raised to ₹5,650 to add 3 boiled eggs a day (see PRIORITY_FLOORS); the headroom for a price rise is now ~6%, not 10%.
 * Dec 2026 (owner): cost is not a concern; planningMax raised to the ₹6,000 ceiling (no price-rise headroom).
 */
export const BUDGET = {
  max: 6000,
  planningMax: 6000,
} as const;

/**
 * Variety and balance rules (Round 3). They shape how the solver builds the default
 * week; they are design choices, not health limits, and not rules to follow when
 * eating (see FLEXIBILITY). No guideline caps dairy for adults.
 * • Dairy must not carry the diet (owner). The solver minimises milk + curd right
 *   after nutrient adequacy and before cost (scripts/solve-plans.ts, stage 2), so
 *   dairy is as low as the nutrient targets and fibre caps allow. A fixed cap was
 *   tried first: the vegetarian plan was infeasible below ~1,100 g a day (with less
 *   dairy, the calories must come from atta, rice and pulses, which break the fibre
 *   caps). `milkCurdMaxG` is only a backstop.
 * • Variety: no single food gives more than 25% of a week's energy, so the cheapest
 *   plan can't lean on a few foods; every menu item keeps its minimum portion.
 * • Soya chunks ≤ 50 g a day.
 */
export const PLAN_RULES = {
  milkCurdMaxG: 1100,
  foodEnergyShareMax: 0.25,
  soyaMaxG: 50,
  /** Dec 2026 (owner): the office curd (lunch + Meal 3) is the same weight every weekday. */
  officeCurdSameDaily: true,
} as const;

/**
 * Dec 2026 (owner): flexible, not strict. Calorie and macro numbers are GUIDELINES.
 * What matters, in order: adequate protein, nutritional balance, sustainability and
 * real-world convenience, not hitting a number to the gram. The only fixed rule is
 * the diet pattern (DIET): vegetarian + eggs.
 *
 * In the solver every target below is a soft goal priced in ₹ a month (it can be
 * missed if the alternative is worse); only food safety (upper limits, saturated fat),
 * the budget, the diet pattern and each item's portion range stay hard.
 * Priorities kept from the earlier round: 1 gut health, 2 hair health, 3 overall
 * health, 4 bulking. `weights[tier]` is the ₹ a month per 100% a floor is missed.
 * Hair floors are the 3-egg plan's weekly averages (solved at up to 2,700 kcal,
 * Dec 2026); overall floors are the RDA/AI of every other planned nutrient; bulking
 * is that plan's protein.
 */
export const PRIORITY_FLOORS = {
  gut: {
    fibreDayMinG: 49.58,
    curdAvgMinG: 588,
    pulsesAvgMinG: 106,
    pulses: ['moongDal', 'toorDal', 'rajma', 'kalaChana', 'soyaChunks', 'besan', 'sattu', 'roastedChana'],
  },
  /** Weekly averages; protein in g, the rest in their nutrient units. */
  hair: {
    protein: 113.9, iron: 20.75, zinc: 17.68, selenium: 164.5, b12: 5.87, vitA: 931, vitE: 14.99,
    ala: 1.07, riboflavin: 2.5, folate: 628, niacin: 38.16, b6: 2.63, copper: 4.22,
  },
  bulking: { proteinAvgMinG: 123.2 },
  /** ₹ a month per 100% short of a floor (each 1% short = weight / 100). */
  weights: { gut: 1e8, hair: 1e7, overall: 1e6, bulking: 1e5 },
} as const;

/** The one fixed rule (owner): vegetarian + eggs. No meat, poultry, fish or seafood. */
export const DIET = {
  pattern: 'Vegetarian + eggs',
  /** Grocery categories a food may come from (lib/data/foods.ts). */
  allowedCategories: ['Dairy', 'Pulses & soya', 'Grains & flours', 'Nuts & seeds', 'Fruit', 'Vegetables', 'Fats & oils', 'Eggs'],
  excluded: ['meat', 'poultry', 'fish', 'seafood', 'gelatin'],
} as const;

/**
 * How far the guidelines stretch (owner, Dec 2026).
 * • `dayTolerance`: a single day may sit this far outside the kcal / protein / fat /
 *   fibre guidelines (portions, eating out, a treat). The solver keeps the planned days
 *   inside it; tests check it.
 * • `weekTolerance`: the weekly average should stay this close to the guideline band.
 * • `proteinMinG`: adequate protein, the one number worth protecting: ~1.6 g/kg, where
 *   the benefit for muscle gain levels off (Morton 2018). Aim for it on most days.
 */
export const GUIDELINES = {
  dayTolerance: 0.1,
  weekTolerance: 0.05,
  proteinMinG: 100,
  /** ₹ a month per 100% a planned day sits outside a kcal / protein / fat / fibre band. */
  bandWeight: 1e6,
} as const;

/** True if `v` is inside [lo, hi] widened by `tol` (default GUIDELINES.dayTolerance). Pass lo = null for a ceiling only. */
export function withinGuideline(v: number, lo: number | null, hi: number, tol: number = GUIDELINES.dayTolerance): boolean {
  return (lo === null || v >= lo * (1 - tol)) && v <= hi * (1 + tol);
}

/** Everyday flexibility, shown in the app (Nutrition page) and kept in step with GUIDELINES. */
export const FLEXIBILITY = {
  portionSwingPct: 20,
  outsideMealsPerWeek: 3,
  treatKcalSharePct: 10,
  rules: [
    {
      title: 'Swap foods freely',
      body: 'Like for like: any pulse for another pulse, paneer ↔ tofu ↔ eggs, atta ↔ rice ↔ millet, any seasonal fruit or vegetable. Each meal lists easy swaps; the weekly balance matters more than any single food.',
    },
    {
      title: 'Portions can move',
      body: 'Eat to appetite: ±20% on any day is fine. A bigger lunch and a lighter dinner, or the other way round, evens out over the week.',
    },
    {
      title: 'Eating out is fine',
      body: 'Up to about 3 meals a week from outside. Pick a protein first (dal, chana, rajma, paneer, egg dishes, curd or raita), add roti or rice, and some vegetables. No meat or fish.',
    },
    {
      title: 'Treats have a place',
      body: 'Sweets, snacks or a dessert up to about 10% of the week’s calories (≈ 250 kcal a day on average, or 1–2 bigger treats a week). No need to compensate the next day.',
    },
    {
      title: 'Mix and match meals',
      body: 'Any lunch on any weekday, dinners in any order, weekend meals on weekdays and vice versa. Skip Meal 3 on a busy day and eat a little more at dinner.',
    },
    {
      title: 'Numbers are guides',
      body: 'Calories, protein, fat and fibre are guidelines. Within ~10% on a day and close over the week is on track; protein of at least ~100 g on most days is the one to protect.',
    },
  ],
} as const;

export type BudgetStatus = 'within' | 'over';

export function budgetStatus(monthly: number): BudgetStatus {
  return monthly > BUDGET.max ? 'over' : 'within';
}

export const BUDGET_LABEL: Record<BudgetStatus, string> = {
  within: 'within budget',
  over: 'over budget',
};

/** Daily calorie guideline (not a hard limit; see GUIDELINES). Dec 2026 (owner): top cut from 2,700 to 2,600, then raised to 2,750 for 2 more eggs in weekday Meal 3. */
export const KCAL_RANGE: [number, number] = [2550, 2750];
/** Daily protein guideline (g). Below GUIDELINES.proteinMinG is the real shortfall. Dec 2026 (owner): top raised from 125 to 140 for 2 more eggs in weekday Meal 3. */
export const PROTEIN_RANGE: [number, number] = [110, 140];
/** Fibre guideline ceiling per day (g), for gut comfort; a guideline, not a hard cap. */
export const FIBRE_MAX = 50;

/** Daily targets that are not bands of their own. */
export const DAILY = {
  /** Share of energy from fat. Round 4: the top is 35% (was 30%), the US/Canadian AMDR
   *  limit; WHO and ICMR-NIN advise ≤ 30% for the general population. Trial solves
   *  (PROGRESS.md, Round 4) showed 35% closes the vitamin E gap and cuts the
   *  shortfall score by 37–50%, for ₹150–280 a month more on average. */
  fatEnergy: [0.25, 0.35] as [number, number],
  /** Round 5: saturated fat under 10% of energy every day (WHO 2023). A hard limit in the solver (safety). */
  satFatEnergyMax: 0.1,
  fluidsL: [2.5, 3.5] as [number, number],
  saltG: 5,
  /** Weight-gain rate once gaining (kg/month). */
  gainPerMonth: [0.5, 1.0] as [number, number],
} as const;

// ─── Energy ───────────────────────────────────────────────────────────────────
// kcal are computed from macros: 4 kcal/g protein, 4 kcal/g available
// carbohydrate (fibre excluded), 9 kcal/g fat and 2 kcal/g fibre (FAO 2003).
export const ATWATER = { protein: 4, carbs: 4, fat: 9, fiber: 2 } as const;
