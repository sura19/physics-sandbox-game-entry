// TumbleWorks challenges: the three goals that give free play a point, and the checks that
// decide when each one is done. One file, one job: goals.
import { WORLD } from './config.js';

/** Fresh challenge state: each entry tracks its progress and whether it is done. */
export function createChallengeState() {
  return {
    tower: { progress: 0, done: false },
    gap: { progress: 0, done: false },
    demolition: { progress: 0, done: false },
  };
}

/**
 * Measure the world against the three goals. Returns the ids completed by this check, so the
 * game can chime and celebrate exactly once per goal.
 */
export function checkChallenges(world, state) {
  const doneNow = [];
  // Reach the star: any joint of a built structure above the star line. Balloons, balls
  // and bombs do not count — the structure itself has to get up there.
  let top = WORLD.height;
  for (const p of world.points) {
    if (!p.dead && p.kind === 'joint' && p.y < top) top = p.y;
  }
  const towerProgress = Math.max(0, Math.min(1, (WORLD.groundY - top) / (WORLD.groundY - 150)));
  state.tower.progress = towerProgress;
  if (top <= 150 && !state.tower.done) {
    state.tower.done = true;
    doneNow.push('tower');
  }
  // Cross the gap: any wheel centre or ball past the far edge of the gap.
  let furthest = 0;
  for (const p of world.points) {
    if ((p.kind === 'wheel' || p.kind === 'ball') && p.x > furthest) furthest = p.x;
  }
  state.gap.progress = Math.max(0, Math.min(1, (furthest - WORLD.gapStart) / (WORLD.gapEnd - WORLD.gapStart)));
  if (furthest > WORLD.gapEnd && !state.gap.done) {
    state.gap.done = true;
    doneNow.push('gap');
  }
  // Topple the stack: every target crate's centre moved well away from where it started.
  if (world.targets && world.targets.length > 0) {
    let moved = 0;
    for (const target of world.targets) {
      let cx = 0;
      let cy = 0;
      for (const p of target.corners) { cx += p.x; cy += p.y; }
      cx /= target.corners.length;
      cy /= target.corners.length;
      const d = Math.hypot(cx - target.startX, cy - target.startY);
      if (d > 70 || cy > 560) moved += 1;
    }
    state.demolition.progress = moved / world.targets.length;
    if (moved === world.targets.length && !state.demolition.done) {
      state.demolition.done = true;
      doneNow.push('demolition');
    }
  }
  return doneNow;
}
