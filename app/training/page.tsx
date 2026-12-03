import type { Metadata } from 'next';
import { Dumbbell } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { TrainingView } from './TrainingView';

export const metadata: Metadata = { title: 'Training' };

export default function TrainingPage() {
  return (
    <>
      <PageHeader
        icon={Dumbbell}
        tone="train"
        title="Training"
        description="Chest + Triceps, Back + Biceps, Legs + Shoulders, in order, 5 mornings a week."
      />
      <TrainingView />
    </>
  );
}
