import type { BrnDecision } from '@spartan-ng/brain/core';
import type { BrnPopoverChangeReason } from '@spartan-ng/brain/popover-next';
import type { BrnFormControlStart } from './brn-form-control-start';

export type BrnFormControlDecision = BrnDecision;
export type BrnFormControlChangeReason =
	| 'none'
	| 'input-change'
	| 'input-clear'
	| 'input-paste'
	| 'keyboard'
	| 'track-press'
	| 'drag'
	| 'item-press'
	| 'clear-press'
	| 'escape-key'
	| 'chip-remove-press';

export interface BrnFormControlBinding<Change, Touch> {
	readonly listener: Change;
	readonly touchListener: Touch | null;
}

export type BrnFormControlOwnerAnswer<Value> =
	{ readonly kind: 'settled' } | { readonly kind: 'awaited'; readonly id: number; readonly value: Value };

export type BrnFormControlOwner<Value, Change, Touch> =
	| { readonly kind: 'self' }
	| { readonly kind: 'input'; readonly answer: BrnFormControlOwnerAnswer<Value> }
	| ({ readonly kind: 'form' } & BrnFormControlBinding<Change, Touch>)
	| ({ readonly kind: 'input-and-form' } & BrnFormControlBinding<Change, Touch>);

export type BrnFormControlFocus =
	{ readonly kind: 'blurred' } | { readonly kind: 'focused'; readonly visible: boolean };

export type BrnFormControlPopup = 'closed' | 'open';

export type BrnFormControlOutcome = 'emitted' | 'repeated' | 'equal' | 'refused' | 'failed' | 'destroyed';

export type BrnFormControlWrite = 'written' | 'failed';

export type BrnFormControlSettle = (outcome: BrnFormControlOutcome) => void;

export interface BrnFormControlProposal<Value, Cause> {
	readonly value: Value;
	readonly reason: BrnFormControlChangeReason;
	readonly cause: Cause;
	readonly settle: BrnFormControlSettle | null;
}

export interface BrnFormControlTold {
	readonly disabled: boolean;
	readonly readonly: boolean;
	readonly own: boolean;
}

export interface BrnFormControlLastTold extends BrnFormControlTold {
	readonly role: BrnFormControlGovernance<unknown>['kind'];
}

export type BrnFormControlReported =
	{ readonly kind: 'change'; readonly changes: boolean; readonly touches: boolean } | { readonly kind: 'equal' };

export type BrnFormControlHeldWrite<Value> =
	{ readonly kind: 'none' } | { readonly kind: 'value'; readonly value: Value };

export type BrnFormControlHeard =
	{ readonly kind: 'everything' } | { readonly kind: 'only'; readonly told: BrnFormControlLastTold };

export type BrnFormControlTurn = 'next' | 'answering';

export type BrnFormControlPending<Value, Cause> =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'announcing';
			readonly id: number;
			readonly value: Value;
			readonly reason: BrnFormControlChangeReason;
			readonly cause: Cause;
			readonly settle: BrnFormControlSettle | null;
			readonly queued: readonly BrnFormControlProposal<Value, Cause>[];
	  }
	| {
			readonly kind: 'governing';
			readonly id: number;
			readonly value: Value;
			readonly settle: BrnFormControlSettle | null;
			readonly queued: readonly BrnFormControlProposal<Value, Cause>[];
	  }
	| {
			readonly kind: 'reporting';
			readonly id: number;
			readonly value: Value;
			readonly settle: BrnFormControlSettle | null;
			readonly reported: BrnFormControlReported;
			readonly told: BrnFormControlLastTold;
			readonly held: BrnFormControlHeldWrite<Value>;
			readonly queued: readonly BrnFormControlProposal<Value, Cause>[];
	  }
	| {
			readonly kind: 'resuming';
			readonly turn: BrnFormControlTurn;
			readonly held: BrnFormControlHeldWrite<Value>;
			readonly heard: BrnFormControlHeard;
			readonly queued: readonly BrnFormControlProposal<Value, Cause>[];
	  };

export interface BrnFormControlLabelRef {
	readonly elementId: string;
	readonly fallbackId: string;
}

export type BrnFormControlLabel =
	{ readonly kind: 'none' } | { readonly kind: 'marked'; readonly id: string; readonly generated: boolean };

export type BrnFormControlFieldReport = { readonly kind: 'none' } | { readonly kind: 'awaiting-render' };

export type BrnFormControlValueSource = 'written' | 'proposed';

export type BrnFormControlFormWrite = { readonly kind: 'awaited' } | { readonly kind: 'seen' };

export interface BrnFormControlSettings<Value, Change, Touch> {
	readonly value: Value;
	readonly initialValue: Value;
	readonly formWrite: BrnFormControlFormWrite;
	readonly owner: BrnFormControlOwner<Value, Change, Touch>;
	readonly disabledByInput: boolean;
	readonly disabledByForm: boolean;
	readonly disabledByGovernor: boolean;
	readonly disabledByField: boolean;
	readonly readonly: boolean;
}

export interface BrnFormControlConfiguring<Value, Change, Touch> extends BrnFormControlSettings<Value, Change, Touch> {
	readonly kind: 'configuring';
	readonly fieldReport: BrnFormControlFieldReport;
}

export interface BrnFormControlReady<Value, Cause, Change, Touch> extends BrnFormControlSettings<Value, Change, Touch> {
	readonly kind: 'ready';
	readonly fieldReport: BrnFormControlFieldReport;
	readonly touched: boolean;
	readonly focus: BrnFormControlFocus;
	readonly popup: BrnFormControlPopup;
	readonly pending: BrnFormControlPending<Value, Cause>;
	readonly proposals: number;
	readonly label: BrnFormControlLabel;
}

export type BrnFormControlState<Value, Cause, Change, Touch> =
	| BrnFormControlConfiguring<Value, Change, Touch>
	| BrnFormControlReady<Value, Cause, Change, Touch>
	| { readonly kind: 'destroyed' };

export interface BrnFormControlEquality<Value> {
	equal(a: Value, b: Value): boolean;
}

export type BrnFormControlGovernance<Value> =
	{ readonly kind: 'own' } | { readonly kind: 'governed'; readonly value: Value; readonly locked: boolean };

export type BrnEqualProposal = 'refused' | 'announced' | 'reported';

export interface BrnFormControlContext<Value> extends BrnFormControlEquality<Value> {
	readonly touchesOnChange: boolean;
	readonly equalProposal: BrnEqualProposal;
	readonly governance: BrnFormControlGovernance<Value>;
	readonly start: BrnFormControlStart<Value>;
}

export type BrnFormControlEvent<Value, Cause, Change, Touch> =
	| { readonly type: 'value-input-changed'; readonly value: Value | undefined }
	| { readonly type: 'default-value-input-changed'; readonly value: Value }
	| { readonly type: 'disabled-input-changed'; readonly disabled: boolean }
	| { readonly type: 'governor-disabled-changed'; readonly disabled: boolean }
	| { readonly type: 'field-disabled-changed'; readonly disabled: boolean }
	| { readonly type: 'readonly-input-changed'; readonly readonly: boolean }
	| { readonly type: 'id-input-changed' }
	| { readonly type: 'initialised' }
	| { readonly type: 'start-changed' }
	| { readonly type: 'rendered' }
	| {
			readonly type: 'label-resolved';
			readonly label: BrnFormControlLabelRef | null;
			readonly fieldLabelId: string | null;
	  }
	| { readonly type: 'form-value-written'; readonly value: Value }
	| { readonly type: 'form-disabled-changed'; readonly disabled: boolean }
	| { readonly type: 'form-change-registered'; readonly listener: Change }
	| { readonly type: 'form-touch-registered'; readonly listener: Touch }
	| {
			readonly type: 'change-proposed';
			readonly value: Value;
			readonly reason: BrnFormControlChangeReason;
			readonly cause: Cause;
			readonly settle: BrnFormControlSettle | null;
	  }
	| { readonly type: 'change-canceled'; readonly id: number }
	| { readonly type: 'change-announced'; readonly id: number }
	| { readonly type: 'change-governed'; readonly id: number; readonly outcome: BrnFormControlOutcome }
	| { readonly type: 'change-reported'; readonly id: number; readonly write: BrnFormControlWrite }
	| { readonly type: 'held-write-released' }
	| { readonly type: 'queue-resumed' }
	| { readonly type: 'waiting-change-due' }
	| { readonly type: 'program-value-set'; readonly value: Value }
	| { readonly type: 'focused'; readonly visible: boolean }
	| { readonly type: 'blurred' }
	| { readonly type: 'focus-lost' }
	| { readonly type: 'popup-opened' }
	| { readonly type: 'popup-closed'; readonly reason: BrnPopoverChangeReason }
	| { readonly type: 'field-render-passed' }
	| { readonly type: 'owner-render-passed'; readonly id: number }
	| { readonly type: 'destroyed' };

export type BrnFormControlOutsideEvent<Value, Cause, Change, Touch> = Extract<
	BrnFormControlEvent<Value, Cause, Change, Touch>,
	{
		readonly type:
			| 'change-proposed'
			| 'program-value-set'
			| 'focus-lost'
			| 'governor-disabled-changed'
			| 'start-changed'
			| 'popup-opened'
			| 'popup-closed';
	}
>;

export type BrnFormControlCommand<Value, Cause, Change, Touch> =
	| {
			readonly type: 'announce-change';
			readonly id: number;
			readonly value: Value;
			readonly reason: BrnFormControlChangeReason;
			readonly cause: Cause;
	  }
	| { readonly type: 'emit-change'; readonly value: Value }
	| {
			readonly type: 'govern-change';
			readonly id: number;
			readonly value: Value;
			readonly reason: BrnFormControlChangeReason;
			readonly cause: Cause;
	  }
	| { readonly type: 'settle-proposal'; readonly settle: BrnFormControlSettle; readonly outcome: BrnFormControlOutcome }
	| { readonly type: 'relay-value'; readonly value: Value; readonly source: BrnFormControlValueSource }
	| { readonly type: 'relay-form-written'; readonly value: Value }
	| { readonly type: 'relay-disabled'; readonly disabled: boolean }
	| { readonly type: 'relay-readonly'; readonly readonly: boolean }
	| { readonly type: 'await-field-render' }
	| { readonly type: 'await-owner-render'; readonly id: number }
	| { readonly type: 'report-field-value'; readonly value: Value }
	| { readonly type: 'report-field-disabled'; readonly disabled: boolean }
	| { readonly type: 'report-field-unfocused' }
	| { readonly type: 'report-field-blurred' }
	| { readonly type: 'report-change'; readonly id: number; readonly listener: Change; readonly value: Value }
	| { readonly type: 'release-held-write' }
	| { readonly type: 'resume-queue' }
	| { readonly type: 'answer-waiting-change' }
	| { readonly type: 'emit-touched' }
	| { readonly type: 'report-touched'; readonly listener: Touch }
	| { readonly type: 'resolve-label' }
	| { readonly type: 'await-render' }
	| { readonly type: 'assign-label-id'; readonly id: string }
	| { readonly type: 'mark-label'; readonly id: string; readonly disabled: boolean }
	| { readonly type: 'unmark-label'; readonly id: string; readonly generated: boolean };

export interface BrnFormControlResult {
	readonly decision: BrnFormControlDecision;
}

export interface BrnFormControlStep<Value, Cause, Change, Touch> {
	readonly state: BrnFormControlState<Value, Cause, Change, Touch>;
	readonly commands: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[];
	readonly result: BrnFormControlResult;
}

export const BRN_FORM_CONTROL_OWN: BrnFormControlGovernance<never> = { kind: 'own' };

export function brnInitialFormControlState<Value, Cause, Change, Touch>(
	value: Value,
): BrnFormControlState<Value, Cause, Change, Touch> {
	return {
		kind: 'configuring',
		value,
		initialValue: value,
		formWrite: { kind: 'awaited' },
		owner: { kind: 'self' },
		disabledByInput: false,
		disabledByForm: false,
		disabledByGovernor: false,
		disabledByField: false,
		readonly: false,
		fieldReport: { kind: 'none' },
	};
}
