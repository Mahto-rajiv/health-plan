// Rules from docs/brief.md §2, §3, §8 and docs/brief-round2.md. Dec 2026 (owner): calorie and macro
// targets are guidelines (GUIDELINES in lib/config.ts), checked with their tolerance. Run: npm test
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { MEAL_PLAN, WEEKDAYS, DAYS, buildWeek, planDinners, mealsForDay, itemKey, type Meal } from '../lib/data/meal-plans';
import { FOODS, FOOD_IDS, type FoodId } from '../lib/data/foods';
import { DEFAULT_PRICE_TABLE } from '../lib/data/prices';
import { BUDGET, KCAL_RANGE, PROTEIN_RANGE, FIBRE_MAX, DAILY, PLAN_RULES, PRIORITY_FLOORS, GUIDELINES, DIET, FLEXIBILITY, withinGuideline } from '../lib/config';
import { atwaterKcal, itemsNutrients, itemsCost } from '../lib/nutrition';
import { computePlan, storageAdvice } from '../lib/meal-plans';
import { PANTRY_MONTHLY, FOOD_SAFETY } from '../lib/data/nutrition-guide';
import { COOKING_TUTORIALS } from '../lib/data/tutorials';
import { SLOTS, altGrams, swapNote } from '../lib/data/produce';
import { QUANTITIES } from '../lib/data/plan-quantities.generated';
import { COMPOSITION } from '../lib/data/composition.generated';
import { SOURCES } from '../scripts/food-data/sources';
import { NUTRIENTS } from '../lib/data/nutrients';
import { auditPlan } from '../lib/nutrient-audit';

const deepEq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const pct = (a: number, b: number) => Math.abs(a - b) / b;
/** Weekday mornings: your own hands-on time (Meal 1 plus packing) before leaving. Dec 2026 (owner): 30 min; family cooking is not counted. */
const MORNING_MAX_MIN = 30;

// A resolved meal title must not name a food that isn't in it.
const TITLE_FOODS: [RegExp, FoodId[]][] = [
  [/paneer/i, ['paneer']],
  [/soya/i, ['soyaChunks']],
  [/rajma/i, ['rajma']],
  [/kala chana/i, ['kalaChana']],
  [/moong/i, ['moongDal', 'moongWhole']],
  [/toor/i, ['toorDal']],
  [/sattu/i, ['sattu']],
  [/oats/i, ['oats']],
  [/poha/i, ['poha']],
  [/besan/i, ['besan']],
  [/curd|raita|chaas/i, ['curd']],
  [/milk/i, ['milk']],
  [/papaya/i, ['papaya']],
  [/banana/i, ['banana']],
  [/guava/i, ['guava']],
  [/mango/i, ['mango']],
  [/apple/i, ['apple']],
  [/orange|kinnow/i, ['orange']],
  [/muskmelon/i, ['muskmelon']],
  [/peanut/i, ['peanuts']],
  [/dates/i, ['dates']],
  [/aloo/i, ['potato']],
  [/roti|paratha|roll/i, ['atta']],
  [/rice|chawal|pulao|khichdi/i, ['rice']],
];

const GRAVY_OR_DAL = /curry|gravy|\bdal\b|rajma|chole|kadhi|sambar/i;
const DAL_FOODS: FoodId[] = ['moongDal', 'toorDal', 'rajma', 'kabuliChana', 'kalaChana', 'moongWhole'];

// Known gaps, so that any NEW gap fails a test and any closed gap must be removed
// here. Passing these tests means every gap is documented and shown to you (Meal
// plans → Vitamins & minerals, and the Health page), NOT that every target is met.
// • belowEar: weekly averages below the average need (EAR).
// • rdaBelowTarget: ★ nutrients (planned to the RDA) below the RDA/AI the plan aims for (Round 3).
// Regenerate after a re-solve with: KNOWN_GAPS_DUMP=1 npm test (prints the lists).
const GAPS_FILE = 'tests/known-gaps.json';
const KNOWN = (existsSync(GAPS_FILE) ? JSON.parse(readFileSync(GAPS_FILE, 'utf8')) : { belowEar: [], rdaBelowTarget: [] }) as { belowEar: string[]; rdaBelowTarget: string[] };

function allMeals(): Meal[] {
  const out = new Map<string, Meal>();
  for (const d of DAYS) for (const m of mealsForDay(d)) out.set(m.id, m);
  return [...out.values()];
}

describe('priorities: gut > hair > overall health > bulking (PRIORITY_FLOORS)', () => {
  const plan = computePlan();
  const avgGrams = (foods: readonly string[]) =>
    plan.days.reduce((s, d) => s + d.meals.flatMap((m) => m.meal.items).filter((i) => foods.includes(i.food)).reduce((a, i) => a + i.g, 0), 0) / 7;
  const P = PRIORITY_FLOORS;
  const hair = P.hair as Record<string, number>;
  const avg = (k: string) => (plan.weeklyAverage as Record<string, number>)[k];
  // All floors are soft (Dec 2026, flexible guidelines): small misses (≤ 3%) are accepted.
  it('gut: fibre every day, curd and pulses within 3% of their floors', () => {
    for (const d of plan.days) assert.ok(d.totals.fiber >= P.gut.fibreDayMinG * 0.97, `${d.day}: fibre ${d.totals.fiber.toFixed(1)} g`);
    assert.ok(avgGrams(['curd']) >= P.gut.curdAvgMinG * 0.97, `curd ${avgGrams(['curd']).toFixed(0)} g/day`);
    assert.ok(avgGrams(P.gut.pulses) >= P.gut.pulsesAvgMinG * 0.97, `pulses ${avgGrams(P.gut.pulses).toFixed(0)} g/day`);
  });
  it('hair: every hair nutrient within 3% of its floor', () => {
    for (const [k, floor] of Object.entries(hair)) assert.ok(avg(k) >= floor * 0.97, `${k}: ${avg(k)} < 97% of ${floor}`);
  });
  it('overall health: every other planned nutrient within 3% of its RDA/AI', () => {
    for (const n of NUTRIENTS) {
      if (n.infoOnly || n.key === 'biotin' || !n.rda || n.key in hair) continue;
      assert.ok(avg(n.key) >= n.rda * 0.97, `${n.key}: ${avg(n.key)} < 97% of ${n.rda}`);
    }
  });
  it('bulking: protein within 3% of its floor', () => {
    assert.ok(avg('protein') >= P.bulking.proteinAvgMinG * 0.97, `protein ${avg('protein').toFixed(1)} g`);
  });
});

describe('the plan', () => {
  it('is vegetarian + eggs (DIET, the one fixed rule): no meat or fish; eggs only in Meal 1 (3 a day) and weekday Meal 3 (2)', () => {
    const foods = new Set<string>(buildWeek().flatMap((d) => d.meals.flatMap((m) => m.meal.items.map((i) => i.food))));
    for (const id of FOOD_IDS) assert.ok((DIET.allowedCategories as readonly string[]).includes(FOODS[id].category), `${id}: ${FOODS[id].category} is outside ${DIET.pattern}`);
    for (const banned of ['chicken', 'fish']) {
      assert.ok(!foods.has(banned), `a meal contains ${banned}`);
      assert.ok(!(banned in FOODS), `${banned} is still in the food table`);
    }
    for (const d of buildWeek())
      for (const m of d.meals) {
        const eggG = m.meal.items.filter((i) => i.food === 'egg').reduce((s, i) => s + i.g, 0);
        const expected = m.slot === 1 ? 150 : m.slot === 3 && m.meal.id === 'm3-eggs-curd' ? 100 : 0;
        assert.equal(eggG, expected, `${d.day} slot ${m.slot}: ${eggG} g egg`);
      }
  });

  const week = buildWeek();
  const plan = computePlan();

  it('has 7 days × the pre-workout banana and exactly 4 meals, in slot order', () => {
    assert.equal(week.length, 7);
    for (const d of week) assert.deepEqual(d.meals.map((m) => m.slot), [0, 1, 2, 3, 4], d.day);
  });

  it('the pre-workout banana and Meal 1 are deep-equal on all 7 days; Meal 3 deep-equal Monday–Friday', () => {
    for (const i of [0, 1]) for (const d of week) assert.ok(deepEq(d.meals[i].meal, week[0].meals[i].meal), `${d.day} ${i}`);
    const wk = week.filter((d) => !d.isWeekend);
    for (const d of wk) assert.ok(deepEq(d.meals[3].meal, wk[0].meals[3].meal), d.day);
  });

  it('weekday Meal 2 is a cold office lunch: no reheating, no rice, no cooked dal or gravy', () => {
    for (const d of week.filter((x) => !x.isWeekend)) {
      const m = d.meals[2].meal;
      assert.equal(m.requiresReheat, false, `${d.day} ${m.id} requires reheating`);
      assert.ok(!m.items.some((i) => i.food === 'rice'), `${d.day} ${m.id} contains rice`);
      assert.ok(!m.items.some((i) => DAL_FOODS.includes(i.food)), `${d.day} ${m.id} contains dal`);
      assert.ok(!GRAVY_OR_DAL.test(m.title), `${d.day} ${m.id} title suggests dal or gravy`);
      assert.ok(m.madeWhen, `${d.day} ${m.id} has no madeWhen`);
      assert.ok(storageAdvice(d.meals[2]).includes(FOOD_SAFETY.coldLunch), `${d.day} ${m.id} lacks the cold-lunch note`);
    }
  });

  it(`weekday mornings need ≤ ${MORNING_MAX_MIN} min hands-on before leaving`, () => {
    for (const d of plan.days.filter((x) => !x.isWeekend)) assert.ok(d.morningMinutes <= MORNING_MAX_MIN, `${d.day}: ${d.morningMinutes} min`);
  });

  it(`every day is within ±${GUIDELINES.dayTolerance * 100}% of the calorie, protein and fibre guidelines, with adequate protein`, () => {
    for (const d of plan.days) {
      const t = d.totals;
      assert.ok(withinGuideline(t.kcal, ...KCAL_RANGE), `${d.day}: ${Math.round(t.kcal)} kcal far from ${KCAL_RANGE}`);
      assert.ok(withinGuideline(t.protein, ...PROTEIN_RANGE), `${d.day}: ${t.protein.toFixed(1)} g protein far from ${PROTEIN_RANGE}`);
      assert.ok(t.protein >= GUIDELINES.proteinMinG, `${d.day}: ${t.protein.toFixed(1)} g protein < ${GUIDELINES.proteinMinG} g`);
      assert.ok(withinGuideline(t.fiber, null, FIBRE_MAX), `${d.day}: ${t.fiber.toFixed(1)} g fibre far above ${FIBRE_MAX}`);
    }
  });

  it(`the week averages within ±${GUIDELINES.weekTolerance * 100}% of the calorie and protein guidelines`, () => {
    const avg = (f: (d: (typeof plan.days)[number]) => number) => plan.days.reduce((s, d) => s + f(d), 0) / plan.days.length;
    const kcal = avg((d) => d.totals.kcal);
    const protein = avg((d) => d.totals.protein);
    assert.ok(withinGuideline(kcal, ...KCAL_RANGE, GUIDELINES.weekTolerance), `week ${Math.round(kcal)} kcal`);
    assert.ok(withinGuideline(protein, ...PROTEIN_RANGE, GUIDELINES.weekTolerance), `week ${protein.toFixed(1)} g protein`);
  });

  it(`fat is within ±${GUIDELINES.dayTolerance * 100}% of the ${DAILY.fatEnergy[0] * 100}–${DAILY.fatEnergy[1] * 100}% of energy guideline every day`, () => {
    for (const d of plan.days) {
      const share = (d.totals.fat * 9) / d.totals.kcal;
      assert.ok(withinGuideline(share, ...DAILY.fatEnergy), `${d.day}: fat ${(share * 100).toFixed(1)}%`);
    }
  });

  it('flexibility rules are stated and match the guidelines', () => {
    const titles = FLEXIBILITY.rules.map((r) => r.title.toLowerCase()).join(' | ');
    for (const word of ['swap', 'portion', 'out', 'treat', 'mix', 'guide']) assert.ok(titles.includes(word), `no flexibility rule about "${word}"`);
    const text = FLEXIBILITY.rules.map((r) => r.body).join(' ');
    assert.ok(text.includes(`${FLEXIBILITY.portionSwingPct}%`) && text.includes(`${FLEXIBILITY.treatKcalSharePct}%`) && text.includes(`${GUIDELINES.dayTolerance * 100}%`));
    assert.ok(text.includes(`${FLEXIBILITY.outsideMealsPerWeek} meals`) && text.includes(`${GUIDELINES.proteinMinG} g`));
    assert.ok(/no meat or fish/i.test(text), 'eating out must keep the diet pattern');
  });

  it(`saturated fat is under ${DAILY.satFatEnergyMax * 100}% of energy every day, and trans fat (where the tables have it) under 1%`, () => {
    for (const d of plan.days) {
      assert.ok((d.totals.sfa * 9) / d.totals.kcal < DAILY.satFatEnergyMax, `${d.day}: saturated fat ${((d.totals.sfa * 900) / d.totals.kcal).toFixed(1)}%`);
      assert.ok((d.totals.tfa * 9) / d.totals.kcal < 0.01, `${d.day}: trans fat ${((d.totals.tfa * 900) / d.totals.kcal).toFixed(2)}%`);
    }
  });

  it('no day goes above a tolerable upper intake level', () => {
    for (const d of plan.days) for (const n of NUTRIENTS) if (n.ul) assert.ok(d.totals[n.key] <= n.ul, `${d.day}: ${n.label} ${d.totals[n.key].toFixed(1)} > ${n.ul}`);
  });

  it(`costs at most ₹${BUDGET.planningMax} a month at default prices (₹${BUDGET.max} ceiling less the 10% price margin)`, () => {
    assert.ok(plan.monthlyCost <= BUDGET.planningMax + 1, `₹${Math.round(plan.monthlyCost)}`);
  });

  // Round 3 variety and balance rules (lib/config.ts PLAN_RULES).
  it('variety: no food gives more than 25% of the week’s energy; milk + curd within the backstop; soya ≤ 50 g', () => {
    const weekKcal = plan.days.reduce((t, d) => t + d.totals.kcal, 0);
    const byFood = new Map<FoodId, number>();
    for (const d of plan.days) {
      let milkCurd = 0;
      let soya = 0;
      for (const pm of d.meals)
        for (const it of pm.meal.items) {
          byFood.set(it.food, (byFood.get(it.food) ?? 0) + atwaterKcal(itemsNutrients([it])));
          if (it.food === 'milk' || it.food === 'curd') milkCurd += it.g;
          if (it.food === 'soyaChunks') soya += it.g;
        }
      assert.ok(milkCurd <= PLAN_RULES.milkCurdMaxG + 1e-9, `${d.day}: milk + curd ${milkCurd} g`);
      assert.ok(soya <= PLAN_RULES.soyaMaxG + 1e-9, `${d.day}: soya ${soya} g`);
    }
    for (const [food, kcal] of byFood) assert.ok(kcal / weekKcal <= PLAN_RULES.foodEnergyShareMax + 0.005, `${food}: ${((kcal / weekKcal) * 100).toFixed(1)}% of the week's energy`);
  });

  // Brief §8: shown kcal reconcile with 4/4/9 + 2 kcal/g fibre within 3% (they are computed from the macros, so 0%).
  // Cross-check against the source tables' own energy values: within 5%, because IFCT's published energy for
  // fibre-rich foods is lower than its own stated factors give (guava: 135 kJ listed vs 192 kJ from its own
  // Table 4 factors and components). Documented in PROGRESS.md.
  it('kcal reconcile with 4/4/9 + 2 kcal/g fibre for every meal and day, and with the source tables’ kcal within 5% per day', () => {
    for (const d of plan.days) {
      for (const n of [...d.mealTotals, d.totals]) assert.ok(pct(atwaterKcal(n), n.kcal) <= 0.03, `${d.day} kcal ≠ macros`);
      const tabulated = d.meals.flatMap((m) => m.meal.items).reduce((s, i) => s + ((FOODS[i.food].tabulatedKcal ?? 0) * i.g) / 100, 0);
      assert.ok(pct(tabulated, d.totals.kcal) <= 0.05, `${d.day}: table kcal ${Math.round(tabulated)} vs ${Math.round(d.totals.kcal)}`);
    }
  });

  it('grocery totals equal meal costs, and monthly cost = weekly × 30/7 + pantry, from the price table', () => {
    const groceryWeekly = plan.grocery.flatMap((g) => g.lines).reduce((s, l) => s + l.weeklyCost, 0);
    assert.ok(Math.abs(groceryWeekly - plan.weeklyFoodCost) < 0.5, `grocery ₹${groceryWeekly.toFixed(0)} ≠ meals ₹${plan.weeklyFoodCost.toFixed(0)}`);
    assert.ok(Math.abs(plan.monthlyCost - ((plan.weeklyFoodCost * 30) / 7 + PANTRY_MONTHLY)) < 0.5);
    const manual = week.flatMap((d) => d.meals.flatMap((m) => m.meal.items));
    assert.ok(Math.abs(itemsCost(manual, DEFAULT_PRICE_TABLE) - plan.weeklyFoodCost) < 0.5);
  });

  it('meal titles only name foods the meal contains, and every {slot} token is filled', () => {
    for (const d of week)
      for (const pm of d.meals) {
        const m = pm.meal;
        const text = [m.title, ...m.steps, m.flavour, m.why ?? '', ...m.items.map((i) => i.note ?? '')].join(' ');
        assert.ok(!/\{\w+\}/.test(text), `${m.id}: unfilled token in "${text.match(/\{\w+\}/)?.[0]}"`);
        const foods = new Set(m.items.map((i) => i.food));
        for (const [re, ids] of TITLE_FOODS) if (re.test(m.title)) assert.ok(ids.some((id) => foods.has(id)), `${m.id}: "${m.title}" names ${re.source}`);
      }
  });
});

describe('fruit and vegetables', () => {
  it('every slot’s food shares add up to 1', () => {
    for (const [slot, f] of Object.entries(SLOTS)) assert.ok(Math.abs(f.foods.reduce((a, x) => a + x.share, 0) - 1) < 1e-9, slot);
  });

  // The Meal 1 seed jar is a slot but not produce: it has no market swap.
  const isProduce = (f: FoodId) => FOODS[f].category === 'Fruit' || FOODS[f].category === 'Vegetables';

  it('every fruit and vegetable except onion and tomato has an alternative, and it is a different food', () => {
    for (const [slot, f] of Object.entries(SLOTS))
      for (const x of f.foods) {
        if (x.food === 'onion' || x.food === 'tomato' || !isProduce(x.food)) continue;
        assert.ok(x.alt, `${slot} ${x.food}: no alternative`);
        assert.notEqual(x.alt, x.food, `${slot} ${x.food}`);
      }
  });

  it('every resolved fruit or vegetable item carries its alternative with an amount', () => {
    for (const d of buildWeek())
      for (const pm of d.meals)
        for (const it of pm.meal.items)
          if (it.slot && isProduce(it.food) && it.food !== 'onion' && it.food !== 'tomato') assert.ok(it.alt && it.alt.g > 0, `${pm.meal.id} ${it.food}`);
  });

  it('a fruit swap gives about the same calories; a vegetable swap the same weight', () => {
    const g = altGrams('papaya', 'apple', 150);
    const kcal = (f: 'papaya' | 'apple', grams: number) => itemsNutrients([{ food: f, g: grams }]).kcal;
    assert.ok(Math.abs(kcal('apple', g) - kcal('papaya', 150)) <= kcal('apple', 10), `${g} g apple`);
    assert.equal(altGrams('okra', 'cauliflower', 40), 40);
  });

  it('the fruit swaps keep what the fruit is for: vitamin C for papaya, little fibre for banana', () => {
    const per = (f: 'papaya' | 'orange' | 'banana' | 'dates' | 'apple', k: 'vitC' | 'fiber', g: number) => ((FOODS[f].per100[k] ?? 0) * g) / 100;
    assert.equal(SLOTS.fruit1.foods[0].alt, 'orange');
    assert.ok(per('orange', 'vitC', altGrams('papaya', 'orange', 150)) >= 0.6 * per('papaya', 'vitC', 150), 'orange keeps ≥ 60% of papaya’s vitamin C');
    assert.equal(SLOTS.fruit3.foods[0].alt, 'dates');
    const extra = (alt: 'dates' | 'apple') => per(alt, 'fiber', altGrams('banana', alt, 200)) - per('banana', 'fiber', 200);
    assert.ok(extra('dates') < extra('apple'), `dates +${extra('dates').toFixed(1)} g fibre vs apple +${extra('apple').toFixed(1)} g`);
  });

  it('a swap states what it loses or adds', () => {
    assert.equal(swapNote('papaya', 150, 'apple', altGrams('papaya', 'apple', 150)), 'almost no vitamin C, folate and vitamin A');
    assert.equal(swapNote('banana', 200, 'apple', altGrams('banana', 'apple', 200)), 'less folate, +5 g fibre');
    assert.equal(swapNote('okra', 40, 'cauliflower', 40), undefined);
  });

  it('the carrot swap always says it loses the vitamin A (carrot is in the salad for it), at any amount', () => {
    const carrot = SLOTS.salad.foods.find((f) => f.food === 'carrot')!;
    for (const g of [5, 8, 40]) assert.match(swapNote('carrot', g, carrot.alt!, g, carrot.for) ?? '', /almost no vitamin A/, `${g} g`);
  });
});

describe('across the plan', () => {
  it('changing a price changes every cost that uses it, and nothing else', () => {
    const base = computePlan();
    const prices = { ...DEFAULT_PRICE_TABLE, milk: DEFAULT_PRICE_TABLE.milk * 2 };
    const edited = computePlan(prices);
    const milkLine = base.grocery.flatMap((g) => g.lines).find((l) => l.food === 'milk')!;
    assert.ok(Math.abs(edited.weeklyFoodCost - base.weeklyFoodCost - milkLine.weeklyCost) < 0.5);
    assert.deepEqual(edited.days.map((d) => d.totals), base.days.map((d) => d.totals));
  });

  it('nutrient gaps match the documented lists in tests/known-gaps.json: no new gaps, none silently closed', () => {
    const belowEar = new Set<string>();
    const rdaBelowTarget = new Set<string>();
    for (const r of auditPlan(computePlan())) {
      const id = r.info.key;
      if (r.status === 'below-ear') belowEar.add(id);
      if (r.info.rdaTarget && r.info.key !== 'biotin' && (r.status === 'below-rda' || r.status === 'below-ai')) rdaBelowTarget.add(id);
    }
    if (process.env.KNOWN_GAPS_DUMP) console.log(JSON.stringify({ belowEar: [...belowEar].sort(), rdaBelowTarget: [...rdaBelowTarget].sort() }, null, 2));
    for (const [name, found, known] of [
      ['belowEar', belowEar, KNOWN.belowEar],
      ['rdaBelowTarget', rdaBelowTarget, KNOWN.rdaBelowTarget],
    ] as const) {
      const k = new Set(known);
      assert.deepEqual([...found].filter((x) => !k.has(x)), [], `new ${name} gaps`);
      assert.deepEqual(known.filter((x) => !found.has(x)), [], `${name} gaps now closed: remove them from tests/known-gaps.json`);
    }
  });

  it('meets the EAR for iron, zinc, calcium, folate, B12, vitamin C, vitamin A and magnesium', () => {
    const must = ['iron', 'zinc', 'calcium', 'folate', 'b12', 'vitC', 'vitA', 'magnesium'];
    for (const r of auditPlan(computePlan())) if (must.includes(r.info.key)) assert.notEqual(r.status, 'below-ear', r.info.label);
  });
});

describe('meal content', () => {
  const meals = allMeals();

  it('Meal 1 (Round 7): ≤ 5 ingredients, one seed jar, multiples of 5 g, the same recipe every day', () => {
    const m = MEAL_PLAN.meal1;
    assert.ok(m.items.length <= 5, `${m.id}: ${m.items.length} ingredients`);
    assert.equal(m.items.filter((it) => it.slot === 'seeds').length, 1, `${m.id}: seed jar`);
    assert.ok(!m.items.some((it) => it.food && FOODS[it.food].category === 'Nuts & seeds' && it.food !== 'peanuts'), `${m.id}: loose seeds outside the jar`);
    for (const it of m.items) {
      const g = QUANTITIES[m.id][itemKey(it)];
      assert.equal(g % 5, 0, `${m.id} ${itemKey(it)}: ${g} g`);
      assert.ok(g > 0, `${m.id} ${itemKey(it)}`);
    }
    // Each seed in the jar too, as resolved for the app.
    for (const it of buildWeek()[0].meals[1].meal.items) assert.equal(it.g % 5, 0, `${it.food}: ${it.g} g`);
  });

  it('office curd: the same weight (lunch + Meal 3) every weekday; the paneer roll has tofu', () => {
    const week = buildWeek().filter((d) => !d.isWeekend);
    const office = week.map((d) => d.meals.filter((pm) => pm.slot === 2 || pm.slot === 3).flatMap((pm) => pm.meal.items).filter((it) => it.food === 'curd').reduce((a, it) => a + it.g, 0));
    assert.ok(PLAN_RULES.officeCurdSameDaily);
    assert.ok(office[0] > 0 && office.every((g) => g === office[0]), `office curd per weekday ${office}`);
    assert.ok(QUANTITIES['l-paneer-bhurji-roll'].tofu > 0);
  });

  it('weekday Meal 3 is eaten cold (no office microwave); it may be cooked', () => {
    assert.equal(MEAL_PLAN.weekdayMeal3.requiresReheat, false);
    assert.ok(MEAL_PLAN.weekdayMeal3.madeWhen, 'Meal 3 says when it is made');
  });

  it('every meal has quantities, steps, times, flavour and substitutions', () => {
    for (const m of meals) {
      assert.ok(m.items.length > 0 && m.steps.length > 0, `${m.id}: no items or steps`);
      assert.ok(m.activeMin > 0 && m.totalMin >= m.activeMin, `${m.id}: times`);
      assert.ok(m.flavour.length > 10, `${m.id}: no flavour note`);
      assert.ok(m.substitutions.length > 0, `${m.id}: no substitutions`);
      const keys = m.items.map(itemKey);
      assert.equal(new Set(keys).size, keys.length, `${m.id}: an item appears twice`);
      for (const it of m.items) {
        assert.ok(it.g > 0, `${m.id}: ${itemKey(it)} has a zero starting amount`);
      }
    }
  });

  it('every tutorial id exists', () => {
    for (const m of meals) for (const t of m.tutorials ?? []) assert.ok(t in COOKING_TUTORIALS, `${m.id}: ${t}`);
  });

  it('the plan has a cooking card (steps) for every dinner', () => {
    const dinners = planDinners();
    assert.ok(dinners.length >= 5);
    for (const d of dinners) assert.ok(d.meal.steps.length >= 3, `${d.meal.id}: too few steps for a card`);
  });

  it('weekday office lunches are cooked fresh the same morning and cooled before boxing, with ≤ 3 min of packing for you', () => {
    for (const d of WEEKDAYS) {
      const m = MEAL_PLAN.lunches[d];
      assert.equal(m.madeWhen, 'morning', d);
      assert.ok(m.steps.some((x) => /cool/i.test(x) && /before boxing/i.test(x)), `${d}: no cooling step`);
      assert.ok((m.morningMin ?? 99) <= 3, `${d}: ${m.morningMin} min`);
    }
  });
});

describe('reproducible quantities', () => {
  it('the solver output covers exactly the items in the meal data (re-run npm run solve after editing meals)', () => {
    const expected = new Set(allMeals().flatMap((m) => m.items.map((it) => `${m.id}|${itemKey(it)}`)));
    const actual = new Set(Object.entries(QUANTITIES).flatMap(([id, q]) => Object.keys(q).map((k) => `${id}|${k}`)));
    assert.deepEqual([...expected].filter((x) => !actual.has(x)), [], 'meal items missing from the solver output');
    assert.deepEqual([...actual].filter((x) => !expected.has(x)), [], 'stale solver output');
  });

  it('every solved amount is inside the item’s allowed range and a multiple of its step', () => {
    for (const m of allMeals())
      for (const it of m.items) {
        const g = QUANTITIES[m.id][itemKey(it)];
        if (it.range) assert.ok(g >= it.range[0] && g <= it.range[1], `${m.id} ${itemKey(it)}: ${g} outside ${it.range}`);
        if (it.step) assert.equal(g % it.step, 0, `${m.id} ${itemKey(it)}: ${g} not a multiple of ${it.step}`);
      }
  });
});

describe('food data provenance', () => {
  it('every food has a source entry and generated composition, and nothing extra', () => {
    assert.deepEqual([...FOOD_IDS].sort(), Object.keys(SOURCES).sort());
    assert.deepEqual([...FOOD_IDS].sort(), Object.keys(COMPOSITION).sort());
    for (const id of FOOD_IDS) assert.ok(FOODS[id].source.startsWith('IFCT') || FOODS[id].source.startsWith('USDA'), id);
  });

  it('protein, fat, available carbs and fibre are known for every food (no gaps in the energy maths)', () => {
    for (const id of FOOD_IDS) for (const k of ['protein', 'fat', 'carbs', 'fiber'] as const) assert.notEqual(FOODS[id].per100[k], null, `${id}.${k}`);
  });

  it('plant foods have no B12; edible share is between 0.3 and 1', () => {
    for (const id of FOOD_IDS) {
      const f = FOODS[id];
      if (!['milk', 'curd', 'paneer', 'ghee', 'egg'].includes(id)) assert.ok(!f.per100.b12, `${id} has B12`);
      assert.ok(f.edible >= 0.3 && f.edible <= 1, `${id}: edible ${f.edible}`);
    }
  });

  // IFCT's published energy for fibre-rich foods often matches its macros WITHOUT the fibre term (e.g. guava, amaranth),
  // although its method section lists 8 kJ/g for fibre. So a food passes if the table's kcal is within 15% of
  // 4/4/9 either with or without 2 kcal/g fibre. That still catches unit mix-ups (×10, kJ vs kcal).
  it('each food’s table kcal is within 15% of 4/4/9 (with or without 2 kcal/g fibre)', () => {
    for (const id of FOOD_IDS) {
      if (id === 'lemon') continue; // ~25 kcal per 100 g: tiny numbers make the ratio meaningless
      const f = FOODS[id];
      const n = { protein: f.per100.protein!, carbs: f.per100.carbs!, fat: f.per100.fat!, fiber: f.per100.fiber! };
      const withFibre = atwaterKcal(n);
      const without = atwaterKcal({ ...n, fiber: 0 });
      const t = f.tabulatedKcal;
      assert.ok(t !== null && Math.min(pct(withFibre, t), pct(without, t)) <= 0.15, `${id}: ${t} vs ${Math.round(without)}–${Math.round(withFibre)}`);
    }
  });

  it('daily guidelines match the brief (kcal 2550–2750, protein 110–140 g, fibre ≤ 50 g)', () => {
    assert.deepEqual([KCAL_RANGE, PROTEIN_RANGE, FIBRE_MAX], [[2550, 2750], [110, 140], 50]);
  });

  it('itemsNutrients is additive', () => {
    const a = itemsNutrients([{ food: 'milk', g: 100 }]);
    const b = itemsNutrients([{ food: 'milk', g: 200 }]);
    assert.ok(Math.abs(b.kcal - 2 * a.kcal) < 1e-9);
  });
});

