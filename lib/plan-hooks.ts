'use client';

import { useMemo } from 'react';
import { DEFAULT_PRICE_TABLE } from './data/prices';
import { computePlan } from './meal-plans';

/** The price table every cost in the app uses (estimates in lib/data/prices.ts). */
export const usePrices = () => DEFAULT_PRICE_TABLE;

/** The meal plan, costed at the default prices. */
export function usePlan() {
  return useMemo(() => computePlan(DEFAULT_PRICE_TABLE), []);
}
