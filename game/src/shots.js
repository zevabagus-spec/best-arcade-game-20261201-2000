// Prism Panic — screenshot staging. The page reads ?shot=<name>&seed=<n> and
// builds one fixed, real scene of the game with the seeded rng, so the maker's
// screenshots (see shots.json) are honest renders of the game's own code —
// staged the way a player could reach, never drawn by anything else.

import { SPECTRUM } from './config.js';

/** Places a Gloom and poses it: angle in radians, extra field overrides. */
function place(world, kind, x, y, angle, extra = {}) {
  const gloom = world.addGloom(kind, x, y);
  gloom.angle = angle;
  Object.assign(gloom, extra);
  return gloom;
}

/** A bolt in flight along an angle. */
function bolt(world, x, y, angle, colorIndex) {
  world.bolts.push({
    x,
    y,
    vx: Math.cos(angle) * 780,
    vy: Math.sin(angle) * 780,
    color: SPECTRUM[colorIndex % SPECTRUM.length],
  });
}

/** A ring of loose shards around a point, as a fresh burst leaves them. */
function shardRing(world, x, y, count) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    world.addShard(x + Math.cos(a) * 44, y + Math.sin(a) * 44, SPECTRUM[i % SPECTRUM.length]);
  }
}

/** Stages the named scene on a fresh world. Returns the ui overrides for it. */
export function stageShot(world, name) {
  world.reset();
  const player = world.player;
  if (name === 'title') {
    player.x = 640;
    player.y = 480;
    player.angle = -0.5;
    place(world, 'drifter', 300, 240, 0.6);
    place(world, 'chaser', 950, 210, 2.6);
    place(world, 'splitter', 1010, 560, 3.4);
    place(world, 'weaver', 260, 580, -0.4);
    place(world, 'drifter', 830, 620, 2.9);
    shardRing(world, 520, 330, 5);
    return { screen: 'title', best: 0 };
  }
  if (name === 'play') {
    world.score = 4210;
    world.wave = 3;
    world.wavePhase = 'active';
    world.multiplier = 3;
    world.shardChain = 17;
    player.lives = 2;
    player.x = 430;
    player.y = 470;
    player.angle = Math.atan2(380 - 470, 760 - 430);
    place(world, 'chaser', 760, 380, Math.atan2(470 - 380, 430 - 760));
    place(world, 'drifter', 700, 240, 2.4);
    place(world, 'splitter', 1015, 225, 2.8, { hp: 3 });
    place(world, 'weaver', 245, 205, 0.4);
    place(world, 'mini', 565, 295, 2.2);
    place(world, 'mini', 620, 565, -2.6);
    const aim = player.angle;
    bolt(world, 520, 443, aim, 0);
    bolt(world, 580, 427, aim, 3);
    bolt(world, 640, 411, aim, 4);
    shardRing(world, 905, 330, 4);
    world.addShard(500, 420, SPECTRUM[2]);
    world.addShard(545, 395, SPECTRUM[5]);
    world.addPopup(700, 205, '+150', '#ffffff');
    world.addBurst(700, 240, SPECTRUM[0], 6, 200);
    return { screen: 'play', best: 15230 };
  }
  if (name === 'frenzy') {
    world.score = 11850;
    world.wave = 6;
    world.wavePhase = 'active';
    world.multiplier = 6;
    world.shardChain = 41;
    player.lives = 1;
    player.x = 620;
    player.y = 440;
    player.angle = Math.atan2(300 - 440, 905 - 620);
    place(world, 'dasher', 905, 300, Math.atan2(440 - 300, 620 - 905), { telegraph: 0.3 });
    place(world, 'chaser', 350, 300, 0.5);
    place(world, 'chaser', 980, 560, 2.7);
    place(world, 'weaver', 240, 560, -0.5);
    place(world, 'splitter', 1080, 180, 2.9, { hp: 2 });
    place(world, 'drifter', 480, 170, 1.8);
    place(world, 'drifter', 800, 640, -2.2);
    place(world, 'mini', 540, 610, -1.1);
    const aim = player.angle;
    bolt(world, 700, 408, aim, 1);
    bolt(world, 762, 382, aim, 2);
    bolt(world, 824, 356, aim, 5);
    shardRing(world, 690, 500, 6);
    world.addPopup(620, 385, 'GRAZE +150', '#f9f871');
    world.addBurst(520, 300, SPECTRUM[3], 12, 280);
    return { screen: 'play', best: 15230 };
  }
  // 'end': the run is over, the panel carries the final score.
  world.score = 13720;
  world.wave = 6;
  world.wavePhase = 'active';
  world.over = true;
  player.alive = false;
  player.lives = 0;
  player.x = 640;
  player.y = 400;
  place(world, 'drifter', 330, 250, 1.2);
  place(world, 'chaser', 950, 300, 2.8);
  place(world, 'weaver', 420, 590, -0.8);
  place(world, 'splitter', 1020, 580, 3.3);
  world.addBurst(640, 400, '#ffffff', 30, 380);
  world.addBurst(640, 400, SPECTRUM[0], 18, 300);
  return { screen: 'over', best: 13720 };
}
