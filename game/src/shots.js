// TumbleWorks shots: the four staged scenes behind ?shot=tower|vehicle|build|playground.
// Each one plays the real game forward from a fresh world for a fixed number of fixed steps,
// so the frame is what a short game really looks like and the same seed always gives the
// same frame. One file, one job: staging screenshots.
import { WORLD } from './config.js';
import { createWorld, stepWorld } from './physics.js';
import { SCENES } from './scenes.js';
import { spawnBurst, updateParticles } from './render.js';

/**
 * Stage the named scene in a fresh world and return everything the renderer and the HUD
 * need: the world, the caption, whether it runs, and a ghost beam to draw, if any.
 */
export function stageShot(name, random) {
  const build = SCENES[name] || SCENES.sandbox;
  const world = createWorld(random);
  const scene = build(world, random);
  const steps = scene.steps || 0;
  for (let i = 0; i < steps; i += 1) {
    const events = stepWorld(world, WORLD.step);
    for (const event of events) {
      if (event.type === 'break') spawnBurst(world, event.x, event.y, 'splinter', 8);
      if (event.type === 'boom') {
        spawnBurst(world, event.x, event.y, 'spark', 26);
        spawnBurst(world, event.x, event.y, 'smoke', 10);
      }
    }
    updateParticles(world, WORLD.step);
  }
  return {
    world,
    caption: scene.caption,
    running: !!scene.running,
    ghost: scene.ghost || null,
    tool: scene.tool || 'grab',
  };
}
