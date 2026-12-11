import type { Metadata } from 'next';
import { Calculator, Clock, Droplets, Pill, Scale, Sprout, TrendingUp, Salad, Shuffle } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Callout } from '@/components/ui/Callout';
import { ButtonLink } from '@/components/ui/Button';
import { References } from '@/components/References';
import { ENERGY_MATH, ENERGY_NOTE, GAIN_RULES, GUT, HYDRATION, SUPPLEMENTS, TARGETS, TRAINING_DAY } from '@/lib/data/nutrition-guide';
import { MEAL_SLOTS, type MealSlot } from '@/lib/data/meal-plans';
import { DAILY, DIET, FLEXIBILITY, GUIDELINES, KCAL_RANGE, PROTEIN_RANGE, FIBRE_MAX } from '@/lib/config';

export const metadata: Metadata = { title: 'Nutrition' };

export default function NutritionPage() {
  return (
    <>
      <PageHeader
        icon={Salad}
        tone="nutri"
        title="Nutrition"
        description="Your daily guidelines, and how flexible they are."
        actions={<ButtonLink href="/meal-plans" variant="secondary" className="border-transparent">Open meal plans</ButtonLink>}
      />

      <div className="stagger space-y-5">
        <section aria-labelledby="targets" className="space-y-3">
          <h2 id="targets" className="sr-only">Daily guidelines</h2>
          <Card as="div" className="bg-linear-to-br from-surface to-accent-soft/50 p-4 sm:p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted">Daily guidelines</div>
            <div className="font-display tabular mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              {KCAL_RANGE[0].toLocaleString('en-IN')}–{KCAL_RANGE[1].toLocaleString('en-IN')}
              <span className="ml-1 text-sm font-normal text-muted">kcal</span>
            </div>
            <div className="tabular mt-1 text-sm text-ink-2">
              Protein {Math.round(PROTEIN_RANGE[0])}–{Math.round(PROTEIN_RANGE[1])} g · fibre ≤ {FIBRE_MAX} g
            </div>
            <p className="mt-2 text-xs text-muted">
              Slow gain of {DAILY.gainPerMonth[0]}–{DAILY.gainPerMonth[1]} kg a month. Guidelines, not limits: within ~{GUIDELINES.dayTolerance * 100}% on a day is on
              track; aim for at least {GUIDELINES.proteinMinG} g protein on most days. {DIET.pattern}.
            </p>
          </Card>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {TARGETS.map((t) => (
              <Card key={t.key} as="div" className="p-3">
                <div className="text-xs font-medium text-muted">{t.label}</div>
                <div className="mt-0.5 text-sm font-semibold text-ink">{t.value}</div>
              </Card>
            ))}
          </div>
          <Callout tone="info">
            Fat {DAILY.fatEnergy[0] * 100}–{DAILY.fatEnergy[1] * 100}% of energy, fluids {DAILY.fluidsL[0]}–{DAILY.fluidsL[1]} L, salt ~{DAILY.saltG} g (iodised) every day.
            These are ranges, not exact figures: food labels, portions and your metabolism all vary by 10% or more.
          </Callout>
        </section>

        <Card>
          <CardHeader
            title="Flexible by design"
            icon={<Shuffle size={18} />}
            description={`The plan is a default week, not a rulebook. Adequate protein, a balanced week and habits you can keep matter more than exact numbers. The one fixed rule: ${DIET.pattern.toLowerCase()}.`}
          />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FLEXIBILITY.rules.map((r) => (
              <li key={r.title} className="rounded-xl bg-surface-2 p-3 text-sm ring-1 ring-line/60">
                <div className="font-medium text-ink">{r.title}</div>
                <p className="mt-1 text-ink-2">{r.body}</p>
              </li>
            ))}
          </ul>
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader title="Where the calorie numbers come from" icon={<Calculator size={18} />} />
            <dl className="tabular divide-y divide-line text-sm">
              {ENERGY_MATH.map((r) => (
                <div key={r.label} className="flex justify-between gap-4 py-2">
                  <dt className="text-ink-2">{r.label}</dt>
                  <dd className="shrink-0 font-medium text-ink">{r.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-ink-2">
              These targets are estimates, not measurements. They include ~100–200 kcal for the new training. Your weekly weigh-in then shows
              whether the target is right for you.
            </p>
            <p className="mt-2 text-xs text-muted">{ENERGY_NOTE}</p>
            <References ids={['faoEnergy', 'faoFoodEnergy', 'icmr2020']} />
          </Card>

          <Card>
            <CardHeader title="Why each target" icon={<Scale size={18} />} />
            <ul className="space-y-3 text-sm">
              {TARGETS.map((t) => (
                <li key={t.key}>
                  <span className="font-medium text-ink">{t.label}: </span>
                  <span className="text-ink-2">{t.basis}</span>
                </li>
              ))}
            </ul>
            <References ids={TARGETS.flatMap((t) => t.refs)} />
          </Card>
        </div>

        <Card>
          <CardHeader title="Meal timing" icon={<Clock size={18} />} description="Gym in the morning: a banana before, Meal 1 after, then the office day. Four meals and the banana by default; a snack, treat or meal out fits around them." />
          <ul className="divide-y divide-line sm:hidden">
            {([0, 1, 2, 3, 4] as MealSlot[]).map((s) => (
              <li key={s} className="py-3 text-sm">
                <div className="font-medium text-ink">{MEAL_SLOTS[s].name}</div>
                <div className="tabular mt-0.5 text-xs text-muted">
                  Weekdays {MEAL_SLOTS[s].weekday} · Weekends {MEAL_SLOTS[s].weekend}
                </div>
                <p className="mt-1 text-ink-2">{MEAL_SLOTS[s].role}</p>
              </li>
            ))}
          </ul>
          <div className="hidden sm:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th className="py-2 pr-2 font-medium">Meal</th>
                  <th className="px-2 py-2 font-medium">Weekdays</th>
                  <th className="px-2 py-2 font-medium">Weekends</th>
                  <th className="py-2 pl-2 font-medium">Rule</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {([0, 1, 2, 3, 4] as MealSlot[]).map((s) => (
                  <tr key={s}>
                    <td className="whitespace-nowrap py-2.5 pr-2 font-medium text-ink">{MEAL_SLOTS[s].name}</td>
                    <td className="px-2 py-2.5 text-ink-2">{MEAL_SLOTS[s].weekday}</td>
                    <td className="whitespace-nowrap px-2 py-2.5 text-ink-2">{MEAL_SLOTS[s].weekend}</td>
                    <td className="py-2.5 pl-2 text-ink-2">{MEAL_SLOTS[s].role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
          {[TRAINING_DAY.weekday, TRAINING_DAY.weekend].map((t) => (
            <Card key={t.title}>
              <CardHeader title={t.title} />
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-2">
                {t.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
        <Callout tone="info" title="Training days vs rest days">
          {TRAINING_DAY.same}
        </Callout>

        <Card>
          <CardHeader title="Weight-gain system" icon={<TrendingUp size={18} />} description={GAIN_RULES.rate} />
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-3 text-sm text-ink-2">
              <p>{GAIN_RULES.why}</p>
              <p>{GAIN_RULES.timeline}</p>
              <div>
                <div className="mb-1 font-medium text-ink">How to weigh</div>
                <p>{GAIN_RULES.weigh}</p>
              </div>
            </div>
            <div>
              <div className="mb-2 text-sm font-medium text-ink">When to change the food</div>
              <ul className="divide-y divide-line rounded-xl border border-line">
                {GAIN_RULES.decisions.map((d) => (
                  <li key={d.when} className="grid gap-1 p-3 text-sm sm:grid-cols-[1fr_1fr] sm:gap-4">
                    <span className="text-ink-2">{d.when}</span>
                    <span className="font-medium text-ink">{d.then}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <References ids={GAIN_RULES.refs} />
        </Card>

        <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
          <Card>
            <CardHeader title="Digestive comfort" icon={<Sprout size={18} />} description={GUT.intro} />
            <ul className="grid gap-3 sm:grid-cols-2">
              {GUT.steps.map((s) => (
                <li key={s.title} className="rounded-xl bg-surface-2 p-3 text-sm ring-1 ring-line/60">
                  <div className="font-medium text-ink">{s.title}</div>
                  <p className="mt-1 text-ink-2">{s.body}</p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">{GUT.curdNote}</p>
            <Callout tone="caution" className="mt-4" title="Stop changing the diet if you notice any of these: they are not a diet problem">
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {GUT.redFlags.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </Callout>
            <References ids={GUT.refs} />
          </Card>
          <Card className="h-fit">
            <CardHeader title="Hydration" icon={<Droplets size={18} />} description="2.5–3.5 L of fluid a day" />
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-2">
              {HYDRATION.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
            <References ids={['efsaWater', 'namWater', 'icmr2024', 'odsIodine']} />
          </Card>
        </div>

        <Card>
          <CardHeader title="Supplements" icon={<Pill size={18} />} description="Food first. The plans reach the calorie and protein targets without any." />
          <ul className="grid gap-3 lg:grid-cols-2">
            {SUPPLEMENTS.map((x) => (
              <li key={x.name} className="rounded-xl border border-line p-3.5 text-sm">
                <div className="font-semibold text-ink">{x.name}</div>
                <p className="mt-1.5 text-ink-2">{x.body}</p>
              </li>
            ))}
          </ul>
          <References ids={SUPPLEMENTS.flatMap((x) => x.refs)} />
        </Card>
      </div>
    </>
  );
}
