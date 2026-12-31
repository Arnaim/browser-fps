import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { Client } from 'colyseus.js';
import type { Room } from 'colyseus.js';
import { MAPS } from '../shared/maps.ts';
import { navigationFor } from '../shared/navigation.ts';
import { NET_PROTOCOL, idleInput } from '../shared/net.ts';
import type { Input, PlayerSnapshot, Snapshot } from '../shared/net.ts';

const sleep = (ms:number) => new Promise<void>(resolve => setTimeout(resolve, ms));
type Sample = Pick<PlayerSnapshot, 'x'|'y'|'z'|'vy'|'grounded'|'ack'> & {tick:number};
const sample = (state:Snapshot, id:string):Sample|undefined => {
 const p = state.players.find(player => player.id === id);
 return p && {tick:state.tick, x:p.x, y:p.y, z:p.z, vy:p.vy, grounded:p.grounded, ack:p.ack};
};

test('independent clients observe authoritative Relay ascent, platform support and falling', {timeout:80000}, async () => {
 const probe = createServer();
 probe.listen(0, '127.0.0.1');
 await once(probe, 'listening');
 const address = probe.address();
 assert.ok(address && typeof address === 'object');
 const port = address.port;
 await new Promise<void>(resolve => probe.close(() => resolve()));

 const child = spawn(process.execPath, ['--experimental-strip-types', 'server/index.ts'], {
  env:{...process.env, PORT:String(port)}, stdio:['ignore', 'pipe', 'pipe']
 });
 let logs = '';
 const log = (data:unknown) => { logs = (logs + String(data)).slice(-16000); };
 child.stdout.on('data', log);
 child.stderr.on('data', log);
 child.on('error', log);
 const url = 'http://127.0.0.1:' + port;
 let host:Room|undefined, observer:Room|undefined;
 let hostState:Snapshot|undefined, observerState:Snapshot|undefined;
 const hostTrace:Sample[] = [], observerTrace:Sample[] = [];
 let sequence = 0, waypoint = -1;
 let route:ReturnType<ReturnType<typeof navigationFor>['route']> = [];
 const hostPlayer = () => hostState?.players.find(p => p.id === host?.sessionId);
 const observedPlayer = () => observerState?.players.find(p => p.id === host?.sessionId);
 const details = () => JSON.stringify({
  waypoint, route, host:hostPlayer(), observer:observedPlayer(),
  hostTail:hostTrace.slice(-10), observerTail:observerTrace.slice(-10)
 });
 const until = async (condition:()=>boolean, label:string, timeout=7000) => {
  const deadline = Date.now() + timeout;
  while (!condition()) {
   if (child.exitCode !== null) throw new Error('Server exited while ' + label);
   if (Date.now() > deadline) throw new Error('Timed out ' + label + '\n' + details());
   await sleep(25);
  }
 };
 const send = (input:Partial<Input> = {}, extra:Record<string, unknown> = {}) => {
  const next = ++sequence;
  host!.send('input', {...idleInput(), ...input, ...extra, sequence:next});
  return next;
 };
 const acknowledged = (ack:number) =>
  (hostPlayer()?.ack ?? -1) >= ack && (observedPlayer()?.ack ?? -1) >= ack;
 const capture = (state:Snapshot, trace:Sample[]) => {
  const p = host && sample(state, host.sessionId);
  if (p) { trace.push(p); if (trace.length > 900) trace.shift(); }
 };

 try {
  let ready = false;
  for (let attempt=0; attempt<80; attempt++) {
   try {
    const response = await fetch(url + '/health', {signal:AbortSignal.timeout(500)});
    if (response.ok) {
     const health = await response.json();
     if (health.multiplayer && health.protocol === NET_PROTOCOL) { ready = true; break; }
    }
   } catch { /* The isolated child may still be starting. */ }
   if (child.exitCode !== null) break;
   await sleep(100);
  }
  assert.ok(ready, 'Isolated multiplayer server did not become ready');

  host = await new Client(url).create('invite', {
   name:'VerticalHost', protocol:NET_PROTOCOL, map:'relay', bots:0, rotate:false
  });
  host.onMessage('snapshot', (state:Snapshot) => { hostState = state; capture(state, hostTrace); });
  host.onMessage('hit', () => {});
  observer = await new Client(url).joinById(host.roomId, {
   name:'VerticalObserver', protocol:NET_PROTOCOL
  });
  observer.onMessage('snapshot', (state:Snapshot) => { observerState = state; capture(state, observerTrace); });
  observer.onMessage('hit', () => {});
  assert.notEqual(host.sessionId, observer.sessionId);
  assert.equal(host.roomId, observer.roomId);
  await until(() => hostState?.players.length === 2 && observerState?.players.length === 2,
   'waiting for both independent clients');
  host.send('ready', true);
  observer.send('ready', true);
  await until(() => hostState?.round.phase === 'playing' && observerState?.round.phase === 'playing',
   'waiting for the private round', 12000);
  assert.equal(hostState!.map, 'relay');
  assert.ok(hostState!.players.every(p => !p.bot), 'This traversal must not depend on CPU participants');
  assert.equal(hostPlayer()!.y, 0);

  // Extra input fields must not teleport a client to the new upper level.
  const start = {...hostPlayer()!};
  const rejectedTeleport = send({}, {x:0, y:80, z:26.5, vy:999, grounded:false});
  await until(() => acknowledged(rejectedTeleport), 'acknowledging forged ground coordinates');
  for (const p of [hostPlayer()!, observedPlayer()!]) {
   assert.ok(Math.abs(p.x-start.x) < .02 && Math.abs(p.z-start.z) < .02,
    'Client-supplied coordinates changed the authoritative ground position');
   assert.equal(p.y, 0);
   assert.equal(p.vy, 0);
   assert.equal(p.grounded, true);
  }

  const deck = {x:0, z:26.5, y:2.4};
  route = navigationFor(MAPS.relay).route(hostPlayer()!, deck);
  assert.ok(route.length > 0 && route.length <= 128, 'No bounded route to the elevated deck');
  const endpoint = route.at(-1)!;
  assert.ok(Math.hypot(endpoint.x-deck.x, endpoint.z-deck.z) < .2 && Math.abs(endpoint.y-deck.y) < .05,
   'Navigation did not finish on the requested elevated surface');
  const ascentDeadline = Date.now() + 30000;
  for (waypoint=0; waypoint<route.length; waypoint++) {
   const target = route[waypoint];
   for (;;) {
    const p = hostPlayer()!;
    const dx = target.x-p.x, dz = target.z-p.z, distance = Math.hypot(dx,dz);
    if (distance < .22 && Math.abs(p.y-target.y) < .16) break;
    if (Date.now() > ascentDeadline) throw new Error('Timed out walking the elevated navigation route\n' + details());
    // Use only normal controls, with gentle approaches to avoid skipping a stair transition.
    send({forward:Math.min(1, Math.max(.12, distance/1.2)), yaw:Math.atan2(-dx,-dz)});
    await sleep(50);
   }
  }
  const stoppedOnDeck = send();
  await until(() => acknowledged(stoppedOnDeck) && [hostPlayer(), observedPlayer()].every(p =>
   !!p && p.grounded && Math.abs(p.y-deck.y) < .015 && Math.hypot(p.x-deck.x,p.z-deck.z) < .4),
  'observing grounded platform support on both clients');
  for (const [name, trace] of [['host',hostTrace], ['observer',observerTrace]] as const) {
   assert.ok(trace.some(p => p.grounded && p.y > .15 && p.y < 2.25),
    name + ' did not observe intermediate supported ascent');
  }
  assert.deepEqual(
   [observedPlayer()!.x, observedPlayer()!.y, observedPlayer()!.z, observedPlayer()!.grounded],
   [hostPlayer()!.x, hostPlayer()!.y, hostPlayer()!.z, hostPlayer()!.grounded],
   'Independent snapshots disagree on the stopped elevated player'
  );

  // A supported player also cannot inject a fall, launch or relocation through the input packet.
  const supported = {...hostPlayer()!};
  const forgedDeck = send({}, {x:-20, y:-50, z:-20, vy:100, grounded:false});
  await until(() => acknowledged(forgedDeck), 'acknowledging forged elevated coordinates');
  for (const p of [hostPlayer()!, observedPlayer()!]) {
   assert.ok(Math.hypot(p.x-supported.x,p.z-supported.z) < .02);
   assert.ok(Math.abs(p.y-deck.y) < .015);
   assert.equal(p.vy, 0);
   assert.equal(p.grounded, true);
  }

  const fallStartTick = hostState!.tick;
  const fallDeadline = Date.now() + 8000;
  // The centre opening on the south deck's front edge is intentionally unguarded.
  while (hostPlayer()!.z > 22) {
   if (Date.now() > fallDeadline) throw new Error('Timed out walking through the deck opening\n' + details());
   send({forward:1, yaw:0});
   await sleep(50);
  }
  const stoppedOnFloor = send();
  await until(() => acknowledged(stoppedOnFloor) && [hostPlayer(),observedPlayer()].every(p =>
   !!p && p.grounded && Math.abs(p.y) < .015 && p.z < 24),
  'observing the authoritative ground landing');
  for (const [name, trace] of [['host',hostTrace], ['observer',observerTrace]] as const) {
   assert.ok(trace.some(p => p.tick > fallStartTick && !p.grounded && p.vy < 0 && p.y > .05 && p.y < 2.35),
    name + ' did not receive the falling transition');
  }
  assert.equal(hostPlayer()!.health, start.health);
  assert.equal(observedPlayer()!.health, start.health);
 } catch (error) {
  throw new Error(String(error) + '\nTraversal state: ' + details() + '\nServer log: ' + logs);
 } finally {
  await Promise.allSettled([host,observer].filter((room):room is Room => !!room)
   .map(room => Promise.race([room.leave(), sleep(1000)])));
  if (child.exitCode === null) {
   const exited = once(child, 'exit');
   child.kill();
   await Promise.race([exited, sleep(1500)]);
   if (child.exitCode === null) child.kill('SIGKILL');
  }
 }
});
