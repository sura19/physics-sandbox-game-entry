// TumbleWorks parts: the factories that turn a player's drag or click into real physics —
// beams, crates, motor wheels, balls, balloons, bombs and ropes. One file, one job: building
// parts out of points and sticks, and nothing else.
import { PART_LIMITS } from './config.js';
import { addPoint, addStick, createPoint, createStick } from './physics.js';

let nextGroup = 1;

function groupId() {
  nextGroup += 1;
  return nextGroup;
}

/** A beam between two points: a wood or steel stick the player can snap, and that can snap. */
export function makeBeam(world, a, b, material) {
  const stick = createStick(a, b, material);
  stick.group = groupId();
  a.group = a.group || stick.group;
  b.group = b.group || stick.group;
  addStick(world, stick);
  return stick;
}

/** A crate dragged as a rectangle: four corner joints, four edges and two diagonals. */
export function makeBox(world, x1, y1, x2, y2) {
  const group = groupId();
  const r = 4;
  const tl = createPoint(x1, y1, r); tl.group = group;
  const tr = createPoint(x2, y1, r); tr.group = group;
  const br = createPoint(x2, y2, r); br.group = group;
  const bl = createPoint(x1, y2, r); bl.group = group;
  for (const p of [tl, tr, br, bl]) addPoint(world, p);
  const edges = [[tl, tr], [tr, br], [br, bl], [bl, tl], [tl, br], [tr, bl]];
  const sticks = [];
  for (const [a, b] of edges) {
    const stick = createStick(a, b, 'wood');
    stick.group = group;
    addStick(world, stick);
    sticks.push(stick);
  }
  return { group, corners: [tl, tr, br, bl], sticks };
}

/** A motor wheel: a centre joint, eight rim joints, spokes and a rim ring. It rolls for real. */
export function makeWheel(world, x, y, radius = PART_LIMITS.wheelRadius) {
  const group = groupId();
  const centre = createPoint(x, y, 4);
  centre.kind = 'wheel';
  centre.group = group;
  addPoint(world, centre);
  const rim = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const p = createPoint(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 7);
    p.kind = 'wheel';
    p.group = group;
    addPoint(world, p);
    rim.push(p);
    const spoke = createStick(centre, p, 'spoke');
    spoke.group = group;
    addStick(world, spoke);
  }
  for (let i = 0; i < 8; i += 1) {
    const stick = createStick(rim[i], rim[(i + 1) % 8], 'spoke');
    stick.group = group;
    addStick(world, stick);
  }
  const wheel = { centre, rim, radius, motorOn: false, power: 150, group };
  world.wheels.push(wheel);
  return wheel;
}

/** A bouncy ball: one heavy point with a radius. */
export function makeBall(world, x, y, radius = PART_LIMITS.ballRadius) {
  const p = createPoint(x, y, radius);
  p.kind = 'ball';
  p.group = groupId();
  p.heavy = 1.4;
  addPoint(world, p);
  return p;
}

/** A balloon: a light point that pulls upward, tied by a stick to whatever is nearest. */
export function makeBalloon(world, x, y) {
  const p = createPoint(x, y, PART_LIMITS.balloonRadius);
  p.kind = 'balloon';
  p.group = groupId();
  p.lift = -2600;
  addPoint(world, p);
  world.balloons.push({ point: p });
  // Tie it to the nearest joint within reach so it lifts a real structure.
  let best = null;
  let bestDist = 70;
  for (const q of world.points) {
    if (q === p || q.kind === 'balloon') continue;
    const d = Math.hypot(q.x - x, q.y - y);
    if (d < bestDist) { best = q; bestDist = d; }
  }
  if (best) {
    const tie = createStick(p, best, 'rope');
    tie.group = p.group;
    addStick(world, tie);
  }
  return p;
}

/** A bomb: a heavy point with a fuse. Click it again to blow it early. */
export function makeBomb(world, x, y) {
  const p = createPoint(x, y, 14);
  p.kind = 'bomb';
  p.group = groupId();
  p.heavy = 1.6;
  addPoint(world, p);
  const bomb = { point: p, fuse: PART_LIMITS.bombFuseSeconds };
  world.bombs.push(bomb);
  return bomb;
}

/** A rope between two points: holds when pulled, goes slack when pushed. */
export function makeRope(world, a, b) {
  const stick = createStick(a, b, 'rope');
  stick.group = groupId();
  addStick(world, stick);
  return stick;
}

/** Bolt a wheel's centre to the nearest joint, so it becomes a vehicle's axle. */
export function attachWheel(world, wheel) {
  let best = null;
  let bestDist = 46;
  for (const p of world.points) {
    if (p === wheel.centre || p.group === wheel.group) continue;
    const d = Math.hypot(p.x - wheel.centre.x, p.y - wheel.centre.y);
    if (d < bestDist) { best = p; bestDist = d; }
  }
  if (!best) return null;
  const axle = createStick(wheel.centre, best, 'steel');
  axle.group = wheel.group;
  axle.breakAt = 0.8;
  addStick(world, axle);
  return axle;
}
