// ─── Single source of truth for profile, budget and daily targets ────────────
// Every "within / over budget" label, every daily target and every default
// profile value in the app is read from here. Change a number once, here.

/** The program started on Monday 9 Nov 2026. Programme weeks are counted from here. */
export const PROGRAM_START = '2026-11-09';

/**
 * Food budget in ₹ per month. Round 3 (owner): ₹6,000 is a ceiling, not a target;
 * among plans that pass the hard rules and nutrient adequacy, the solver picks
 * the cheapest. `planningMax` is the most a plan may cost at the DEFAULT prices:
 * 10% under the ceiling, so a uniform 10% rise in prices (a year of food
 * inflation, or a dearer shop) still fits inside ₹6,000. Item prices are
 * estimates (±15% each), but item errors partly cancel; a shift across the
 * board is the realistic risk. Supplements are costed separately.
 */
export const BUDGET = {
  max: 6000,
  planningMax: 5400,
} as const;

/**
 * Variety and balance rules (Round 3). Hard limits in the solver, checked in tests.
 * They are design choices, not health limits: no guideline caps dairy for adults.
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
} as const;

export type BudgetStatus = 'within' | 'over';

export function budgetStatus(monthly: number): BudgetStatus {
  return monthly > BUDGET.max ? 'over' : 'within';
}

export const BUDGET_LABEL: Record<BudgetStatus, string> = {
  within: 'within budget',
  over: 'over budget',
};

/** Daily calorie band the plan must hit on every day of the week. */
export const KCAL_RANGE: [number, number] = [2550, 2700];
/** Daily protein band (g). */
export const PROTEIN_RANGE: [number, number] = [110, 125];
/** Maximum fibre per day (g). */
export const FIBRE_MAX = 50;

/** Daily targets that are not bands of their own. */
export const DAILY = {
  /** Share of energy from fat. Round 4: the top is 35% (was 30%), the US/Canadian AMDR
   *  limit; WHO and ICMR-NIN advise ≤ 30% for the general population. Trial solves
   *  (PROGRESS.md, Round 4) showed 35% closes the vitamin E gap and cuts the
   *  shortfall score by 37–50%, for ₹150–280 a month more on average. */
  fatEnergy: [0.25, 0.35] as [number, number],
  /** Round 5: saturated fat under 10% of energy every day (WHO 2023). A hard limit in the solver. */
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
