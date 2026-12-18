import { type ExistingProvider, inject, InjectionToken, type Provider, type Type } from '@angular/core';
import { brnConfig, brnMs, type BrnOrientation, type BrnProgramOutcome, brnPx } from '@spartan-ng/brain/core';
import type { BrnScrollArea } from './brn-scroll-area';
import type { BrnScrollAreaScrollbar } from './brn-scroll-area-scrollbar';
import type { BrnScrollAreaViewport } from './brn-scroll-area-viewport';
import type {
	BrnScrollAreaCommand,
	BrnScrollAreaEvent,
	BrnScrollAreaState,
	BrnScrollAreaThreshold,
} from './model/brn-scroll-area-model';

export type BrnScrollAreaMachine = BrnScrollAreaState<HTMLElement>;
export type BrnScrollAreaMessage = BrnScrollAreaEvent<HTMLElement, Event>;
export type BrnScrollAreaEffect = BrnScrollAreaCommand<HTMLElement, Event>;
export type BrnScrollAreaOutcome = BrnProgramOutcome<null>;

export const BRN_SCROLL_AREA_SCROLL_TIMEOUT = brnMs(500);
export const BRN_SCROLL_AREA_SCROLL_END_DELAY = brnMs(100);
export const BRN_SCROLL_AREA_ANIMATIONS_DELAY = brnMs(0);
export const BRN_SCROLL_AREA_MIN_THUMB_SIZE = brnPx(16);

export interface BrnScrollAreaEdgeThreshold {
	readonly xStart?: number | undefined;
	readonly xEnd?: number | undefined;
	readonly yStart?: number | undefined;
	readonly yEnd?: number | undefined;
}

export type BrnScrollAreaOverflowEdgeThreshold = number | BrnScrollAreaEdgeThreshold;

export interface BrnScrollAreaConfig {
	readonly overflowEdgeThreshold: BrnScrollAreaOverflowEdgeThreshold;
	readonly keepMounted: boolean;
	readonly orientation: BrnOrientation;
}

export const BRN_SCROLL_AREA_DEFAULTS: BrnScrollAreaConfig = {
	overflowEdgeThreshold: 0,
	keepMounted: false,
	orientation: 'vertical',
};

const scrollAreaConfig = brnConfig<BrnScrollAreaConfig>('BrnScrollAreaConfig', BRN_SCROLL_AREA_DEFAULTS);

export function provideBrnScrollAreaConfig(config: Partial<BrnScrollAreaConfig>): Provider {
	return scrollAreaConfig.provide(config);
}

export function injectBrnScrollAreaConfig(): BrnScrollAreaConfig {
	return scrollAreaConfig.inject();
}

function edge(value: number | undefined, name: string): number {
	if (value === undefined) return 0;
	if (!Number.isFinite(value)) {
		throw new RangeError(
			`BrnScrollArea: overflowEdgeThreshold.${name} must be a finite number of pixels, got ${String(value)}. ` +
				'The overflow edge attributes compare the scroll distance with it. ' +
				'Fix: pass a finite number such as `20`, or leave the edge out for 0.',
		);
	}
	return Math.max(0, value);
}

export function brnScrollAreaThreshold(threshold: BrnScrollAreaOverflowEdgeThreshold): BrnScrollAreaThreshold {
	const edges =
		typeof threshold === 'number'
			? { xStart: threshold, xEnd: threshold, yStart: threshold, yEnd: threshold }
			: threshold;
	return {
		xStart: brnPx(edge(edges.xStart, 'xStart')),
		xEnd: brnPx(edge(edges.xEnd, 'xEnd')),
		yStart: brnPx(edge(edges.yStart, 'yStart')),
		yEnd: brnPx(edge(edges.yEnd, 'yEnd')),
	};
}

function edgeOf(value: object, name: keyof BrnScrollAreaEdgeThreshold): number | undefined {
	const raw: unknown = Reflect.get(value, name);
	if (raw === undefined || raw === null) return undefined;
	if (typeof raw === 'number') return raw;
	throw new TypeError(
		`BrnScrollArea: overflowEdgeThreshold.${name} must be a number of pixels, got "${String(raw)}". ` +
			'The overflow edge attributes compare the scroll distance with it. ' +
			'Fix: pass a number such as `20`, or leave the edge out for 0.',
	);
}

function validated(threshold: BrnScrollAreaOverflowEdgeThreshold): BrnScrollAreaOverflowEdgeThreshold {
	brnScrollAreaThreshold(threshold);
	return threshold;
}

export function brnScrollAreaOverflowEdgeThreshold(value: unknown): BrnScrollAreaOverflowEdgeThreshold | undefined {
	if (value === undefined || value === null) return undefined;
	if (typeof value === 'number') return validated(value);
	if (typeof value === 'string' && value.trim() !== '') return validated(Number(value));
	if (typeof value === 'object') {
		return validated({
			xStart: edgeOf(value, 'xStart'),
			xEnd: edgeOf(value, 'xEnd'),
			yStart: edgeOf(value, 'yStart'),
			yEnd: edgeOf(value, 'yEnd'),
		});
	}
	throw new TypeError(
		`BrnScrollArea: overflowEdgeThreshold must be a number or an object with xStart, xEnd, yStart and yEnd, got "${String(value)}". ` +
			'It sets how far the viewport must scroll before an overflow edge attribute appears. ' +
			'Fix: pass a number such as `20`, or an object such as `{ yStart: 20 }`.',
	);
}

export function brnScrollAreaOrientation(value: unknown): BrnOrientation | undefined {
	if (value === undefined || value === null) return undefined;
	if (value === 'vertical' || value === 'horizontal') return value;
	throw new Error(
		`BrnScrollAreaScrollbar: orientation must be vertical or horizontal, got "${String(value)}". ` +
			'A scrollbar controls one scroll axis. ' +
			'Fix: set `orientation` to `vertical` or `horizontal`.',
	);
}

export const BRN_SCROLL_AREA = new InjectionToken<BrnScrollArea>('BRN_SCROLL_AREA');
export const BRN_SCROLL_AREA_VIEWPORT = new InjectionToken<BrnScrollAreaViewport>('BRN_SCROLL_AREA_VIEWPORT');
export const BRN_SCROLL_AREA_SCROLLBAR = new InjectionToken<BrnScrollAreaScrollbar>('BRN_SCROLL_AREA_SCROLLBAR');

export function provideBrnScrollArea(root: Type<BrnScrollArea>): ExistingProvider {
	return { provide: BRN_SCROLL_AREA, useExisting: root };
}

export function provideBrnScrollAreaViewport(viewport: Type<BrnScrollAreaViewport>): ExistingProvider {
	return { provide: BRN_SCROLL_AREA_VIEWPORT, useExisting: viewport };
}

export function provideBrnScrollAreaScrollbar(scrollbar: Type<BrnScrollAreaScrollbar>): ExistingProvider {
	return { provide: BRN_SCROLL_AREA_SCROLLBAR, useExisting: scrollbar };
}

export function injectBrnScrollArea(part: string): BrnScrollArea {
	const root = inject(BRN_SCROLL_AREA, { optional: true });
	if (root === null) {
		throw new Error(
			`BrnScrollArea${part} must be placed inside a brn-scroll-area element. ` +
				'It reads the scroll state and the measured layout from that element. ' +
				'Fix: wrap it in `<brn-scroll-area>` or an element with `brnScrollArea`.',
		);
	}
	return root;
}

export function injectBrnScrollAreaViewport(): BrnScrollAreaViewport {
	const viewport = inject(BRN_SCROLL_AREA_VIEWPORT, { optional: true });
	if (viewport === null) {
		throw new Error(
			'BrnScrollAreaContent must be placed inside a brn-scroll-area-viewport element. ' +
				'It tells the viewport to measure again when the content changes size. ' +
				'Fix: wrap it in `<brn-scroll-area-viewport>` or an element with `brnScrollAreaViewport`.',
		);
	}
	return viewport;
}

export function injectBrnScrollAreaScrollbar(): BrnScrollAreaScrollbar {
	const scrollbar = inject(BRN_SCROLL_AREA_SCROLLBAR, { optional: true });
	if (scrollbar === null) {
		throw new Error(
			'BrnScrollAreaThumb must be placed inside a brn-scroll-area-scrollbar element. ' +
				'It takes its orientation from that scrollbar and moves along its track. ' +
				'Fix: wrap it in `<brn-scroll-area-scrollbar>` or an element with `brnScrollAreaScrollbar`.',
		);
	}
	return scrollbar;
}
