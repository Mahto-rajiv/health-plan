import type { MuscleGroup } from '@/lib/data/workout';
import { cn } from '@/lib/utils';

type Shape = { g?: MuscleGroup } & ({ e: [number, number, number, number] } | { r: [number, number, number, number, number] });

// Simple front and back mannequins (viewBox 60 × 124 each). Ellipses: [cx, cy, rx, ry]; rects: [x, y, w, h, radius].
const FRONT: Shape[] = [
  { e: [30, 10, 7, 8] },
  { r: [26, 17, 8, 6, 2] },
  { g: 'shoulders', e: [16.5, 27, 5.5, 5] },
  { g: 'shoulders', e: [43.5, 27, 5.5, 5] },
  { g: 'chest', e: [24.5, 31, 6.5, 5.5] },
  { g: 'chest', e: [35.5, 31, 6.5, 5.5] },
  { g: 'abs', r: [23, 38, 14, 22, 4] },
  { g: 'biceps', e: [13, 40, 3.6, 8] },
  { g: 'biceps', e: [47, 40, 3.6, 8] },
  { e: [10.5, 57, 3, 8] },
  { e: [49.5, 57, 3, 8] },
  { r: [21, 59, 18, 9, 4] },
  { g: 'legs', e: [24.5, 81, 6, 14] },
  { g: 'legs', e: [35.5, 81, 6, 14] },
  { g: 'legs', e: [24.5, 106, 4, 10] },
  { g: 'legs', e: [35.5, 106, 4, 10] },
];
const BACK: Shape[] = [
  { e: [30, 10, 7, 8] },
  { r: [26, 17, 8, 6, 2] },
  { g: 'shoulders', e: [16.5, 27, 5.5, 5] },
  { g: 'shoulders', e: [43.5, 27, 5.5, 5] },
  { g: 'back', r: [20, 23, 20, 33, 6] },
  { g: 'triceps', e: [13, 40, 3.6, 8] },
  { g: 'triceps', e: [47, 40, 3.6, 8] },
  { e: [10.5, 57, 3, 8] },
  { e: [49.5, 57, 3, 8] },
  { g: 'legs', e: [24.5, 64, 6, 6] },
  { g: 'legs', e: [35.5, 64, 6, 6] },
  { g: 'legs', e: [24.5, 84, 5.5, 12] },
  { g: 'legs', e: [35.5, 84, 5.5, 12] },
  { g: 'legs', e: [24.5, 106, 4.5, 10] },
  { g: 'legs', e: [35.5, 106, 4.5, 10] },
];

function Figure({ shapes, active, onPick, x }: { shapes: Shape[]; active: MuscleGroup; onPick: (g: MuscleGroup) => void; x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      {shapes.map((s, i) => {
        const cls = cn(
          'transition-colors duration-300',
          !s.g ? 'fill-line' : s.g === active ? 'fill-train' : 'cursor-pointer fill-line-strong hover:fill-train/40',
        );
        const onClick = s.g ? () => onPick(s.g!) : undefined;
        return 'e' in s ? (
          <ellipse key={i} cx={s.e[0]} cy={s.e[1]} rx={s.e[2]} ry={s.e[3]} className={cls} onClick={onClick} />
        ) : (
          <rect key={i} x={s.r[0]} y={s.r[1]} width={s.r[2]} height={s.r[3]} rx={s.r[4]} className={cls} onClick={onClick} />
        );
      })}
    </g>
  );
}

/** Front and back body map; the selected group is highlighted. Clicking a muscle selects it (the buttons beside it are the accessible control). */
export function BodyMap({ active, onPick, className }: { active: MuscleGroup; onPick: (g: MuscleGroup) => void; className?: string }) {
  return (
    <svg viewBox="0 0 136 128" aria-hidden className={className}>
      <Figure shapes={FRONT} active={active} onPick={onPick} x={4} />
      <Figure shapes={BACK} active={active} onPick={onPick} x={72} />
      <text x={34} y={127} textAnchor="middle" className="fill-muted text-[7px] font-semibold">
        Front
      </text>
      <text x={102} y={127} textAnchor="middle" className="fill-muted text-[7px] font-semibold">
        Back
      </text>
    </svg>
  );
}
