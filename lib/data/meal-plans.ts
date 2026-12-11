import type { MealItem } from '../nutrition';
import type { FoodId } from './foods';
import type { TutorialId } from './tutorials';
import { SLOTS, altGrams, swapNote, type SlotId } from './produce';
import { QUANTITIES } from './plan-quantities.generated';

// ─── Meal structure ──────────────────────────────────────────────────────────
// Nov 2026 (owner): the gym moved to the morning, every day.
// • A pre-workout banana before the gym, then 4 meals (the default week; FLEXIBILITY
//   in lib/config.ts allows swaps, eating out and treats around it). On a
//   rest day the banana is eaten with Meal 1, so every day has the same food.
// • Meal 1 is identical Monday–Sunday. ≤ 10 min to make; eaten after the gym
//   (the post-workout meal) and before leaving.
// • Meal 2 (weekdays) is the office lunch at ~1 PM, eaten COLD: it travels
//   ~2 h in an insulated bag with a frozen bottle, then waits in the office
//   fridge. No rice, no cooked dal or gravy, nothing that needs reheating.
// • Meal 3 is identical Monday–Friday: an evening meal at the office, eaten cold
//   (no microwave). It may be cooked (Dec 2026). Saturday and Sunday have their own.
// • Meal 4 is dinner at home.
// • "Identical" means the same foods and amounts.
// The structure is enforced in code by buildWeek() and tested in
// tests/plans.test.ts.

export type DayName = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
export type WeekdayName = Exclude<DayName, 'Saturday' | 'Sunday'>;

export const DAYS: DayName[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const WEEKDAYS: WeekdayName[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

/** 0 is the pre-workout banana. */
export type MealSlot = 0 | 1 | 2 | 3 | 4;

interface PlanItemBase {
  /** Starting amount (edible grams). The solver (npm run solve) picks the final amount within `range`. */
  g: number;
  /** Household description, e.g. "2 parathas" or "soaked overnight". May use {slot} tokens. */
  note?: string;
  /** Smallest and largest amount the solver may use. Default: the starting amount ±40%. 0 makes the item optional. */
  range?: readonly [number, number];
  /** Amounts are multiples of this (default 5 g). */
  step?: number;
}

/** A fixed food, the same all year. */
export interface FoodItem extends PlanItemBase {
  food: FoodId;
  slot?: never;
}

/** A fruit or vegetable slot: the foods and their alternatives are in lib/data/produce.ts. */
export interface SlotItem extends PlanItemBase {
  slot: SlotId;
  food?: never;
}

export type PlanItem = FoodItem | SlotItem;

/** Key used for an item in the solver output. */
export const itemKey = (it: PlanItem): string => (it.slot ? `slot:${it.slot}` : it.food!);

export interface Substitution {
  swap: string;
  with: string;
}

export interface Meal {
  id: string;
  title: string;
  items: PlanItem[];
  /** Preparation in order. For dinners this is also the printable cooking card. */
  steps: string[];
  /** Hands-on minutes on the day. */
  activeMin: number;
  /** Start to plate, including soaking-free waiting such as pressure cooking. */
  totalMin: number;
  /** Pots and pans used (informational; no limit since Dec 2026, family cooks). */
  pots: number;
  /** How to make it taste good without changing foods or amounts. */
  flavour: string;
  substitutions: Substitution[];
  /** Why the meal is built this way. */
  why?: string;
  /** Storage specific to this meal. */
  keeps?: string;
  tutorials?: TutorialId[];
  /** Must the meal be heated before eating? Weekday Meal 2 must be false. */
  requiresReheat: boolean;
  /** Office meals: when the food is made. */
  madeWhen?: 'morning' | 'night-before';
  /** Office meals: YOUR hands-on minutes on the morning itself (packing; cooking by family is not counted). */
  morningMin?: number;
  /** Something to do the day before (soaking, boiling potatoes). */
  dayBefore?: string;
}

export interface MealPlanDefinition {
  name: string;
  summary: string;
  diet: string;
  meal1: Meal;
  weekdayMeal3: Meal;
  lunches: Record<WeekdayName, Meal>;
  dinners: Record<WeekdayName, Meal>;
  saturday: { meal2: Meal; meal3: Meal; meal4: Meal };
  sunday: { meal2: Meal; meal3: Meal; meal4: Meal };
  prepStrategy: string[];
  notes: string[];
}

export const MEAL_SLOTS: Record<MealSlot, { name: string; weekday: string; weekend: string; role: string }> = {
  0: {
    name: 'Pre-workout',
    weekday: '30–60 min before the gym',
    weekend: '30–60 min before the gym',
    role: 'One banana and a glass of water. On a rest day, eat it with Meal 1.',
  },
  1: {
    name: 'Meal 1 · Breakfast',
    weekday: 'After the gym, before leaving',
    weekend: 'After the gym',
    role: 'Same every day. Ready in about 10 minutes. Your post-workout meal on gym days.',
  },
  2: {
    name: 'Meal 2 · Office lunch',
    weekday: '~1:00 PM (office, eaten cold)',
    weekend: '~1:30 PM',
    role: 'Weekdays: cooked fresh that morning, cooled, packed with a frozen bottle and refrigerated on arrival. No microwave at the office, so no rice, dal, gravy or reheating. Varies by day.',
  },
  3: {
    name: 'Meal 3 · Evening',
    weekday: 'Late afternoon (office)',
    weekend: '~5:00 PM',
    role: 'Same Mon–Fri, eaten cold; may be cooked the night before or that morning. Saturday and Sunday each have their own.',
  },
  4: {
    name: 'Meal 4 · Dinner',
    weekday: 'At home, in the evening',
    weekend: 'Evening',
    role: 'Cooked fresh at home.',
  },
};

// ─── Meals ────────────────────────────────────────────────────────────────────

const meal = (m: Meal): Meal => m;

const COLD_PACK =
  'Morning: straight from the fridge into the insulated bag, between the frozen bottle and an ice pack; into the office fridge on arrival. If there is no fridge space, eat it by ~12:30 PM.';

// Dec 2026 (owner): weekday lunches are cooked fresh the same morning (family
// cooking at home), so your own morning work is Meal 1 and ~3 minutes of packing.
// Hot food sealed in a box stays warm for hours, so it must cool before boxing.
// USDA FSIS: keep cold food at or below 5 °C; two cold sources in the bag.
const SAME_MORNING = 'Cooked fresh the same morning: cool it on a plate for about 15 minutes before boxing (hot food sealed in a box stays warm for hours).';
const MORNING_PACK = 'Then (about 3 minutes): pack the box with a box of curd, the frozen bottle and an ice pack.';

// Curd review (owner, Nov 2026): curd was in Meals 2, 3 and 4 every weekday. The
// total (~550–650 g/day) is set by nutrition, not by the menus: curd is the only
// fibre-free source of protein and riboflavin in the vegetarian menus, and the
// fibre cap binds. Trial solves that took curd out of 3 lunches
// (with or without tofu) moved the same curd to other meals and lost riboflavin
// (PROGRESS.md, curd review). So curd stays, but the paneer roll lunch, which already
// carries a dairy protein, has a peanut chutney instead, and that day has curd in
// 2 meals, not 3. Dec 2026 (owner): reversed. Every office day now has the same
// curd (OFFICE_CURD in the lunch, plus Meal 3), so one fixed amount can be packed
// daily; the solver holds the lunch curd equal Monday–Friday (PLAN_RULES.officeCurdSameDaily).
// The roll needed less paneer and more tofu to stay under the saturated-fat limit.
// Without the curd, the vegetarian plan
// had no solution in the 35 g-fibre ramp weeks (removed Nov 2026) within the
// saturated-fat limit unless the paneer roll also had tofu (fibre-free protein
// with little saturated fat).
/** Office lunches: the curd box, same weight every weekday (the solver picks it). */
const OFFICE_CURD = { food: 'curd', g: 225, range: [100, 400], note: 'in its own leak-proof box' } as const;
const PEANUT_CHUTNEY = { food: 'peanuts', g: 15, range: [10, 25], note: 'dry-roasted, ground into a green chutney' } as const;
const CHUTNEY_STEP = 'Chutney: grind the roasted peanuts with a handful of mint and coriander, 1 green chilli, a small piece of garlic, salt, lemon juice and a little water. Keep it in a small closed box in the fridge and eat it within 2 days.';
const MORNING_PACK_CHUTNEY = 'Then (about 3 minutes): pack the box and the chutney with the frozen bottle and an ice pack.';

// Pre-workout ────────────────────────────────────────────────────────────────

// The same every day: one medium banana (fixed, so the solver
// can't change it). Small, mostly carbohydrate, low in fat and fibre, so it sits
// well 30–60 min before lifting. Meal 1 straight after the gym carries the protein.
export const PRE_WORKOUT = meal({
  id: 'pre-banana',
  title: 'A banana and a glass of water',
  items: [{ food: 'banana', g: 110, range: [110, 110], step: 110, note: '1 medium' }],
  steps: ['30–60 minutes before the gym: eat the banana and drink a glass of water.', 'Rest day: eat it with Meal 1.'],
  activeMin: 1,
  totalMin: 1,
  pots: 0,
  flavour: 'Nothing needed. A pinch of cinnamon if you slice it.',
  substitutions: [{ swap: 'Banana', with: '30 g dates (about 4)' }],
  why: 'A little quick carbohydrate before a morning session, low in fat and fibre so it doesn’t sit heavily. Meal 1 after the gym is the post-workout meal.',
  requiresReheat: false,
});

// Meal 1 ─────────────────────────────────────────────────────────────────────

// Round 7 (owner): at most 5 ingredients, one seed jar, the same recipe every day.
// The oats and milk are solved; everything else is fixed (range [x, x]). Amounts are multiples of 5 g. The seeds weigh ~9 g a level tbsp
// (USDA cup weights), so 15 g of the mix is about 1½ heaped tbsp.
const SEED_JAR_G = 15;
const SEED_JAR = { slot: 'seeds', g: SEED_JAR_G, range: [SEED_JAR_G, SEED_JAR_G], step: SEED_JAR_G, note: '1½ heaped tbsp, stirred in' } as const;
const FRUIT1 = { slot: 'fruit1', g: 100, range: [100, 100], note: 'about ⅔ cup, cut, on the side' } as const;
const SEED_JAR_KEEPS = `Sunday: fill the seed jar with equal weights of sunflower, pumpkin and sesame seeds (${(SEED_JAR_G * 7) / 3} g of each for the week), shake it and keep it closed in the fridge.`;

// Dec 2026 (owner): 3 boiled eggs every morning, first held with no trade-off in gut health,
// hair, overall health or bulking against the plan without them. The solver holds
// floors in priority order (PRIORITY_FLOORS in lib/config.ts); the budget rose to pay for it.
// The eggs replace the 10 g of peanuts, so Meal 1 keeps its 5 ingredients.
const M1_VEG = meal({
  id: 'm1-veg',
  title: 'Oats cooked in milk with seeds, 3 boiled eggs and {fruit1}',
  items: [
    { food: 'milk', g: 300 },
    { food: 'oats', g: 60 },
    SEED_JAR,
    { food: 'egg', g: 150, range: [150, 150], step: 50, note: '3 eggs, hard-boiled last night' },
    FRUIT1,
  ],
  steps: [
    'Bring the milk to a boil in a small pan.',
    'Add the oats and simmer 3–4 minutes until thick, stirring now and then; peel the 3 eggs boiled last night meanwhile.',
    'Take it off the heat and stir in 1½ heaped tbsp of the seed jar. Season the eggs with salt and pepper or chaat masala; eat the {fruit1} alongside.',
  ],
  activeMin: 8,
  totalMin: 10,
  pots: 1,
  flavour: 'Simmer with 2 crushed elaichi pods or a pinch of cinnamon. A pinch of jaggery if you want it sweeter (adds ~20 kcal a tsp). Black pepper or chaat masala on the eggs.',
  substitutions: [
    { swap: 'Oats', with: 'Daliya, same weight (needs ~15 min, so cook 2 days’ worth at once)' },
    { swap: 'Boiled eggs', with: 'A 3-egg omelette (adds ~5 min and 1 tsp oil)' },
    { swap: 'Pumpkin seeds', with: 'Leave them out of the jar if they don’t suit you; the zinc then comes mostly from dals and atta' },
  ],
  why: 'The post-workout meal: ~40 g protein, moderate in fat and fibre so it sits well on the commute. The eggs add protein, biotin, B12, selenium and vitamin A; the seed jar adds zinc and iron (pumpkin seeds) and vitamin E (sunflower seeds). Eggs are always eaten fully cooked: raw egg white blocks biotin.',
  keeps: `${SEED_JAR_KEEPS} Boil tomorrow’s 5 eggs (3 for Meal 1, 2 for Meal 3 on weekdays) while dinner cooks (10 minutes), cool them in cold water and refrigerate. Food Standards Scotland advises eating hard-boiled eggs within 2 days.`,
  tutorials: ['boiledEggs'],
  requiresReheat: false,
});

// Meal 3 ─────────────────────────────────────────────────────────────────────

// Dec 2026 (owner): Meal 3 may be cooked (no time limit; family cooks), still one meal
// Mon–Fri and eaten cold (no office microwave). Dec 2026 (owner): just 2 boiled eggs,
// 200 g curd and sunflower seeds; no cooking that morning (the eggs are boiled the
// night before with the breakfast eggs).
const M3_WEEKDAY = meal({
  id: 'm3-eggs-curd',
  title: '2 boiled eggs with curd and sunflower seeds',
  items: [
    { food: 'egg', g: 100, range: [100, 100], step: 50, note: '2 eggs, hard-boiled last night with the breakfast eggs' },
    { food: 'curd', g: 200, range: [200, 200] },
    { food: 'sunflowerSeeds', g: 20, range: [20, 20] },
  ],
  steps: [
    'Boil 5 eggs the night before (3 for Meal 1, 2 for this), cool them in cold water and refrigerate.',
    'Morning: put the 2 eggs (peeled or in the shell) in a small box, the curd in its own leak-proof box and the seeds in a small dry box. Pack them with the lunch between the frozen bottle and the ice pack; into the office fridge on arrival.',
    'Late afternoon: eat the eggs with salt, pepper or chaat masala, and the curd with the seeds on top.',
  ],
  activeMin: 2,
  totalMin: 2,
  pots: 0,
  flavour: 'Chaat masala or black pepper on the eggs; a pinch of roasted jeera and salt in the curd. Optional: chopped onion and a squeeze of lemon (not counted).',
  substitutions: [
    { swap: 'Sunflower seeds', with: 'Pumpkin seeds or the seed jar, same weight' },
    { swap: 'Curd', with: 'Plain lassi or chaas from the same amount of curd' },
  ],
  why: 'Bridges lunch and dinner with about 22 g protein and no cooking: eggs for protein, B12 and choline, curd for the gut, sunflower seeds for vitamin E.',
  keeps: COLD_PACK,
  requiresReheat: false,
  madeWhen: 'morning',
  morningMin: 2,
});

// Meal 2: office lunches ─────────────────────────────────────────────────────

const L_SATTU = meal({
  id: 'l-sattu-paratha',
  title: 'Sattu parathas with curd and salad',
  items: [
    { food: 'atta', g: 75, note: '2 large parathas' },
    { food: 'sattu', g: 40, note: 'filling' },
    { food: 'oil', g: 12, note: 'dough and tawa' },
    OFFICE_CURD,
    { slot: 'salad', g: 80, range: [40, 120], note: '{salad}' },
    { food: 'lemon', g: 5, note: 'in the filling' },
    { food: 'sesame', g: 5, range: [0, 10], note: 'til, in the dough' },
  ],
  steps: [
    'Mix the sattu with chopped onion, green chilli, coriander, ajwain, salt, lemon juice and 1 tsp oil.',
    'Knead the atta (with the til, if listed) into a soft dough and divide it into balls.',
    'Stuff each ball with the filling, seal and roll out gently.',
    'Cook on a hot tawa with a little oil until there are brown spots on both sides.',
    `${SAME_MORNING} Steam makes warm parathas soggy, so let them cool fully before wrapping them in foil. Cut the salad and keep it in a closed box.`,
    MORNING_PACK,
  ],
  activeMin: 20,
  totalMin: 25,
  pots: 1,
  flavour: 'Ajwain, green chilli and lemon in the filling keep the taste strong when cold. A spoon of lime or mango pickle on the side (it counts toward salt).',
  substitutions: [
    { swap: 'Sattu', with: 'Roasted chana ground at home' },
    { swap: 'Curd', with: 'Chaas in a bottle' },
  ],
  why: 'A Bihari travel food: designed to be eaten cold and keeps well.',
  keeps: COLD_PACK,
  tutorials: ['sattuParatha'],
  requiresReheat: false,
  madeWhen: 'morning',
  morningMin: 3,
});

const L_PANEER_ROLL = meal({
  id: 'l-paneer-bhurji-roll',
  title: 'Paneer-tofu bhurji rolls with peanut chutney and curd',
  items: [
    { food: 'atta', g: 90, note: '2 large rotis' },
    { food: 'paneer', g: 40, range: [20, 110] },
    { food: 'tofu', g: 120, range: [30, 200], note: 'firm, plain; crumbled' },
    { food: 'onion', g: 35 },
    { food: 'tomato', g: 30 },
    { food: 'capsicum', g: 25 },
    { food: 'oil', g: 4 },
    PEANUT_CHUTNEY,
    OFFICE_CURD,
  ],
  steps: [
    'Make the rotis.',
    'Heat the oil, add jeera, then onion, tomato and capsicum; cook 4–5 minutes with salt, haldi and garam masala.',
    'Pat the tofu dry. Crumble in the paneer and tofu and cook 3 minutes until dry.',
    'Cool, then roll the bhurji inside the rotis and wrap in foil.',
    CHUTNEY_STEP,
    SAME_MORNING,
    MORNING_PACK_CHUTNEY.replace('the frozen bottle', 'a box of curd and the frozen bottle'),
  ],
  activeMin: 20,
  totalMin: 25,
  pots: 2,
  flavour: 'Cook the bhurji dry; a squeeze of lemon and chaat masala just before rolling keep it bright when cold.',
  substitutions: [
    { swap: 'Tofu', with: 'Paneer, same weight (similar protein, about 12× the saturated fat)' },
    { swap: 'Capsicum', with: 'Grated carrot, or peas' },
  ],
  why: 'Paneer and tofu travel safely cold for ~4 h with the frozen bottle and taste fine unheated. Mostly tofu, so the roll stays light in saturated fat and leaves room for the same curd box as every other office day.',
  keeps: COLD_PACK,
  tutorials: ['paneerBhurji', 'roti'],
  requiresReheat: false,
  madeWhen: 'morning',
  morningMin: 3,
});

const L_CHILLA = meal({
  id: 'l-besan-chilla',
  title: 'Besan chillas with paneer and curd',
  items: [
    { food: 'besan', g: 110, note: '3 chillas' },
    { food: 'paneer', g: 30, note: 'grated, inside' },
    { food: 'onion', g: 70, note: 'chopped, with coriander' },
    { food: 'tomato', g: 70, note: 'chopped' },
    { food: 'oil', g: 6 },
    OFFICE_CURD,
  ],
  steps: [
    'Whisk the besan with water, salt, ajwain and haldi into a pouring batter; stir in the chopped onion, tomato, chilli and coriander.',
    'Pour a ladle onto a hot greased tawa, spread thin and cook ~2 minutes a side.',
    'Sprinkle grated paneer on one half and fold.',
    SAME_MORNING,
    MORNING_PACK,
  ],
  activeMin: 20,
  totalMin: 25,
  pots: 1,
  flavour: 'Ajwain in the batter, and a green chutney or a pinch of chaat masala on the paneer. Thin chillas stay softer cold than thick ones.',
  substitutions: [
    { swap: 'Besan', with: 'Moong dal batter (soak 4 h, grind)' },
    { swap: 'Paneer', with: 'Leave out and add 20 g besan' },
  ],
  keeps: COLD_PACK,
  tutorials: ['cheela'],
  requiresReheat: false,
  madeWhen: 'morning',
  morningMin: 3,
});

const L_SOYA_ROLL = meal({
  id: 'l-soya-keema-roll',
  title: 'Soya keema rolls with curd',
  items: [
    { food: 'atta', g: 70, note: '2 large rotis' },
    { food: 'soyaChunks', g: 45, note: 'soaked, squeezed, minced' },
    { slot: 'sabzi', g: 100, note: '{sabzi}, finely chopped' },
    { food: 'oil', g: 12 },
    OFFICE_CURD,
  ],
  steps: [
    'Soak the soya chunks in hot water 10 minutes, squeeze out all the water and mince them in a mixer.',
    'Sauté the onion, ginger-garlic, tomato and the chopped vegetables in the oil; add the soya, salt, chilli and garam masala; cook dry ~5 minutes.',
    'Make the rotis, roll the cooled keema inside and wrap in foil.',
    SAME_MORNING,
    MORNING_PACK,
  ],
  activeMin: 20,
  totalMin: 30,
  pots: 2,
  flavour: 'Squeeze the soya really dry so it takes up the masala; finish with kasuri methi and lemon. Raw onion rings in the roll add crunch.',
  substitutions: [
    { swap: 'Soya chunks', with: 'Paneer, about 2.5× the weight' },
    { swap: 'The vegetables', with: 'Grated carrot or capsicum' },
  ],
  why: 'Soya is the cheapest protein in the food table.',
  keeps: COLD_PACK,
  tutorials: ['soyaKeema', 'roti'],
  requiresReheat: false,
  madeWhen: 'morning',
  morningMin: 3,
});

const L_ALOO_PANEER = meal({
  id: 'l-aloo-paneer-paratha',
  title: 'Aloo-paneer parathas with curd',
  items: [
    { food: 'atta', g: 110, note: '2 large parathas' },
    { food: 'potato', g: 70, note: 'boiled with dinner' },
    { food: 'paneer', g: 75, note: 'grated' },
    { food: 'oil', g: 6 },
    OFFICE_CURD,
  ],
  steps: [
    'Mash the cooled boiled potato with the grated paneer, salt, green chilli, coriander and amchur.',
    'Stuff into balls of atta dough and roll out gently.',
    'Cook on the tawa with a little oil until brown spots appear on both sides.',
    SAME_MORNING,
    MORNING_PACK,
  ],
  activeMin: 20,
  totalMin: 25,
  pots: 1,
  flavour: 'Amchur and green chilli in the filling; a little pickle on the side.',
  substitutions: [
    { swap: 'Paneer', with: 'More potato plus 15 g sattu in the filling' },
  ],
  keeps: COLD_PACK,
  dayBefore: 'Boil the potatoes with dinner (pressure cooker, 2–3 whistles) and let them cool before mashing.',
  tutorials: ['roti'],
  requiresReheat: false,
  madeWhen: 'morning',
  morningMin: 3,
});

// Meal 4: dinners ────────────────────────────────────────────────────────────

const DAL_RICE_POTS = 'Pressure cooker with a separator (dal below, rice above) and one kadhai.';

const D_MOONG = meal({
  id: 'd-moong-dal-rice',
  title: 'Moong dal, rice and soya sabzi',
  items: [
    { food: 'moongDal', g: 40 },
    { food: 'rice', g: 130 },
    { food: 'soyaChunks', g: 45, note: 'soaked 10 min, squeezed' },
    { slot: 'sabzi', g: 50, range: [50, 200], note: '{sabzi}' },
    { food: 'oil', g: 11, note: 'sabzi and tadka' },
    { food: 'curd', g: 175 },
  ],
  steps: [
    DAL_RICE_POTS,
    'Soak the soya chunks in hot water 10 minutes; squeeze them dry.',
    'Rinse the dal and rice. Dal with 3× water, haldi and salt in the cooker; rice with 2× water in the separator. 3 whistles, then let the pressure drop.',
    'Meanwhile in the kadhai: jeera, onion, tomato and spices, then the chopped vegetables and soya; cover and cook 8 minutes. Move to a bowl.',
    'Same kadhai: heat 1 tsp oil, add jeera, garlic, hing and dry red chilli; pour over the dal.',
    'Serve with the curd.',
  ],
  activeMin: 20,
  totalMin: 35,
  pots: 2,
  flavour: 'Garlic and hing in the tadka, lemon on the dal (it also helps iron absorption). Squeeze the soya well so it takes up the masala.',
  substitutions: [
    { swap: 'Moong dal', with: 'Masoor dal (same weight, cooks as fast)' },
    { swap: 'Soya chunks', with: 'Paneer, 2.5× the weight' },
    { swap: 'Rice', with: '2 rotis (adds ~7 g fibre)' },
  ],
  tutorials: ['dal', 'soyaChunks'],
  requiresReheat: false,
});

const D_RAJMA = meal({
  id: 'd-rajma-rice',
  title: 'Rajma chawal with salad and curd',
  items: [
    { food: 'rajma', g: 80, note: 'soaked overnight' },
    { food: 'rice', g: 65 },
    { slot: 'salad', g: 100, range: [50, 150], note: '{salad}' },
    { food: 'oil', g: 12 },
    { food: 'curd', g: 175 },
  ],
  steps: [
    'Night before: soak the rajma in plenty of water.',
    'Drain, rinse, and pressure-cook with fresh water and salt: 6–7 whistles, until a bean crushes easily. Undercooked kidney beans are toxic.',
    'Kadhai: oil, jeera, onion until golden, ginger-garlic, tomato and spices; cook until the oil separates. Add the rajma with its water and simmer 10 minutes.',
    'Rinse the cooker and cook the rice (2× water, 2 whistles), or cook it in a separator above the rajma.',
    'Serve with salad and curd.',
  ],
  activeMin: 20,
  totalMin: 50,
  pots: 2,
  flavour: 'Mash a few beans into the gravy to thicken it; finish with kasuri methi and garam masala.',
  substitutions: [{ swap: 'Rajma', with: 'Kabuli chana or kala chana, same weight' }],
  dayBefore: 'Soak the rajma overnight.',
  tutorials: ['rajma'],
  requiresReheat: false,
});

const D_PALAK_PANEER = meal({
  id: 'd-saag-paneer-rice',
  title: 'Saag paneer, moong dal and rice',
  items: [
    { food: 'paneer', g: 30 },
    { food: 'moongDal', g: 40, note: 'thin dal' },
    { slot: 'greens', g: 250, range: [100, 300], note: '{greens}' },
    { food: 'rice', g: 125 },
    { food: 'oil', g: 4 },
    { food: 'curd', g: 175 },
  ],
  steps: [
    'Pressure cooker with a separator: moong dal (3× water, haldi, salt) below, rice (2× water) above; 3 whistles.',
    'Kadhai: boil water, blanch the greens 2 minutes, drain, cool in cold water and blend.',
    'Same kadhai: oil, jeera, onion, ginger-garlic, tomato and spices; add the green purée and simmer 5 minutes.',
    'Add the paneer cubes for the last 3 minutes.',
    'Temper the dal with jeera and garlic in the kadhai once the saag paneer is out, and serve everything with the curd.',
  ],
  activeMin: 25,
  totalMin: 35,
  pots: 2,
  flavour: 'Cold water after blanching keeps the greens bright; kasuri methi and lemon at the end.',
  substitutions: [
    { swap: 'Paneer', with: 'Soaked soya chunks, 40% of the weight' },
  ],
  tutorials: ['palakPaneer', 'dal'],
  requiresReheat: false,
});

const D_TOOR = meal({
  id: 'd-toor-dal-aloo',
  title: 'Toor dal, rice and jeera aloo',
  items: [
    { food: 'toorDal', g: 85 },
    { food: 'rice', g: 105 },
    { food: 'potato', g: 100 },
    { food: 'oil', g: 12 },
    { food: 'curd', g: 150 },
  ],
  steps: [
    DAL_RICE_POTS,
    'Dal with 3× water, haldi and salt; rice in the separator; 3–4 whistles. Add the cubed potatoes in a third separator, or boil them in the dal water.',
    'Kadhai: jeera in oil, then the boiled potato cubes with salt, chilli and amchur; toss 5 minutes.',
    'Same kadhai: a quick tadka of jeera, garlic and tomato for the dal.',
    'Serve with the curd.',
  ],
  activeMin: 20,
  totalMin: 35,
  pots: 2,
  flavour: 'Tomato and a pinch of jaggery in the tadka for Gujarati-style dal; or garlic and red chilli for Punjabi style.',
  substitutions: [{ swap: 'Potato', with: '{sabzi}, 150 g' }],
  tutorials: ['dal'],
  requiresReheat: false,
});

const D_SOYA_CURRY = meal({
  id: 'd-soya-curry-rice',
  title: 'Soya chunk curry with rice and salad',
  items: [
    { food: 'soyaChunks', g: 45, note: 'soaked 10 min, squeezed' },
    { food: 'rice', g: 105 },
    { food: 'potato', g: 80, note: 'cubed, in the curry' },
    { slot: 'salad', g: 100, range: [50, 150], note: '{salad}' },
    { food: 'oil', g: 8 },
    { food: 'curd', g: 175 },
  ],
  steps: [
    'Soak the soya chunks in hot water 10 minutes; squeeze them dry.',
    'Pressure cooker: oil, jeera, onion, ginger-garlic, tomato and spices until the oil separates; add the soya, potato and 1 cup water; 2 whistles.',
    'Cook the rice in a separator above the curry, or straight after in the rinsed cooker.',
    'Serve with salad and curd.',
  ],
  activeMin: 15,
  totalMin: 30,
  pots: 1,
  flavour: 'Squeeze the soya really dry so it soaks up the masala; kasuri methi and garam masala at the end.',
  substitutions: [
    { swap: 'Soya curry', with: 'Chole (soak overnight; about 3× the fibre)' },
    { swap: 'Soya chunks', with: 'Paneer, 2.5× the weight' },
  ],
  tutorials: ['soyaChunks'],
  requiresReheat: false,
});

const W_PULAO = meal({
  id: 'w-paneer-pulao',
  title: 'Soya-paneer pulao with raita',
  items: [
    { food: 'rice', g: 80 },
    { food: 'paneer', g: 30 },
    { food: 'soyaChunks', g: 45, note: 'soaked 10 min, squeezed' },
    { slot: 'sabzi', g: 120, range: [60, 200], note: '{sabzi}' },
    { food: 'oil', g: 9 },
    { food: 'curd', g: 225, note: 'raita with cucumber' },
  ],
  steps: [
    'Soak the soya chunks in hot water 10 minutes and squeeze them dry.',
    'Pressure cooker: oil, whole spices (jeera, bay leaf, clove), onion, vegetables, soya and paneer cubes; 1 minute.',
    'Add the rinsed rice, 2× water and salt; 2 whistles.',
    'Mix the curd with grated cucumber, roasted jeera and salt for the raita.',
  ],
  activeMin: 15,
  totalMin: 30,
  pots: 1,
  flavour: 'Fry the whole spices first; a squeeze of lemon and fresh coriander before serving.',
  substitutions: [{ swap: 'Paneer', with: 'More soya chunks, 40% of the paneer weight' }],
  tutorials: ['soyaChunks'],
  requiresReheat: false,
});

const W_POHA = meal({
  id: 'w-poha-chaas',
  title: 'Kanda poha with peanuts and chaas',
  items: [
    { food: 'poha', g: 60 },
    { food: 'peanuts', g: 15 },
    { food: 'onion', g: 60, note: 'sliced' },
    { food: 'oil', g: 5 },
    { food: 'curd', g: 250, note: 'whisked into chaas' },
    { food: 'lemon', g: 5 },
  ],
  steps: [
    'Rinse the poha in a sieve and let it soften 5 minutes.',
    'Kadhai: oil, mustard seeds, curry leaves, peanuts, then the onion; 3 minutes.',
    'Add the poha, haldi, salt and a pinch of sugar; toss 2 minutes. Lemon and coriander on top.',
    'Whisk the curd with water, roasted jeera and salt into chaas.',
  ],
  activeMin: 15,
  totalMin: 15,
  pots: 1,
  flavour: 'Curry leaves and lemon are what make poha; sev on top if you like (counts toward salt and fat).',
  substitutions: [{ swap: 'Poha', with: 'Upma (same weight of rava)' }],
  tutorials: ['poha', 'chaas'],
  requiresReheat: false,
});

const W_KALA_CHANA = meal({
  id: 'w-kala-chana-rice',
  title: 'Kala chana curry, rice and salad',
  items: [
    { food: 'kalaChana', g: 80, note: 'soaked overnight' },
    { food: 'rice', g: 90 },
    { slot: 'salad', g: 100, range: [50, 150], note: '{salad}' },
    { food: 'oil', g: 4 },
    { food: 'curd', g: 150 },
  ],
  steps: [
    'Night before: soak the chana.',
    'Pressure-cook the drained chana with fresh water and salt, 6–7 whistles.',
    'Kadhai: onion, ginger-garlic, tomato and spices; add the chana and simmer 10 minutes.',
    'Cook the rice in the rinsed cooker.',
  ],
  activeMin: 20,
  totalMin: 50,
  pots: 2,
  flavour: 'Amchur or a squeeze of lemon at the end; Bihari style with mustard seeds and garlic.',
  substitutions: [{ swap: 'Kala chana', with: 'Rajma or kabuli chana, same weight' }],
  dayBefore: 'Soak the kala chana overnight.',
  tutorials: ['kalaChana'],
  requiresReheat: false,
});

const W_KHICHDI = meal({
  id: 'w-khichdi',
  title: 'Moong dal khichdi with curd and sabzi',
  items: [
    { food: 'rice', g: 90 },
    { food: 'moongDal', g: 90 },
    { slot: 'sabzi', g: 165, range: [50, 200], note: '{sabzi}, cooked into the khichdi' },
    { food: 'ghee', g: 4 },
    { food: 'curd', g: 250 },
  ],
  steps: [
    'Pressure cooker: ghee, jeera and hing, then the vegetables.',
    'Add the rinsed rice and dal, 4× water, haldi and salt; 3 whistles.',
    'Serve with the curd.',
  ],
  activeMin: 10,
  totalMin: 30,
  pots: 1,
  flavour: 'Ghee, jeera and hing; a spoon of pickle or roasted papad on the side.',
  substitutions: [{ swap: 'Moong dal', with: 'Masoor dal' }],
  tutorials: ['khichdi'],
  requiresReheat: false,
});

const W_SHAKE = meal({
  id: 'w-banana-shake-chana',
  title: 'Banana milkshake and roasted chana',
  items: [
    { food: 'milk', g: 325 },
    { food: 'banana', g: 110 },
    { food: 'dates', g: 20, step: 10 },
    { food: 'roastedChana', g: 40 },
  ],
  steps: ['Blend the cold milk, banana and dates 30 seconds.', 'Eat the roasted chana alongside.'],
  activeMin: 5,
  totalMin: 5,
  pots: 0,
  flavour: 'A pinch of elaichi in the shake; chaat masala on the chana.',
  substitutions: [{ swap: 'Dates', with: '1 tsp jaggery' }],
  requiresReheat: false,
});

const W_MATAR_PANEER = meal({
  id: 'w-paneer-soya-sabzi-rice',
  title: 'Paneer and soya sabzi with rice',
  items: [
    { food: 'paneer', g: 55 },
    { food: 'soyaChunks', g: 30, note: 'soaked 10 min, squeezed' },
    { slot: 'sabzi', g: 150, range: [60, 200], note: '{sabzi}' },
    { food: 'rice', g: 105 },
    { food: 'oil', g: 10 },
    { food: 'curd', g: 100 },
  ],
  steps: [
    'Cook the rice in the pressure cooker.',
    'Soak the soya chunks in hot water 10 minutes; squeeze them dry.',
    'Kadhai: onion, ginger-garlic, tomato and spices until the oil separates; add the chopped vegetables, soya and a little water, simmer 8 minutes.',
    'Add the paneer cubes for the last 3 minutes.',
  ],
  activeMin: 20,
  totalMin: 30,
  pots: 2,
  flavour: 'Kasuri methi and a pinch of garam masala at the end.',
  substitutions: [{ swap: 'Paneer', with: 'Soaked soya chunks, 40% of the weight' }],
  requiresReheat: false,
});

// ─── Plans ────────────────────────────────────────────────────────────────────

export const MEAL_PLAN: MealPlanDefinition = {
  name: 'Vegetarian + eggs plan',
  diet: 'Vegetarian (dairy) + 3 eggs a day',
  summary: 'Dairy, pulses, soya, grains and 3 boiled eggs every morning. Cold parathas and rolls for the office, dal-rice or a paneer dish for dinner.',
  meal1: M1_VEG,
  weekdayMeal3: M3_WEEKDAY,
  lunches: { Monday: L_SATTU, Tuesday: L_PANEER_ROLL, Wednesday: L_CHILLA, Thursday: L_SOYA_ROLL, Friday: L_ALOO_PANEER },
  dinners: { Monday: D_MOONG, Tuesday: W_KHICHDI, Wednesday: D_PALAK_PANEER, Thursday: D_TOOR, Friday: D_SOYA_CURRY },
  saturday: { meal2: W_PULAO, meal3: W_POHA, meal4: W_KALA_CHANA },
  sunday: { meal2: D_RAJMA, meal3: W_SHAKE, meal4: W_MATAR_PANEER },
  prepStrategy: [
    'Sunday: dry-roast the week’s peanuts; buy paneer in sealed packs (freeze the extra in portions).',
    'Sunday: fill the seed jar for Meal 1 (equal weights of sunflower, pumpkin and sesame seeds) and keep it in the fridge.',
    'Weekday mornings: the office lunch is cooked fresh at home and cooled ~15 minutes before boxing; your own work is Meal 1 and ~3 minutes of packing (within 30 minutes).',
    'Every night: set curd from 1 L milk for the next day.',
    'Friday night: soak the kala chana for Saturday; Saturday night: soak the rajma for Sunday. Thursday night: boil the potatoes with dinner for Friday’s parathas.',
  ],
  notes: ['Iron and zinc come mostly from pulses, atta and pumpkin seeds; lemon on dals and the fruit with Meals 1 and 3 help absorption.'],
};

// ─── Week builder ─────────────────────────────────────────────────────────────

export interface ResolvedItem extends MealItem {
  /** Set when the item comes from a fruit or vegetable slot. */
  slot?: SlotId;
  /** What to use if the market doesn't have it, how much, and (note) what the swap loses or adds. */
  alt?: MealItem;
}

export interface ResolvedMeal extends Omit<Meal, 'items'> {
  items: ResolvedItem[];
}

export interface PlannedMeal {
  slot: MealSlot;
  meal: ResolvedMeal;
  time: string;
  tag?: 'fixed-daily' | 'fixed-weekday' | 'office-lunch';
}

export interface PlannedDay {
  day: DayName;
  isWeekend: boolean;
  /** Pre-workout, then Meals 1–4. */
  meals: [PlannedMeal, PlannedMeal, PlannedMeal, PlannedMeal, PlannedMeal];
}

/** The amount of an item: the solver's result, or the starting amount if the meal hasn't been solved. */
export function solvedGrams(m: Meal, it: PlanItem): number {
  return (QUANTITIES as Record<string, Record<string, number> | undefined>)[m.id]?.[itemKey(it)] ?? it.g;
}

/** Replace {fruit1}, {sabzi}… with the slot's food names. */
export function fillSlots(text: string): string {
  return text.replace(/\{(fruit1|fruit3|sabzi|salad|greens|seeds)\}/g, (_, slot: SlotId) => SLOTS[slot].name);
}

/** The meal with quantities. Slots become their foods (each with its alternative); zero-gram optional items are left out. */
export function resolveMeal(m: Meal): ResolvedMeal {
  const f = fillSlots;
  const items: ResolvedItem[] = [];
  for (const it of m.items) {
    const g = solvedGrams(m, it);
    if (g <= 0) continue;
    const note = it.note === undefined ? undefined : f(it.note);
    if (it.slot) {
      for (const { food, share, alt, for: forKey } of SLOTS[it.slot].foods) {
        const fg = Math.round(g * share * 10) / 10;
        const ag = alt ? altGrams(food, alt, fg) : 0;
        const an = alt ? swapNote(food, fg, alt, ag, forKey) : undefined;
        items.push({ food, g: fg, slot: it.slot, ...(note ? { note } : {}), ...(alt ? { alt: { food: alt, g: ag, ...(an ? { note: an } : {}) } } : {}) });
      }
    } else items.push({ food: it.food!, g, ...(note ? { note } : {}) });
  }
  return {
    ...m,
    title: f(m.title),
    steps: m.steps.map(f),
    flavour: f(m.flavour),
    substitutions: m.substitutions.map((x) => ({ swap: f(x.swap), with: f(x.with) })),
    ...(m.why ? { why: f(m.why) } : {}),
    items,
  };
}

/** The pre-workout banana and the four meals of a day, before quantities are applied. */
export function mealsForDay(day: DayName): [Meal, Meal, Meal, Meal, Meal] {
  const plan = MEAL_PLAN;
  if (day === 'Saturday') return [PRE_WORKOUT, plan.meal1, plan.saturday.meal2, plan.saturday.meal3, plan.saturday.meal4];
  if (day === 'Sunday') return [PRE_WORKOUT, plan.meal1, plan.sunday.meal2, plan.sunday.meal3, plan.sunday.meal4];
  const wd = day as WeekdayName;
  return [PRE_WORKOUT, plan.meal1, plan.lunches[wd], plan.weekdayMeal3, plan.dinners[wd]];
}

export function buildWeek(): PlannedDay[] {
  return DAYS.map((day) => {
    const isWeekend = day === 'Saturday' || day === 'Sunday';
    const t = (slot: MealSlot) => (isWeekend ? MEAL_SLOTS[slot].weekend : MEAL_SLOTS[slot].weekday);
    const r = (m: Meal) => resolveMeal(m);
    const pre: PlannedMeal = { slot: 0, meal: r(PRE_WORKOUT), time: t(0), tag: 'fixed-daily' };
    const meal1: PlannedMeal = { slot: 1, meal: r(MEAL_PLAN.meal1), time: t(1), tag: 'fixed-daily' };
    if (isWeekend) {
      const w = day === 'Saturday' ? MEAL_PLAN.saturday : MEAL_PLAN.sunday;
      return {
        day,
        isWeekend,
        meals: [pre, meal1, { slot: 2, meal: r(w.meal2), time: t(2) }, { slot: 3, meal: r(w.meal3), time: t(3) }, { slot: 4, meal: r(w.meal4), time: t(4) }],
      };
    }
    const wd = day as WeekdayName;
    return {
      day,
      isWeekend,
      meals: [
        pre,
        meal1,
        { slot: 2, meal: r(MEAL_PLAN.lunches[wd]), time: t(2), tag: 'office-lunch' },
        { slot: 3, meal: r(MEAL_PLAN.weekdayMeal3), time: t(3), tag: 'fixed-weekday' },
        { slot: 4, meal: r(MEAL_PLAN.dinners[wd]), time: t(4) },
      ],
    };
  });
}

/** Every distinct dinner, in week order (for cooking cards). */
export function planDinners(): { days: DayName[]; meal: Meal }[] {
  const out: { days: DayName[]; meal: Meal }[] = [];
  const add = (day: DayName, m: Meal) => {
    const hit = out.find((o) => o.meal.id === m.id);
    if (hit) hit.days.push(day);
    else out.push({ days: [day], meal: m });
  };
  for (const d of WEEKDAYS) add(d, MEAL_PLAN.dinners[d]);
  add('Saturday', MEAL_PLAN.saturday.meal4);
  add('Sunday', MEAL_PLAN.sunday.meal4);
  return out;
}
