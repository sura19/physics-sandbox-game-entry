// TumbleWorks render: everything the player sees — sky, ground, parts, particles and the
// build preview — painted on one canvas in world coordinates. One file, one job: drawing.
import { COLOURS, WORLD } from './config.js';

function particlesOf(world) {
  if (!world.particles) world.particles = [];
  return world.particles;
}

/** Burst particles of one kind at a point: dust, splinters, confetti, sparks or smoke. */
export function spawnBurst(world, x, y, kind, count) {
  const parts = particlesOf(world);
  const random = world.random;
  for (let i = 0; i < count; i += 1) {
    const angle = random.next() * Math.PI * 2;
    const speed = random.range(40, kind === 'spark' ? 420 : 180);
    parts.push({
      kind,
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (kind === 'confetti' ? 60 : 0),
      life: 0,
      max: random.range(0.5, kind === 'smoke' ? 1.6 : 1.1),
      size: random.range(2, kind === 'splinter' ? 9 : 6),
      rot: random.next() * Math.PI * 2,
      vr: random.range(-6, 6),
      colour: kind === 'confetti'
        ? ['#e4572e', '#ffd94d', '#58a83c', '#4d9de0', '#e84a7f'][i % 5]
        : kind === 'spark' ? '#ffb347' : kind === 'splinter' ? COLOURS.woodDark : '#9a938a',
    });
  }
  if (parts.length > 600) parts.splice(0, parts.length - 600);
}

export function updateParticles(world, dt) {
  const parts = particlesOf(world);
  for (let i = parts.length - 1; i >= 0; i -= 1) {
    const p = parts[i];
    p.life += dt;
    if (p.life >= p.max) { parts.splice(i, 1); continue; }
    p.vy += (p.kind === 'smoke' ? -140 : 500) * dt;
    p.vx *= 0.99;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
  }
}

function drawSky(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  grad.addColorStop(0, COLOURS.skyTop);
  grad.addColorStop(1, COLOURS.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  // Sun with a soft halo.
  ctx.fillStyle = COLOURS.sun;
  ctx.beginPath();
  ctx.arc(1120, 90, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,217,77,0.25)';
  ctx.beginPath();
  ctx.arc(1120, 90, 52, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds, placed from the clock so a screenshot scene is repeatable.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 5; i += 1) {
    const baseX = 120 + i * 260;
    const x = ((baseX + world.time * (6 + i * 2)) % (WORLD.width + 320)) - 160;
    const y = 60 + (i % 3) * 55;
    ctx.beginPath();
    ctx.ellipse(x, y, 62, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 34, y + 6, 44, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 38, y + 7, 40, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rolling hills on the horizon.
  ctx.fillStyle = COLOURS.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  ctx.quadraticCurveTo(320, WORLD.groundY - 120, 640, WORLD.groundY);
  ctx.quadraticCurveTo(960, WORLD.groundY - 90, 1280, WORLD.groundY);
  ctx.lineTo(1280, WORLD.height);
  ctx.lineTo(0, WORLD.height);
  ctx.fill();
}

function drawGround(ctx, world) {
  const g = WORLD.groundY;
  // Dirt bodies on both sides of the gap, with a grassy top strip.
  for (const [x1, x2] of [[0, WORLD.gapStart], [WORLD.gapEnd, WORLD.width]]) {
    ctx.fillStyle = COLOURS.dirt;
    ctx.fillRect(x1, g, x2 - x1, WORLD.height - g);
    ctx.fillStyle = COLOURS.dirtDark;
    for (let x = x1 + 14; x < x2; x += 46) {
      ctx.beginPath();
      ctx.arc(x, g + 34, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = COLOURS.grass;
    ctx.fillRect(x1, g - 6, x2 - x1, 10);
    ctx.fillStyle = COLOURS.grassLight;
    ctx.fillRect(x1, g - 6, x2 - x1, 4);
  }
  // The pit floor below the gap, darker, so the drop reads.
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(WORLD.gapStart, g + 60, WORLD.gapEnd - WORLD.gapStart, WORLD.height - g - 60);
  ctx.fillStyle = COLOURS.dirtDark;
  ctx.fillRect(WORLD.gapStart, g + 60, WORLD.gapEnd - WORLD.gapStart, 6);
  // Launch ramp and target platform, drawn from the world's own segments.
  for (const seg of world.segments) {
    if (seg.kind === 'ground' || seg.kind === 'pit') continue;
    ctx.strokeStyle = seg.kind === 'platform' ? COLOURS.woodDark : COLOURS.steelDark;
    ctx.lineWidth = seg.kind === 'platform' ? 12 : 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();
    if (seg.kind === 'platform') {
      ctx.strokeStyle = COLOURS.woodDark;
      ctx.lineWidth = 8;
      for (const px of [1090, 1210]) {
        ctx.beginPath();
        ctx.moveTo(px, seg.y1 + 4);
        ctx.lineTo(px, WORLD.groundY);
        ctx.stroke();
      }
    }
  }
  // The star line: the tower challenge's goal, with a star and a label.
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = 'rgba(255,217,77,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(30, 150);
  ctx.lineTo(WORLD.width - 30, 150);
  ctx.stroke();
  ctx.restore();
  drawStar(ctx, 260, 150, 16, '#ffd94d');
  ctx.fillStyle = '#8a6d00';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAR LINE', 284, 155);
  // The finish flag on the far side of the gap.
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(1120, WORLD.groundY);
  ctx.lineTo(1120, WORLD.groundY - 96);
  ctx.stroke();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(1120, WORLD.groundY - 96);
  ctx.lineTo(1168, WORLD.groundY - 82);
  ctx.lineTo(1120, WORLD.groundY - 68);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('FINISH', 1082, WORLD.groundY + 22);
}

function drawStar(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(angle) * rad;
    const py = y + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawStick(ctx, stick) {
  const { a, b } = stick;
  if (stick.material === 'rope') {
    ctx.strokeStyle = COLOURS.rope;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    return;
  }
  const wood = stick.material !== 'steel';
  ctx.lineCap = 'round';
  ctx.strokeStyle = wood ? COLOURS.woodDark : COLOURS.steelDark;
  ctx.lineWidth = wood ? 11 : 9;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.strokeStyle = wood ? COLOURS.wood : COLOURS.steel;
  ctx.lineWidth = wood ? 7 : 5;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  if (wood) {
    ctx.strokeStyle = COLOURS.woodLight;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 1);
    ctx.lineTo(b.x, b.y - 1);
    ctx.stroke();
  } else {
    ctx.fillStyle = COLOURS.steelLight;
    for (const p of [a, b]) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBox(ctx, world) {
  // Crates are drawn from their corner joints, grouped by the part that made them.
  const groups = new Map();
  for (const stick of world.sticks) {
    if (stick.material !== 'wood') continue;
    const g = stick.group || 0;
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(stick);
  }
  for (const [group, sticks] of groups) {
    if (sticks.length < 6) continue;
    const corners = [];
    for (const s of sticks) {
      for (const p of [s.a, s.b]) {
        if (!corners.includes(p)) corners.push(p);
      }
    }
    if (cornersCount(corners) !== 4) continue;
    const isTarget = corners.some((p) => p.target);
    const cx = corners.reduce((s, p) => s + p.x, 0) / 4;
    const cy = corners.reduce((s, p) => s + p.y, 0) / 4;
    const ordered = [...corners].sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx));
    ctx.beginPath();
    ctx.moveTo(ordered[0].x, ordered[0].y);
    for (let i = 1; i < 4; i += 1) ctx.lineTo(ordered[i].x, ordered[i].y);
    ctx.closePath();
    ctx.fillStyle = isTarget ? '#d95f4b' : COLOURS.crate;
    ctx.fill();
    ctx.strokeStyle = isTarget ? '#8f2f22' : COLOURS.crateDark;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ordered[0].x, ordered[0].y);
    ctx.lineTo(ordered[2].x, ordered[2].y);
    ctx.moveTo(ordered[1].x, ordered[1].y);
    ctx.lineTo(ordered[3].x, ordered[3].y);
    ctx.stroke();
    if (isTarget) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', cx, cy + 7);
    }
  }
}

function cornersCount(corners) {
  return corners.length;
}

function drawWheel(ctx, wheel) {
  const c = wheel.centre;
  ctx.fillStyle = COLOURS.tire;
  ctx.beginPath();
  ctx.arc(c.x, c.y, wheel.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#17191d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = '#c8ccd2';
  ctx.lineWidth = 3;
  for (const rim of wheel.rim) {
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(rim.x, rim.y);
    ctx.stroke();
  }
  ctx.fillStyle = COLOURS.hub;
  ctx.beginPath();
  ctx.arc(c.x, c.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6d00';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (wheel.motorOn) {
    ctx.fillStyle = '#7dff8a';
    ctx.beginPath();
    ctx.arc(c.x + wheel.radius + 8, c.y - wheel.radius - 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPoint(ctx, world, p) {
  if (p.kind === 'ball') {
    const grad = ctx.createRadialGradient(p.x - p.r * 0.3, p.y - p.r * 0.35, p.r * 0.2, p.x, p.y, p.r);
    grad.addColorStop(0, '#ff8a5c');
    grad.addColorStop(1, COLOURS.ball);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a83a17';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.28, p.r * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'balloon') {
    ctx.fillStyle = COLOURS.balloon;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.r, p.r * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a82e5c';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(p.x - p.r * 0.35, p.y - p.r * 0.45, p.r * 0.22, p.r * 0.3, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'bomb') {
    ctx.fillStyle = COLOURS.bomb;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(p.x - 4, p.y - 5, 3, 0, Math.PI * 2);
    ctx.fill();
    // A sparking fuse, flickering with the clock (the world's clock, so a staged scene
    // renders the same frame from the same seed).
    const flick = Math.sin(p.x * 3 + p.y + world.time * 11) > 0;
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - p.r);
    ctx.quadraticCurveTo(p.x + 6, p.y - p.r - 8, p.x + 2, p.y - p.r - 12);
    ctx.stroke();
    if (flick) {
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(p.x + 2, p.y - p.r - 13, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawParticles(ctx, world) {
  for (const p of particlesOf(world)) {
    const alpha = 1 - p.life / p.max;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.kind === 'splinter' || p.kind === 'confetti') {
      ctx.fillStyle = p.colour;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else {
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * (p.kind === 'smoke' ? 1 + p.life : 1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawGhost(ctx, ghost) {
  if (!ghost) return;
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = COLOURS.ghost;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ghost.x1, ghost.y1);
  ctx.lineTo(ghost.x2, ghost.y2);
  ctx.stroke();
  ctx.restore();
  const len = Math.round(Math.hypot(ghost.x2 - ghost.x1, ghost.y2 - ghost.y1));
  ctx.fillStyle = 'rgba(20,30,40,0.85)';
  const label = `${len}px beam — click to place`;
  ctx.font = 'bold 14px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 18;
  ctx.fillRect((ghost.x1 + ghost.x2) / 2 - w / 2, (ghost.y1 + ghost.y2) / 2 - 34, w, 24);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(label, (ghost.x1 + ghost.x2) / 2, (ghost.y1 + ghost.y2) / 2 - 17);
  ctx.textAlign = 'left';
}

function drawGrid(ctx) {
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let x = 20; x < WORLD.width; x += 40) {
    for (let y = 20; y < WORLD.height; y += 40) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
}

/** Paint one frame. `view` carries the UI state the canvas needs: running, tool, drag, hover. */
export function drawWorld(ctx, world, view) {
  const scale = Math.min(ctx.canvas.width / WORLD.width, ctx.canvas.height / WORLD.height);
  const ox = (ctx.canvas.width - WORLD.width * scale) / 2;
  const oy = (ctx.canvas.height - WORLD.height * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#22303c';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  drawSky(ctx, world);
  drawGround(ctx, world);
  if (!view.running) drawGrid(ctx);
  // Ropes first, under the beams they tie.
  for (const stick of world.sticks) {
    if (stick.material === 'rope') drawStick(ctx, stick);
  }
  for (const stick of world.sticks) {
    if (stick.material !== 'rope') drawStick(ctx, stick);
  }
  drawBox(ctx, world);
  for (const wheel of world.wheels) drawWheel(ctx, wheel);
  for (const p of world.points) drawPoint(ctx, world, p);
  // Joint dots so the player can see where beams snap.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const p of world.points) {
    if (p.kind === 'joint' && p.r <= 4) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawParticles(ctx, world);
  // Ghost preview while dragging a beam, rope or crate.
  if (view.drag) {
    const d = view.drag;
    if (d.tool === 'box') {
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = COLOURS.ghost;
      ctx.lineWidth = 3;
      ctx.strokeRect(Math.min(d.x1, d.x2), Math.min(d.y1, d.y2), Math.abs(d.x2 - d.x1), Math.abs(d.y2 - d.y1));
      ctx.restore();
    } else {
      drawGhost(ctx, { x1: d.x1, y1: d.y1, x2: d.x2, y2: d.y2 });
    }
  }
  if (view.ghost) drawGhost(ctx, view.ghost);
  // Snap ring on the joint under the cursor.
  if (view.hover && view.hover.point) {
    const p = view.hover.point;
    ctx.strokeStyle = COLOURS.snap;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Paused ribbon, just below the top bar, so a still screenshot still reads as build mode.
  if (!view.running) {
    ctx.fillStyle = 'rgba(20,30,40,0.85)';
    const label = 'II  PAUSED — BUILD MODE  ·  SPACE to play';
    ctx.font = 'bold 15px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 24;
    ctx.beginPath();
    ctx.roundRect((WORLD.width - w) / 2, 72, w, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.textAlign = 'center';
    ctx.fillText(label, WORLD.width / 2, 91);
    ctx.textAlign = 'left';
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
