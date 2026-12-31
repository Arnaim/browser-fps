import type {Controller,MoveInput} from './controller.ts';
import {stepController} from './controller.ts';
import type {ArenaMap} from './maps.ts';
export type PendingMove={sequence:number;input:MoveInput};
export const MAX_PENDING=12;
// Client-only visual replay from server state; never used to resolve hits or scores.
export function reconcile(authoritative:Controller,pending:readonly PendingMove[],ack:number,map:ArenaMap,operator:unknown='vanguard'){
 const remaining=pending.filter(p=>p.sequence>ack).slice(-MAX_PENDING);let position={...authoritative};
 for(const p of remaining)position=stepController(position,p.input,1/30,map,operator);
 return {position,remaining};
}
