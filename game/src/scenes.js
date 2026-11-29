// TumbleWorks scenes: the ready-made worlds — the sandbox a player starts in, and the four
// staged scenes the screenshots are taken from. One file, one job: building worlds.
import { WORLD } from './config.js';
import { addPoint, createPoint, createStick, addStick } from './physics.js';
import { attachWheel, makeBall, makeBalloon, makeBeam, makeBomb, makeBox, makeRope, makeWheel } from './parts.js';

/** The three red target crates on the right-hand platform, for the demolition challenge. */
export function buildTargetStack(world) {
  const targets = [];
  const baseY = 520;
  const size = 44;
  for (let i = 0; i < 3; i += 1) {
    const x = 1090 + i * 52;
    const box = makeBox(world, x, baseY - size, x + size, baseY);
    for (const p of box.corners) p.target = true;
    targets.push({ corners: box.corners, startX: x + size / 2, startY: baseY - size / 2 });
  }
  world.targets = targets;
  return targets;
}

/** A little beam tower with a crate on top, so a new player has something to knock over. */
export function buildStarterTower(world, x, baseY) {
  const joints = [];
  const w = 110;
  const h = 90;
  for (let level = 0; level < 3; level += 1) {
    const y0 = baseY - level * h;
    const a = createPoint(x, y0, 3);
    const b = createPoint(x + w, y0, 3);
    const c = createPoint(x, y0 - h, 3);
    const d = createPoint(x + w, y0 - h, 3);
    for (const p of [a, b, c, d]) addPoint(world, p);
    joints.push(a, b, c, d);
    const sticks = [[a, b], [c, d], [a, c], [b, d], [a, d], [b, c]];
    for (const [p, q] of sticks) addStick(world, createStick(p, q, 'wood'));
  }
  const top = joints[joints.length - 1];
  void top;
  return joints;
}

/** The sandbox a player opens into: a starter tower, balls, a balloon crate and the targets. */
export function sceneSandbox(world, random) {
  buildStarterTower(world, 150, WORLD.groundY);
  makeBox(world, 330, WORLD.groundY - 46, 376, WORLD.groundY);
  makeBox(world, 336, WORLD.groundY - 92, 370, WORLD.groundY - 46);
  makeBall(world, 520, 200, 20);
  makeBall(world, 580, 120, 14);
  // A balloon tied to a crate, so a new player sees lifting work at once.
  makeBox(world, 440, 460, 484, 504);
  makeBalloon(world, 462, 420);
  buildTargetStack(world);
  return { caption: 'FREE PLAY — build anything, then break it', running: false };
}

/** A tall tower under a swinging wrecking ball: staged to be photographed mid-collapse. */
export function sceneTower(world, random) {
  buildStarterTower(world, 300, WORLD.groundY);
  // A second, taller tower beside it, leaning a touch so it is already giving way.
  const joints = [];
  const x = 470;
  const w = 100;
  const h = 84;
  for (let level = 0; level < 4; level += 1) {
    const y0 = WORLD.groundY - level * h;
    const lean = level * 6;
    const a = createPoint(x + lean, y0, 3);
    const b = createPoint(x + w + lean, y0, 3);
    const c = createPoint(x + lean, y0 - h, 3);
    const d = createPoint(x + w + lean, y0 - h, 3);
    for (const p of [a, b, c, d]) addPoint(world, p);
    joints.push(a, b, c, d);
    for (const [p, q] of [[a, b], [c, d], [a, c], [b, d], [a, d]]) addStick(world, createStick(p, q, 'wood'));
  }
  makeBox(world, 480, WORLD.groundY - 4 * h - 40, 556, WORLD.groundY - 4 * h);
  // A bomb at the tall tower's base, fused to blow as the ball swings in: the blast snaps
  // the tower's lower beams, so the ball meets a tower already giving way.
  const baseBomb = makeBomb(world, 520, 600);
  baseBomb.fuse = 0.5;
  // The wrecking ball: a heavy ball on a rope from a pinned crane joint overhead. The
  // crane sits left of the tower's middle so the swing sweeps through its upper storeys.
  const crane = createPoint(620, 70, 0, true);
  addPoint(world, crane);
  const ball = makeBall(world, 860, 200, 40);
  ball.heavy = 5;
  // A stronger push to the left, so it swings down and through the tower's upper storeys.
  ball.px = 860 + 12;
  makeRope(world, crane, ball);
  makeBall(world, 200, 300, 16);
  buildTargetStack(world);
  return { caption: 'TOWER COLLAPSE — wrecking ball vs four storeys', running: true, steps: 210 };
}

/** A motor cart on the launch ramp, staged to be photographed flying over the gap. */
export function sceneVehicle(world, random) {
  // The cart: a crate body on two motor wheels, motors already spinning.
  const body = makeBox(world, 560, 470, 660, 520);
  const wheelA = makeWheel(world, 590, 528);
  const wheelB = makeWheel(world, 640, 528);
  attachWheel(world, wheelA);
  attachWheel(world, wheelB);
  wheelA.motorOn = true;
  wheelB.motorOn = true;
  void body;
  // A few balls rolling behind it, and the target stack waiting on the far side.
  makeBall(world, 420, 560, 16);
  makeBall(world, 360, 500, 12);
  buildTargetStack(world);
  return { caption: 'GAP JUMPER — motor cart flies the gap', running: true, steps: 175 };
}

/** Build mode, paused: a bridge half-way across the gap, a ghost beam waiting to be placed. */
export function sceneBuild(world, random) {
  // Two anchored beams reaching out from the left edge of the gap, with joints to snap to.
  const a1 = createPoint(700, WORLD.groundY - 20, 3);
  const a2 = createPoint(790, WORLD.groundY - 20, 3);
  const b1 = createPoint(700, WORLD.groundY - 90, 3);
  const b2 = createPoint(790, WORLD.groundY - 90, 3);
  for (const p of [a1, a2, b1, b2]) addPoint(world, p);
  makeBeam(world, a1, a2, 'wood');
  makeBeam(world, b1, b2, 'wood');
  makeBeam(world, a1, b2, 'wood');
  makeBeam(world, b1, a2, 'wood');
  // A small tower on the left for scale, and the target stack on the right.
  buildStarterTower(world, 150, WORLD.groundY);
  makeBall(world, 420, 300, 16);
  buildTargetStack(world);
  return {
    caption: 'BUILD MODE — snap beams, bridge the gap',
    running: false,
    ghost: { x1: 790, y1: WORLD.groundY - 20, x2: 905, y2: WORLD.groundY - 55 },
    tool: 'beam',
  };
}

/** Free-play chaos: balloons lifting a crate, balls bouncing, a bomb going off. */
export function scenePlayground(world, random) {
  makeBall(world, 300, 150, 22);
  makeBall(world, 380, 90, 15);
  makeBall(world, 520, 180, 18);
  makeBall(world, 620, 120, 13);
  // Two balloons tied to one crate lift it slowly; both are planted after the crate
  // exists, so each ties to one of its corners instead of escaping to the top of the sky.
  const crate = makeBox(world, 240, 480, 296, 536);
  void crate;
  makeBalloon(world, 250, 450);
  makeBalloon(world, 268, 440);
  makeBox(world, 680, 540, 724, 584);
  makeBalloon(world, 702, 500);
  // A bomb on the ground by the ramp, fused to blow just before the picture is taken,
  // so the blast is still flying when the frame freezes.
  const bomb = makeBomb(world, 700, 600);
  bomb.fuse = 1.6;
  buildTargetStack(world);
  return { caption: 'SANDBOX CHAOS — balloons, balls, a bomb', running: true, steps: 120 };
}

export const SCENES = {
  tower: sceneTower,
  vehicle: sceneVehicle,
  build: sceneBuild,
  playground: scenePlayground,
  sandbox: sceneSandbox,
};
