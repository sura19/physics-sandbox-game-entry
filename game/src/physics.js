// TumbleWorks physics: a small Verlet point-and-stick engine written for this game.
// Points carry position and previous position (so velocity is implicit); sticks hold two
// points at a rest length and can snap under strain; ropes only pull, never push. Static
// segments (ground, platforms, ramps) collide with points, and points with a radius collide
// with each other, which is what makes balls roll and wheels grip.
import { WORLD } from './config.js';

let nextPointId = 1;
let nextStickId = 1;

/** A physical point: x/y now, px/py a step ago, r its collision radius (0 = a bare joint). */
export function createPoint(x, y, radius = 0, pinned = false) {
  return {
    id: nextPointId,
    x, y, px: x, py: y,
    r: radius,
    pinned,
    // lift < 0 floats (balloons), > 1 is extra heavy (wrecking balls).
    lift: 0,
    heavy: 1,
    // group tags a point as part of a named part, so the eraser can remove a whole part.
    group: 0,
    // kind is what the renderer draws: 'joint' | 'ball' | 'wheel' | 'balloon' | 'bomb'.
    kind: 'joint',
    dead: false,
  };
}

/** A stick between two points. breakAt is the strain that snaps it (Infinity = unbreakable). */
export function createStick(a, b, material = 'wood') {
  const rest = Math.hypot(b.x - a.x, b.y - a.y);
  const props = {
    wood: { stiff: 1, breakAt: 0.1 },
    steel: { stiff: 1, breakAt: 0.6 },
    rope: { stiff: 1, breakAt: 0.5 },
    spoke: { stiff: 1, breakAt: Infinity },
  }[material] || { stiff: 1, breakAt: Infinity };
  return {
    id: nextStickId,
    a, b, rest,
    material,
    stiff: props.stiff,
    breakAt: props.breakAt,
    broken: false,
  };
}

export function createWorld(random) {
  const world = {
    random,
    points: [],
    sticks: [],
    // Static colliders: {x1, y1, x2, y2, friction, bounce}.
    segments: [],
    // Wheels with a motor: {centre, rim, motorOn, power}.
    wheels: [],
    // Bombs ticking down: {point, fuse}.
    bombs: [],
    // Balloons floating: {point}.
    balloons: [],
    wind: 0,
    windTarget: 0,
    gravityScale: 1,
    time: 0,
    brokenCount: 0,
    events: [],
  };
  addGround(world);
  return world;
}

/** The ground is two segments with the gap between them, plus the pit floor below the gap. */
export function addGround(world) {
  const g = WORLD.groundY;
  const segments = [
    { x1: -40, y1: g, x2: WORLD.gapStart, y2: g, friction: 0.35, bounce: 0.15, kind: 'ground' },
    { x1: WORLD.gapEnd, y1: g, x2: WORLD.width + 40, y2: g, friction: 0.35, bounce: 0.15, kind: 'ground' },
    { x1: WORLD.gapStart, y1: g + 60, x2: WORLD.gapEnd, y2: g + 60, friction: 0.4, bounce: 0.1, kind: 'pit' },
    // The target platform on the right, where the demolition crates sit.
    { x1: 1060, y1: 520, x2: 1240, y2: 520, friction: 0.4, bounce: 0.1, kind: 'platform' },
    // A launch ramp on the left of the gap.
    { x1: 640, y1: g, x2: WORLD.gapStart, y2: g - 90, friction: 0.2, bounce: 0.05, kind: 'ramp' },
  ];
  // Every segment is a floor: its "up" normal is the side things rest on, so a point that
  // starts exactly on the line is pushed up onto it, never through to underneath.
  for (const seg of segments) {
    const dx = seg.x2 - seg.x1;
    const dy = seg.y2 - seg.y1;
    const len = Math.hypot(dx, dy) || 1;
    seg.upX = dy / len;
    seg.upY = -dx / len;
    world.segments.push(seg);
  }
}

export function addPoint(world, point) {
  if (world.points.length >= WORLD.maxPoints) return null;
  world.points.push(point);
  return point;
}

export function addStick(world, stick) {
  world.sticks.push(stick);
  return stick;
}

/** Remove a point and every stick touching it; points left with no stick and no radius die too. */
export function removePoint(world, point) {
  point.dead = true;
  for (const stick of world.sticks) {
    if (stick.a === point || stick.b === point) stick.broken = true;
  }
  world.sticks = world.sticks.filter((s) => !s.broken);
  world.points = world.points.filter((p) => !p.dead && (p.r > 0 || world.sticks.some((s) => s.a === p || s.b === p)));
  world.wheels = world.wheels.filter((w) => !w.centre.dead);
  world.bombs = world.bombs.filter((b) => !b.point.dead);
  world.balloons = world.balloons.filter((b) => !b.point.dead);
}

function applyForces(world) {
  const dt = WORLD.step;
  const g = WORLD.gravity * world.gravityScale * dt * dt;
  world.wind += (world.windTarget - world.wind) * 0.02;
  const windAccel = world.wind * dt * dt;
  for (const p of world.points) {
    if (p.pinned) continue;
    const ax = windAccel * (p.kind === 'balloon' ? 3 : 1);
    const ay = g * p.heavy + (p.lift || 0) * dt * dt;
    const nx = p.x + (p.x - p.px) * WORLD.damping + ax;
    const ny = p.y + (p.y - p.py) * WORLD.damping + ay;
    p.px = p.x;
    p.py = p.y;
    p.x = nx;
    p.y = ny;
  }
}

/** Spin every motor wheel: push each rim point a little along its tangent each step. */
function applyMotors(world) {
  const dt = WORLD.step;
  for (const wheel of world.wheels) {
    if (!wheel.motorOn) continue;
    const c = wheel.centre;
    for (const rim of wheel.rim) {
      const dx = rim.x - c.x;
      const dy = rim.y - c.y;
      const len = Math.hypot(dx, dy) || 1;
      // Tangent for clockwise spin (forward): (-dy, dx) / len, times power.
      rim.x += (-dy / len) * wheel.power * dt;
      rim.y += (dx / len) * wheel.power * dt;
    }
  }
}

function satisfySticks(world) {
  for (let pass = 0; pass < WORLD.iterations; pass += 1) {
    for (const stick of world.sticks) {
      if (stick.broken) continue;
      const { a, b } = stick;
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist === 0) continue;
      // Ropes only pull when stretched; sticks push and pull.
      if (stick.material === 'rope' && dist <= stick.rest) continue;
      const diff = ((dist - stick.rest) / dist) * 0.5 * stick.stiff;
      dx *= diff;
      dy *= diff;
      if (!a.pinned) { a.x += dx; a.y += dy; }
      if (!b.pinned) { b.x -= dx; b.y -= dy; }
    }
  }
}

/** Snap sticks strained past their limit; returns the breaks for particles and sound. */
function breakSticks(world) {
  const breaks = [];
  for (const stick of world.sticks) {
    if (stick.broken || stick.breakAt === Infinity) continue;
    const dist = Math.hypot(stick.b.x - stick.a.x, stick.b.y - stick.a.y);
    const strain = Math.abs(dist - stick.rest) / stick.rest;
    if (strain > stick.breakAt) {
      stick.broken = true;
      world.brokenCount += 1;
      breaks.push({ x: (stick.a.x + stick.b.x) / 2, y: (stick.a.y + stick.b.y) / 2, material: stick.material });
    }
  }
  if (breaks.length > 0) world.sticks = world.sticks.filter((s) => !s.broken);
  return breaks;
}

function collideAll(world) {
  for (const seg of world.segments) {
    for (const p of world.points) collidePointWithSegment(p, seg);
  }
  collidePoints(world);
  collideWalls(world);
}

function collidePointWithSegment(p, seg) {
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const lenSq = dx * dx + dy * dy || 1;
  let t = ((p.x - seg.x1) * dx + (p.y - seg.y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = seg.x1 + dx * t;
  const cy = seg.y1 + dy * t;
  const upX = seg.upX;
  const upY = seg.upY;
  // How far the point sits above the surface, measured along the surface's up normal.
  // Negative means it has crossed to underneath: leave it alone so it can pass below
  // (a ball rolling under the platform), unless it only just crossed, in which case push
  // it back up on top instead of letting it hang underneath.
  const along = (p.x - cx) * upX + (p.y - cy) * upY;
  if (along < -p.r) return;
  const pen = p.r - along;
  if (pen <= 0) return;
  if (!p.pinned) {
    p.x += upX * pen;
    p.y += upY * pen;
    // Friction and bounce through the previous position: velocity is (pos - prev).
    const vx = p.x - p.px;
    const vy = p.y - p.py;
    const vn = vx * upX + vy * upY;
    if (vn < 0) {
      const tx = vx - vn * upX;
      const ty = vy - vn * upY;
      const nvx = tx * (1 - seg.friction) - vn * upX * seg.bounce;
      const nvy = ty * (1 - seg.friction) - vn * upY * seg.bounce;
      p.px = p.x - nvx;
      p.py = p.y - nvy;
    }
  }
}

function collidePoints(world) {
  const pts = world.points;
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i];
    if (a.r <= 0) continue;
    for (let j = i + 1; j < pts.length; j += 1) {
      const b = pts[j];
      if (b.r <= 0) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min = a.r + b.r;
      const distSq = dx * dx + dy * dy;
      if (distSq >= min * min || distSq === 0) continue;
      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const ny = dy / dist;
      const push = (min - dist) / 2;
      if (!a.pinned) { a.x -= nx * push; a.y -= ny * push; }
      if (!b.pinned) { b.x += nx * push; b.y += ny * push; }
    }
  }
}

function collideWalls(world) {
  for (const p of world.points) {
    if (p.pinned) continue;
    if (p.x < p.r) { p.x = p.r; p.px = p.x + (p.x - p.px) * 0.5; }
    if (p.x > WORLD.width - p.r) { p.x = WORLD.width - p.r; p.px = p.x + (p.x - p.px) * 0.5; }
    if (p.y < p.r) { p.y = p.r; p.py = p.y + (p.y - p.py) * 0.5; }
    if (p.y > WORLD.height - p.r) { p.y = WORLD.height - p.r; p.py = p.y + (p.y - p.py) * 0.5; }
  }
}

/** Blow a bomb up: a radial shove to every point nearby, and sticks near the blast snap. */
export function explode(world, x, y, radius, power) {
  const events = [];
  for (const p of world.points) {
    if (p.pinned) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist > radius || dist === 0) continue;
    const fall = 1 - dist / radius;
    const shove = power * fall;
    p.px -= (dx / dist) * shove;
    p.py -= (dy / dist) * shove - shove * 0.4;
  }
  for (const stick of world.sticks) {
    if (stick.broken || stick.breakAt === Infinity) continue;
    const mx = (stick.a.x + stick.b.x) / 2;
    const my = (stick.a.y + stick.b.y) / 2;
    if (Math.hypot(mx - x, my - y) < radius * 0.55) {
      stick.broken = true;
      world.brokenCount += 1;
      events.push({ x: mx, y: my, material: stick.material });
    }
  }
  world.sticks = world.sticks.filter((s) => !s.broken);
  return events;
}

/** Advance the world one fixed step; returns events (breaks, booms, thuds) for effects. */
export function stepWorld(world, dt) {
  const events = [];
  world.time += dt;
  applyMotors(world);
  applyForces(world);
  // Constraints and collisions run twice: a stick pass can drag a point back under a
  // surface the collision pass just pushed it out of, so the world is collided again
  // after the last stick pass. Without that second pass, tall structures slowly sink
  // through the floor.
  satisfySticks(world);
  collideAll(world);
  satisfySticks(world);
  collideAll(world);
  const breaks = breakSticks(world);
  for (const b of breaks) events.push({ type: 'break', ...b });
  // Bombs tick and blow.
  for (const bomb of [...world.bombs]) {
    bomb.fuse -= dt;
    if (bomb.fuse <= 0) {
      world.bombs = world.bombs.filter((b) => b !== bomb);
      removePoint(world, bomb.point);
      const snapped = explode(world, bomb.point.x, bomb.point.y, 170, 16);
      for (const s of snapped) events.push({ type: 'break', ...s });
      events.push({ type: 'boom', x: bomb.point.x, y: bomb.point.y });
    }
  }
  return events;
}

/** The nearest point within `radius` of (x, y), or null. */
export function nearestPoint(world, x, y, radius = 18) {
  let best = null;
  let bestDist = radius;
  for (const p of world.points) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) { best = p; bestDist = d; }
  }
  return best;
}

/** The nearest stick within `radius` of (x, y), or null. */
export function nearestStick(world, x, y, radius = 12) {
  let best = null;
  let bestDist = radius;
  for (const s of world.sticks) {
    const mx = (s.a.x + s.b.x) / 2;
    const my = (s.a.y + s.b.y) / 2;
    const d = Math.hypot(mx - x, my - y);
    if (d < bestDist) { best = s; bestDist = d; }
  }
  return best;
}
