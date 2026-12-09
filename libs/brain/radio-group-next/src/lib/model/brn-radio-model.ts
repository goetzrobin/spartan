export type BrnRadioWaitKind = 'frame' | 'animations';

export interface BrnRadioWait {
	readonly kind: BrnRadioWaitKind;
	readonly change: number;
}

export interface BrnRadioParts<Indicator, Presence> {
	readonly change: number;
	readonly indicators: readonly Indicator[];
	readonly presences: readonly Presence[];
}

export type BrnRadioState<Indicator, Presence> =
	| ({ readonly kind: 'configuring' } & BrnRadioParts<Indicator, Presence>)
	| ({ readonly kind: 'unchecked' } & BrnRadioParts<Indicator, Presence>)
	| ({ readonly kind: 'entering' } & BrnRadioParts<Indicator, Presence>)
	| ({ readonly kind: 'checked' } & BrnRadioParts<Indicator, Presence>)
	| ({ readonly kind: 'leaving' } & BrnRadioParts<Indicator, Presence>)
	| { readonly kind: 'destroyed' };

export type BrnRadioEvent<Indicator, Presence> =
	| { readonly type: 'checked-initialised'; readonly checked: boolean }
	| { readonly type: 'checked-input-changed'; readonly checked: boolean }
	| { readonly type: 'disabled-input-changed' }
	| { readonly type: 'indicator-attached'; readonly indicator: Indicator }
	| { readonly type: 'indicator-detached'; readonly indicator: Indicator }
	| { readonly type: 'presence-attached'; readonly presence: Presence }
	| { readonly type: 'presence-detached'; readonly presence: Presence }
	| { readonly type: 'wait-ended'; readonly wait: BrnRadioWait }
	| { readonly type: 'destroyed' };

export type BrnRadioOutsideEvent = never;

export type BrnRadioCommand<Indicator, Presence> =
	| { readonly type: 'mount-indicator'; readonly presence: Presence }
	| { readonly type: 'unmount-indicator'; readonly presence: Presence }
	| { readonly type: 'sync-tab-stop' }
	| { readonly type: 'await-frame'; readonly wait: BrnRadioWait }
	| { readonly type: 'await-animations'; readonly wait: BrnRadioWait; readonly indicator: Indicator | null };

export type BrnRadioDecision = 'accepted' | 'ignored';

export interface BrnRadioResult {
	readonly decision: BrnRadioDecision;
}

export interface BrnRadioStep<Indicator, Presence> {
	readonly state: BrnRadioState<Indicator, Presence>;
	readonly commands: readonly BrnRadioCommand<Indicator, Presence>[];
	readonly result: BrnRadioResult;
}

export function brnInitialRadioState<Indicator, Presence>(): BrnRadioState<Indicator, Presence> {
	return { kind: 'configuring', change: 0, indicators: [], presences: [] };
}
