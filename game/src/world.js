// Prism Panic — the world: game state, waves, physics, collisions, scoring.
// No drawing and no audio here: update() returns event names ('shoot', 'burst',
// 'shard', 'graze', 'hurt', 'wave', 'over') and main.js turns them into sound.

import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BLOOM_SCORE_FULL,
  BULLET_RADIUS,
  BULLET_SPEED,
  FIRE_INTERVAL,
  GLOOM_KINDS,
  GRAZE_DISTANCE,
  GRAZE_SCORE,
  INVULNERABLE_SECONDS,
  MULTIPLIER_MAX,
  PLAYER_ACCEL,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  PLAYER_START_LIVES,
  SHARD_CHAIN_FOR_MULTIPLIER,
  SHARD_LIFETIME,
  SPECTRUM,
} from './config.js';
import { range, pick } from './random.js';

let nextId = 1;

export class World {
  constructor(rng) {
    this.rng = rng;
    this.time = 0;
    this.events = [];
    this.reset();
  }

  reset() {
    this.score = 0;
    this.wave = 0;
    this.multiplier = 1;
    this.shardChain = 0;
    this.bloom = 0;
    this.glooms = [];
    this.bolts = [];
    this.shards = [];
    this.particles = [];
    this.popups = [];
    this.spawnQueue = [];
    this.wavePhase = 'banner'; // 'banner' -> 'active' -> next wave
    this.bannerTimer = 0;
    this.shake = 0;
    this.hurtFlash = 0;
    this.over = false;
    this.player = {
      x: ARENA_WIDTH / 2,
      y: ARENA_HEIGHT / 2,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      lives: PLAYER_START_LIVES,
      invulnerable: 0,
      fireCooldown: 0,
      alive: true,
    };
  }

  /** Starts a fresh run from wave 1. */
  startRun() {
    this.reset();
    this.beginWave(1);
  }

  /** Queues a wave's Glooms to trickle in from the arena edges. */
  beginWave(wave) {
    this.wave = wave;
    this.wavePhase = 'banner';
    this.bannerTimer = 1.6;
    const budget = 5 + wave * 3;
    const kinds = ['drifter'];
    if (wave >= 2) kinds.push('chaser');
    if (wave >= 3) kinds.push('splitter');
    if (wave >= 4) kinds.push('weaver');
    if (wave >= 5) kinds.push('dasher');
    let spent = 0;
    let delay = 0.4;
    while (spent < budget) {
      const kind = pick(this.rng, kinds);
      const cost = kind === 'splitter' ? 3 : kind === 'dasher' || kind === 'weaver' ? 2 : 1;
      this.spawnQueue.push({ kind, delay });
      spent += cost;
      delay += range(this.rng, 0.35, 0.9);
    }
    this.events.push('wave');
  }

  /** A point on the arena edge at least 260px from the player. */
  edgePoint() {
    for (let tries = 0; tries < 12; tries++) {
      const side = Math.floor(this.rng() * 4);
      const x = side === 0 ? 30 : side === 1 ? ARENA_WIDTH - 30 : range(this.rng, 40, ARENA_WIDTH - 40);
      const y = side === 2 ? 30 : side === 3 ? ARENA_HEIGHT - 30 : range(this.rng, 40, ARENA_HEIGHT - 40);
      const dx = x - this.player.x;
      const dy = y - this.player.y;
      if (dx * dx + dy * dy > 260 * 260 || tries === 11) return { x, y };
    }
    return { x: 30, y: 30 };
  }

  /** Adds one Gloom of a kind at a position, with the kind's tuning applied. */
  addGloom(kind, x, y) {
    const tuning = GLOOM_KINDS[kind];
    const gloom = {
      id: nextId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      angle: Math.atan2(this.player.y - y, this.player.x - x),
      radius: tuning.radius,
      speed: tuning.speed * range(this.rng, 0.9, 1.12),
      hp: tuning.hp,
      score: tuning.score,
      color: SPECTRUM[Math.floor(this.rng() * SPECTRUM.length)],
      wobbleSeed: this.rng() * 10,
      telegraph: 0,
      dashTime: 0,
      grazed: false,
      dead: false,
      age: 0,
    };
    this.glooms.push(gloom);
    return gloom;
  }

  /** Drops a colour shard that drifts, spins and fades. */
  addShard(x, y, color) {
    const angle = this.rng() * Math.PI * 2;
    const speed = range(this.rng, 24, 90);
    this.shards.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      spin: this.rng() * Math.PI,
      life: SHARD_LIFETIME,
    });
  }

  /** A burst of streak particles where something broke. */
  addBurst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = this.rng() * Math.PI * 2;
      const v = range(this.rng, speed * 0.3, speed);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        color,
        life: range(this.rng, 0.25, 0.6),
        maxLife: 0.6,
      });
    }
  }

  /** A floating score note ("+80", "GRAZE +25") that rises and fades. */
  addPopup(x, y, text, color) {
    this.popups.push({ x, y, text, color, life: 0.9 });
  }

  /**
   * Advances the world by dt seconds. controls: { moveX, moveY } in -1..1,
   * aimX/aimY a point to face, firing a boolean.
   */
  update(dt, controls) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 26);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.2);
    if (this.wavePhase === 'banner') {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.wavePhase = 'active';
    }
    this.updateSpawning(dt);
    if (this.player.alive) this.updatePlayer(dt, controls);
    this.updateGlooms(dt);
    this.updateBolts(dt);
    this.updateShards(dt);
    this.updateParticles(dt);
    this.updatePopups(dt);
    this.bloom = Math.min(1, this.score / BLOOM_SCORE_FULL);
    if (
      this.wavePhase === 'active' &&
      this.spawnQueue.length === 0 &&
      this.glooms.length === 0 &&
      !this.over
    ) {
      this.beginWave(this.wave + 1);
    }
  }

  updateSpawning(dt) {
    for (const queued of this.spawnQueue) queued.delay -= dt;
    while (this.spawnQueue.length > 0 && this.spawnQueue[0].delay <= 0) {
      const { kind } = this.spawnQueue.shift();
      const point = this.edgePoint();
      this.addGloom(kind, point.x, point.y);
    }
  }

  updatePlayer(dt, controls) {
    const p = this.player;
    p.invulnerable = Math.max(0, p.invulnerable - dt);
    p.fireCooldown -= dt;
    // Acceleration toward the held direction, damped: crisp but not twitchy.
    p.vx += controls.moveX * PLAYER_ACCEL * dt;
    p.vy += controls.moveY * PLAYER_ACCEL * dt;
    const damping = Math.pow(0.0001, dt);
    p.vx *= damping;
    p.vy *= damping;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > PLAYER_SPEED) {
      p.vx = (p.vx / speed) * PLAYER_SPEED;
      p.vy = (p.vy / speed) * PLAYER_SPEED;
    }
    p.x = clamp(p.x + p.vx * dt, PLAYER_RADIUS, ARENA_WIDTH - PLAYER_RADIUS);
    p.y = clamp(p.y + p.vy * dt, PLAYER_RADIUS, ARENA_HEIGHT - PLAYER_RADIUS);
    // Face the aim point; with no aim input, face the way we travel.
    const aimDx = controls.aimX - p.x;
    const aimDy = controls.aimY - p.y;
    if (aimDx * aimDx + aimDy * aimDy > 9) p.angle = Math.atan2(aimDy, aimDx);
    else if (speed > 24) p.angle = Math.atan2(p.vy, p.vx);
    if (controls.firing && p.fireCooldown <= 0) {
      p.fireCooldown = FIRE_INTERVAL;
      this.bolts.push({
        x: p.x + Math.cos(p.angle) * (PLAYER_RADIUS + 6),
        y: p.y + Math.sin(p.angle) * (PLAYER_RADIUS + 6),
        vx: Math.cos(p.angle) * BULLET_SPEED,
        vy: Math.sin(p.angle) * BULLET_SPEED,
        color: SPECTRUM[Math.floor(this.rng() * SPECTRUM.length)],
      });
      this.events.push('shoot');
    }
  }

  updateGlooms(dt) {
    const p = this.player;
    for (const gloom of this.glooms) {
      gloom.age += dt;
      const toPlayer = Math.atan2(p.y - gloom.y, p.x - gloom.x);
      if (gloom.kind === 'drifter' || gloom.kind === 'mini' || gloom.kind === 'splitter') {
        const wobble = Math.sin(this.time * 2.2 + gloom.wobbleSeed) * 0.35;
        const dir = toPlayer + wobble * 0.4;
        gloom.vx = Math.cos(dir) * gloom.speed;
        gloom.vy = Math.sin(dir) * gloom.speed;
        gloom.angle = toPlayer;
      } else if (gloom.kind === 'chaser') {
        gloom.angle = turnToward(gloom.angle, toPlayer, 2.6 * dt);
        gloom.vx = Math.cos(gloom.angle) * gloom.speed;
        gloom.vy = Math.sin(gloom.angle) * gloom.speed;
      } else if (gloom.kind === 'weaver') {
        const sway = Math.sin(this.time * 3.4 + gloom.wobbleSeed) * 0.9;
        const dir = toPlayer + sway;
        gloom.vx = Math.cos(dir) * gloom.speed;
        gloom.vy = Math.sin(dir) * gloom.speed;
        gloom.angle = toPlayer;
      } else if (gloom.kind === 'dasher') {
        this.updateDasher(gloom, dt, toPlayer);
      }
      gloom.x += gloom.vx * dt;
      gloom.y += gloom.vy * dt;
      gloom.x = clamp(gloom.x, gloom.radius, ARENA_WIDTH - gloom.radius);
      gloom.y = clamp(gloom.y, gloom.radius, ARENA_HEIGHT - gloom.radius);
      this.checkGraze(gloom);
    }
    this.checkPlayerHits();
  }

  /** Dasher behaviour: stalk slowly, flash a warning line, lunge, recover. */
  updateDasher(gloom, dt, toPlayer) {
    if (gloom.dashTime > 0) {
      gloom.dashTime -= dt;
      return; // velocity already set for the lunge
    }
    if (gloom.telegraph > 0) {
      gloom.telegraph += dt;
      gloom.vx *= 0.8;
      gloom.vy *= 0.8;
      if (gloom.telegraph >= 0.55) {
        gloom.telegraph = 0;
        gloom.dashTime = 0.42;
        gloom.vx = Math.cos(gloom.angle) * 560;
        gloom.vy = Math.sin(gloom.angle) * 560;
      }
      return;
    }
    gloom.angle = turnToward(gloom.angle, toPlayer, 3.4 * dt);
    gloom.vx = Math.cos(gloom.angle) * gloom.speed;
    gloom.vy = Math.sin(gloom.angle) * gloom.speed;
    const dist = Math.hypot(this.player.x - gloom.x, this.player.y - gloom.y);
    if (dist < 330 && this.player.alive) gloom.telegraph = 0.001;
  }

  /** A near miss pays: once per Gloom, passing close without touching. */
  checkGraze(gloom) {
    if (grazed_or_dead(this, gloom)) return;
    const p = this.player;
    const dist = Math.hypot(gloom.x - p.x, gloom.y - p.y);
    const touch = gloom.radius + PLAYER_RADIUS;
    if (dist < touch + GRAZE_DISTANCE && dist >= touch) {
      gloom.grazed = true;
      const gained = GRAZE_SCORE * this.multiplier;
      this.score += gained;
      this.addPopup(p.x, p.y - 30, `GRAZE +${gained}`, '#f9f871');
      this.events.push('graze');
    }
  }

  checkPlayerHits() {
    const p = this.player;
    if (!p.alive || p.invulnerable > 0) return;
    for (const gloom of this.glooms) {
      const dist = Math.hypot(gloom.x - p.x, gloom.y - p.y);
      if (dist < gloom.radius + PLAYER_RADIUS - 2) {
        this.killGloom(gloom, false);
        this.hurtPlayer(gloom);
        break;
      }
    }
  }

  /** Losing a shield: the Gloom that hit you bursts red, the multiplier resets. */
  hurtPlayer(cause) {
    const p = this.player;
    p.lives -= 1;
    this.multiplier = 1;
    this.shardChain = 0;
    this.shake = 14;
    this.hurtFlash = 1;
    this.addBurst(p.x, p.y, '#ff5470', 26, 320);
    this.addPopup(p.x, p.y - 36, 'HIT!', '#ff5470');
    this.events.push('hurt');
    if (p.lives <= 0) {
      p.alive = false;
      this.over = true;
      this.addBurst(p.x, p.y, '#ffffff', 40, 420);
      this.events.push('over');
    } else {
      p.invulnerable = INVULNERABLE_SECONDS;
      void cause;
    }
  }

  updateBolts(dt) {
    const kept = [];
    for (const bolt of this.bolts) {
      bolt.x += bolt.vx * dt;
      bolt.y += bolt.vy * dt;
      if (bolt.x < -20 || bolt.x > ARENA_WIDTH + 20 || bolt.y < -20 || bolt.y > ARENA_HEIGHT + 20) continue;
      let consumed = false;
      for (const gloom of this.glooms) {
        const dist = Math.hypot(gloom.x - bolt.x, gloom.y - bolt.y);
        if (dist < gloom.radius + BULLET_RADIUS) {
          consumed = true;
          gloom.hp -= 1;
          this.addBurst(bolt.x, bolt.y, gloom.color, 3, 160);
          if (gloom.hp <= 0) this.killGloom(gloom, true);
          break;
        }
      }
      if (!consumed) kept.push(bolt);
    }
    this.bolts = kept;
    this.glooms = this.glooms.filter((gloom) => !gloom.dead);
  }

  /** A Gloom breaks: score, shards, particles; splitters shed minis. */
  killGloom(gloom, byBolt) {
    if (gloom.dead) return;
    gloom.dead = true;
    gloom.hp = 0;
    const gained = gloom.score * this.multiplier;
    if (byBolt) {
      this.score += gained;
      this.addPopup(gloom.x, gloom.y, `+${gained}`, '#ffffff');
    }
    const drops = GLOOM_KINDS[gloom.kind].shards;
    for (let i = 0; i < drops; i++) this.addShard(gloom.x, gloom.y, gloom.color);
    this.addBurst(gloom.x, gloom.y, gloom.color, gloom.kind === 'splitter' ? 22 : 12, 260);
    if (gloom.kind === 'splitter') {
      for (let i = 0; i < 3; i++) {
        const mini = this.addGloom('mini', gloom.x + range(this.rng, -18, 18), gloom.y + range(this.rng, -18, 18));
        mini.hp = 1;
      }
    }
    this.events.push('burst');
  }

  updateShards(dt) {
    const p = this.player;
    const kept = [];
    for (const shard of this.shards) {
      shard.life -= dt;
      if (shard.life <= 0) continue;
      // Shards drift, then lean toward the player when close: collecting feels kind.
      const dx = p.x - shard.x;
      const dy = p.y - shard.y;
      const dist = Math.hypot(dx, dy);
      if (p.alive && dist < 130) {
        shard.vx += (dx / (dist + 1)) * 620 * dt;
        shard.vy += (dy / (dist + 1)) * 620 * dt;
      }
      shard.vx *= Math.pow(0.12, dt);
      shard.vy *= Math.pow(0.12, dt);
      shard.x += shard.vx * dt;
      shard.y += shard.vy * dt;
      if (p.alive && dist < PLAYER_RADIUS + 13) {
        this.shardChain += 1;
        this.multiplier = Math.min(MULTIPLIER_MAX, 1 + Math.floor(this.shardChain / SHARD_CHAIN_FOR_MULTIPLIER));
        const gained = 10 * this.multiplier;
        this.score += gained;
        this.events.push('shard');
        continue;
      }
      kept.push(shard);
    }
    this.shards = kept;
  }

  updateParticles(dt) {
    for (const particle of this.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= Math.pow(0.02, dt);
      particle.vy *= Math.pow(0.02, dt);
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
  }

  updatePopups(dt) {
    for (const popup of this.popups) {
      popup.life -= dt;
      popup.y -= 34 * dt;
    }
    this.popups = this.popups.filter((popup) => popup.life > 0);
  }
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/** Rotates `angle` toward `target` by at most `step` radians. */
function turnToward(angle, target, step) {
  let diff = target - angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) <= step) return target;
  return angle + Math.sign(diff) * step;
}

/** Graze only counts for a living player facing a Gloom that has not paid yet. */
function grazed_or_dead(world, gloom) {
  return gloom.grazed || !world.player.alive || world.player.invulnerable > 0;
}
