import type { Metadata } from 'next';
import { UtensilsCrossed } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { MealPlansView } from './MealPlansView';

export const metadata: Metadata = { title: 'Meal plans' };

export default function MealPlansPage() {
  return (
    <>
      <PageHeader
        icon={UtensilsCrossed}
        tone="meal"
        title="Meal plans"
        description="A 7-day vegetarian + eggs plan built to your daily targets: meals, nutrients, groceries and prep."
      />
      <MealPlansView />
    </>
  );
}
