import { PROGRAM_START } from './config';
import { programWeek, startsLabel } from './dates';

/** Program week (1-based) on a date, from the fixed start. Before the start it is week 1. */
export const weekOn = (iso: string) => programWeek(PROGRAM_START, iso);

/** "Starts Mon 9 Nov" before the start, otherwise "Program week N". */
export const weekLabel = (iso: string) => startsLabel(PROGRAM_START, iso) ?? `Program week ${weekOn(iso)}`;
