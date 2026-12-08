'use client';

import { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { WatchLink } from '@/components/ui/ExternalLink';
import { BodyMap } from '@/components/workout/BodyMap';
import { ExerciseDemo } from '@/components/workout/ExerciseDemo';
import { EXERCISE_LINKS } from '@/lib/data/tutorials';
import { exercisesFor, MUSCLE_GROUPS, type LibraryExercise, type MuscleGroup } from '@/lib/data/workout';
import { cn } from '@/lib/utils';

export function WorkoutView() {
  const [group, setGroup] = useState<MuscleGroup>('chest');
  const info = MUSCLE_GROUPS.find((g) => g.id === group)!;
  const list = exercisesFor(group);

  return (
    <div className="space-y-6">
      <Card className="rise grid items-center gap-5 sm:grid-cols-[minmax(0,1fr)_11rem] lg:grid-cols-[minmax(0,1fr)_13rem]">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-ink sm:text-[17px]">Muscle group</h2>
          <div role="radiogroup" aria-label="Muscle group" className="mt-3 grid grid-cols-2 gap-2 min-[400px]:grid-cols-3 md:grid-cols-4">
            {MUSCLE_GROUPS.map((g) => {
              const active = g.id === group;
              const n = exercisesFor(g.id).length;
              return (
                <button
                  key={g.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setGroup(g.id)}
                  className={cn(
                    't-ui press flex items-center justify-between gap-2 rounded-2xl px-3.5 py-3 text-left text-sm font-semibold ring-1',
                    active ? 'bg-solid text-on-solid shadow-[var(--shadow-lift)] ring-transparent' : 'bg-surface-2 text-ink-2 ring-line hover:text-ink hover:ring-line-strong',
                  )}
                >
                  {g.label}
                  <span className={cn('tabular rounded-full px-1.5 text-[11px]', active ? 'bg-on-solid/15' : 'bg-line/70 text-muted')}>{n}</span>
                </button>
              );
            })}
          </div>
          <p key={group} className="fade-in mt-3 text-sm text-muted">{info.blurb}</p>
        </div>
        <BodyMap active={group} onPick={setGroup} className="mx-auto hidden w-full max-w-52 sm:block" />
      </Card>

      <div key={group} className="stagger grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {list.map((ex) => (
          <ExerciseCard key={ex.id} ex={ex} />
        ))}
      </div>
    </div>
  );
}

function ExerciseCard({ ex }: { ex: LibraryExercise }) {
  return (
    <Card as="article" className="flex flex-col p-3 sm:p-4">
      <ExerciseDemo id={ex.id} label={ex.name} />
      <div className="flex flex-1 flex-col px-1 pt-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="text-base font-bold leading-snug text-ink">{ex.name}</h3>
          <Badge tone={ex.level === 'Beginner' ? 'good' : 'caution'}>{ex.level}</Badge>
        </div>
        <p className="mt-1 text-xs text-muted">
          {ex.muscles} · {ex.equipment}
        </p>
        <div className="mt-2">
          <Badge tone="accent">{ex.dose}</Badge>
        </div>
        <ol className="mt-3 space-y-2">
          {ex.steps.map((s, i) => (
            <li key={s} className="flex gap-2.5 text-sm text-ink-2">
              <span className="tabular flex size-5 shrink-0 items-center justify-center rounded-full bg-train-soft text-[11px] font-bold text-train">{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 flex gap-2 rounded-xl bg-caution-soft p-2.5 text-[13px] text-ink-2 ring-1 ring-caution-line/60">
          <Lightbulb size={15} className="mt-0.5 shrink-0 text-caution" aria-hidden />
          {ex.tip}
        </p>
        {ex.link && (
          <div className="mt-auto pt-3">
            <WatchLink tutorial={EXERCISE_LINKS[ex.link]} label="video demo" subtle />
          </div>
        )}
      </div>
    </Card>
  );
}
