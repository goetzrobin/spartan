export type BrnToggleControl = 'controlled' | 'uncontrolled';
export type BrnToggleSeed = 'default' | 'form';
export type BrnToggleDataState = 'on' | 'off';

export interface BrnToggleForm<Change, Touched> {
	readonly disabled: boolean;
	readonly change: Change | null;
	readonly touched: Touched | null;
}

export interface BrnToggleValues<Change, Touched> {
	readonly pressed: boolean;
	readonly control: BrnToggleControl;
	readonly disabled: boolean;
	readonly asks: number;
	readonly form: BrnToggleForm<Change, Touched>;
}

export type BrnToggleState<Change, Touched> =
	| (BrnToggleValues<Change, Touched> & { readonly kind: 'unbound'; readonly seed: BrnToggleSeed })
	| (BrnToggleValues<Change, Touched> & { readonly kind: 'resting' })
	| (BrnToggleValues<Change, Touched> & { readonly kind: 'asking'; readonly next: boolean });

export type BrnToggleEvent<Change, Touched> =
	| { readonly type: 'inputs-bound' }
	| { readonly type: 'pressed-input-changed'; readonly value: boolean | undefined }
	| { readonly type: 'default-pressed-input-changed'; readonly value: boolean }
	| { readonly type: 'disabled-input-changed'; readonly value: boolean }
	| { readonly type: 'activated' }
	| { readonly type: 'program-toggle' }
	| { readonly type: 'change-cancelled'; readonly ask: number }
	| { readonly type: 'change-answered'; readonly ask: number }
	| { readonly type: 'form-value-written'; readonly value: unknown }
	| { readonly type: 'form-disabled-changed'; readonly disabled: boolean }
	| { readonly type: 'form-change-registered'; readonly listener: Change }
	| { readonly type: 'form-touched-registered'; readonly listener: Touched }
	| { readonly type: 'blurred' };

export type BrnToggleOutsideEvent = never;

export type BrnToggleCommand<Change, Touched> =
	| { readonly type: 'ask-change'; readonly ask: number; readonly pressed: boolean }
	| { readonly type: 'emit-pressed-change'; readonly pressed: boolean }
	| { readonly type: 'report-form-change'; readonly to: Change; readonly pressed: boolean }
	| { readonly type: 'report-form-touched'; readonly to: Touched };

export interface BrnToggleStep<Change, Touched> {
	readonly state: BrnToggleState<Change, Touched>;
	readonly commands: readonly BrnToggleCommand<Change, Touched>[];
}

export const BRN_TOGGLE_INITIAL_STATE: BrnToggleState<never, never> = {
	kind: 'unbound',
	seed: 'default',
	pressed: false,
	control: 'uncontrolled',
	disabled: false,
	asks: 0,
	form: { disabled: false, change: null, touched: null },
};
