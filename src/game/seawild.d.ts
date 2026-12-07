import type { Group } from 'three';
export interface Wild { n: string; en: string; w: number; day: boolean; size: string; where: string; desc: string; build: () => Group }
export const WILD: Wild[];
export const WILD_BY: Record<string, Wild>;
export const WILD_EN: Record<string, string>;
export function pickWild(rng?: () => number): Wild;
