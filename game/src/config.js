// TumbleWorks config: every number that shapes the world, the tools and the challenges.
// One file, one job: constants only, no logic.
export const WORLD = {
  width: 1280,
  height: 720,
  groundY: 660,
  // The gap in the ground the player must bridge or jump: [gapStart, gapEnd].
  gapStart: 800,
  gapEnd: 980,
  gravity: 1400,
  step: 1 / 60,
  damping: 0.999,
  // Verlet constraint passes per step; more passes make tall towers stiffer.
  iterations: 4,
  maxPoints: 600,
};

export const COLOURS = {
  skyTop: '#7ec8f2',
  skyBottom: '#dff3ff',
  sun: '#ffd94d',
  hillFar: '#a8d8a0',
  hillNear: '#7ec07a',
  dirt: '#8a5a33',
  dirtDark: '#6e4525',
  grass: '#58a83c',
  grassLight: '#7cc653',
  wood: '#b07a3f',
  woodDark: '#7d5426',
  woodLight: '#d9a55e',
  steel: '#7f93a8',
  steelDark: '#54687e',
  steelLight: '#aebfd0',
  crate: '#c98f4e',
  crateDark: '#8f6234',
  tire: '#2b2f36',
  hub: '#e8b23a',
  ball: '#e4572e',
  balloon: '#e84a7f',
  bomb: '#23262b',
  rope: '#e8dcc0',
  ghost: 'rgba(255,255,255,0.55)',
  snap: '#ffd94d',
};

// Every build tool the toolbar offers: its key, label, hint and price in nothing at all —
// TumbleWorks is a free sandbox, every part is free.
export const TOOLS = [
  { id: 'beam', key: '1', label: 'Wood beam', hint: 'Drag from a point to another point to snap a wooden beam between them.' },
  { id: 'steel', key: '2', label: 'Steel beam', hint: 'Drag to place a strong steel beam. Heavier than wood, much harder to snap.' },
  { id: 'box', key: '3', label: 'Crate', hint: 'Drag a rectangle to drop a wooden crate. Crates stack, roll and break beams.' },
  { id: 'wheel', key: '4', label: 'Motor wheel', hint: 'Click near a beam end to bolt on a motor wheel. Press M to spin the motors.' },
  { id: 'ball', key: '5', label: 'Ball', hint: 'Click to drop a bouncy ball. Drag to throw it while the game runs.' },
  { id: 'balloon', key: '6', label: 'Balloon', hint: 'Click near a structure to tie a balloon to it. Balloons lift what they hold.' },
  { id: 'bomb', key: '7', label: 'Bomb', hint: 'Click to plant a bomb. It blows after a short fuse — or click it again to set it off now.' },
  { id: 'rope', key: '8', label: 'Rope', hint: 'Drag between two points to tie a rope. Ropes hold when pulled, go slack when pushed.' },
  { id: 'grab', key: '9', label: 'Grab', hint: 'Drag any part to move it, even while the game runs. Great for steering a vehicle.' },
  { id: 'erase', key: '0', label: 'Eraser', hint: 'Click a part to remove it. Broken pieces vanish with it.' },
];

export const PART_LIMITS = {
  beamMaxLength: 320,
  snapRadius: 16,
  wheelRadius: 24,
  ballRadius: 18,
  balloonRadius: 15,
  bombFuseSeconds: 2.5,
  bombRadius: 170,
  bombPower: 16,
};

// The three goals that give free play a point: each names what to do and how it is measured.
export const CHALLENGES = [
  {
    id: 'tower',
    title: 'Reach the star',
    detail: 'Build anything that touches the star line at the top of the sky.',
    target: 'a point above y = 150',
  },
  {
    id: 'gap',
    title: 'Cross the gap',
    detail: 'Get a wheel or ball you built onto the far side of the gap.',
    target: 'a wheel past x = 980',
  },
  {
    id: 'demolition',
    title: 'Topple the stack',
    detail: 'Knock every target crate off its platform on the right.',
    target: 'all 3 target crates moved',
  },
];
