export type BrnCheckboxGroupCycle = 'on' | 'off' | 'mixed';

export type BrnCheckboxGroupSnapshot =
	{ readonly kind: 'unset' } | { readonly kind: 'set'; readonly value: readonly string[] };

export type BrnCheckboxGroupPending =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'proposed';
			readonly value: readonly string[];
			readonly cycle: BrnCheckboxGroupCycle;
			readonly snapshot: readonly string[];
	  };

export type BrnCheckboxGroupState<Member> =
	| {
			readonly kind: 'live';
			readonly cycle: BrnCheckboxGroupCycle;
			readonly snapshot: BrnCheckboxGroupSnapshot;
			readonly pending: BrnCheckboxGroupPending;
			readonly members: readonly Member[];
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
	facts(member: Member): BrnCheckboxGroupMemberFacts;
}

export type BrnCheckboxGroupEvent<Member, Cause> =
	| { readonly type: 'member-added'; readonly member: Member }
	| { readonly type: 'member-removed'; readonly member: Member }
	| { readonly type: 'child-toggled'; readonly value: string; readonly checked: boolean; readonly cause: Cause | null }
	| { readonly type: 'parent-toggled'; readonly cause: Cause | null }
	| { readonly type: 'change-settled'; readonly value: readonly string[] }
	| { readonly type: 'display-changed' }
	| { readonly type: 'disabled-changed'; readonly disabled: boolean }
	| { readonly type: 'destroyed' };

export type BrnCheckboxGroupOutsideEvent = never;

export type BrnCheckboxGroupCommand<Member, Cause> =
	| { readonly type: 'propose-change'; readonly value: readonly string[]; readonly cause: Cause | null }
	| { readonly type: 'notify-members'; readonly members: readonly Member[] }
	| { readonly type: 'notify-members-disabled'; readonly members: readonly Member[]; readonly disabled: boolean };

export interface BrnCheckboxGroupStep<Member, Cause> {
	readonly state: BrnCheckboxGroupState<Member>;
	readonly commands: readonly BrnCheckboxGroupCommand<Member, Cause>[];
}

export function brnInitialCheckboxGroupState<Member>(): BrnCheckboxGroupState<Member> {
	return { kind: 'live', cycle: 'mixed', snapshot: { kind: 'unset' }, pending: { kind: 'none' }, members: [] };
}
