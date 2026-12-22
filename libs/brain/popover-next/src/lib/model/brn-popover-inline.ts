import type { BrnSide } from '../positioning/brn-placement';
import type { BrnPopoverState, BrnTriggerId } from './brn-popover-model';

export interface BrnInlineRect {
	readonly left: number;
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
}

export interface BrnInlineAim {
	readonly x: number;
	readonly y: number;
	readonly line: number | null;
}

export type BrnInlinePopup = 'open' | 'closing' | 'closed';

export type BrnInlineState =
	| { readonly kind: 'off' }
	| { readonly kind: 'unaimed' }
	| {
			readonly kind: 'aimed';
			readonly trigger: BrnTriggerId;
			readonly aim: BrnInlineAim;
			readonly taken: Exclude<BrnInlinePopup, 'open'>;
	  };

export type BrnInlineEvent =
	| { readonly type: 'enabled' }
	| {
			readonly type: 'pointer-on-trigger';
			readonly trigger: BrnTriggerId;
			readonly aim: BrnInlineAim;
			readonly popup: BrnInlinePopup;
	  }
	| { readonly type: 'trigger-focused' }
	| { readonly type: 'closing' }
	| { readonly type: 'closed' };

export type BrnInlineOutsideEvent = never;

export interface BrnInlineStep {
	readonly state: BrnInlineState;
	readonly commands: readonly never[];
	readonly result: null;
}

const LINE_SLOP = 2;
const HALF = 2;
const MIN_LINES = 2;

function step(state: BrnInlineState): BrnInlineStep {
	return { state, commands: [], result: null };
}

function aimAt(state: BrnInlineState, event: Extract<BrnInlineEvent, { type: 'pointer-on-trigger' }>): BrnInlineState {
	switch (event.popup) {
		case 'open': {
			return state;
		}
		case 'closing':
		case 'closed': {
			return { kind: 'aimed', trigger: event.trigger, aim: event.aim, taken: event.popup };
		}
	}
}

export function nextBrnInline(state: BrnInlineState, event: BrnInlineEvent): BrnInlineStep {
	switch (state.kind) {
		case 'off': {
			return step(event.type === 'enabled' ? { kind: 'unaimed' } : state);
		}
		case 'unaimed':
		case 'aimed': {
			switch (event.type) {
				case 'enabled': {
					return step(state);
				}
				case 'pointer-on-trigger': {
					return step(aimAt(state, event));
				}
				case 'trigger-focused':
				case 'closing': {
					return step({ kind: 'unaimed' });
				}
				case 'closed': {
					return step(
						state.kind === 'aimed' && state.taken === 'closing' ? { ...state, taken: 'closed' } : { kind: 'unaimed' },
					);
				}
			}
		}
	}
}

export function brnInlinePopup(state: BrnPopoverState): BrnInlinePopup {
	switch (state.kind) {
		case 'open': {
			return 'open';
		}
		case 'closing': {
			return 'closing';
		}
		case 'closed':
		case 'suspended':
		case 'destroyed': {
			return 'closed';
		}
	}
}

export function brnInlineAimFor(state: BrnInlineState, trigger: BrnTriggerId | null): BrnInlineAim | null {
	switch (state.kind) {
		case 'off':
		case 'unaimed': {
			return null;
		}
		case 'aimed': {
			return state.trigger === trigger ? state.aim : null;
		}
	}
}

export function brnInlineLines(rects: readonly BrnInlineRect[]): BrnInlineRect[] {
	const sorted = [...rects].sort((a, b) => a.top - b.top);
	const lines: BrnInlineRect[] = [];
	sorted.reduce<BrnInlineRect | null>((previous, rect) => {
		const last = lines.at(-1);
		if (previous === null || last === undefined || rect.top - previous.top > (previous.bottom - previous.top) / HALF) {
			lines.push({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom });
		} else {
			lines.splice(-1, 1, {
				left: Math.min(last.left, rect.left),
				top: last.top,
				right: Math.max(last.right, rect.right),
				bottom: Math.max(last.bottom, rect.bottom),
			});
		}
		return rect;
	}, null);
	return lines;
}

export function brnInlineLineAt(lines: readonly BrnInlineRect[], x: number, y: number): number | null {
	const index = lines.findIndex(
		(line) =>
			x > line.left - LINE_SLOP &&
			x < line.right + LINE_SLOP &&
			y > line.top - LINE_SLOP &&
			y < line.bottom + LINE_SLOP,
	);
	return index === -1 ? null : index;
}

function bounds(rects: readonly BrnInlineRect[]): BrnInlineRect {
	return {
		left: Math.min(...rects.map((rect) => rect.left)),
		top: Math.min(...rects.map((rect) => rect.top)),
		right: Math.max(...rects.map((rect) => rect.right)),
		bottom: Math.max(...rects.map((rect) => rect.bottom)),
	};
}

type BrnInlineLines = readonly [BrnInlineRect, ...BrnInlineRect[]];

function sideAligned(lines: BrnInlineLines, side: BrnSide): BrnInlineRect {
	const first = lines[0];
	const last = lines.at(-1) ?? first;
	switch (side) {
		case 'top':
		case 'bottom': {
			const target = side === 'top' ? first : last;
			return { left: target.left, top: first.top, right: target.right, bottom: last.bottom };
		}
		case 'left':
		case 'right': {
			const edgeOf = (line: BrnInlineRect) => (side === 'left' ? -line.left : line.right);
			const edge = Math.max(...lines.map(edgeOf));
			const atEdge = lines.filter((line) => edgeOf(line) === edge);
			const all = bounds(lines);
			return {
				left: all.left,
				top: (atEdge[0] ?? first).top,
				right: all.right,
				bottom: (atEdge.at(-1) ?? first).bottom,
			};
		}
	}
}

export function brnInlineReference(
	rects: readonly BrnInlineRect[],
	side: BrnSide,
	aim: BrnInlineAim | null,
): BrnInlineRect | null {
	const [first, second, ...rest] = brnInlineLines(rects);
	if (first === undefined || second === undefined) return null;
	const lines: BrnInlineLines = [first, second, ...rest];
	if (aim !== null) {
		const hovered = aim.line ?? brnInlineLineAt(lines, aim.x, aim.y);
		const line = hovered === null ? undefined : lines[hovered];
		if (line !== undefined) return line;
		if (lines.length === MIN_LINES && first.left > second.right) return bounds(rects);
	}
	return sideAligned(lines, side);
}
