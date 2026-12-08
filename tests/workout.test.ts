import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { EXERCISE_LINKS } from '../lib/data/tutorials';
import { LIBRARY, MUSCLE_GROUPS, exercisesFor } from '../lib/data/workout';

describe('exercise library', () => {
  it('every muscle group has at least 4 exercises', () => {
    for (const g of MUSCLE_GROUPS) assert.ok(exercisesFor(g.id).length >= 4, g.id);
  });

  it('ids are unique; every exercise has steps, a tip and a known link', () => {
    assert.equal(new Set(LIBRARY.map((e) => e.id)).size, LIBRARY.length);
    for (const e of LIBRARY) {
      assert.ok(e.steps.length >= 3 && e.steps.length <= 5, `${e.id}: steps`);
      assert.ok(e.tip.length > 0, `${e.id}: tip`);
      if (e.link) assert.ok(EXERCISE_LINKS[e.link], `${e.id}: link`);
    }
  });
});

describe('demos', () => {
  it('every exercise has a demo video and a still frame', () => {
    for (const e of LIBRARY) for (const ext of ['mp4', 'webp']) assert.ok(existsSync(`public/exercises/${e.id}.${ext}`), `${e.id}.${ext}`);
  });
});
