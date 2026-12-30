import {operatorId} from './operators.ts';
import type {OperatorId} from './operators.ts';
import {primaryWeaponId,secondaryWeaponId} from './weapons.ts';
import type {PrimaryId,SecondaryId} from './weapons.ts';
// A client sends only stable catalog IDs, never a combat-stat or model payload.
export type Loadout=Readonly<{operator:OperatorId;primary:PrimaryId;secondary:SecondaryId}>;
export function resolveLoadout(value:unknown,legacyWeapon?:unknown):Loadout{
 const v=value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
 return Object.freeze({operator:operatorId(v.operator),primary:primaryWeaponId(v.primary??legacyWeapon),secondary:secondaryWeaponId(v.secondary)});
}
export const DEFAULT_LOADOUT=resolveLoadout(null);
