import type { BrnPx, BrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnScrollAreaPair } from './brn-scroll-area-model';

export interface BrnScrollAreaTrackProbe {
	readonly size: BrnPx;
	readonly thickness: BrnPx;
	readonly padding: BrnPx;
	readonly start: BrnPx;
}

export interface BrnScrollAreaThumbProbe {
	readonly size: BrnPx;
	readonly margin: BrnPx;
}

export interface BrnScrollAreaAxisProbe {
	readonly track: BrnScrollAreaTrackProbe;
	readonly thumb: BrnScrollAreaThumbProbe | null;
}

export interface BrnScrollAreaViewportProbe {
	readonly clientHeight: BrnPx;
	readonly scrollHeight: BrnPx;
	readonly clientWidth: BrnPx;
	readonly scrollWidth: BrnPx;
	readonly scrollTop: BrnPx;
	readonly scrollLeft: BrnPx;
	readonly snapType: string;
}

export interface BrnScrollAreaMeasurement {
	readonly viewport: BrnScrollAreaViewportProbe | null;
	readonly direction: BrnTextDirection;
	readonly axes: BrnScrollAreaPair<BrnScrollAreaAxisProbe | null>;
}

export type BrnScrollAreaReading =
	{ readonly kind: 'unrendered' } | ({ readonly kind: 'rendered' } & BrnScrollAreaMeasurement);

export interface BrnScrollAreaPointer {
	readonly pointerId: number;
	readonly button: number;
	readonly buttons: number;
	readonly clientX: BrnPx;
	readonly clientY: BrnPx;
}
