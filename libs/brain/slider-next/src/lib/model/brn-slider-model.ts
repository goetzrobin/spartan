import type { BrnDecision, BrnOrientation, BrnPointerType, BrnPx, BrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnFormControlChangeReason } from '@spartan-ng/brain/form-control-next';
import type { BrnSliderThumbCollision } from './brn-slider-collision';
import type { BrnSliderNumericValue } from './brn-slider-numbers';

export type BrnSliderThumbAlignment = 'center' | 'edge' | 'edge-client-only';
export type BrnSliderChangeReason = Extract<
	BrnFormControlChangeReason,
	'input-change' | 'track-press' | 'drag' | 'keyboard'
>;

export interface BrnSliderProposal {
	readonly value: BrnSliderNumericValue;
	readonly reason: BrnSliderChangeReason;
	readonly thumbIndex: number;
	readonly swapped: boolean;
}

export type BrnSliderAsk =
	| { readonly kind: 'quiet' }
	| ({ readonly kind: 'asking'; readonly ask: number; readonly canceled: boolean } & BrnSliderProposal);

export interface BrnSliderSize {
	readonly width: BrnPx;
	readonly height: BrnPx;
}

export interface BrnSliderThumbEntry {
	readonly id: string;
	readonly size: BrnSliderSize | null;
}

export type BrnSliderPressInput =
	| { readonly kind: 'pointer' }
	| { readonly kind: 'touch-pending' }
	| { readonly kind: 'touch-tracked'; readonly identifier: number }
	| { readonly kind: 'touch-started'; readonly identifier: number; readonly moves: number }
	| { readonly kind: 'touch-dragged'; readonly identifier: number };

export type BrnSliderGesture =
	| { readonly kind: 'idle' }
	| {
			readonly kind: 'pressed';
			readonly pointerId: number | null;
			readonly thumbIndex: number;
			readonly grabOffset: BrnPx | null;
			readonly insetSize: BrnPx | null;
			readonly pressedValues: readonly number[];
			readonly applied: BrnSliderNumericValue | null;
			readonly reason: BrnSliderChangeReason;
			readonly input: BrnSliderPressInput;
	  };

export type BrnSliderState =
	| {
			readonly kind: 'live';
			readonly thumbs: readonly BrnSliderThumbEntry[];
			readonly controlSize: BrnSliderSize | null;
			readonly labelled: boolean;
			readonly labelId: string | null;
			readonly direction: BrnTextDirection | null;
			readonly active: number | null;
			readonly lastUsed: number | null;
			readonly gesture: BrnSliderGesture;
			readonly asks: number;
			readonly ask: BrnSliderAsk;
	  }
	| { readonly kind: 'destroyed' };

export interface BrnSliderEdges {
	readonly low: BrnPx;
	readonly high: BrnPx;
}

export interface BrnSliderThumbHit {
	readonly midpoint: BrnPx;
	readonly disabled: boolean;
}

export interface BrnSliderPressedThumb {
	readonly index: number;
	readonly offset: BrnPx;
}

export interface BrnSliderContact {
	readonly point: BrnPx;
	readonly edges: BrnSliderEdges;
	readonly thumbs: readonly BrnSliderThumbHit[];
	readonly pressedThumb: BrnSliderPressedThumb | null;
	readonly pressedDisabledThumb: boolean;
}

export type BrnSliderEvent<Cause> =
	| { readonly type: 'thumb-registered'; readonly id: string; readonly position: number }
	| { readonly type: 'thumb-unregistered'; readonly id: string }
	| { readonly type: 'label-registered'; readonly id: string | null }
	| { readonly type: 'label-id-changed'; readonly id: string | null }
	| { readonly type: 'label-unregistered' }
	| { readonly type: 'label-clicked' }
	| { readonly type: 'thumb-resized'; readonly id: string; readonly size: BrnSliderSize }
	| { readonly type: 'control-resized'; readonly size: BrnSliderSize }
	| { readonly type: 'direction-measured'; readonly direction: BrnTextDirection }
	| ({
			readonly type: 'control-pressed';
			readonly cause: Cause;
			readonly pointerId: number;
			readonly button: number;
			readonly prevented: boolean;
			readonly focusedThumb: number | null;
			readonly pointerType: BrnPointerType;
	  } & BrnSliderContact)
	| {
			readonly type: 'pointer-moved';
			readonly cause: Cause;
			readonly pointerId: number;
			readonly buttons: number;
			readonly point: BrnPx;
			readonly edges: BrnSliderEdges;
	  }
	| { readonly type: 'control-mouse-pressed'; readonly cause: Cause; readonly button: number }
	| { readonly type: 'pointer-released'; readonly cause: Cause; readonly pointerId: number }
	| { readonly type: 'pointer-cancelled'; readonly cause: Cause; readonly pointerId: number }
	| ({ readonly type: 'control-touched'; readonly cause: Cause; readonly identifier: number } & BrnSliderContact)
	| {
			readonly type: 'touch-moved';
			readonly cause: Cause;
			readonly identifier: number;
			readonly point: BrnPx;
			readonly edges: BrnSliderEdges;
	  }
	| { readonly type: 'touch-ended'; readonly cause: Cause; readonly identifier: number }
	| {
			readonly type: 'thumb-key-pressed';
			readonly cause: Cause;
			readonly index: number;
			readonly key: string;
			readonly shift: boolean;
			readonly prevented: boolean;
			readonly focusVisible: boolean;
	  }
	| { readonly type: 'thumb-input-changed'; readonly cause: Cause; readonly index: number; readonly value: number }
	| { readonly type: 'thumb-disabled-changed'; readonly index: number; readonly disabled: boolean }
	| { readonly type: 'disabled-changed'; readonly disabled: boolean }
	| { readonly type: 'thumb-focused'; readonly index: number }
	| { readonly type: 'thumb-blurred'; readonly index: number }
	| { readonly type: 'change-cancelled'; readonly ask: number }
	| { readonly type: 'change-answered'; readonly cause: Cause; readonly ask: number }
	| ({ readonly type: 'change-settled'; readonly cause: Cause; readonly taken: boolean } & BrnSliderProposal)
	| { readonly type: 'destroyed' };

export type BrnSliderOutsideEvent = never;

export type BrnSliderCommand<Cause> =
	| ({ readonly type: 'ask-change'; readonly cause: Cause; readonly ask: number } & BrnSliderProposal)
	| ({ readonly type: 'propose-change'; readonly cause: Cause } & BrnSliderProposal)
	| {
			readonly type: 'commit-change';
			readonly value: BrnSliderNumericValue;
			readonly cause: Cause;
			readonly reason: BrnSliderChangeReason;
	  }
	| { readonly type: 'focus-thumb'; readonly index: number; readonly visible: boolean }
	| { readonly type: 'refocus-thumb'; readonly index: number }
	| { readonly type: 'blur-thumb'; readonly index: number }
	| { readonly type: 'release-focus' }
	| { readonly type: 'prevent-default'; readonly cause: Cause }
	| { readonly type: 'stop-propagation'; readonly cause: Cause }
	| { readonly type: 'capture-pointer'; readonly pointerId: number }
	| { readonly type: 'watch-pointer'; readonly pointerId: number }
	| { readonly type: 'watch-touch'; readonly identifier: number }
	| { readonly type: 'release-pointer'; readonly pointerId: number };

export type BrnSliderDecision = BrnDecision;

export interface BrnSliderResult {
	readonly decision: BrnSliderDecision;
}

export interface BrnSliderStep<Cause> {
	readonly state: BrnSliderState;
	readonly commands: readonly BrnSliderCommand<Cause>[];
	readonly result: BrnSliderResult;
}

export interface BrnSliderContext {
	readonly value: BrnSliderNumericValue | null;
	readonly values: readonly number[];
	readonly min: number;
	readonly max: number;
	readonly step: number;
	readonly largeStep: number;
	readonly minStepsBetweenValues: number;
	readonly collision: BrnSliderThumbCollision;
	readonly alignment: BrnSliderThumbAlignment;
	readonly orientation: BrnOrientation;
	readonly direction: BrnTextDirection;
	readonly disabled: boolean;
}

export const BRN_SLIDER_IDLE: BrnSliderGesture = { kind: 'idle' };

export const BRN_SLIDER_QUIET: BrnSliderAsk = { kind: 'quiet' };

export const BRN_SLIDER_INITIAL: BrnSliderState = {
	kind: 'live',
	thumbs: [],
	controlSize: null,
	labelled: false,
	labelId: null,
	direction: null,
	active: null,
	lastUsed: null,
	gesture: BRN_SLIDER_IDLE,
	asks: 0,
	ask: BRN_SLIDER_QUIET,
};

export function brnSliderLength(size: BrnSliderSize | null, orientation: BrnOrientation): BrnPx | null {
	if (size === null) return null;
	return orientation === 'vertical' ? size.height : size.width;
}

export function brnSliderSameSize(a: BrnSliderSize | null, b: BrnSliderSize): boolean {
	return a !== null && a.width === b.width && a.height === b.height;
}

export function brnSliderPressInputOf(pointerType: BrnPointerType): BrnSliderPressInput {
	switch (pointerType) {
		case 'mouse': {
			return { kind: 'pointer' };
		}
		case 'touch':
		case 'pen': {
			return { kind: 'touch-pending' };
		}
	}
}
