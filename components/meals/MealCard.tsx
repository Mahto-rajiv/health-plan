import { Clock, Repeat, Briefcase, Timer, CookingPot, Snowflake, ArrowLeftRight } from 'lucide-react';
import { FOODS, type Nutrients } from '@/lib/data/foods';
import { MEAL_SLOTS, type PlannedMeal } from '@/lib/data/meal-plans';
import { cookingTutorials } from '@/lib/data/tutorials';
import { formatQuantity, itemNutrients, itemsNutrients, roundKcal } from '@/lib/nutrition';
import { storageAdvice } from '@/lib/meal-plans';
import { formatINR } from '@/lib/utils';
import { Badge } from '../ui/Badge';
import { Disclosure } from '../ui/Disclosure';
import { TutorialLinks } from '../ui/ExternalLink';

const TAGS = {
  'fixed-daily': { label: 'Same every day', tone: 'accent', Icon: Repeat },
  'fixed-weekday': { label: 'Same Mon–Fri', tone: 'accent', Icon: Repeat },
  'office-lunch': { label: 'Eaten cold at the office', tone: 'info', Icon: Briefcase },
} as const;

export function MacroLine({ n, compact }: { n: Nutrients; compact?: boolean }) {
  return (
    <div className="tabular flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
      <span>
        <span className="font-semibold text-ink">{roundKcal(n.kcal)}</span> kcal
      </span>
      <span>
        <span className="font-semibold text-ink">{Math.round(n.protein)}</span> g protein
      </span>
      {!compact && (
        <>
          <span>{Math.round(n.carbs)} g carbs</span>
          <span>{Math.round(n.fat)} g fat</span>
          <span>{Math.round(n.fiber)} g fibre</span>
        </>
      )}
    </div>
  );
}

/** The Meal 1 seed jar is three foods (for nutrients and shopping) but one ingredient in the kitchen: show it as one row. */
function displayItems(items: PlannedMeal['meal']['items']) {
  const jar = items.filter((it) => it.slot === 'seeds');
  const rows = items.filter((it) => it.slot !== 'seeds').map((it) => ({ it, name: FOODS[it.food].name, qty: formatQuantity(it), note: it.note, n: itemNutrients(it) }));
  if (jar.length) {
    const g = Math.round(jar.reduce((t, it) => t + it.g, 0));
    rows.splice(items.indexOf(jar[0]), 0, { it: jar[0], name: 'Seed jar (equal parts sunflower, pumpkin and sesame seeds)', qty: `${g} g`, note: jar[0].note, n: itemsNutrients(jar) });
  }
  return rows;
}

export function MealCard({ planned, totals, cost }: { planned: PlannedMeal; totals: Nutrients; cost: number }) {
  const { meal, slot, time, tag } = planned;
  const t = tag ? TAGS[tag] : null;
  const tutorials = cookingTutorials(meal.tutorials);
  const storage = storageAdvice(planned);
  return (
    <article className="overflow-hidden rounded-[var(--radius-card)] border border-line/70 bg-surface shadow-[var(--shadow-card)]">
      <header className="border-b border-line bg-linear-to-br from-surface-2 to-surface px-4 py-3.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          <span className="font-semibold uppercase tracking-wide text-accent">{MEAL_SLOTS[slot].name}</span>
          <span aria-hidden>·</span>
          <span className="inline-flex items-center gap-1">
            <Clock size={12} aria-hidden />
            {time}
          </span>
          {t && (
            <Badge tone={t.tone} className="ml-auto">
              <t.Icon size={12} aria-hidden />
              {t.label}
            </Badge>
          )}
        </div>
        <h3 className="mt-1.5 font-display text-base font-bold leading-snug tracking-tight text-ink">{meal.title}</h3>
        <div className="mt-1">
          <MacroLine n={totals} />
        </div>
        <div className="tabular mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
          <span className="inline-flex items-center gap-1">
            <Timer size={12} aria-hidden />
            {meal.madeWhen === 'night-before'
              ? `${meal.activeMin} min hands-on the evening before · ${meal.morningMin ?? 0} min to pack in the morning`
              : `${meal.activeMin} min hands-on · ${meal.totalMin} min total`}
          </span>
          {meal.pots > 0 && (
            <span className="inline-flex items-center gap-1">
              <CookingPot size={12} aria-hidden />
              {meal.pots} pot{meal.pots === 1 ? '' : 's'}
            </span>
          )}
          {!meal.requiresReheat && tag === 'office-lunch' && (
            <span className="inline-flex items-center gap-1">
              <Snowflake size={12} aria-hidden />
              no reheating
            </span>
          )}
          <span>≈ {formatINR(cost)} a serving</span>
        </div>
      </header>

      <ul className="divide-y divide-line">
        {displayItems(meal.items).map(({ it, name, qty, note, n }, idx) => {
          return (
            <li key={`${it.food}-${idx}`} className="t-ui flex items-start justify-between gap-3 px-4 py-2.5 text-sm hover:bg-surface-2/60">
              <div className="min-w-0">
                <div className="text-ink">{name}</div>
                <div className="text-xs text-muted">
                  {qty}
                  {note && <> · {note}</>}
                </div>
                {it.alt && (
                  <div className="mt-0.5 inline-flex items-center gap-1 text-xs text-ink-2">
                    <ArrowLeftRight size={11} aria-hidden className="shrink-0 text-muted" />
                    Not in the market? {FOODS[it.alt.food].name}, {formatQuantity(it.alt)}
                    {it.alt.note && <span className="text-muted"> ({it.alt.note})</span>}
                  </div>
                )}
              </div>
              <div className="tabular shrink-0 text-right text-xs text-muted">
                <div>{Math.round(n.kcal)} kcal</div>
                <div>{n.protein.toFixed(n.protein < 10 ? 1 : 0)} g P</div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="border-t border-line bg-surface-2/40 p-3">
        <Disclosure summary="Preparation, swaps, storage & nutrients">
          <div className="space-y-3">
            {meal.dayBefore && (
              <p>
                <span className="font-medium text-ink">Day before: </span>
                {meal.dayBefore}
              </p>
            )}
            <ol className="list-decimal space-y-1 pl-5">
              {meal.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            {meal.why && <p className="text-muted">{meal.why}</p>}
            <p>
              <span className="font-medium text-ink">Flavour: </span>
              {meal.flavour}
            </p>
            {meal.substitutions.length > 0 && (
              <div>
                <p className="font-medium text-ink">Swaps</p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {meal.substitutions.map((s) => (
                    <li key={s.swap}>
                      {s.swap} → {s.with}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {storage.length > 0 && (
              <div>
                <p className="font-medium text-ink">Storage and safety</p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {storage.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            <dl className="tabular grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
              {[
                ['Iron', `${totals.iron.toFixed(1)} mg`],
                ['Calcium', `${Math.round(totals.calcium)} mg`],
                ['Zinc', `${totals.zinc.toFixed(1)} mg`],
                ['Vitamin C', `${Math.round(totals.vitC)} mg`],
                ['Vitamin B12', `${totals.b12.toFixed(1)} µg`],
                ['Folate', `${Math.round(totals.folate)} µg`],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-surface-2 px-2.5 py-1.5 ring-1 ring-line/60">
                  <dt className="text-muted">{k}</dt>
                  <dd className="font-medium text-ink">≈ {v}</dd>
                </div>
              ))}
            </dl>
            {tutorials.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted">Cooking tutorials</p>
                <TutorialLinks tutorials={tutorials} />
              </div>
            )}
          </div>
        </Disclosure>
      </div>
    </article>
  );
}
