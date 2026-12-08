// Cost against nutrient gaps: runs the solver (scripts/solve-plans.ts) at several
// monthly cost ceilings and writes docs/cost-sweep.md, so you can see where extra
// spending stops buying nutrition. Doesn't change the app's quantities.
// Run: npm run solve:sweep   (CAPS=4500,5000,5500,6000 TL=180 by default)
import { writeFileSync } from 'node:fs';
import { solveAll, shortfalls } from './solve-plans';

const CAPS = (process.env.CAPS ?? '4500,5000,5500,6000').split(',').map(Number);
process.env.TL ??= '180';

async function main() {
  const lines = [
    '# Cost against nutrient gaps',
    '',
    `Generated ${new Date().toISOString().slice(0, 10)} by \`npm run solve:sweep\` (HiGHS, ${process.env.TL} s, default prices). ` +
      'Each row: the solver with that monthly ceiling. Nutrient gaps are priced far above cost (scripts/solve-plans.ts), so the solver closes as much of them as the hard rules and the ceiling allow and only then saves money; the cost shown is what the plan actually costs (it can be well under the ceiling). The solver stops at a time limit, so it is close to, not proven at, the optimum: small differences between rows can be search noise.',
    '',
    'Nutrients are weekly averages. "★" = iron, zinc, riboflavin, folate, B12, vitamins A and E, selenium (biotin is not planned: 7 foods have no biotin data).',
    '',
    '| Ceiling ₹ | Cost ₹/month | Below EAR | ★ nutrients below RDA/AI | Other nutrients below RDA/AI |',
    '|---|---|---|---|---|',
  ];
  for (const cap of CAPS) {
    let res;
    try {
      res = await solveAll(cap);
    } catch (e) {
      console.log(`₹${cap}: ${(e as Error).message}`);
      lines.push(`| ${cap.toLocaleString('en-IN')} | **no plan possible** at this ceiling (${(e as Error).message}) | | | |`);
      continue;
    }
    const sf = shortfalls(res.result.weekly);
    const list = (pick: (x: (typeof sf)[number]) => boolean) => sf.filter(pick).map((x) => x.label).join(', ') || '—';
    lines.push(
      `| ${cap.toLocaleString('en-IN')} | ${Math.round(res.result.monthlyCost).toLocaleString('en-IN')} | ${list((x) => x.belowEar)} | ${list((x) => x.rdaTarget && x.belowTop)} | ${list((x) => !x.rdaTarget && x.belowTop)} |`,
    );
  }
  lines.push('');
  writeFileSync('docs/cost-sweep.md', lines.join('\n'));
  console.log(lines.join('\n'));
}

main();
