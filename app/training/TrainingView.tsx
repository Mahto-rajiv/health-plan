'use client';

import { useState } from 'react';
import { Dumbbell } from 'lucide-react';
import { GYM_DAYS_PER_WEEK, MAX_DAYS_IN_A_ROW, ROTATION_RULE, SESSIONS, SESSION_ORDER, type SessionId } from '@/lib/data/training';
import { useToday } from '@/lib/hooks';
import { longDate } from '@/lib/dates';
import { weekLabel, weekOn } from '@/lib/program-week';
import { estimateMinutes, sessionsFor } from '@/lib/training';
import { Segmented } from '@/components/ui/Segmented';
import { Card, CardHeader } from '@/components/ui/Card';
import { SessionExercises } from '@/components/training/SessionExercises';
import { ProgramDetails, SafetyRules, CardioMobility } from './TrainingContent';
import { WarmupSteps } from './WarmupSteps';

type Tab = 'today' | 'week' | 'program' | 'cardio';

export function TrainingView() {
  const [tab, setTab] = useState<Tab>('today');
  return (
    <div className="space-y-5">
      {/* Phones: all tabs visible in a 2-column grid (a scrolling row hid the last ones at 320 px). */}
      <Segmented<Tab>
        label="Training sections"
        value={tab}
        onChange={setTab}
        wrap
        className="sm:hidden"
        options={[
          { value: 'today', label: 'Today' },
          { value: 'week', label: 'Week' },
          { value: 'program', label: 'Program' },
          { value: 'cardio', label: 'Cardio & mobility' },
        ]}
      />
      <Segmented<Tab>
        label="Training sections"
        value={tab}
        onChange={setTab}
        className="hidden sm:block"
        options={[
          { value: 'today', label: 'Today' },
          { value: 'week', label: 'Week' },
          { value: 'program', label: 'Program' },
          { value: 'cardio', label: 'Cardio & mobility' },
        ]}
      />
      <div key={tab} role="tabpanel" aria-label={tab} className="fade-in">
        {tab === 'today' && <TodayTab />}
        {tab === 'week' && <WeekTab />}
        {tab === 'program' && <ProgramDetails />}
        {tab === 'cardio' && <CardioMobility />}
      </div>
    </div>
  );
}

function TodayTab() {
  const today = useToday();
  const [picked, setPicked] = useState<SessionId | null>(null);

  if (!today) return <div className="h-64 animate-pulse rounded-2xl bg-line/60" aria-hidden />;

  const week = weekOn(today);
  const options = sessionsFor();
  const sessionId = picked ?? options[0];
  const session = SESSIONS[sessionId];
  return (
    <div className="space-y-4">
      <Card className="rise p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span>{longDate(today)}</span>
          <span aria-hidden>·</span>
          <span>{weekLabel(today)}</span>
        </div>
        <div className="mt-2 flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-train-soft text-train ring-1 ring-train/15"><Dumbbell size={18} aria-hidden /></span>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-ink">
              {session.name} · about {estimateMinutes(sessionId, week)} min
            </h2>
            <p className="mt-0.5 text-sm text-ink-2">
              Morning session: a banana 30–60 min before, Meal 1 after.
            </p>
          </div>
        </div>
        <div className="mt-3">
          <Segmented<SessionId>
            size="sm"
            label="Which session"
            value={sessionId}
            onChange={setPicked}
            options={options.map((id) => ({ value: id, label: SESSIONS[id].short }))}
          />
          <p className="mt-1.5 text-xs text-muted">Pick the session after the one you did last. Any of them can be done on any day.</p>
        </div>
      </Card>

      <div key={sessionId} className="fade-in space-y-4">
        <WarmupSteps sessionId={sessionId} week={week} />
        <SessionExercises sessionId={sessionId} week={week} />
      </div>
    </div>
  );
}

function WeekTab() {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Your week"
          description={`${GYM_DAYS_PER_WEEK} gym days a week, on any days. One session a day, at most ${MAX_DAYS_IN_A_ROW} in a row. Every session is in the morning.`}
        />
        <p className="mb-3 rounded-xl bg-accent-soft/60 p-3 text-sm font-medium text-ink">{ROTATION_RULE}</p>
        <ol className="stagger grid gap-2 sm:grid-cols-3">
          {SESSION_ORDER.map((id, i) => (
            <li key={id} className="rounded-xl border border-line bg-surface-2/50 p-3 transition-colors duration-200 hover:border-line-strong">
              <div className="text-xs font-medium text-muted">Session {i + 1}</div>
              <div className="mt-1 text-sm font-semibold text-ink">{SESSIONS[id].short}</div>
              <div className="mt-0.5 text-xs text-muted">{SESSIONS[id].focus}</div>
            </li>
          ))}
        </ol>
      </Card>
      <SafetyRules />
    </div>
  );
}
