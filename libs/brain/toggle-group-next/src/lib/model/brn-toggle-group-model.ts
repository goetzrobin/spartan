export type BrnToggleGroupSettle = (taken: boolean) => void;

export type BrnToggleGroupState =
	| {
			readonly kind: 'live';
			readonly multiple: boolean;
			readonly nullable: boolean;
			readonly warned: boolean;
	  }
	| { readonly kind: 'destroyed' };

export interface BrnToggleGroupSettings {
	readonly multiple: boolean;
	readonly nullable: boolean;
}

export interface BrnToggleGroupContext<Value> {
	readonly value: readonly Value[];
	readonly valueInitialised: boolean;
	equal(a: Value, b: Value): boolean;
}

export type BrnToggleGroupEvent<Value, Cause> =
	| { readonly type: 'multiple-input-changed'; readonly multiple: boolean }
	| { readonly type: 'nullable-input-changed'; readonly nullable: boolean }
	| {
			readonly type: 'item-toggled';
			readonly value: Value;
			readonly pressed: boolean;
			readonly cause: Cause | null;
			readonly settle: BrnToggleGroupSettle | null;
	  }
	| { readonly type: 'valueless-item-added' }
	| { readonly type: 'destroyed' };

export type BrnToggleGroupOutsideEvent<Value, Cause> = Extract<
	BrnToggleGroupEvent<Value, Cause>,
	{ readonly type: 'item-toggled' | 'valueless-item-added' }
>;

export type BrnToggleGroupCommand<Value, Cause> =
	| {
			readonly type: 'propose-value';
			readonly value: readonly Value[];
			readonly cause: Cause | null;
			readonly settle: BrnToggleGroupSettle | null;
	  }
	| { readonly type: 'settle-item'; readonly settle: BrnToggleGroupSettle }
	| { readonly type: 'warn-valueless-item' };

export type BrnToggleGroupDecision = 'proposed' | 'accepted' | 'blocked' | 'ignored';

export interface BrnToggleGroupResult {
	readonly decision: BrnToggleGroupDecision;
}

export interface BrnToggleGroupStep<Value, Cause> {
	readonly state: BrnToggleGroupState;
	readonly commands: readonly BrnToggleGroupCommand<Value, Cause>[];
	readonly result: BrnToggleGroupResult;
}

export const BRN_TOGGLE_GROUP_MULTIPLE = false;
export const BRN_TOGGLE_GROUP_NULLABLE = true;
export const BRN_TOGGLE_GROUP_LOOP_FOCUS = true;

export function brnInitialToggleGroupState(settings: BrnToggleGroupSettings): BrnToggleGroupState {
	return { kind: 'live', multiple: settings.multiple, nullable: settings.nullable, warned: false };
}
