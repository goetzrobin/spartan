import type { BrnFormControlOutcome, BrnFormControlSettle } from '@spartan-ng/brain/form-control-next';

export type BrnCheckboxGroupOrigin =
	{ readonly kind: 'child' } | { readonly kind: 'parent'; readonly from: readonly string[] };

export type BrnCheckboxGroupStored =
	{ readonly kind: 'unset' } | { readonly kind: 'set'; readonly value: readonly string[] };

export interface BrnCheckboxGroupChange {
	readonly proposed: readonly string[];
	readonly mixed: readonly string[];
	readonly origin: BrnCheckboxGroupOrigin;
}

export type BrnCheckboxGroupLast =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'changed';
			readonly id: number;
			readonly proposed: readonly string[];
			readonly mixed: readonly string[];
			readonly origin: BrnCheckboxGroupOrigin;
			readonly stored: BrnCheckboxGroupStored;
	  };

export type BrnCheckboxGroupPending<Cause> =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'asked';
			readonly id: number;
			readonly change: BrnCheckboxGroupChange;
			readonly waiting: readonly BrnCheckboxGroupToggle<Cause>[];
	  };

export type BrnCheckboxGroupState<Member, Cause> =
	| {
			readonly kind: 'live';
			readonly last: BrnCheckboxGroupLast;
			readonly pending: BrnCheckboxGroupPending<Cause>;
			readonly proposals: number;
			readonly members: readonly Member[];
			readonly focused: Member | null;
	  }
	| { readonly kind: 'destroyed' };

export interface BrnCheckboxGroupMemberFacts {
	readonly value: string | null;
	readonly child: boolean;
	readonly disabled: boolean;
	readonly id: string;
}

export interface BrnCheckboxGroupContext<Member> {
	readonly value: readonly string[];
	readonly allValues: readonly string[];
	readonly disabled: boolean;
	facts(member: Member): BrnCheckboxGroupMemberFacts;
}

export type BrnCheckboxGroupEvent<Member, Cause> =
	| { readonly type: 'member-added'; readonly member: Member }
	| { readonly type: 'member-removed'; readonly member: Member }
	| {
			readonly type: 'child-toggled';
			readonly value: string;
			readonly checked: boolean;
			readonly cause: Cause;
			readonly settle: BrnFormControlSettle;
	  }
	| {
			readonly type: 'parent-toggled';
			readonly forced: boolean;
			readonly cause: Cause;
			readonly settle: BrnFormControlSettle;
	  }
	| { readonly type: 'change-settled'; readonly id: number; readonly outcome: BrnFormControlOutcome }
	| { readonly type: 'change-rendered'; readonly id: number }
	| { readonly type: 'display-changed' }
	| { readonly type: 'disabled-changed'; readonly disabled: boolean }
	| { readonly type: 'member-focused'; readonly member: Member }
	| { readonly type: 'member-blurred'; readonly member: Member }
	| { readonly type: 'member-disabled-changed'; readonly member: Member; readonly disabled: boolean }
	| { readonly type: 'destroyed' };

export type BrnCheckboxGroupToggle<Cause> = Extract<
	BrnCheckboxGroupEvent<never, Cause>,
	{ readonly type: 'child-toggled' | 'parent-toggled' }
>;

export type BrnCheckboxGroupOutsideEvent = never;

export type BrnCheckboxGroupCommand<Member, Cause> =
	| {
			readonly type: 'propose-change';
			readonly id: number;
			readonly value: readonly string[];
			readonly cause: Cause;
			readonly settle: BrnFormControlSettle;
	  }
	| { readonly type: 'refuse-member'; readonly settle: BrnFormControlSettle }
	| { readonly type: 'await-render'; readonly id: number }
	| { readonly type: 'notify-members'; readonly members: readonly Member[] }
	| { readonly type: 'notify-members-disabled'; readonly members: readonly Member[]; readonly disabled: boolean }
	| { readonly type: 'report-focus-lost' };

export interface BrnCheckboxGroupStep<Member, Cause> {
	readonly state: BrnCheckboxGroupState<Member, Cause>;
	readonly commands: readonly BrnCheckboxGroupCommand<Member, Cause>[];
}

export function brnInitialCheckboxGroupState<Member, Cause>(): BrnCheckboxGroupState<Member, Cause> {
	return {
		kind: 'live',
		last: { kind: 'none' },
		pending: { kind: 'none' },
		proposals: 0,
		members: [],
		focused: null,
	};
}
