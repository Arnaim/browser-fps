// Pure data and deterministic movement; no DOM or renderer dependencies.
export const ARENA_HALF = 20;
export const PLAYER_RADIUS = 0.38;
export const EYE_HEIGHT = 1.65;
export const WALK_SPEED = 6;
export const PROTOCOL_VERSION = 1;
export type Point = { x: number; z: number };
// Height is a vertical extent. Grounded boxes keep the original baseY=0;
// elevated boxes leave real clearance below them, and ramps are solid wedges.
export type Obstacle = Point & {
  width: number; depth: number; height: number; baseY?: number;
  ramp?: { axis: 'x' | 'z'; direction: 1 | -1 };
};
export const SPAWN: Readonly<Point> = { x: 0, z: 12 };
export const OBSTACLES: readonly Obstacle[] = [
  { x: -8, z: -6, width: 4, depth: 5, height: 3.2 },
  { x: 8, z: -6, width: 4, depth: 5, height: 3.2 },
  { x: -8, z: 7, width: 3, depth: 4, height: 2.5 },
  { x: 8, z: 7, width: 3, depth: 4, height: 2.5 },
  { x: 0, z: -1, width: 5, depth: 2.5, height: 1.7 },
  { x: 0, z: -13, width: 7, depth: 2, height: 2.5 }
];
export function canOccupy(x: number, z: number): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (Math.abs(x) > ARENA_HALF - PLAYER_RADIUS || Math.abs(z) > ARENA_HALF - PLAYER_RADIUS) return false;
  return !OBSTACLES.some(o =>
    Math.abs(x - o.x) < o.width / 2 + PLAYER_RADIUS &&
    Math.abs(z - o.z) < o.depth / 2 + PLAYER_RADIUS);
}
export function stepPlayer(pos: Point, forward: number, strafe: number, yaw: number, dt: number): Point {
  if (![pos.x,pos.z,forward,strafe,yaw,dt].every(Number.isFinite)) return { ...pos };
  const magnitude = Math.max(1, Math.hypot(forward, strafe));
  const distance = WALK_SPEED * Math.min(0.05, Math.max(0, dt)) / magnitude;
  const dx = (strafe * Math.cos(yaw) - forward * Math.sin(yaw)) * distance;
  const dz = (-strafe * Math.sin(yaw) - forward * Math.cos(yaw)) * distance;
  const x = canOccupy(pos.x + dx, pos.z) ? pos.x + dx : pos.x;
  const z = canOccupy(x, pos.z + dz) ? pos.z + dz : pos.z;
  return { x, z };
}
