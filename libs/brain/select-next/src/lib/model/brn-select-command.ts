import type { BrnFilterValueChangeReason, BrnHighlightReason, BrnMs, BrnPx } from '@spartan-ng/brain/core';
import type { BrnSelectAlignedScrollTo, BrnSelectAlignmentPin, BrnSelectScrollAxis } from './brn-select-alignment';
import type { BrnSelectListSource } from './brn-select-list-part';
import type { BrnSelectTextSlot } from './brn-select-measured-part';
import type {
	BrnSelectChangeReason,
	BrnSelectIndicatorNotice,
	BrnSelectTimer,
	BrnSelectedValue,
} from './brn-select-model';

export type BrnSelectCommand<Key, Value, List, Mark, Part, Cause> =
	| {
			readonly type: 'propose-change';
			readonly value: BrnSelectedValue<Value>;
			readonly reason: BrnSelectChangeReason;
			readonly cause: Cause | null;
			readonly toggled: Key | null;
	  }
	| { readonly type: 'start-timer'; readonly timer: BrnSelectTimer; readonly ms: BrnMs }
	| { readonly type: 'cancel-timer'; readonly timer: BrnSelectTimer }
	| {
			readonly type: 'report-highlight';
			readonly key: Key | null;
			readonly index: number;
			readonly reason: BrnHighlightReason;
	  }
	| { readonly type: 'await-next-press' }
	| { readonly type: 'propose-query'; readonly value: string; readonly reason: BrnFilterValueChangeReason }
	| { readonly type: 'scroll-into-view'; readonly key: Key }
	| { readonly type: 'click-item'; readonly key: Key }
	| { readonly type: 'focus-item'; readonly key: Key; readonly preventScroll: boolean }
	| { readonly type: 'focus-popup' }
	| { readonly type: 'settle-opening'; readonly opening: number }
	| { readonly type: 'reconcile-items' }
	| { readonly type: 'capture-initial' }
	| { readonly type: 'focus-trigger' }
	| { readonly type: 'focus-input' }
	| { readonly type: 'scroll-list'; readonly top: BrnPx }
	| { readonly type: 'measure-list'; readonly source: BrnSelectListSource<List> }
	| { readonly type: 'reset-popup-origin' }
	| {
			readonly type: 'measure-alignment';
			readonly value: Part | null;
			readonly text: BrnSelectTextSlot<Key, Part> | null;
	  }
	| {
			readonly type: 'size-aligned-popup';
			readonly left: BrnPx;
			readonly height: BrnPx;
			readonly marginTop: BrnPx;
			readonly marginBottom: BrnPx;
	  }
	| {
			readonly type: 'place-aligned-popup';
			readonly source: BrnSelectListSource<List>;
			readonly pin: BrnSelectAlignmentPin;
			readonly originY: number | null;
	  }
	| {
			readonly type: 'clear-alignment';
			readonly source: BrnSelectListSource<List>;
			readonly overflow: readonly BrnSelectScrollAxis[];
	  }
	| { readonly type: 'reset-aligned-height' }
	| { readonly type: 'measure-aligned-scroll'; readonly source: BrnSelectListSource<List> }
	| {
			readonly type: 'resize-aligned-popup';
			readonly source: BrnSelectListSource<List>;
			readonly height: BrnPx | null;
			readonly scroll: BrnSelectAlignedScrollTo;
			readonly tolerance: BrnPx;
	  }
	| { readonly type: 'report-second-list'; readonly held: List; readonly rejected: List }
	| { readonly type: 'keep-items-mounted'; readonly keep: boolean }
	| { readonly type: 'release-placement' }
	| { readonly type: 'notify-selection'; readonly notices: readonly BrnSelectIndicatorNotice<Key, Mark>[] };
