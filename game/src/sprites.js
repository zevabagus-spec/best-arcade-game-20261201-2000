// Prism Panic — every sprite is drawn here as bold vector shapes on the
// canvas: the prism ship, the six Gloom kinds, shards, bolts and particles.
// No image files: the look is code, so it is the game's own.

import { GLOOM_DARK, GLOOM_GREY, SPECTRUM } from './config.js';

/** Rotates and translates the context to a body's pose for the draw calls. */
function pose(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
}

/** A regular polygon path centred on the origin. */
function polygon(ctx, radius, sides, squash = 1) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius * squash;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** The player's prism: a bright triangle with a spectrum edge and a hot core. */
export function drawPrismShip(ctx, player, time) {
  pose(ctx, player.x, player.y, player.angle);
  const flicker = player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.globalAlpha = flicker ? 0.35 : 1;
  // Engine glow behind the hull.
  const glow = ctx.createRadialGradient(0, 6, 2, 0, 6, 30);
  glow.addColorStop(0, 'rgba(53,167,255,0.55)');
  glow.addColorStop(1, 'rgba(53,167,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-32, -26, 64, 64);
  // Hull.
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-13, -13);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-13, 13);
  ctx.closePath();
  const hull = ctx.createLinearGradient(-13, 0, 20, 0);
  hull.addColorStop(0, '#35a7ff');
  hull.addColorStop(0.55, '#c77dff');
  hull.addColorStop(1, '#f9f871');
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  // Cockpit core.
  ctx.beginPath();
  ctx.arc(3, 0, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** A colour shard: a spinning diamond in one spectrum colour. */
export function drawShard(ctx, shard, time) {
  pose(ctx, shard.x, shard.y, shard.spin + time * 3);
  const fade = Math.min(1, shard.life / 0.8);
  ctx.globalAlpha = fade;
  polygon(ctx, 7, 4);
  ctx.fillStyle = shard.color;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** A player bolt: a short bright capsule along its travel direction. */
export function drawBolt(ctx, bolt) {
  pose(ctx, bolt.x, bolt.y, Math.atan2(bolt.vy, bolt.vx));
  ctx.beginPath();
  ctx.roundRect(-9, -3, 18, 6, 3);
  ctx.fillStyle = '#fdfdff';
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-9, -3, 18, 6, 3);
  ctx.strokeStyle = bolt.color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/**
 * One Gloom, by kind. All Glooms share the drained grey shell; the spectrum
 * core inside is the colour they stole — and the part that aims at you.
 * `telegraph` (0..1) is a dasher winding up: it flashes a warning line.
 */
export function drawGloom(ctx, gloom, time) {
  const wobble = Math.sin(time * 3 + gloom.wobbleSeed) * 0.08;
  pose(ctx, gloom.x, gloom.y, gloom.angle + wobble);
  const r = gloom.radius;
  ctx.lineWidth = 3;
  ctx.strokeStyle = GLOOM_DARK;
  ctx.fillStyle = GLOOM_GREY;
  if (gloom.kind === 'drifter' || gloom.kind === 'mini') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawGloomEye(ctx, gloom, r * 0.42);
  } else if (gloom.kind === 'chaser') {
    polygon(ctx, r, 4);
    ctx.fill();
    ctx.stroke();
    drawGloomEye(ctx, gloom, r * 0.4);
  } else if (gloom.kind === 'splitter') {
    polygon(ctx, r, 6);
    ctx.fill();
    ctx.stroke();
    // Crack lines show its hit points going.
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      ctx.moveTo(Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35);
      ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
    }
    ctx.strokeStyle = 'rgba(30,34,44,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawGloomEye(ctx, gloom, r * 0.34);
  } else if (gloom.kind === 'dasher') {
    ctx.beginPath();
    ctx.moveTo(r * 1.25, 0);
    ctx.lineTo(-r * 0.8, -r * 0.72);
    ctx.lineTo(-r * 0.35, 0);
    ctx.lineTo(-r * 0.8, r * 0.72);
    ctx.closePath();
    ctx.fillStyle = gloom.telegraph > 0 ? '#c3cad6' : GLOOM_GREY;
    ctx.fill();
    ctx.stroke();
    drawGloomEye(ctx, gloom, r * 0.36);
  } else if (gloom.kind === 'weaver') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = GLOOM_GREY;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, time * 2.4, time * 2.4 + Math.PI * 1.3);
    ctx.strokeStyle = gloom.color;
    ctx.lineWidth = 4;
    ctx.stroke();
    drawGloomEye(ctx, gloom, r * 0.3);
  }
  ctx.restore();

  // A dasher about to lunge paints its line first: deaths here are never a surprise.
  if (gloom.kind === 'dasher' && gloom.telegraph > 0) {
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(time * 18));
    ctx.strokeStyle = '#ff5470';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo(gloom.x, gloom.y);
    ctx.lineTo(gloom.x + Math.cos(gloom.angle) * 340, gloom.y + Math.sin(gloom.angle) * 340);
    ctx.stroke();
    ctx.restore();
  }
}

/** The stolen-colour core every Gloom carries, pulsing as it hunts. */
function drawGloomEye(ctx, gloom, radius) {
  const pulse = 0.82 + 0.18 * Math.sin(gloom.wobbleSeed * 7);
  ctx.beginPath();
  ctx.arc(0, 0, radius * pulse, 0, Math.PI * 2);
  ctx.fillStyle = gloom.color;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.45 * pulse, 0, Math.PI * 2);
  ctx.fillStyle = '#14161c';
  ctx.fill();
}

/** A burst particle: one fading streak of colour. */
export function drawParticle(ctx, particle) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
  ctx.strokeStyle = particle.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(particle.x, particle.y);
  ctx.lineTo(particle.x - particle.vx * 0.03, particle.y - particle.vy * 0.03);
  ctx.stroke();
  ctx.restore();
}

/** The spectrum colour a new Gloom or shard carries, by index. */
export function spectrumColor(index) {
  return SPECTRUM[index % SPECTRUM.length];
}
