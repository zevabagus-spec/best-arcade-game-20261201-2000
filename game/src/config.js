// Prism Panic — tuning constants: arena, player, weapons, enemies, scoring.
// Every number the game balances on lives here so world.js and render.js agree.

export const ARENA_WIDTH = 1280;
export const ARENA_HEIGHT = 800;

export const PLAYER_RADIUS = 14;
export const PLAYER_SPEED = 340; // px per second, reached with a snappy ramp
export const PLAYER_ACCEL = 2600;
export const PLAYER_START_LIVES = 3;
export const INVULNERABLE_SECONDS = 2;

export const BULLET_SPEED = 780;
export const BULLET_RADIUS = 4;
export const FIRE_INTERVAL = 0.115; // seconds between bolts while firing

export const SHARD_LIFETIME = 4.5; // seconds before an uncollected shard fades
export const SHARD_CHAIN_FOR_MULTIPLIER = 8; // shards per multiplier step
export const MULTIPLIER_MAX = 8;
export const GRAZE_DISTANCE = 30; // an enemy this close (but not touching) pays
export const GRAZE_SCORE = 25;

export const BLOOM_SCORE_FULL = 15000; // score at which the arena is fully coloured

// One entry per Gloom kind: radius, speed, hit points, score, shard drops.
// Kinds are drawn by sprites.js and behaved by world.js under these names.
export const GLOOM_KINDS = {
  drifter: { radius: 20, speed: 62, hp: 1, score: 50, shards: 3 },
  chaser: { radius: 16, speed: 104, hp: 1, score: 80, shards: 3 },
  splitter: { radius: 34, speed: 44, hp: 4, score: 120, shards: 5 },
  mini: { radius: 11, speed: 128, hp: 1, score: 40, shards: 2 },
  dasher: { radius: 15, speed: 74, hp: 2, score: 150, shards: 4 },
  weaver: { radius: 18, speed: 88, hp: 2, score: 100, shards: 4 },
};

// The bright palette the Glooms have drained from the arena; shards return it.
export const SPECTRUM = ['#ff5470', '#ffb84d', '#f9f871', '#6bf178', '#35a7ff', '#c77dff'];
export const GLOOM_GREY = '#8d99ae';
export const GLOOM_DARK = '#4a5568';
