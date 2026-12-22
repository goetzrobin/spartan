import type { BrnPx } from './brn-units';

export interface BrnPoint {
	readonly x: number;
	readonly y: number;
}

export interface BrnPxPoint {
	readonly x: BrnPx;
	readonly y: BrnPx;
}
