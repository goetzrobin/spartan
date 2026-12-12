import type { BrnPx, BrnTimeOutcomes } from '@spartan-ng/brain/core';
import type { BrnPopoverOwnerChange } from './brn-popover-owner-change';

export interface BrnPopoverSizeBox {
	readonly width: BrnPx;
	readonly height: BrnPx;
}

export type BrnPopoverSizeShown =
	{ readonly kind: 'none' } | { readonly kind: 'sized'; readonly size: BrnPopoverSizeBox };

export type BrnPopoverSizePopup = 'released' | 'fixed' | 'pinned';

export type BrnPopoverSizing =
	| { readonly kind: 'unsized' }
	| { readonly kind: 'resting' }
	| { readonly kind: 'unmeasured'; readonly run: number; readonly shown: BrnPopoverSizeShown }
	| { readonly kind: 'auto'; readonly size: BrnPopoverSizeBox }
	| {
			readonly kind: 'remeasuring';
			readonly from: BrnPopoverSizeBox;
			readonly popup: BrnPopoverSizePopup;
			readonly run: number;
	  }
	| {
			readonly kind: 'morphing';
			readonly from: BrnPopoverSizeBox;
			readonly to: BrnPopoverSizeBox;
			readonly run: number;
	  }
	| { readonly kind: 'pinned'; readonly size: BrnPopoverSizeBox; readonly run: number }
	| { readonly kind: 'kept'; readonly size: BrnPopoverSizeBox }
	| { readonly kind: 'held'; readonly size: BrnPopoverSizeBox };

export interface BrnPopoverSizeState {
	readonly sizing: BrnPopoverSizing;
	readonly runs: number;
}

export type BrnPopoverSizeMethod = 'auto-resize' | 'fixed-size';

export interface BrnPopoverSizeContext {
	readonly method: BrnPopoverSizeMethod;
}

export const BRN_POPOVER_AUTO_RESIZE: BrnPopoverSizeContext = { method: 'auto-resize' };

export const BRN_POPOVER_FIXED_SIZE: BrnPopoverSizeContext = { method: 'fixed-size' };

export type BrnPopoverSizeEvent =
	| { readonly type: 'viewport-registered'; readonly open: boolean }
	| { readonly type: 'viewport-removed' }
	| { readonly type: 'popup-opened' }
	| { readonly type: 'content-swapped' }
	| { readonly type: 'content-mutated' }
	| { readonly type: 'payload-changed' }
	| { readonly type: 'layout-resized' }
	| { readonly type: 'popup-closing' }
	| { readonly type: 'popup-closed' }
	| {
			readonly type: 'content-measured';
			readonly run: number;
			readonly rendered: BrnPopoverSizeBox;
			readonly natural: BrnPopoverSizeBox;
	  }
	| { readonly type: 'measure-skipped'; readonly run: number }
	| { readonly type: 'frame-painted'; readonly run: number }
	| { readonly type: 'frame-refused'; readonly run: number }
	| { readonly type: 'animations-finished'; readonly run: number }
	| { readonly type: 'animations-interrupted'; readonly run: number };

export type BrnPopoverSizeOutsideEvent = Extract<
	BrnPopoverSizeEvent,
	{ readonly type: 'content-mutated' | 'layout-resized' }
>;

export type BrnPopoverPopupSize =
	{ readonly kind: 'unset' } | { readonly kind: 'auto' } | { readonly kind: 'fixed'; readonly size: BrnPopoverSizeBox };

export type BrnPopoverPositionerSize = Exclude<BrnPopoverPopupSize, { readonly kind: 'auto' }>;

export type BrnPopoverSizeCommand =
	| { readonly type: 'measure'; readonly run: number }
	| {
			readonly type: 'write-size-variables';
			readonly popup: BrnPopoverPopupSize;
			readonly positioner: BrnPopoverPositionerSize;
	  }
	| { readonly type: 'await-frame'; readonly run: number }
	| { readonly type: 'await-animations'; readonly run: number };

export interface BrnPopoverSizeStep {
	readonly state: BrnPopoverSizeState;
	readonly commands: readonly BrnPopoverSizeCommand[];
}

export function initialBrnPopoverSizeState(): BrnPopoverSizeState {
	return { sizing: { kind: 'unsized' }, runs: 0 };
}

export function brnPopoverSizeFrameEnded(run: number, outcome: BrnTimeOutcomes['after-frame']): BrnPopoverSizeEvent {
	switch (outcome) {
		case 'completed': {
			return { type: 'frame-painted', run };
		}
		case 'refused': {
			return { type: 'frame-refused', run };
		}
	}
}

export function brnPopoverSizeWaitEnded(
	run: number,
	outcome: BrnTimeOutcomes['after-animations'],
): BrnPopoverSizeEvent {
	switch (outcome) {
		case 'completed': {
			return { type: 'animations-finished', run };
		}
		case 'interrupted': {
			return { type: 'animations-interrupted', run };
		}
	}
}

export function brnPopoverSizeIsEmpty(size: BrnPopoverSizeBox): boolean {
	return size.width === 0 || size.height === 0;
}

export function brnPopoverSizeIsSame(a: BrnPopoverSizeBox, b: BrnPopoverSizeBox): boolean {
	return a.width === b.width && a.height === b.height;
}

export function brnPopoverSizeEventOf(change: BrnPopoverOwnerChange): BrnPopoverSizeEvent | null {
	switch (change.kind) {
		case 'moved': {
			return change.from === null ? { type: 'popup-opened' } : { type: 'content-swapped' };
		}
		case 'unowned-open': {
			return { type: 'popup-opened' };
		}
		case 'renamed': {
			return null;
		}
		case 'closing': {
			return { type: 'popup-closing' };
		}
		case 'closed': {
			return { type: 'popup-closed' };
		}
	}
}
