import type { BrnDecision, BrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnFormControlChangeReason } from '@spartan-ng/brain/form-control-next';
import type { BrnInputOtpNormalize, BrnInputOtpValidationType } from './brn-input-otp-value';

export type BrnInputOtpChangeReason = Exclude<BrnFormControlChangeReason, 'none'>;
export type BrnInputOtpEntryReason = Extract<BrnInputOtpChangeReason, 'input-change' | 'input-paste'>;
export type BrnInputOtpWarning = 'unreadable-clipboard' | 'invalid-length' | 'slot-count';

export type BrnInputOtpFocus<Slot> =
	| { readonly kind: 'blurred' }
	| { readonly kind: 'moving'; readonly slot: Slot }
	| { readonly kind: 'focused'; readonly slot: Slot };

export type BrnInputOtpComposition<Slot> =
	{ readonly kind: 'none' } | { readonly kind: 'composing'; readonly slot: Slot; readonly text: string };

export type BrnInputOtpPending =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'awaiting';
			readonly value: string;
			readonly focus: number | null;
			readonly complete: BrnInputOtpEntryReason | 'none';
	  };

export type BrnInputOtpHiddenInputSize = { readonly kind: 'collapsed' } | { readonly kind: 'grown' };

export type BrnInputOtpHidden<Slot> = { readonly kind: 'absent' } | { readonly kind: 'present'; readonly input: Slot };

export type BrnInputOtpRefocus = { readonly kind: 'none' } | { readonly kind: 'awaiting-render' };

export interface BrnInputOtpLive<Slot> {
	readonly slots: readonly Slot[];
	readonly focus: BrnInputOtpFocus<Slot>;
	readonly composition: BrnInputOtpComposition<Slot>;
	readonly pending: BrnInputOtpPending;
	readonly refocus: BrnInputOtpRefocus;
	readonly hiddenInput: BrnInputOtpHiddenInputSize;
	readonly hidden: BrnInputOtpHidden<Slot>;
	readonly hovered: boolean;
	readonly pressed: boolean;
}

export type BrnInputOtpState<Slot> =
	| ({ readonly kind: 'idle' } & BrnInputOtpLive<Slot>)
	| ({ readonly kind: 'rendered' } & BrnInputOtpLive<Slot>)
	| { readonly kind: 'destroyed' };

export interface BrnInputOtpKey {
	readonly key: string;
	readonly ctrlKey: boolean;
	readonly metaKey: boolean;
	readonly altKey: boolean;
	readonly fullSelection: boolean;
}

export type BrnInputOtpClipboard = { readonly kind: 'text'; readonly text: string } | { readonly kind: 'unreadable' };

export type BrnInputOtpEvent<Slot, Cause> =
	| { readonly type: 'slot-added'; readonly slot: Slot; readonly index: number }
	| { readonly type: 'slot-removed'; readonly slot: Slot }
	| { readonly type: 'slot-pressed'; readonly slot: Slot; readonly prevented: boolean }
	| { readonly type: 'slot-focused'; readonly slot: Slot }
	| { readonly type: 'slot-blurred'; readonly slot: Slot; readonly inside: boolean }
	| { readonly type: 'slot-typed'; readonly slot: Slot; readonly text: string; readonly cause: Cause }
	| {
			readonly type: 'slot-pasted';
			readonly slot: Slot;
			readonly clipboard: BrnInputOtpClipboard;
			readonly cause: Cause;
	  }
	| { readonly type: 'slot-key-pressed'; readonly slot: Slot; readonly key: BrnInputOtpKey; readonly cause: Cause }
	| { readonly type: 'composition-started'; readonly slot: Slot }
	| { readonly type: 'composition-ended'; readonly slot: Slot; readonly text: string; readonly cause: Cause }
	| { readonly type: 'hidden-input-added'; readonly input: Slot }
	| { readonly type: 'hidden-input-removed'; readonly input: Slot }
	| { readonly type: 'hidden-input-focused' }
	| { readonly type: 'hidden-input-invalid' }
	| { readonly type: 'hidden-input-typed'; readonly text: string; readonly prevented: boolean; readonly cause: Cause }
	| {
			readonly type: 'proposal-settled';
			readonly taken: boolean;
			readonly value: string;
			readonly focus: number | null;
			readonly complete: BrnInputOtpEntryReason | 'none';
	  }
	| { readonly type: 'value-changed' }
	| { readonly type: 'render-passed' }
	| { readonly type: 'disabled-changed' }
	| { readonly type: 'length-changed' }
	| { readonly type: 'pointer-entered' }
	| { readonly type: 'pointer-left' }
	| { readonly type: 'pointer-pressed' }
	| { readonly type: 'pointer-released' }
	| { readonly type: 'pointer-cancelled' }
	| { readonly type: 'rendered' }
	| { readonly type: 'focus-requested' }
	| { readonly type: 'destroyed' };

export type BrnInputOtpOutsideEvent = Extract<BrnInputOtpEvent<never, never>, { readonly type: 'focus-requested' }>;

export type BrnInputOtpCommand<Slot, Cause> =
	| {
			readonly type: 'propose-value';
			readonly value: string;
			readonly reason: BrnInputOtpChangeReason;
			readonly cause: Cause;
			readonly focus: number | null;
			readonly complete: BrnInputOtpEntryReason | 'none';
	  }
	| { readonly type: 'focus-slot'; readonly slot: Slot }
	| { readonly type: 'select-slot'; readonly slot: Slot }
	| { readonly type: 'restore-slot'; readonly slot: Slot }
	| { readonly type: 'restore-hidden-input' }
	| {
			readonly type: 'emit-invalid';
			readonly value: string;
			readonly reason: BrnInputOtpEntryReason;
			readonly cause: Cause;
	  }
	| { readonly type: 'emit-complete'; readonly value: string; readonly reason: BrnInputOtpEntryReason }
	| { readonly type: 'submit-form' }
	| { readonly type: 'await-render' }
	| { readonly type: 'watch-release' }
	| { readonly type: 'report-focus-lost' }
	| { readonly type: 'warn'; readonly warning: BrnInputOtpWarning; readonly length: number; readonly count: number };

export type BrnInputOtpDecision = BrnDecision | 'handled';

export interface BrnInputOtpResult {
	readonly decision: BrnInputOtpDecision;
}

export interface BrnInputOtpStep<Slot, Cause> {
	readonly state: BrnInputOtpState<Slot>;
	readonly commands: readonly BrnInputOtpCommand<Slot, Cause>[];
	readonly result: BrnInputOtpResult;
}

export interface BrnInputOtpContext {
	readonly value: string;
	readonly length: number;
	readonly validationType: BrnInputOtpValidationType;
	readonly normalize: BrnInputOtpNormalize | null;
	readonly disabled: boolean;
	readonly readonly: boolean;
	readonly autoSubmit: boolean;
	readonly autofocus: boolean;
	readonly direction: BrnTextDirection;
	readonly android: boolean;
}

export function brnInitialInputOtpState<Slot>(): BrnInputOtpState<Slot> {
	return {
		kind: 'idle',
		slots: [],
		focus: { kind: 'blurred' },
		composition: { kind: 'none' },
		pending: { kind: 'none' },
		refocus: { kind: 'none' },
		hiddenInput: { kind: 'collapsed' },
		hidden: { kind: 'absent' },
		hovered: false,
		pressed: false,
	};
}
