import { LayoutDashboard, Dumbbell, BicepsFlexed, Salad, UtensilsCrossed, MoonStar, type LucideIcon } from 'lucide-react';

export type Section = 'today' | 'train' | 'meal' | 'nutri' | 'rest';

export interface NavItem {
  href: string;
  label: string;
  short: string;
  icon: LucideIcon;
  section: Section;
}

export const NAV: NavItem[] = [
  { href: '/', label: 'Today', short: 'Today', icon: LayoutDashboard, section: 'today' },
  { href: '/training', label: 'Training', short: 'Train', icon: Dumbbell, section: 'train' },
  { href: '/workout', label: 'Workout', short: 'Workout', icon: BicepsFlexed, section: 'train' },
  { href: '/meal-plans', label: 'Meal plans', short: 'Meals', icon: UtensilsCrossed, section: 'meal' },
  { href: '/nutrition', label: 'Nutrition', short: 'Nutrition', icon: Salad, section: 'nutri' },
  { href: '/recovery', label: 'Recovery', short: 'Recovery', icon: MoonStar, section: 'rest' },
];

/** Icon tile colours per section (static class strings so Tailwind sees them). */
export const SECTION_TILE: Record<Section, string> = {
  today: 'bg-accent-soft text-accent',
  train: 'bg-train-soft text-train',
  meal: 'bg-meal-soft text-meal',
  nutri: 'bg-nutri-soft text-nutri',
  rest: 'bg-rest-soft text-rest',
};

export function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}
