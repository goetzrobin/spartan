import type { BrnDecision } from '@spartan-ng/brain/core';

export type BrnRadioWaitKind = 'frame' | 'animations';

export interface BrnRadioWait {
	readonly kind: BrnRadioWaitKind;
	readonly change: number;
}

export interface BrnRadioPresence<Presence> {
	readonly presence: Presence;
	readonly keepMounted: boolean;
}

export interface BrnRadioParts<Indicator, Presence, Button> {
	readonly change: number;
	readonly disabled: boolean;
	readonly itemDisabled: boolean;
	readonly indicators: readonly Indicator[];
	readonly presences: readonly BrnRadioPresence<Presence>[];
	readonly buttons: readonly Button[];
}

export type BrnRadioState<Indicator, Presence, Button> =
	| ({ readonly kind: 'configuring' } & BrnRadioParts<Indicator, Presence, Button>)
	| ({ readonly kind: 'unchecked' } & BrnRadioParts<Indicator, Presence, Button>)
	| ({ readonly kind: 'entering' } & BrnRadioParts<Indicator, Presence, Button>)
	| ({ readonly kind: 'checked' } & BrnRadioParts<Indicator, Presence, Button>)
	| ({ readonly kind: 'leaving' } & BrnRadioParts<Indicator, Presence, Button>)
	| { readonly kind: 'destroyed' };

export type BrnRadioEvent<Indicator, Presence, Button> =
	| { readonly type: 'initialised'; readonly checked: boolean; readonly disabled: boolean }
	| { readonly type: 'display-changed'; readonly checked: boolean; readonly disabled: boolean }
	| { readonly type: 'button-attached'; readonly button: Button }
	| { readonly type: 'button-detached'; readonly button: Button }
	| { readonly type: 'indicator-attached'; readonly indicator: Indicator }
	| { readonly type: 'indicator-detached'; readonly indicator: Indicator }
	| { readonly type: 'presence-attached'; readonly presence: Presence; readonly keepMounted: boolean }
	| { readonly type: 'keep-mounted-input-changed'; readonly presence: Presence; readonly keepMounted: boolean }
	| { readonly type: 'presence-detached'; readonly presence: Presence }
	| { readonly type: 'wait-ended'; readonly wait: BrnRadioWait }
	| { readonly type: 'id-changed' }
	| { readonly type: 'item-disabled-changed'; readonly disabled: boolean }
	| { readonly type: 'destroyed' };

export type BrnRadioOutsideEvent = never;

export type BrnRadioCommand<Indicator, Presence, Button> =
	| { readonly type: 'mount-indicator'; readonly presence: Presence }
	| { readonly type: 'unmount-indicator'; readonly presence: Presence }
	| { readonly type: 'sync-button'; readonly button: Button; readonly checked: boolean; readonly disabled: boolean }
	| { readonly type: 'sync-tab-stop' }
	| { readonly type: 'announce-button-id'; readonly button: Button }
	| { readonly type: 'report-disabled' }
	| { readonly type: 'await-frame'; readonly wait: BrnRadioWait }
	| { readonly type: 'await-animations'; readonly wait: BrnRadioWait; readonly indicator: Indicator | null };

export type BrnRadioDecision = BrnDecision;

export interface BrnRadioResult {
	readonly decision: BrnRadioDecision;
}

export interface BrnRadioStep<Indicator, Presence, Button> {
	readonly state: BrnRadioState<Indicator, Presence, Button>;
	readonly commands: readonly BrnRadioCommand<Indicator, Presence, Button>[];
	readonly result: BrnRadioResult;
}

export function brnRadioDisabled<Indicator, Presence, Button>(
	state: BrnRadioState<Indicator, Presence, Button>,
): boolean {
	switch (state.kind) {
		case 'configuring':
		case 'unchecked':
		case 'entering':
		case 'checked':
		case 'leaving': {
			return state.disabled || state.itemDisabled;
		}
		case 'destroyed': {
			return false;
		}
	}
}

export function brnInitialRadioState<Indicator, Presence, Button>(): BrnRadioState<Indicator, Presence, Button> {
	return {
		kind: 'configuring',
		change: 0,
		disabled: false,
		itemDisabled: false,
		indicators: [],
		presences: [],
		buttons: [],
	};
}
