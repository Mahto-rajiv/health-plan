// Picks the gram amount of every meal item and
// writes lib/data/plan-quantities.generated.ts. Run: npm run solve
//
// A mixed-integer linear programme solved with HiGHS (npm `highs`, MIT; a
// dev-only dependency, not shipped to the browser). Inputs are all in the repo:
// meals and their allowed ranges (lib/data/meal-plans.ts), fruit and vegetables
// (lib/data/produce.ts), food composition (lib/data/composition.generated.ts),
// reference intakes (lib/data/nutrients.ts), daily targets, budget and variety rules
// (lib/config.ts), and default prices (lib/data/prices.ts).
//
// Round 3 (owner): (a) hard limits, then (b) nutrient adequacy, then (c) the
// lowest cost; and dairy must not carry the diet. Hard limits are constraints; the
// rest is one objective whose weights are exchange rates in ₹ a month:
//   • each 1% of an EAR still short       = ₹1,000  (more than any plan costs, so cost
//                                                    can never trade an EAR away)
//   • each 1% of a ★ RDA/AI still short   = ₹300    (★ = planned to the RDA: iron, zinc,
//                                                    riboflavin, folate, B12, A, E, selenium)
//   • each 1% of another RDA/AI short     = ₹30
//   • each 1 g/day of milk + curd         = ₹10     (owner: dairy must not carry the diet)
//   • each ₹1 of food                     = ₹1
//
// Dec 2026 (owner): flexible, not strict. Calorie and macro targets are guidelines
// (GUIDELINES in lib/config.ts). HARD rules are only safety and the frame of the plan:
//   • Upper limits (iron, zinc, calcium, phosphorus, copper, selenium, manganese, vitamin C);
//     saturated fat < 10% of kcal.
//   • Each day within GUIDELINES.dayTolerance (±10%) of the kcal, protein, fat and fibre bands.
//   • Soya chunks ≤ 50 g a day; every item inside its range; milk + curd ≤ 1,100 g a day
//     (backstop); no food > 25% of the week's energy.
//   • Monthly cost ≤ CAP (default BUDGET.planningMax) at default prices.
// SOFT goals, priced above everything else and in the owner's order (PRIORITY_FLOORS,
// GUIDELINES): gut floors (₹1,000,000 per 1% short) > hair nutrients (₹100,000) >
// every other RDA/AI and staying inside the kcal / protein / fat / fibre bands (₹10,000)
// > bulking protein (₹1,000).
// A hard dairy cap was tried first: the plan was infeasible below ~1,100 g/day
// because the calories then have to come from atta, rice and
// pulses, which break the fibre caps. So dairy is priced instead.
// Nov 2026: with the egg and non-veg plans and Phase 1 removed, there is one plan and
// one set of targets. A fresh solve may not reproduce the committed amounts exactly.
//
// Env: CAP=₹ (cost ceiling), DAIRY_G / DAIRY_SHARE (exploration overrides), TL=seconds (default 60), GAP (default 0.03: the plan needn't be exactly optimal, owner Dec 2026),
// NOWRITE=1 (don't write the quantities file), OFF=group,... (debugging).
// Any EAR still missed is reported here and in the app; nothing is hidden.
import { writeFileSync } from 'node:fs';
import highsLoader from 'highs';
import { DAYS, itemKey, mealsForDay, type Meal, type PlanItem } from '../lib/data/meal-plans';
import { SLOTS } from '../lib/data/produce';
import { FOODS, type FoodId } from '../lib/data/foods';
import { NUTRIENTS, type NutrientInfo } from '../lib/data/nutrients';
import type { NutrientKey } from '../lib/data/nutrient-keys';
import { BUDGET, DAILY, KCAL_RANGE, PROTEIN_RANGE, FIBRE_MAX, ATWATER, PLAN_RULES, PRIORITY_FLOORS, GUIDELINES } from '../lib/config';
import { DEFAULT_PRICE_TABLE } from '../lib/data/prices';
import { PANTRY_MONTHLY } from '../lib/data/nutrition-guide';

const OFF = new Set((process.env.OFF ?? '').split(',').filter(Boolean));
const MARGIN = 0.004; // aim 0.4% inside the kcal/protein guideline bands so rounding can't push a day out
const UPPER: Partial<Record<NutrientKey, number>> = Object.fromEntries(NUTRIENTS.filter((n) => n.ul).map((n) => [n.key, n.ul!]));
/** Planned toward. Biotin is left out: 7 foods have no biotin value, so its total is unreliable (shown in the app). */
export const TARGETS = NUTRIENTS.filter((n) => !n.infoOnly && n.key !== 'biotin');
export const W_EAR = 1000;
export const W_RDA_STAR = 300;
export const W_RDA = 30;
/** Exchange rates (₹/month per plan): 1% of an EAR short = ₹1,000; 1% of a ★ RDA/AI = ₹300;
 *  1% of another RDA/AI = ₹30; 1 g/day of milk + curd = ₹10. Shortfall units are 1000/EAR,
 *  300/RDA and 30/RDA per unit (10, 3 and 0.3 per 1%), hence the ×100. */
const W_ADEQUACY = 100;
const W_DAIRY = 10 / 7; // dairyObj sums 7 days, so 1 g/day = 7 units
const DAIRY: FoodId[] = ['milk', 'curd', 'paneer'];
// Exploration only (e.g. to find how low dairy can go): DAIRY_G=…, DAIRY_SHARE=…
const MILK_CURD_MAX = Number(process.env.DAIRY_G ?? PLAN_RULES.milkCurdMaxG);
const DAIRY_SHARE = Number(process.env.DAIRY_SHARE ?? 1);

type Coefs = Map<string, number>;
const add = (e: Coefs, v: string, c: number) => c && e.set(v, (e.get(v) ?? 0) + c);
const fmt = (n: number) => (Math.abs(n) < 1e-12 ? '0' : Number(n.toPrecision(10)).toString());
const expr = (e: Coefs) => {
  const parts = [...e].filter(([, c]) => Math.abs(c) > 1e-12).map(([v, c]) => `${c < 0 ? '-' : '+'} ${fmt(Math.abs(c))} ${v}`);
  return parts.length ? parts.join(' ') : '0 dummy';
};

const meals = new Map<string, Meal>();
for (const d of DAYS) for (const m of mealsForDay(d)) meals.set(m.id, m);

const foodKcal = (f: FoodId) => {
  const n = FOODS[f].per100;
  return ((n.protein ?? 0) * ATWATER.protein + (n.carbs ?? 0) * ATWATER.carbs + (n.fat ?? 0) * ATWATER.fat + (n.fiber ?? 0) * ATWATER.fiber) / 100;
};

/** Per gram of an item: nutrient amounts and ₹ (bought weight). Slots count their main foods, not the alternatives. */
function perGram(it: PlanItem): { n: Record<NutrientKey, number>; kcal: number; cost: number; foods: [FoodId, number][] } {
  const foods: [FoodId, number][] = it.slot ? SLOTS[it.slot].foods.map((f) => [f.food, f.share]) : [[it.food!, 1]];
  const n = {} as Record<NutrientKey, number>;
  let cost = 0;
  for (const [food, share] of foods) {
    const f = FOODS[food];
    for (const [k, v] of Object.entries(f.per100)) n[k as NutrientKey] = (n[k as NutrientKey] ?? 0) + ((v ?? 0) * share) / 100;
    cost += (DEFAULT_PRICE_TABLE[food] * share) / 1000 / f.edible;
  }
  const kcal = n.protein * ATWATER.protein + n.carbs * ATWATER.carbs + n.fat * ATWATER.fat + n.fiber * ATWATER.fiber;
  return { n, kcal, cost, foods };
}

interface Var {
  name: string;
  meal: Meal;
  item: PlanItem;
  key: string;
  step: number;
  lo: number;
  hi: number;
  anchor: number;
}

function stepOf(it: PlanItem): number {
  if (it.step) return it.step;
  if (it.slot) return SLOTS[it.slot].foods.length > 1 ? 20 : 10;
  return it.g < 20 ? 1 : 5;
}

export const isRdaTarget = (t: NutrientInfo) => !!t.rdaTarget;
/** The RDA-level target: the RDA, or the AI where there is no RDA. */
const upperTarget = (t: NutrientInfo) => t.rda;

/** Result of a solve: grams per item, and the cost and weekly averages. */
export interface SolveResult {
  grams: Map<string, number>;
  status: string;
  monthlyCost: number;
  weekly: Partial<Record<NutrientKey, number>>;
}

async function solve(highs: Awaited<ReturnType<typeof highsLoader>>, cap: number): Promise<SolveResult> {
  const vars: Var[] = [];
  const varOf = new Map<string, Var>();
  let i = 0;
  for (const m of meals.values()) {
    for (const it of m.items) {
      const key = itemKey(it);
      const [lo, hi] = it.range ?? [Math.round(0.6 * it.g), Math.round(1.4 * it.g)];
      const step = stepOf(it);
      const v: Var = { name: `x${i++}`, meal: m, item: it, key, step, lo, hi, anchor: it.g };
      vars.push(v);
      varOf.set(`${m.id}|${key}`, v);
    }
  }

  const cons: string[] = [];
  const free: string[] = [];
  let c = 0;
  const con = (e: Coefs, op: '>=' | '<=' | '=', rhs: number) => cons.push(` c${c++}: ${expr(e)} ${op} ${fmt(rhs)}`);
  const adequacy: Coefs = new Map();
  const costObj: Coefs = new Map();
  const tidy: Coefs = new Map();
  const priorityObj: Coefs = new Map();
  const dairyObj: Coefs = new Map(); // milk + curd grams, all days
  let weeklyExpr!: { cost: Coefs; weekly: Partial<Record<NutrientKey, Coefs>> };

  type DayExpr = { kcal: Coefs; n: Record<NutrientKey, Coefs>; cost: Coefs; grams: Map<FoodId, Coefs> };
  const dayExpr = (d: (typeof DAYS)[number]): DayExpr => {
    const out: DayExpr = { kcal: new Map(), n: {} as Record<NutrientKey, Coefs>, cost: new Map(), grams: new Map() };
    for (const m of mealsForDay(d)) {
      for (const it of m.items) {
        const v = varOf.get(`${m.id}|${itemKey(it)}`)!;
        const pg = perGram(it);
        const k = v.step;
        add(out.kcal, v.name, pg.kcal * k);
        add(out.cost, v.name, pg.cost * k);
        for (const [key, val] of Object.entries(pg.n)) add((out.n[key as NutrientKey] ??= new Map()), v.name, val * k);
        for (const [food, share] of pg.foods) add(out.grams.get(food) ?? (out.grams.set(food, new Map()), out.grams.get(food)!), v.name, share * k);
      }
    }
    return out;
  };
  const sum = (...es: (Coefs | undefined)[]) => {
    const out: Coefs = new Map();
    for (const e of es) for (const [v, k] of e ?? []) add(out, v, k);
    return out;
  };
  const scale = (e: Coefs, f: number) => new Map([...e].map(([v, k]) => [v, k * f]));

  {
    const days = DAYS.map((d) => dayExpr(d));
    const T = GUIDELINES.dayTolerance;
    // Soft ≥ / ≤ with a slack priced at GUIDELINES.bandWeight per 100% of `scaleBy`, and a hard ±T frame.
    const softGe = (name: string, e: Coefs, lo: number, scaleBy = lo) => {
      const sv = `gb_${name}_lo`;
      con(new Map([...e, [sv, 1]]), '>=', lo);
      con(e, '>=', lo - T * scaleBy);
      add(priorityObj, sv, GUIDELINES.bandWeight / scaleBy);
    };
    const softLe = (name: string, e: Coefs, hi: number, scaleBy = hi) => {
      const sv = `gb_${name}_hi`;
      con(new Map([...e, [sv, -1]]), '<=', hi);
      con(e, '<=', hi + T * scaleBy);
      add(priorityObj, sv, GUIDELINES.bandWeight / scaleBy);
    };
    const band = (name: string, e: Coefs, lo: number | null, hi: number) => {
      if (lo !== null) softGe(name, e, lo);
      softLe(name, e, hi);
    };
    const weekCost: Coefs = new Map();
    const weekKcal: Coefs = new Map();
    const weekFood = new Map<FoodId, Coefs>();
    const weekly: Partial<Record<NutrientKey, Coefs>> = {};
    for (const day of days) {
      // Guidelines, not limits (GUIDELINES): a soft band plus a hard ±dayTolerance frame.
      const di = days.indexOf(day);
      if (!OFF.has('kcal')) band(`kcal${di}`, day.kcal, KCAL_RANGE[0] * (1 + MARGIN), KCAL_RANGE[1] * (1 - MARGIN));
      if (!OFF.has('protein')) band(`protein${di}`, day.n.protein, PROTEIN_RANGE[0] * (1 + MARGIN), PROTEIN_RANGE[1] * (1 - MARGIN));
      if (!OFF.has('fibre')) band(`fibre${di}`, day.n.fiber, null, FIBRE_MAX - 0.3);
      // fat within DAILY.fatEnergy of kcal: 9·fat − share·kcal; the slack is in kcal, scaled to the day's guideline
      if (!OFF.has('fat')) {
        const kcalMid = (KCAL_RANGE[0] + KCAL_RANGE[1]) / 2;
        const fatLo = sum(scale(day.n.fat, 9), scale(day.kcal, -(DAILY.fatEnergy[0] + 0.003)));
        const fatHi = sum(scale(day.n.fat, 9), scale(day.kcal, -(DAILY.fatEnergy[1] - 0.003)));
        softGe(`fatlo${di}`, fatLo, 0, DAILY.fatEnergy[0] * kcalMid);
        softLe(`fathi${di}`, fatHi, 0, DAILY.fatEnergy[1] * kcalMid);
      }
      // saturated fat < 10% of kcal (Round 5)
      if (!OFF.has('sfa')) con(sum(scale(day.n.sfa, 9), scale(day.kcal, -(DAILY.satFatEnergyMax - 0.003))), '<=', 0);
      if (!OFF.has('caps') && day.grams.get('soyaChunks')) con(day.grams.get('soyaChunks')!, '<=', PLAN_RULES.soyaMaxG);
      if (!OFF.has('ul')) for (const [key, ul] of Object.entries(UPPER)) con(day.n[key as NutrientKey], '<=', ul!);
      if (!OFF.has('dairy')) {
        const milkCurd = sum(day.grams.get('milk'), day.grams.get('curd'));
        if (milkCurd.size) con(milkCurd, '<=', MILK_CURD_MAX);
        for (const [v, k] of milkCurd) add(dairyObj, v, k);
        // Optional (exploration): dairy protein ≤ share × day protein.
        if (DAIRY_SHARE < 1) {
          const dairyProt: Coefs = new Map();
          for (const f of DAIRY) for (const [v, k] of day.grams.get(f) ?? []) add(dairyProt, v, (k * (FOODS[f].per100.protein ?? 0)) / 100);
          if (dairyProt.size) con(sum(dairyProt, scale(day.n.protein, -DAIRY_SHARE)), '<=', 0);
        }
      }
      for (const [v, k] of day.cost) add(weekCost, v, k);
      for (const [v, k] of day.kcal) add(weekKcal, v, k);
      for (const [f, e] of day.grams) for (const [v, k] of e) add(weekFood.get(f) ?? (weekFood.set(f, new Map()), weekFood.get(f)!), v, k * foodKcal(f));
      for (const t of TARGETS) for (const [v, k] of day.n[t.key]) add((weekly[t.key] ??= new Map()), v, k / 7);
    }
    // Priorities (Dec 2026, PRIORITY_FLOORS in lib/config.ts): gut, hair, overall health and
    // bulking are soft floors priced in that order.
    if (!OFF.has('priority')) {
      const P = PRIORITY_FLOORS;
      const weekGrams = (foods: readonly FoodId[]) => {
        const e: Coefs = new Map();
        for (const day of days) for (const f of foods) for (const [v, k] of day.grams.get(f) ?? []) add(e, v, k / 7);
        return e;
      };
      const protein = weekly.protein ?? sum(...days.map((d) => scale(d.n.protein, 1 / 7)));
      const soft = (name: string, e: Coefs, floor: number, w: number) => {
        const sv = `pf_${name}`;
        con(new Map([...e, [sv, 1]]), '>=', floor);
        add(priorityObj, sv, w / floor);
      };
      days.forEach((day, di) => soft(`gut_fibre${di}`, day.n.fiber, P.gut.fibreDayMinG, P.weights.gut));
      soft('gut_curd', weekGrams(['curd']), P.gut.curdAvgMinG, P.weights.gut);
      soft('gut_pulses', weekGrams(P.gut.pulses as readonly FoodId[]), P.gut.pulsesAvgMinG, P.weights.gut);
      const hair = P.hair as Record<string, number>;
      for (const [k, floor] of Object.entries(hair)) soft(`hair_${k}`, k === 'protein' ? protein : weekly[k as NutrientKey]!, floor, P.weights.hair);
      for (const t of TARGETS) if (t.rda && !(t.key in hair)) soft(`overall_${t.key}`, weekly[t.key]!, t.rda, P.weights.overall);
      soft('bulking_protein', protein, P.bulking.proteinAvgMinG, P.weights.bulking);
    }
    // Office curd: the lunch curd is the same weight every weekday (Meal 3 is one meal for all of them).
    if (PLAN_RULES.officeCurdSameDaily && !OFF.has('officecurd')) {
      const curdVars = DAYS.slice(0, 5).map((d) => varOf.get(`${mealsForDay(d)[2].id}|curd`));
      if (curdVars.some((v) => !v)) throw new Error('every office lunch needs a curd item (PLAN_RULES.officeCurdSameDaily)');
      for (const v of curdVars.slice(1)) con(new Map([[v!.name, v!.step], [curdVars[0]!.name, -curdVars[0]!.step]]), '=', 0);
    }
    // Variety: no food > 25% of the week's energy.
    if (!OFF.has('variety')) for (const [, e] of weekFood) con(sum(e, scale(weekKcal, -PLAN_RULES.foodEnergyShareMax)), '<=', 0);
    const monthly = scale(weekCost, 30 / 7);
    if (!OFF.has('cost')) con(monthly, '<=', cap - PANTRY_MONTHLY);
    for (const [v, k] of monthly) add(costObj, v, k);
    weeklyExpr = { cost: monthly, weekly };
    // Shortfalls (relative): below the EAR, and below the RDA/AI.
    for (const t of TARGETS) {
      const avg = weekly[t.key]!;
      if (t.ear) {
        const sv = `se_${t.key}`;
        con(new Map([...avg, [sv, 1]]), '>=', t.ear);
        add(adequacy, sv, W_EAR / t.ear);
      }
      const top = upperTarget(t);
      if (top) {
        const sv = `sr_${t.key}`;
        con(new Map([...avg, [sv, 1]]), '>=', top);
        add(adequacy, sv, (isRdaTarget(t) ? W_RDA_STAR : W_RDA) / top);
      }
    }
  }

  // Tie-breaker: stay near the starting amounts (|grams − anchor| / anchor), tiny weight.
  for (const v of vars) {
    const dp = `dp_${v.name}`, dn = `dn_${v.name}`;
    con(new Map([[v.name, v.step], [dp, -1], [dn, 1]]), '=', v.anchor);
    const w = 1 / Math.max(v.anchor, 10);
    add(tidy, dp, w);
    add(tidy, dn, w);
  }

  const bounds = vars.map((v) => ` ${Math.ceil(v.lo / v.step - 1e-9)} <= ${v.name} <= ${Math.floor(v.hi / v.step + 1e-9)}`);
  const lpFor = (obj: Coefs, extra: string[]) =>
    ['Minimize', ` obj: ${expr(obj)}`, 'Subject To', ...cons, ...extra, 'Bounds', ...bounds, ...free.map((f) => ` ${f} free`), 'General', ...vars.map((v) => ` ${v.name}`), 'End'].join('\n');
  const opts = { time_limit: Number(process.env.TL ?? 60), mip_rel_gap: Number(process.env.GAP ?? 0.03), presolve: 'on' as const };
  // A time-limited run counts only if it found a feasible solution (finite objective).
  const ok = (r: { Status: string; ObjectiveValue: number }) => (r.Status === 'Optimal' || r.Status === 'Time limit reached') && Number.isFinite(r.ObjectiveValue);

  // One run, priorities set by explicit exchange rates (see the header). Two-stage
  // versions (adequacy, then "keep it and minimise dairy/cost") were tried first: with a
  // time limit, the second run often found no feasible point at all, because highs-js
  // can't be given a starting solution. A single weighted run is as easy to solve as the
  // adequacy run alone.
  const t0 = Date.now();
  const r = highs.solve(lpFor(sum(priorityObj, scale(adequacy, W_ADEQUACY), scale(dairyObj, W_DAIRY), costObj, scale(tidy, 2)), []), opts);
  if (!ok(r)) throw new Error(`cap ₹${cap}: ${r.Status}`);
  const use = r;
  const value = (name: string) => (use.Columns as Record<string, { Primal: number }>)[name]?.Primal ?? 0;
  const grams = new Map<string, number>();
  for (const v of vars) grams.set(`${v.meal.id}|${v.key}`, Math.round(value(v.name)) * v.step);
  const evalE = (e: Coefs) => [...e].reduce((t, [v, k]) => t + k * Math.round(value(v)), 0);
  const missed = [...priorityObj.keys()].filter((v) => v.startsWith('pf_') && value(v) > 1e-6).map((v) => v.slice(3));
  const outside = [...priorityObj.keys()].filter((v) => v.startsWith('gb_') && value(v) > 1e-6).map((v) => v.slice(3));
  const monthlyCost = evalE(weeklyExpr.cost) + PANTRY_MONTHLY;
  const weekly = Object.fromEntries(Object.entries(weeklyExpr.weekly).map(([k, e]) => [k, evalE(e!)])) as Partial<Record<NutrientKey, number>>;
  console.log(
    `${r.Status} in ${((Date.now() - t0) / 1000).toFixed(0)} s; shortfall score ${evalE(adequacy).toFixed(1)}, milk + curd ${Math.round(evalE(dairyObj) / DAYS.length)} g/day, ₹${Math.round(monthlyCost)}/month`,
  );
  if (missed.length) console.log(`priority floors not fully met: ${missed.join(', ')}`);
  if (outside.length) console.log(`days outside a guideline band (within ±${GUIDELINES.dayTolerance * 100}%): ${outside.join(', ')}`);
  return { grams, status: r.Status, monthlyCost, weekly };
}

export async function solveAll(cap: number): Promise<{ result: SolveResult; quantities: Record<string, Record<string, number>> }> {
  const highs = await highsLoader();
  const result = await solve(highs, cap);
  const quantities: Record<string, Record<string, number>> = {};
  for (const [k, g] of result.grams) {
    const [mealId, key] = k.split('|');
    (quantities[mealId] ??= {})[key] = g;
  }
  return { result, quantities };
}
/** Weekly-average shortfalls below the EAR and the RDA/AI for one solved plan. */
export function shortfalls(weekly: Partial<Record<NutrientKey, number>>) {
  return TARGETS.map((t) => ({
    key: t.key,
    label: t.label,
    unit: t.unit,
    rdaTarget: isRdaTarget(t),
    value: weekly[t.key] ?? 0,
    belowEar: !!t.ear && (weekly[t.key] ?? 0) < t.ear - 1e-9,
    belowTop: !!t.rda && (weekly[t.key] ?? 0) < t.rda - 1e-9,
  }));
}

async function main() {
  const cap = Number(process.env.CAP ?? BUDGET.planningMax);
  console.log(`Cost ceiling ₹${cap}/month at default prices.`);
  const { result, quantities } = await solveAll(cap);
  const s = shortfalls(result.weekly);
  const ear = s.filter((x) => x.belowEar).map((x) => x.label);
  const top = s.filter((x) => x.belowTop && !x.belowEar).map((x) => x.label);
  console.log(`  ₹${Math.round(result.monthlyCost)}  below EAR: ${ear.join(', ') || '—'} · below RDA/AI: ${top.join(', ') || '—'}`);
  if (process.env.NOWRITE) return;
  const header = `// GENERATED by scripts/solve-plans.ts — do not edit by hand. Run \`npm run solve\`.
// Grams per meal item.
// Cost ceiling at solve time: ₹${cap}/month at default prices.
`;
  writeFileSync('lib/data/plan-quantities.generated.ts', `${header}export const QUANTITIES: Record<string, Record<string, number>> = ${JSON.stringify(quantities, null, 2)};\n`);
  console.log(`Wrote lib/data/plan-quantities.generated.ts (${Object.keys(quantities).length} meals).`);
}

if (process.argv[1]?.endsWith('solve-plans.ts')) main();
