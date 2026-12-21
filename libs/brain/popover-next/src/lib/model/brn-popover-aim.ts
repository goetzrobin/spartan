import { type BrnMs, type BrnPoint, type BrnSide, brnPointerReversed } from '@spartan-ng/brain/core/pure';
import type { BrnHoverPatience, BrnHoverSource } from './brn-popover-model';

export interface BrnAimBox {
	readonly left: number;
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
}

export type BrnAimZone = 'trough' | 'triangle' | 'outside';

export type BrnAimSample =
	{ readonly kind: 'unseen' } | { readonly kind: 'seen'; readonly x: number; readonly y: number; readonly at: number };

export type BrnCrossingAim = 'trough' | 'triangle';

export interface BrnHoverCrossing {
	readonly closeDelay: BrnMs;
	readonly from: BrnHoverSource;
	readonly exit: BrnPoint;
	readonly side: BrnSide | null;
}

export interface BrnCrossingMode {
	readonly kind: 'hovering';
	readonly phase: 'crossing';
	readonly patience: BrnHoverPatience;
	readonly aim: BrnCrossingAim;
	readonly last: BrnAimSample;
	readonly side: BrnSide | null;
	readonly lastOnPath: BrnPoint;
	readonly closeDelay: BrnMs;
}

export const BRN_AIM_INTENT_MS = 40;

const SLOW_PX_PER_MS = 0.1;
const POLYGON_BUFFER = 0.5;
const EDGE = 1;
const HALF = 2;
const CURSOR_SPREAD = 4;

export function brnAimSide(trigger: BrnAimBox, popup: BrnAimBox): BrnSide {
	if (popup.top >= trigger.bottom - EDGE) return 'bottom';
	if (popup.bottom <= trigger.top + EDGE) return 'top';
	if (popup.left >= trigger.right - EDGE) return 'right';
	if (popup.right <= trigger.left + EDGE) return 'left';
	const dx = (popup.left + popup.right - trigger.left - trigger.right) / HALF;
	const dy = (popup.top + popup.bottom - trigger.top - trigger.bottom) / HALF;
	if (Math.abs(dy) >= Math.abs(dx)) return dy >= 0 ? 'bottom' : 'top';
	return dx >= 0 ? 'right' : 'left';
}

function within(point: BrnPoint, x1: number, y1: number, x2: number, y2: number): boolean {
	return (
		point.x >= Math.min(x1, x2) &&
		point.x <= Math.max(x1, x2) &&
		point.y >= Math.min(y1, y2) &&
		point.y <= Math.max(y1, y2)
	);
}

function crossesEdge(point: BrnPoint, a: BrnPoint, b: BrnPoint): boolean {
	return a.y >= point.y !== b.y >= point.y && point.x <= ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
}

function inQuadrilateral(point: BrnPoint, corners: readonly [BrnPoint, BrnPoint, BrnPoint, BrnPoint]) {
	const [a, b, c, d] = corners;
	return (
		((crossesEdge(point, a, b) !== crossesEdge(point, b, c)) !== crossesEdge(point, c, d)) !== crossesEdge(point, d, a)
	);
}

function leftFromOppositeSide(side: BrnSide, exit: BrnPoint, trigger: BrnAimBox): boolean {
	switch (side) {
		case 'top': {
			return exit.y >= trigger.bottom - EDGE;
		}
		case 'bottom': {
			return exit.y <= trigger.top + EDGE;
		}
		case 'left': {
			return exit.x >= trigger.right - EDGE;
		}
		case 'right': {
			return exit.x <= trigger.left + EDGE;
		}
	}
}

function inTrough(side: BrnSide, point: BrnPoint, trigger: BrnAimBox, popup: BrnAimBox): boolean {
	const wider = popup.right - popup.left > trigger.right - trigger.left;
	const taller = popup.bottom - popup.top > trigger.bottom - trigger.top;
	const across = wider ? trigger : popup;
	const along = taller ? trigger : popup;
	switch (side) {
		case 'top': {
			return within(point, across.left, trigger.top + EDGE, across.right, popup.bottom - EDGE);
		}
		case 'bottom': {
			return within(point, across.left, popup.top + EDGE, across.right, trigger.bottom - EDGE);
		}
		case 'left': {
			return within(point, popup.right - EDGE, along.bottom, trigger.left + EDGE, along.top);
		}
		case 'right': {
			return within(point, trigger.right - EDGE, along.bottom, popup.left + EDGE, along.top);
		}
	}
}

function inTriangle(side: BrnSide, point: BrnPoint, exit: BrnPoint, trigger: BrnAimBox, popup: BrnAimBox) {
	const vertical = side === 'top' || side === 'bottom';
	const before = side === 'top' || side === 'left';
	const larger = vertical
		? popup.right - popup.left > trigger.right - trigger.left
		: popup.bottom - popup.top > trigger.bottom - trigger.top;
	const fromEnd = vertical
		? exit.x > popup.right - (popup.right - popup.left) / HALF
		: exit.y > popup.bottom - (popup.bottom - popup.top) / HALF;
	const cross = vertical ? exit.x : exit.y;
	const main = vertical ? exit.y : exit.x;
	const offset = larger ? POLYGON_BUFFER / HALF : POLYGON_BUFFER * CURSOR_SPREAD;
	const one = larger || fromEnd ? cross + offset : cross - offset;
	const two = !larger && fromEnd ? cross + offset : cross - offset;
	const cursor = before ? main + POLYGON_BUFFER + EDGE : main - POLYGON_BUFFER;
	const start = vertical ? popup.top : popup.left;
	const end = vertical ? popup.bottom : popup.right;
	const near = before ? end - POLYGON_BUFFER : start + POLYGON_BUFFER;
	const far = before ? start : end;
	const first = fromEnd || larger ? near : far;
	const last = fromEnd && !larger ? far : near;
	return vertical
		? inQuadrilateral(point, [
				{ x: one, y: cursor },
				{ x: two, y: cursor },
				{ x: popup.left, y: first },
				{ x: popup.right, y: last },
			])
		: inQuadrilateral(point, [
				{ x: cursor, y: one },
				{ x: cursor, y: two },
				{ x: first, y: popup.top },
				{ x: last, y: popup.bottom },
			]);
}

export function brnAimZone(trigger: BrnAimBox, popup: BrnAimBox, exit: BrnPoint, point: BrnPoint): BrnAimZone {
	const side = brnAimSide(trigger, popup);
	if (leftFromOppositeSide(side, exit, trigger)) return 'outside';
	if (inTrough(side, point, trigger, popup)) return 'trough';
	return inTriangle(side, point, exit, trigger, popup) ? 'triangle' : 'outside';
}

export function brnAimTooSlow(last: BrnAimSample, next: BrnAimSample): boolean {
	if (last.kind === 'unseen' || next.kind === 'unseen') return false;
	const elapsed = next.at - last.at;
	if (elapsed <= 0) return false;
	const distance = Math.hypot(next.x - last.x, next.y - last.y);
	return distance < elapsed * SLOW_PX_PER_MS;
}

export function brnAimLatest(last: BrnAimSample, next: BrnAimSample): BrnAimSample {
	return next.kind === 'seen' ? next : last;
}

export function brnAimReversed(mode: BrnCrossingMode, sample: BrnAimSample): boolean {
	if (mode.side === null || sample.kind === 'unseen') return false;
	return brnPointerReversed(mode.side, mode.lastOnPath, sample);
}

export function brnAimOnPath(mode: BrnCrossingMode, sample: BrnAimSample): BrnCrossingMode {
	return sample.kind === 'unseen' ? mode : { ...mode, lastOnPath: { x: sample.x, y: sample.y } };
}
