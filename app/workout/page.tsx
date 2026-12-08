import type { Metadata } from 'next';
import { BicepsFlexed } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { WorkoutView } from './WorkoutView';

export const metadata: Metadata = { title: 'Workout' };

export default function WorkoutPage() {
  return (
    <>
      <PageHeader icon={BicepsFlexed} tone="train" title="Workout" description="Pick a muscle group to see exercises, how to do them and an animated demo." />
      <WorkoutView />
    </>
  );
}
