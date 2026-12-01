// Prism Panic — boot and the game loop: screens (title, play, pause, over),
// the frame clock, and turning world events into sound. The world simulates,
// render.js draws, this file conducts.

import { SoundBank } from './audio.js';
import { ARENA_HEIGHT, ARENA_WIDTH } from './config.js';
import { Input } from './input.js';
import { createRng } from './random.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';
import { World } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') ?? 1);

const input = new Input(canvas);
const sounds = new SoundBank();
const world = new World(createRng(shotName ? shotSeed : Date.now() % 2147483647));
const ui = { screen: 'title', best: 0 };

// The title screen floats over a staged, living arena.
Object.assign(ui, stageShot(world, 'title'));

/** Plays the sounds a frame of world events calls for. */
function playEvents(events) {
  for (const event of events) {
    if (event === 'shoot') sounds.shoot();
    else if (event === 'burst') sounds.burst(false);
    else if (event === 'shard') sounds.shard(world.shardChain);
    else if (event === 'graze') sounds.graze();
    else if (event === 'hurt') sounds.hurt();
    else if (event === 'wave') sounds.waveStart();
    else if (event === 'over') sounds.gameOver();
  }
  events.length = 0;
}

/** Starts a run and switches to play: the restart is always this cheap. */
function startPlaying() {
  sounds.unlock();
  world.startRun();
  ui.screen = 'play';
}

/** The title backdrop: Glooms circle the arena slowly, the ship bobs. */
function animateBackdrop(dt) {
  world.time += dt;
  const cx = ARENA_WIDTH / 2;
  const cy = ARENA_HEIGHT / 2;
  for (const gloom of world.glooms) {
    if (gloom.orbitA === undefined) {
      gloom.orbitA = Math.atan2(gloom.y - cy, gloom.x - cx);
      gloom.orbitR = Math.hypot(gloom.x - cx, gloom.y - cy);
    }
    gloom.orbitA += dt * 0.09;
    gloom.x = cx + Math.cos(gloom.orbitA) * gloom.orbitR;
    gloom.y = cy + Math.sin(gloom.orbitA) * gloom.orbitR;
    gloom.angle = gloom.orbitA + Math.PI / 2;
  }
  world.player.y = 480 + Math.sin(world.time * 0.8) * 9;
  world.updateParticles(dt);
  world.updatePopups(dt);
}

/** Reads the input into the controls shape world.update wants. */
function readControls() {
  let moveX = (input.axis('right') ? 1 : 0) - (input.axis('left') ? 1 : 0);
  let moveY = (input.axis('down') ? 1 : 0) - (input.axis('up') ? 1 : 0);
  if (moveX !== 0 && moveY !== 0) {
    moveX *= Math.SQRT1_2;
    moveY *= Math.SQRT1_2;
  }
  const p = world.player;
  return {
    moveX,
    moveY,
    aimX: input.mouseSeen ? input.mouseX : p.x + Math.cos(p.angle) * 120,
    aimY: input.mouseSeen ? input.mouseY : p.y + Math.sin(p.angle) * 120,
    firing: input.firing(),
  };
}

let lastTimestamp = 0;

function frame(timestamp) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.033, lastTimestamp === 0 ? 0.016 : (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;

  if (input.tapped('m')) sounds.toggleMute();

  if (ui.screen === 'title') {
    animateBackdrop(dt);
    if (input.tapped('enter') || input.tapped(' ') || input.tapped('mouse')) startPlaying();
  } else if (ui.screen === 'play') {
    world.update(dt, readControls());
    playEvents(world.events);
    sounds.updateBass(dt, true);
    if (world.score > ui.best) ui.best = world.score;
    if (world.over) ui.screen = 'over';
    else if (input.tapped('p') || input.tapped('escape')) ui.screen = 'pause';
  } else if (ui.screen === 'pause') {
    if (input.tapped('p') || input.tapped('escape') || input.tapped('mouse')) ui.screen = 'play';
  } else if (ui.screen === 'over') {
    world.time += dt;
    world.updateParticles(dt);
    world.updatePopups(dt);
    if (input.tapped('r') || input.tapped('enter') || input.tapped('mouse')) startPlaying();
  }

  drawScene(ctx, world, ui);
  input.endFrame();
}

window.addEventListener('blur', () => {
  if (ui.screen === 'play') ui.screen = 'pause';
});

// Screenshot staging: build the named scene, warm it a few frames so trails
// and pulses sit mid-motion, then hold it for the camera.
if (shotName) {
  Object.assign(ui, stageShot(world, shotName));
  for (let i = 0; i < 4; i++) {
    world.time += 1 / 30;
    world.updateParticles(1 / 30);
  }
  drawScene(ctx, world, ui);
  document.title = 'SHOT-READY';
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
