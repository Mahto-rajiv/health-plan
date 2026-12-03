'use client';

import Link from 'next/link';
import { ArrowRight, CalendarCheck2, ChevronRight, Clock, Coffee, Dumbbell, Flame, ListTodo, Moon, Soup, Sun, Utensils, Wheat, Beef, type LucideIcon } from 'lucide-react';
import { useToday } from '@/lib/hooks';
import { addDays, dayName, longDate } from '@/lib/dates';
import { GYM_DAYS_PER_WEEK, MAX_DAYS_IN_A_ROW, SESSIONS } from '@/lib/data/training';
import { MEAL_SLOTS } from '@/lib/data/meal-plans';
import { PHASES } from '@/lib/config';
import { useActivePlan } from '@/lib/plan-hooks';
import { weekLabel, weekOn } from '@/lib/phase';
import { roundKcal } from '@/lib/nutrition';
import { estimateMinutes, plannedFor, sessionsFor } from '@/lib/training';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import { ButtonLink } from '@/components/ui/Button';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** Icon + colour per meal position in the day (breakfast → dinner). */
const MEAL_LOOK: { icon: LucideIcon; tile: string }[] = [
  { icon: Coffee, tile: 'bg-meal-soft text-meal' },
  { icon: Sun, tile: 'bg-train-soft text-train' },
  { icon: Soup, tile: 'bg-nutri-soft text-nutri' },
  { icon: Moon, tile: 'bg-rest-soft text-rest' },
];

export function DashboardView() {
  const today = useToday();
  if (!today) {
    return (
      <div className="space-y-5" aria-busy="true">
        <div className="h-56 animate-pulse rounded-[1.75rem] bg-line/70" />
        <div className="grid gap-5 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className={cn('h-64 animate-pulse rounded-[var(--radius-card)] bg-line/60', i === 0 && 'lg:col-span-2')} />
          ))}
        </div>
      </div>
    );
  }
  return <Dashboard today={today} />;
}

function Dashboard({ today }: { today: string }) {
  const week = weekOn(today);
  const { plan, phase } = useActivePlan(today);
  const target = PHASES[phase];
  const day = plan.days.find((d) => d.day === dayName(today))!;

  const stats = [
    { label: 'Calories', value: roundKcal(day.totals.kcal).toLocaleString('en-IN'), unit: 'kcal', icon: Flame, sub: `target ${target.kcal[0].toLocaleString('en-IN')}–${target.kcal[1].toLocaleString('en-IN')}` },
    { label: 'Protein', value: Math.round(day.totals.protein), unit: 'g', icon: Beef, sub: `target ${Math.round(target.protein[0])}–${Math.round(target.protein[1])} g` },
    { label: 'Fibre', value: Math.round(day.totals.fiber), unit: 'g', icon: Wheat, sub: `cap ${target.fibreMax} g` },
    { label: 'Program', value: `Wk ${week}`, icon: CalendarCheck2, sub: target.name.split(' · ')[0] },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="hero-surface rounded-[1.75rem] p-5 shadow-[var(--shadow-lift)] sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-lime/90">{longDate(today)}</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{greeting()}</h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/70 sm:text-[15px]">
              Here&apos;s your plan for today — training, meals and tonight&apos;s prep in one place.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 sm:max-w-xs sm:justify-end">
            <Badge tone="glass">{weekLabel(today)}</Badge>
            <Badge tone="glass">{target.name.split(' · ')[0]}</Badge>
            <Badge tone="glass">{plan.def.shortName} plan</Badge>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:gap-3 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="min-w-0 rounded-2xl bg-white/[0.08] p-3.5 ring-1 ring-white/12 backdrop-blur-sm transition-colors hover:bg-white/[0.12] sm:p-4">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/60">
                <s.icon size={14} className="text-lime" aria-hidden />
                {s.label}
              </dt>
              <dd className="font-display tabular mt-1.5 truncate text-2xl font-bold text-white sm:text-[1.7rem]">
                {s.value}
                {s.unit && <span className="ml-1 text-sm font-medium text-white/60">{s.unit}</span>}
              </dd>
              <dd className="tabular mt-0.5 truncate text-xs text-white/55">{s.sub}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        <TrainingCard week={week} />
        <TonightCard today={today} />
        <MealsCard today={today} />
      </div>
    </div>
  );
}

function SectionLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-9 items-center gap-1 rounded-full bg-surface-2 px-3 text-sm font-semibold text-accent ring-1 ring-line transition-colors hover:bg-accent-soft"
    >
      {children} <ChevronRight size={15} aria-hidden />
    </Link>
  );
}

function TrainingCard({ week }: { week: number }) {
  return (
    <Card className="relative flex flex-col overflow-hidden lg:col-span-2">
      <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-train/10 blur-2xl" aria-hidden />
      <CardHeader title="Today's training" icon={<Dumbbell size={18} />} action={<SectionLink href="/training">Training</SectionLink>} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h3 className="text-lg font-bold text-ink sm:text-xl">Gym day? Do the next session in the order</h3>
        <Badge tone="accent">
          <Clock size={12} aria-hidden /> banana before, Meal 1 after
        </Badge>
      </div>
      <p className="mt-1 text-sm text-ink-2">Pick the one after the one you did last.</p>
      <ol className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {sessionsFor().map((id, i) => (
          <li
            key={id}
            className="group flex items-center gap-3 rounded-2xl border border-line/80 bg-surface-2 p-3 transition-all hover:-translate-y-0.5 hover:border-train/30 hover:bg-surface hover:shadow-[var(--shadow-card)]"
          >
            <span className="font-display tabular flex size-9 shrink-0 items-center justify-center rounded-xl bg-train-soft text-sm font-bold text-train">
              {i + 1}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-ink">{SESSIONS[id].short}</span>
              <span className="tabular block text-xs text-muted">≈ {estimateMinutes(id, week)} min</span>
            </span>
          </li>
        ))}
      </ol>
      <ButtonLink href="/training" variant="primary" className="mt-5 w-full sm:w-auto sm:self-start">
        See warm-up and workout <ArrowRight size={16} aria-hidden />
      </ButtonLink>
      <dl className="mt-auto grid grid-cols-3 gap-2 pt-6 text-center">
        {[
          { k: 'Gym days / week', v: GYM_DAYS_PER_WEEK },
          { k: 'Max in a row', v: MAX_DAYS_IN_A_ROW },
          { k: 'Sessions', v: sessionsFor().length },
        ].map((x) => (
          <div key={x.k} className="flex flex-col-reverse rounded-2xl border border-dashed border-line-strong/80 px-2 py-3">
            <dt className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-muted">{x.k}</dt>
            <dd className="font-display tabular text-2xl font-extrabold text-ink">{x.v}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function MealsCard({ today }: { today: string }) {
  const { plan, phase } = useActivePlan(today);
  const target = PHASES[phase];
  const day = plan.days.find((d) => d.day === dayName(today))!;
  const kcalPct = Math.min(100, Math.round((day.totals.kcal / target.kcal[1]) * 100));
  const proteinPct = Math.min(100, Math.round((day.totals.protein / target.protein[1]) * 100));

  return (
    <Card className="lg:col-span-3">
      <CardHeader
        title="Today's meals"
        icon={<Utensils size={18} />}
        description={`${plan.def.name}, ${target.name}.`}
        action={<SectionLink href="/meal-plans">Recipes and amounts</SectionLink>}
      />
      <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {day.meals.map((pm, i) => {
          const look = MEAL_LOOK[Math.min(i, MEAL_LOOK.length - 1)];
          return (
            <li
              key={pm.slot}
              className="flex flex-col rounded-2xl border border-line/80 bg-surface-2 p-4 transition-all hover:-translate-y-0.5 hover:bg-surface hover:shadow-[var(--shadow-card)]"
            >
              <span className="flex items-center gap-2.5">
                <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', look.tile)}>
                  <look.icon size={17} aria-hidden />
                </span>
                <span className="min-w-0 text-[11px] font-semibold uppercase leading-tight tracking-wider text-muted">{MEAL_SLOTS[pm.slot].name}</span>
              </span>
              <span className="mt-3 flex items-center gap-1 text-xs text-muted">
                <Clock size={12} className="shrink-0" aria-hidden />
                {pm.time}
              </span>
              <span className="mt-1 block flex-1 text-sm font-semibold leading-snug text-ink">{pm.meal.title}</span>
              <span className="tabular mt-3 flex flex-wrap gap-1.5 text-xs">
                <span className="rounded-full bg-surface px-2 py-0.5 font-medium text-ink-2 ring-1 ring-line">{roundKcal(day.mealTotals[i].kcal)} kcal</span>
                <span className="rounded-full bg-surface px-2 py-0.5 font-medium text-ink-2 ring-1 ring-line">{Math.round(day.mealTotals[i].protein)} g protein</span>
              </span>
            </li>
          );
        })}
      </ul>
      <div className="mt-5 grid gap-4 rounded-2xl bg-surface-2 p-4 ring-1 ring-line sm:grid-cols-2">
        <Meter label="Calories" value={`${roundKcal(day.totals.kcal).toLocaleString('en-IN')} kcal`} target={`${target.kcal[0].toLocaleString('en-IN')}–${target.kcal[1].toLocaleString('en-IN')}`} pct={kcalPct} />
        <Meter label="Protein" value={`${Math.round(day.totals.protein)} g`} target={`${Math.round(target.protein[0])}–${Math.round(target.protein[1])} g`} pct={proteinPct} />
        <p className="tabular text-xs text-muted sm:col-span-2">{Math.round(day.totals.fiber)} g fibre today. Bars show the day against the top of the phase range.</p>
      </div>
    </Card>
  );
}

function Meter({ label, value, target, pct }: { label: string; value: string; target: string; pct: number }) {
  return (
    <div className="min-w-0">
      <div className="tabular flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold text-ink">
          {label} <span className="font-bold text-accent">{value}</span>
        </span>
        <span className="truncate text-xs text-muted">target {target}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" role="presentation">
        <div className="h-full rounded-full bg-linear-to-r from-accent to-lime" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function TonightCard({ today }: { today: string }) {
  const todayName = dayName(today);
  const tomorrow = addDays(today, 1);
  const tomorrowName = dayName(tomorrow);
  const { plan } = useActivePlan(tomorrow);
  const tomorrowDay = plan.days.find((d) => d.day === tomorrowName)!;
  const [, meal1, lunch, meal3, dinner] = tomorrowDay.meals;
  const tasks: string[] = [];
  if (meal1.meal.items.some((i) => i.food === 'egg')) tasks.push('Boil tomorrow’s eggs while dinner cooks and refrigerate them.');
  if (!tomorrowDay.isWeekend) {
    tasks.push('Freeze a water bottle and an ice pack for tomorrow’s lunch bag.');
    if (lunch.meal.madeWhen === 'night-before') tasks.push(`Make tomorrow’s lunch filling tonight and refrigerate it: ${lunch.meal.title.toLowerCase()}.`);
    if (lunch.meal.dayBefore) tasks.push(lunch.meal.dayBefore);
    tasks.push(`Morning: pack Meal 3 (${meal3.meal.title.toLowerCase()}) with the lunch.`);
  }
  if (dinner.meal.dayBefore) tasks.push(`For tomorrow’s dinner: ${dinner.meal.dayBefore.charAt(0).toLowerCase()}${dinner.meal.dayBefore.slice(1)}`);
  tasks.push('Set curd from milk for tomorrow.');
  if (todayName === 'Sunday') tasks.push(plan.def.prepStrategy[0]);
  const tomorrowTraining = plannedFor();
  return (
    <Card className="flex flex-col">
      <CardHeader title="Tonight & tomorrow" icon={<ListTodo size={18} />} />
      <ul className="space-y-2.5 text-sm text-ink-2">
        {tasks.map((t, i) => (
          <li key={t} className="flex gap-3">
            <span className="font-display tabular mt-px flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[11px] font-bold text-accent-strong">
              {i + 1}
            </span>
            <span className="leading-relaxed">{t}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-5">
        <div className="rounded-2xl bg-linear-to-br from-brand-900 to-brand-800 p-4 text-sm text-white">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-lime">Tomorrow · {tomorrowName}</span>
          <span className="mt-1 block font-semibold">{tomorrowTraining}</span>
          <span className="mt-2 block text-xs text-white/65">Morning gym: go to bed early enough for 7+ hours of sleep.</span>
        </div>
      </div>
    </Card>
  );
}
