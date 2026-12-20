import { type BrnPx, brnPx } from '@spartan-ng/brain/core/pure';

export const BRN_DRAWER_KEYBOARD_VISIBILITY_MARGIN = 16;
export const BRN_DRAWER_KEYBOARD_SETTLE_FRAME_LIMIT = 60;
export const BRN_DRAWER_KEYBOARD_SCROLL_STALL_FRAMES = 3;
export const BRN_DRAWER_KEYBOARD_SCROLL_MAX_REISSUES = 3;

export type BrnDrawerKeyboardAlign<N> =
	| { readonly kind: 'none' }
	| { readonly kind: 'settling'; readonly scroller: N; readonly destination: number; readonly checks: number }
	| {
			readonly kind: 'issued';
			readonly scroller: N;
			readonly destination: number;
			readonly observed: number;
			readonly stalledFrames: number;
			readonly reissues: number;
	  };

export interface BrnDrawerKeyboardBand {
	readonly top: BrnPx;
	readonly bottom: BrnPx;
	readonly resizing: boolean;
}

export interface BrnDrawerKeyboardScrollReading {
	readonly scrollTop: BrnPx;
	readonly scrollHeight: BrnPx;
	readonly clientHeight: BrnPx;
	readonly fieldTop: BrnPx;
	readonly fieldBottom: BrnPx;
}

export type BrnDrawerKeyboardAlignStep<N> =
	| { readonly kind: 'hold'; readonly align: BrnDrawerKeyboardAlign<N> }
	| { readonly kind: 'recheck'; readonly align: BrnDrawerKeyboardAlign<N> }
	| {
			readonly kind: 'scroll';
			readonly align: BrnDrawerKeyboardAlign<N>;
			readonly top: BrnPx;
			readonly watch: boolean;
	  };

function clamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), max);
}

function brnDrawerKeyboardOffset(
	band: BrnDrawerKeyboardBand,
	reading: BrnDrawerKeyboardScrollReading,
	android: boolean,
) {
	const visibleTop = band.top + BRN_DRAWER_KEYBOARD_VISIBILITY_MARGIN;
	const visibleBottom = band.bottom - BRN_DRAWER_KEYBOARD_VISIBILITY_MARGIN;
	if (!android) return (reading.fieldTop + reading.fieldBottom - visibleTop - visibleBottom) / 2;
	const height = reading.fieldBottom - reading.fieldTop;
	const margin = clamp((band.bottom - band.top - height) / 2, 0, BRN_DRAWER_KEYBOARD_VISIBILITY_MARGIN);
	if (reading.fieldTop < band.top) return reading.fieldTop - band.top - margin;
	if (reading.fieldBottom > band.bottom) {
		return Math.min(reading.fieldBottom - band.bottom + margin, reading.fieldTop - band.top - margin);
	}
	return 0;
}

export function brnDrawerKeyboardHasBand(band: BrnDrawerKeyboardBand): boolean {
	return band.bottom - BRN_DRAWER_KEYBOARD_VISIBILITY_MARGIN > band.top + BRN_DRAWER_KEYBOARD_VISIBILITY_MARGIN;
}

export function brnDrawerKeyboardMaxScroll(reading: BrnDrawerKeyboardScrollReading): number {
	return Math.max(0, reading.scrollHeight - reading.clientHeight);
}

function brnDrawerKeyboardIssued<N>(
	align: Extract<BrnDrawerKeyboardAlign<N>, { kind: 'issued' }>,
	reading: BrnDrawerKeyboardScrollReading,
	android: boolean,
): BrnDrawerKeyboardAlignStep<N> | number {
	const current = reading.scrollTop;
	if (!android) {
		if (Math.abs(current - align.destination) <= 1) return { kind: 'hold', align };
		if (current !== align.observed) return { kind: 'hold', align: { ...align, observed: current } };
		return align.reissues;
	}
	if (current !== align.observed) {
		return { kind: 'recheck', align: { ...align, observed: current, stalledFrames: 0 } };
	}
	const stalledFrames = align.stalledFrames + 1;
	if (stalledFrames < BRN_DRAWER_KEYBOARD_SCROLL_STALL_FRAMES)
		return { kind: 'recheck', align: { ...align, stalledFrames } };
	if (align.reissues >= BRN_DRAWER_KEYBOARD_SCROLL_MAX_REISSUES)
		return { kind: 'hold', align: { ...align, stalledFrames } };
	return align.reissues + 1;
}

export function brnDrawerKeyboardAlignStep<N>(
	align: BrnDrawerKeyboardAlign<N>,
	scroller: N,
	band: BrnDrawerKeyboardBand,
	reading: BrnDrawerKeyboardScrollReading,
	android: boolean,
): BrnDrawerKeyboardAlignStep<N> {
	const max = brnDrawerKeyboardMaxScroll(reading);
	const destination = Math.round(clamp(reading.scrollTop + brnDrawerKeyboardOffset(band, reading, android), 0, max));
	if (android && Math.abs(reading.scrollTop - destination) <= 1) return { kind: 'hold', align: { kind: 'none' } };
	const same = align.kind !== 'none' && align.scroller === scroller;
	const settled = same && !band.resizing && Math.abs(align.destination - destination) <= 1;
	if (!settled) {
		const checks = same && align.kind === 'settling' ? align.checks + 1 : 1;
		if (checks <= BRN_DRAWER_KEYBOARD_SETTLE_FRAME_LIMIT) {
			return { kind: 'recheck', align: { kind: 'settling', scroller, destination, checks } };
		}
		return scroll(scroller, destination, reading, 0, android);
	}
	if (align.kind !== 'issued') return scroll(scroller, destination, reading, 0, android);
	const issued = brnDrawerKeyboardIssued(align, reading, android);
	return typeof issued === 'number' ? scroll(scroller, destination, reading, issued, android) : issued;
}

function scroll<N>(
	scroller: N,
	destination: number,
	reading: BrnDrawerKeyboardScrollReading,
	reissues: number,
	android: boolean,
): BrnDrawerKeyboardAlignStep<N> {
	return {
		kind: 'scroll',
		align: { kind: 'issued', scroller, destination, observed: reading.scrollTop, stalledFrames: 0, reissues },
		top: brnPx(destination),
		watch: android,
	};
}
