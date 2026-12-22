export type BrnRegionFocus<Region> = { readonly kind: 'none' } | { readonly kind: 'held'; readonly region: Region };

export type BrnRegionFocusEvent<Region> =
	| { readonly type: 'region-entered'; readonly region: Region }
	| { readonly type: 'region-left'; readonly region: Region }
	| { readonly type: 'region-removed'; readonly region: Region };

export type BrnRegionFocusOutsideEvent = never;

export type BrnFormControlFocusScope = 'host' | 'registered';

export interface BrnRegionFocusCommand {
	readonly type: 'lose-focus';
}

export interface BrnRegionFocusStep<Region> {
	readonly state: BrnRegionFocus<Region>;
	readonly commands: readonly BrnRegionFocusCommand[];
	readonly result: null;
}

export const BRN_REGION_FOCUS_NONE: { readonly kind: 'none' } = { kind: 'none' };

export function nextBrnRegionFocus<Region>(
	state: BrnRegionFocus<Region>,
	event: BrnRegionFocusEvent<Region>,
	scope: BrnFormControlFocusScope,
): BrnRegionFocusStep<Region> {
	const held = state.kind === 'held' && state.region === event.region;
	switch (event.type) {
		case 'region-entered': {
			return { state: held ? state : { kind: 'held', region: event.region }, commands: [], result: null };
		}
		case 'region-left': {
			return { state: held ? BRN_REGION_FOCUS_NONE : state, commands: [], result: null };
		}
		case 'region-removed': {
			if (!held) return { state, commands: [], result: null };
			const lost: readonly BrnRegionFocusCommand[] = scope === 'registered' ? [{ type: 'lose-focus' }] : [];
			return { state: BRN_REGION_FOCUS_NONE, commands: lost, result: null };
		}
	}
}
