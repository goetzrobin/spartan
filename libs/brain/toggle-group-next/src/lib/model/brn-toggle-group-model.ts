import type { BrnDecision } from '@spartan-ng/brain/core';
import type { BrnFormControlSettle } from '@spartan-ng/brain/form-control-next';

export type BrnToggleGroupSettle = BrnFormControlSettle;

export type BrnToggleGroupState<Member> =
	| {
			readonly kind: 'live';
			readonly multiple: boolean;
			readonly nullable: boolean;
			readonly warned: boolean;
			readonly members: readonly Member[];
	  }
	| { readonly kind: 'destroyed' };

export interface BrnToggleGroupSettings {
	readonly multiple: boolean;
	readonly nullable: boolean;
}

export interface BrnToggleGroupContext<Value> {
	readonly value: readonly Value[];
	readonly valueInitialised: boolean;
	readonly disabled: boolean;
	equal(a: Value, b: Value): boolean;
}

export type BrnToggleGroupEvent<Value, Cause, Member> =
	| { readonly type: 'member-added'; readonly member: Member }
	| { readonly type: 'member-removed'; readonly member: Member }
	| { readonly type: 'disabled-changed'; readonly disabled: boolean }
	| { readonly type: 'multiple-input-changed'; readonly multiple: boolean }
	| { readonly type: 'nullable-input-changed'; readonly nullable: boolean }
	| {
			readonly type: 'item-toggled';
			readonly value: Value;
			readonly pressed: boolean;
			readonly cause: Cause;
			readonly settle: BrnToggleGroupSettle | null;
	  }
	| { readonly type: 'valueless-item-added' }
	| { readonly type: 'destroyed' };

export type BrnToggleGroupOutsideEvent<Value, Cause, Member> = Extract<
	BrnToggleGroupEvent<Value, Cause, Member>,
	{ readonly type: 'item-toggled' | 'valueless-item-added' | 'member-added' | 'member-removed' }
>;

export type BrnToggleGroupCommand<Value, Cause, Member> =
	| { readonly type: 'notify-members-disabled'; readonly members: readonly Member[]; readonly disabled: boolean }
	| {
			readonly type: 'propose-value';
			readonly value: readonly Value[];
			readonly cause: Cause;
			readonly settle: BrnToggleGroupSettle | null;
	  }
	| { readonly type: 'settle-item'; readonly settle: BrnToggleGroupSettle }
	| { readonly type: 'warn-valueless-item' };

export type BrnToggleGroupDecision = BrnDecision | 'proposed' | 'blocked';

export interface BrnToggleGroupResult {
	readonly decision: BrnToggleGroupDecision;
}

export interface BrnToggleGroupStep<Value, Cause, Member> {
	readonly state: BrnToggleGroupState<Member>;
	readonly commands: readonly BrnToggleGroupCommand<Value, Cause, Member>[];
	readonly result: BrnToggleGroupResult;
}

export const BRN_TOGGLE_GROUP_MULTIPLE = false;
export const BRN_TOGGLE_GROUP_NULLABLE = true;
export const BRN_TOGGLE_GROUP_LOOP_FOCUS = true;

export function brnInitialToggleGroupState<Member>(settings: BrnToggleGroupSettings): BrnToggleGroupState<Member> {
	return { kind: 'live', multiple: settings.multiple, nullable: settings.nullable, warned: false, members: [] };
}
