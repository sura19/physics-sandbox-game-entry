// TumbleWorks input: mouse and keyboard for building. Dragging beams snaps them to the
// glowing joints; every tool is also a number key. One file, one job: input.
import { PART_LIMITS, TOOLS, WORLD } from './config.js';
import { addPoint, createPoint, explode, nearestPoint, nearestStick, removePoint } from './physics.js';
import { attachWheel, makeBall, makeBalloon, makeBeam, makeBomb, makeBox, makeRope, makeWheel } from './parts.js';

/**
 * Wire the canvas up. `host` is the game object that owns the world and the UI: it supplies
 * getWorld(), getTool(), setTool(id), and the action callbacks (togglePlay, resetWorld,
 * clearWorld, toggleMotors, quake, gust, cycleGravity, detonate).
 */
export function createInput(canvas, host) {
  const input = {
    drag: null,
    hover: { x: 0, y: 0, point: null },
    grabbed: null,
  };

  function toWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * WORLD.width,
      y: ((clientY - rect.top) / rect.height) * WORLD.height,
    };
  }

  function snapPoint(world, x, y) {
    return nearestPoint(world, x, y, PART_LIMITS.snapRadius);
  }

  function placePart(tool, world, x, y) {
    if (tool === 'wheel') {
      const wheel = makeWheel(world, x, y);
      attachWheel(world, wheel);
      host.audio.pop();
    } else if (tool === 'ball') {
      makeBall(world, x, y);
      host.audio.pop();
    } else if (tool === 'balloon') {
      makeBalloon(world, x, y);
      host.audio.pop();
    } else if (tool === 'bomb') {
      // Clicking a live bomb sets it off now; clicking empty ground plants one.
      const near = nearestPoint(world, x, y, 26);
      if (near && near.kind === 'bomb') {
        host.detonate(near);
      } else {
        makeBomb(world, x, y);
        host.audio.pop();
      }
    }
  }

  function eraseAt(world, x, y) {
    const point = nearestPoint(world, x, y, 22);
    if (point) {
      // Erasing a wheel joint removes the whole wheel.
      if (point.kind === 'wheel') {
        const wheel = world.wheels.find((w) => w.centre === point || w.rim.includes(point));
        if (wheel) {
          for (const p of [wheel.centre, ...wheel.rim]) removePoint(world, p);
          host.audio.snap();
          return;
        }
      }
      removePoint(world, point);
      host.audio.snap();
      return;
    }
    const stick = nearestStick(world, x, y, 14);
    if (stick) {
      stick.broken = true;
      world.sticks = world.sticks.filter((s) => !s.broken);
      host.audio.snap();
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    const world = host.getWorld();
    const { x, y } = toWorld(event.clientX, event.clientY);
    const tool = host.getTool();
    canvas.setPointerCapture(event.pointerId);
    if (tool === 'grab') {
      const point = nearestPoint(world, x, y, 30);
      if (point) {
        input.grabbed = point;
        point.pinned = true;
        point.x = x;
        point.y = y;
        point.px = x;
        point.py = y;
      }
      return;
    }
    if (tool === 'erase') {
      eraseAt(world, x, y);
      return;
    }
    if (tool === 'wheel' || tool === 'ball' || tool === 'balloon' || tool === 'bomb') {
      placePart(tool, world, x, y);
      return;
    }
    // beam, steel, rope, box: start a drag, snapping to a joint when one is near.
    const start = snapPoint(world, x, y);
    input.drag = {
      tool,
      x1: start ? start.x : x,
      y1: start ? start.y : y,
      x2: x,
      y2: y,
      startPoint: start,
      endPoint: null,
    };
  });

  canvas.addEventListener('pointermove', (event) => {
    const world = host.getWorld();
    const { x, y } = toWorld(event.clientX, event.clientY);
    input.hover = { x, y, point: snapPoint(world, x, y) };
    if (input.grabbed) {
      input.grabbed.x = x;
      input.grabbed.y = y;
      input.grabbed.px = x;
      input.grabbed.py = y;
      return;
    }
    if (input.drag) {
      const end = snapPoint(world, x, y);
      input.drag.x2 = end ? end.x : x;
      input.drag.y2 = end ? end.y : y;
      input.drag.endPoint = end;
    }
  });

  canvas.addEventListener('pointerup', (event) => {
    const world = host.getWorld();
    if (input.grabbed) {
      input.grabbed.pinned = false;
      input.grabbed = null;
      return;
    }
    const drag = input.drag;
    input.drag = null;
    if (!drag) return;
    const { x, y } = toWorld(event.clientX, event.clientY);
    const end = snapPoint(world, x, y);
    const x2 = end ? end.x : x;
    const y2 = end ? end.y : y;
    if (drag.tool === 'box') {
      const w = Math.abs(x2 - drag.x1);
      const h = Math.abs(y2 - drag.y1);
      if (w > 18 && h > 18) {
        makeBox(world, Math.min(drag.x1, x2), Math.min(drag.y1, y2), Math.max(drag.x1, x2), Math.max(drag.y1, y2));
        host.audio.pop();
      }
      return;
    }
    const len = Math.hypot(x2 - drag.x1, y2 - drag.y1);
    if (len < 14 || len > PART_LIMITS.beamMaxLength) return;
    // Create fresh joints where the drag did not snap to an existing one.
    let a = drag.startPoint;
    if (!a) {
      a = createPoint(drag.x1, drag.y1, 3);
      addPoint(world, a);
    }
    let b = end;
    if (!b) {
      b = createPoint(x2, y2, 3);
      addPoint(world, b);
    }
    if (a === b) return;
    if (drag.tool === 'rope') {
      makeRope(world, a, b);
    } else {
      makeBeam(world, a, b, drag.tool === 'steel' ? 'steel' : 'wood');
    }
    host.audio.pop();
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const tool = TOOLS.find((t) => t.key === event.key);
    if (tool) {
      host.setTool(tool.id);
      host.audio.click();
      return;
    }
    if (event.code === 'Space') {
      event.preventDefault();
      host.togglePlay();
    } else if (event.key === 'm' || event.key === 'M') {
      host.toggleMotors();
    } else if (event.key === 'r' || event.key === 'R') {
      host.resetWorld();
    } else if (event.key === 'c' || event.key === 'C') {
      host.clearWorld();
    } else if (event.key === 'e' || event.key === 'E') {
      host.quake();
    } else if (event.key === 'f' || event.key === 'F') {
      host.gust();
    } else if (event.key === 'g' || event.key === 'G') {
      host.cycleGravity();
    } else if (event.key === 'Escape') {
      host.setTool('grab');
    }
  });

  return input;
}

export { explode, removePoint };
