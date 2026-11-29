// TumbleWorks main: boot and the one loop. The world advances in fixed 1/60 s steps, the
// renderer paints what is there, and the DOM toolbar and challenge panel show the state.
// ?seed=N fixes the random stream. ?shot=tower|vehicle|build|playground (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady.
import { CHALLENGES, TOOLS, WORLD } from './config.js';
import { createRandom } from './random.js';
import { createWorld, explode, removePoint, stepWorld } from './physics.js';
import { createAudio } from './audio.js';
import { checkChallenges, createChallengeState } from './challenges.js';
import { createInput } from './input.js';
import { drawWorld, spawnBurst, updateParticles } from './render.js';
import { sceneSandbox } from './scenes.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = createAudio();

const toolButtons = {};
let tool = 'beam';
let running = false;
let world = null;
let challenges = createChallengeState();
let gravityIndex = 0;
const GRAVITY_LEVELS = [1, 0.35, 1.8];
let playSeconds = 0;
let lastChallengeCheck = 0;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

function setTool(id) {
  tool = id;
  for (const [key, button] of Object.entries(toolButtons)) {
    button.classList.toggle('active', key === id);
    button.setAttribute('aria-pressed', key === id ? 'true' : 'false');
  }
  const def = TOOLS.find((t) => t.id === id);
  document.getElementById('hint').textContent = def ? def.hint : '';
}

function setRunning(value) {
  running = value;
  document.getElementById('playBtn').textContent = running ? '⏸ Pause (Space)' : '▶ Play (Space)';
  document.getElementById('playBtn').classList.toggle('active', running);
}

function updateStats() {
  document.getElementById('statParts').textContent = `Parts ${world.points.length} · Broken ${world.brokenCount}`;
  document.getElementById('statTime').textContent = `Time ${Math.floor(playSeconds)}s`;
  const done = Object.values(challenges).filter((c) => c.done).length;
  document.getElementById('statGoals').textContent = `Goals ${done}/3`;
}

function updateChallengePanel() {
  for (const def of CHALLENGES) {
    const state = challenges[def.id];
    const card = document.getElementById(`challenge-${def.id}`);
    if (!card) continue;
    card.classList.toggle('done', state.done);
    card.querySelector('.bar > i').style.width = `${Math.round(state.progress * 100)}%`;
    card.querySelector('.mark').textContent = state.done ? '✓ DONE' : `${Math.round(state.progress * 100)}%`;
  }
}

function celebrate(id) {
  const def = CHALLENGES.find((c) => c.id === id);
  audio.chime();
  spawnBurst(world, WORLD.width / 2, 200, 'confetti', 60);
  const toast = document.getElementById('toast');
  toast.textContent = `★ Goal complete: ${def.title} — ${def.detail}`;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 4000);
}

function resetWorld() {
  world = createWorld(createRandom(seed));
  sceneSandbox(world, world.random);
  challenges = createChallengeState();
  playSeconds = 0;
  setRunning(false);
  updateStats();
  updateChallengePanel();
}

function clearWorld() {
  world = createWorld(createRandom(seed));
  challenges = createChallengeState();
  playSeconds = 0;
  updateStats();
  updateChallengePanel();
}

function detonate(point) {
  const bomb = world.bombs.find((b) => b.point === point);
  if (bomb) world.bombs = world.bombs.filter((b) => b !== bomb);
  const { x, y } = point;
  removePoint(world, point);
  const snapped = explode(world, x, y, 170, 16);
  for (const s of snapped) spawnBurst(world, s.x, s.y, 'splinter', 8);
  spawnBurst(world, x, y, 'spark', 30);
  spawnBurst(world, x, y, 'smoke', 12);
  audio.boom();
}

const host = {
  audio,
  getWorld: () => world,
  getTool: () => tool,
  setTool,
  togglePlay: () => setRunning(!running),
  resetWorld,
  clearWorld,
  toggleMotors: () => {
    const anyOn = world.wheels.some((w) => w.motorOn);
    for (const wheel of world.wheels) wheel.motorOn = !anyOn;
    document.getElementById('motorBtn').classList.toggle('active', !anyOn);
    document.getElementById('hint').textContent = !anyOn
      ? 'Motors ON — wheels spin. Press M again to stop them.'
      : 'Motors OFF — wheels roll freely. Press M to spin them.';
  },
  quake: () => {
    for (const p of world.points) {
      if (p.pinned) continue;
      p.px -= (Math.random() - 0.5) * 10;
      p.py -= Math.random() * 4;
    }
    audio.thud(1);
    document.getElementById('hint').textContent = 'Earthquake! Everything shakes — did your build survive?';
  },
  gust: () => {
    world.windTarget = world.windTarget === 0 ? 500 : 0;
    document.getElementById('windBtn').classList.toggle('active', world.windTarget !== 0);
    document.getElementById('hint').textContent = world.windTarget !== 0
      ? 'Wind blowing — balloons and light parts drift.'
      : 'Wind died down.';
  },
  cycleGravity: () => {
    gravityIndex = (gravityIndex + 1) % GRAVITY_LEVELS.length;
    world.gravityScale = GRAVITY_LEVELS[gravityIndex];
    const names = ['Normal gravity', 'Moon gravity', 'Heavy gravity'];
    document.getElementById('hint').textContent = `${names[gravityIndex]} — press G to change it again.`;
  },
  detonate,
};

function buildToolbar() {
  const bar = document.getElementById('tools');
  for (const def of TOOLS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tool';
    button.id = `tool-${def.id}`;
    button.innerHTML = `<b>${def.label}</b><span>[${def.key}]</span>`;
    button.addEventListener('click', () => {
      setTool(def.id);
      audio.click();
    });
    bar.appendChild(button);
    toolButtons[def.id] = button;
  }
  const actions = [
    ['playBtn', '▶ Play (Space)', () => setRunning(!running)],
    ['motorBtn', 'Motors (M)', () => host.toggleMotors()],
    ['windBtn', 'Wind (F)', () => host.gust()],
    ['quakeBtn', 'Quake (E)', () => host.quake()],
    ['gravityBtn', 'Gravity (G)', () => host.cycleGravity()],
    ['resetBtn', 'Reset (R)', () => host.resetWorld()],
    ['clearBtn', 'Clear (C)', () => host.clearWorld()],
  ];
  for (const [id, label, fn] of actions) {
    const button = document.getElementById(id);
    if (!button) continue;
    button.textContent = label;
    button.addEventListener('click', () => { fn(); audio.click(); });
  }
}

function buildChallengePanel() {
  const panel = document.getElementById('challenges');
  for (const def of CHALLENGES) {
    const card = document.createElement('div');
    card.className = 'challenge';
    card.id = `challenge-${def.id}`;
    card.innerHTML = `<b>${def.title}</b><span>${def.detail}</span><div class="bar"><i></i></div><em class="mark">0%</em>`;
    panel.appendChild(card);
  }
}

function runShot(name) {
  const staged = stageShot(name, createRandom(seed));
  world = staged.world;
  challenges = createChallengeState();
  document.getElementById('caption').textContent = staged.caption;
  setTool(staged.tool);
  setRunning(staged.running);
  updateStats();
  updateChallengePanel();
  let painted = 0;
  function paint() {
    drawWorld(ctx, world, { running: staged.running, tool: staged.tool, drag: null, hover: { x: 0, y: 0, point: null }, ghost: staged.ghost });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
  // Debug hook for local verification: the staged world, readable from Playwright.
  window.__debugWorld = world;
  window.__debugCaption = staged.caption;
}

function runGame() {
  const input = createInput(canvas, host);
  resetWorld();
  setTool('beam');
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (running) {
      accumulator += elapsed;
      while (accumulator >= WORLD.step) {
        accumulator -= WORLD.step;
        playSeconds += WORLD.step;
        const events = stepWorld(world, WORLD.step);
        for (const event of events) {
          if (event.type === 'break') {
            spawnBurst(world, event.x, event.y, 'splinter', 8);
            audio.snap();
          }
          if (event.type === 'boom') {
            spawnBurst(world, event.x, event.y, 'spark', 30);
            spawnBurst(world, event.x, event.y, 'smoke', 12);
            audio.boom();
          }
        }
        updateParticles(world, WORLD.step);
      }
      if (playSeconds - lastChallengeCheck > 0.5) {
        lastChallengeCheck = playSeconds;
        const doneNow = checkChallenges(world, challenges);
        for (const id of doneNow) celebrate(id);
        updateChallengePanel();
        updateStats();
      }
    } else {
      updateParticles(world, elapsed);
    }
    drawWorld(ctx, world, { running, tool, drag: input.drag, hover: input.hover, ghost: null });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

buildToolbar();
buildChallengePanel();
if (shot) runShot(shot);
else runGame();
