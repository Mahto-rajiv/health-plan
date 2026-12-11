'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ShoppingBasket, CalendarDays, Wallet, Scale, Printer, ShieldCheck } from 'lucide-react';
import { ingredientValues, type ComputedPlan } from '@/lib/meal-plans';
import { DAYS, type DayName } from '@/lib/data/meal-plans';
import { BUDGET_NOTES, PANTRY_MONTHLY, FOOD_SAFETY } from '@/lib/data/nutrition-guide';
import { BUDGET, BUDGET_LABEL, DAILY, KCAL_RANGE, PROTEIN_RANGE, FIBRE_MAX, budgetStatus, withinGuideline } from '@/lib/config';
import { PRICES_AS_OF } from '@/lib/data/prices';
import { useToday } from '@/lib/hooks';
import { usePlan, usePrices } from '@/lib/plan-hooks';
import { NutrientAudit } from '@/components/meals/NutrientAudit';
import { dayName } from '@/lib/dates';
import { formatINR, roundTo, cn } from '@/lib/utils';
import { roundKcal } from '@/lib/nutrition';
import type { Nutrients } from '@/lib/data/foods';
import { Segmented } from '@/components/ui/Segmented';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Callout } from '@/components/ui/Callout';
import { Disclosure } from '@/components/ui/Disclosure';
import { MealCard } from '@/components/meals/MealCard';
import { References } from '@/components/References';

/** "a–b", or just "a" when both ends round to the same value. */
const span = (a: number | string, b: number | string) => (a === b ? `${a}` : `${a}–${b}`);

type View = 'day' | 'nutrients' | 'grocery' | 'prep';

const STATUS_TONE = {
  within: 'text-good',
  over: 'text-alert',
} as const;

export function MealPlansView() {
  const today = useToday();
  const plan = usePlan();
  const [pickedDay, setPickedDay] = useState<DayName | null>(null);
  const [view, setView] = useState<View>('day');

  const day: DayName = pickedDay ?? (today ? dayName(today) : 'Monday');
  const computed = plan.days.find((d) => d.day === day)!;
  const status = budgetStatus(plan.monthlyCost);

  return (
    <div className="space-y-5">
      <Card className="rise space-y-3 bg-linear-to-br from-surface to-accent-soft/40">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold text-ink">{plan.def.name}</h2>
          <Badge tone="outline">{plan.def.diet}</Badge>
        </div>
        <p className="text-sm text-ink-2">{plan.def.summary}</p>
        <div className="tabular grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm sm:grid-cols-4">
          <PlanStat label="Calories / day" value={span(roundKcal(plan.ranges.kcal[0]), roundKcal(plan.ranges.kcal[1]))} />
          <PlanStat label="Protein / day" value={`${span(Math.round(plan.ranges.protein[0]), Math.round(plan.ranges.protein[1]))} g`} />
          <PlanStat label="Fibre / day" value={`${span(Math.round(plan.ranges.fiber[0]), Math.round(plan.ranges.fiber[1]))} g`} />
          <PlanStat label="Est. cost / month" value={formatINR(roundTo(plan.monthlyCost, 100))} className={STATUS_TONE[status]} hint={BUDGET_LABEL[status]} />
        </div>
      </Card>

      <Segmented<View>
        wrap
        label="Section"
        value={view}
        onChange={setView}
        options={[
          { value: 'day', label: 'Daily meals' },
          { value: 'nutrients', label: 'Vitamins & minerals' },
          { value: 'grocery', label: 'Groceries & cost' },
          { value: 'prep', label: 'Prep & safety' },
        ]}
      />

      {view === 'day' && (
        <section aria-label="Daily meals" className="fade-in space-y-4">
          <div className="scroll-x -mx-4 -mt-2 px-4 pt-2 pb-1 sm:mx-0 sm:px-0">
            <div className="flex gap-2 sm:grid sm:grid-cols-7" role="group" aria-label="Day of week">
              {DAYS.map((d) => {
                const active = d === day;
                const isToday = today ? dayName(today) === d : false;
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={active}
                    aria-label={`${d}${isToday ? ' (today)' : ''}`}
                    onClick={() => setPickedDay(d)}
                    className={cn(
                      'press t-ui relative flex min-w-[3.5rem] shrink-0 flex-col items-center rounded-2xl border px-2.5 py-2 text-sm font-bold',
                      active
                        ? 'border-transparent bg-linear-to-br from-accent to-accent-strong text-on-accent shadow-[var(--shadow-glow)]'
                        : 'border-line bg-surface text-ink-2 shadow-[var(--shadow-card)] hover:-translate-y-0.5 hover:text-ink',
                      isToday && !active && 'ring-2 ring-lime',
                    )}
                  >
                    {d.slice(0, 3)}
                    <span className={cn('text-[10px] font-medium', active ? 'text-on-accent/80' : 'text-muted')}>
                      {isToday ? 'today' : d === 'Saturday' || d === 'Sunday' ? 'home' : 'office'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <DayTotals
            key={`totals-${day}`}
            totals={computed.totals}
            minutes={computed.activeMinutes}
            morning={computed.morningMinutes}
            weekend={computed.isWeekend}
            cost={computed.cost}
            averageCost={plan.weeklyFoodCost / 7}
          />

          <div key={day} className="stagger grid items-start gap-4 xl:grid-cols-2">
            {computed.meals.map((pm, i) => (
              <MealCard key={`${day}-${pm.slot}`} planned={pm} totals={computed.mealTotals[i]} cost={computed.mealCosts[i]} />
            ))}
          </div>
          <p className="text-xs text-muted">Nutrient values are estimates (IFCT 2017, USDA SR28).</p>
        </section>
      )}

      {view === 'nutrients' && (
        <Card className="fade-in">
          <NutrientAudit plan={plan} />
        </Card>
      )}

      {view === 'grocery' && <GroceryView plan={plan} />}
      {view === 'prep' && <PrepView plan={plan} />}
    </div>
  );
}

function PlanStat({ label, value, className, hint }: { label: string; value: string; className?: string; hint?: string }) {
  return (
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</div>
      <div className={cn('font-display mt-0.5 text-lg font-bold text-ink', className)}>{value}</div>
      {hint && <div className={cn('text-[11px]', className)}>{hint}</div>}
    </div>
  );
}

function DayTotals({
  totals,
  minutes,
  morning,
  weekend,
  cost,
  averageCost,
}: {
  totals: Nutrients;
  minutes: number;
  morning: number;
  weekend: boolean;
  cost: number;
  averageCost: number;
}) {
  const fatPct = ((totals.fat * 9) / totals.kcal) * 100;
  const rows = [
    { label: 'Calories', value: `${roundKcal(totals.kcal)}`, target: `${KCAL_RANGE[0].toLocaleString('en-IN')}–${KCAL_RANGE[1].toLocaleString('en-IN')}`, ok: withinGuideline(totals.kcal, ...KCAL_RANGE), frac: totals.kcal / KCAL_RANGE[1] },
    { label: 'Protein', value: `${Math.round(totals.protein)} g`, target: `${Math.round(PROTEIN_RANGE[0])}–${Math.round(PROTEIN_RANGE[1])} g`, ok: withinGuideline(totals.protein, ...PROTEIN_RANGE), frac: totals.protein / PROTEIN_RANGE[1] },
    { label: 'Fibre', value: `${Math.round(totals.fiber)} g`, target: `≤ ${FIBRE_MAX} g`, ok: withinGuideline(totals.fiber, null, FIBRE_MAX), frac: totals.fiber / FIBRE_MAX },
    { label: 'Fat', value: `${Math.round(totals.fat)} g (${Math.round(fatPct)}%)`, target: `${DAILY.fatEnergy[0] * 100}–${DAILY.fatEnergy[1] * 100}% of energy`, ok: withinGuideline(fatPct, DAILY.fatEnergy[0] * 100, DAILY.fatEnergy[1] * 100), frac: fatPct / (DAILY.fatEnergy[1] * 100) },
    { label: 'Carbs (available)', value: `${Math.round(totals.carbs)} g`, target: 'the rest', ok: true, frac: undefined as number | undefined },
  ];
  return (
    <Card as="div" className="fade-in p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-sm font-bold tracking-tight text-ink">Day total vs daily guideline</h3>
        <p className="tabular text-xs text-muted">
          {weekend ? `~${minutes} min hands-on cooking` : `~${morning} min hands-on for you before leaving · ~${minutes} min cooking in all (lunch cooked fresh that morning)`}
        </p>
      </div>
      <dl className="tabular grid grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
        {rows.map((r) => (
          <div key={r.label} className="min-w-0">
            <dt className="text-xs text-muted">{r.label}</dt>
            <dd className={cn('text-sm font-semibold', r.ok ? 'text-ink' : 'text-caution')}>{r.value}</dd>
            {r.frac !== undefined && (
              <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2 ring-1 ring-line/70">
                <div
                  className={cn('h-full w-full origin-left rounded-full transition-transform duration-[var(--dur-enter)] ease-[var(--ease-out)]', r.ok ? 'bg-accent' : 'bg-caution')}
                  style={{ transform: `scaleX(${Math.min(Math.max(r.frac, 0), 1)})` }}
                />
              </div>
            )}
            <dd className="mt-1 text-[11px] text-muted">guide {r.target}</dd>
          </div>
        ))}
      </dl>
      <p className="tabular mt-3 border-t border-line pt-2 text-xs text-muted">
        Food today ≈ {formatINR(cost)} · week average ≈ {formatINR(averageCost)} a day · pantry basics +{formatINR(PANTRY_MONTHLY)}/month
      </p>
    </Card>
  );
}

function GroceryView({ plan }: { plan: ComputedPlan }) {
  const status = budgetStatus(plan.monthlyCost);
  return (
    <section aria-label="Groceries and cost" className="stagger space-y-4">
      <Card>
        <CardHeader
          title="Budget"
          icon={<Wallet size={18} />}
          description={`${formatINR(BUDGET.max)} a month is the ceiling, not a target. The plan is built in this order: food safety first, then vitamins, minerals and the calorie and protein guidelines, then less dairy, and only then the lowest cost. No average need (EAR) is given up to save money; a ★ nutrient’s RDA only if closing each 1% of the gap would cost over ₹300 a month. It is held to ${formatINR(BUDGET.planningMax)} at the default prices, leaving 10% for prices that are higher than estimated. Food only, no supplements. Prices are estimates (${PRICES_AS_OF}).`}
        />
        <div className="tabular grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div>
            <div className="text-xs text-muted">Food per week</div>
            <div className="text-lg font-semibold">{formatINR(roundTo(plan.weeklyFoodCost, 10))}</div>
          </div>
          <div>
            <div className="text-xs text-muted">Per month (incl. {formatINR(PANTRY_MONTHLY)} basics)</div>
            <div className={cn('text-lg font-semibold', STATUS_TONE[status])}>≈ {formatINR(roundTo(plan.monthlyCost, 100))}</div>
            <div className={cn('text-xs', STATUS_TONE[status])}>{BUDGET_LABEL[status]}</div>
          </div>
          <div>
            <div className="text-xs text-muted">Per 10 g of protein</div>
            <div className="text-lg font-semibold">₹{plan.costPer10gProtein.toFixed(1)}</div>
          </div>
        </div>

        <Callout tone="good" className="mt-4" title={`Within the ${formatINR(BUDGET.max)} budget`}>
          Prices vary by city and season.
        </Callout>
        <Disclosure summary="About these prices" className="mt-4">
          <ul className="list-disc space-y-1 pl-5 text-xs text-muted">
            {BUDGET_NOTES.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </Disclosure>
      </Card>

      <Card>
        <CardHeader
          title="Weekly grocery list"
          icon={<ShoppingBasket size={18} />}
          description="Quantities for one week, as bought: dry weight for pulses and grains, whole produce including peel and trimmings."
        />
        <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
          {plan.grocery.map((g) => (
            <div key={g.category}>
              <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">{g.category}</h3>
              <ul className="divide-y divide-line text-sm">
                {g.lines.map((l) => (
                  <li key={l.food} className="tabular flex items-baseline justify-between gap-3 py-1.5">
                    <span className="min-w-0">
                      <span className="block text-ink">{l.name}</span>
                      <span className="block text-xs text-muted">{l.pack}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="text-ink-2">{l.buy}</span>
                      <span className="ml-2 inline-block w-14 text-xs text-muted">{formatINR(l.weeklyCost)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <IngredientValueCard />
    </section>
  );
}

function IngredientValueCard() {
  const prices = usePrices();
  const rows = ingredientValues(prices);
  return (
    <Card>
      <CardHeader
        title="Protein for your money"
        icon={<Scale size={18} />}
        description="Main ingredients, cheapest protein first: cost of a typical serving and of 10 g of protein, with the calories and fibre that come with that protein."
      />
      <div className="overflow-x-auto">
        <table className="tabular w-full min-w-[30rem] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs text-muted">
              <th scope="col" className="py-1.5 pr-2 font-medium">Food</th>
              <th scope="col" className="px-2 py-1.5 font-medium">Serving</th>
              <th scope="col" className="px-2 py-1.5 text-right font-medium">₹ / serving</th>
              <th scope="col" className="px-2 py-1.5 text-right font-medium">₹ / 10 g protein</th>
              <th scope="col" className="py-1.5 pl-2 text-right font-medium">kcal · fibre per 10 g</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.food}>
                <th scope="row" className="py-1.5 pr-2 font-normal text-ink">{r.name}</th>
                <td className="px-2 py-1.5 text-xs text-muted">{r.serving}</td>
                <td className="px-2 py-1.5 text-right">{formatINR(r.costPerServing)}</td>
                <td className="px-2 py-1.5 text-right font-semibold">₹{r.costPer10gProtein.toFixed(1)}</td>
                <td className="py-1.5 pl-2 text-right text-xs text-muted">
                  {Math.round(r.kcalPer10gProtein)} kcal · {r.fiberPer10gProtein.toFixed(1)} g
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-muted">
        <li>Weights are dry for pulses, grains and soya.</li>
        <li>
          Cheap is not the only test. Pulses bring a lot of fibre with their protein, which is why the plans cap them early on and
          lean on dairy; grains and pulses also complement each other’s amino acids.
        </li>
        <li>Paneer and ghee: buy sealed, branded packs. They carry an FSSAI licence number, ingredients and a use-by date; loose ones are cheaper but their quality and freshness can’t be checked.</li>
      </ul>
    </Card>
  );
}

function PrepView({ plan }: { plan: ComputedPlan }) {
  return (
    <section aria-label="Preparation and safety" className="stagger grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader title="Weekly preparation" icon={<CalendarDays size={18} />} description="What to do ahead, so weekday mornings stay short." />
        <ol className="space-y-3 text-sm">
          {plan.def.prepStrategy.map((s, i) => (
            <li key={s} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent-strong">{i + 1}</span>
              <span className="text-ink-2">{s}</span>
            </li>
          ))}
        </ol>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/meal-plans/cards"
            className="press t-ui inline-flex min-h-10 items-center gap-2 rounded-full border border-line-strong px-4 text-sm font-medium text-ink hover:bg-surface-2"
          >
            <Printer size={16} aria-hidden /> Printable dinner cooking cards
          </Link>
        </div>
        {plan.def.notes.length > 0 && (
          <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-ink-2">
            {plan.def.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
      </Card>
      <Card>
        <CardHeader title="Food safety" icon={<ShieldCheck size={18} />} description="The office lunch travels ~2 h and is eaten cold." />
        <p className="mb-1 text-sm font-medium text-ink">Office lunch</p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-ink-2">
          {FOOD_SAFETY.office.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className="mb-1 mt-4 text-sm font-medium text-ink">Buying and storing ingredients</p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-ink-2">
          {FOOD_SAFETY.buying.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <References ids={FOOD_SAFETY.refs} />
      </Card>
    </section>
  );
}
