import { type BrnMs, brnMs } from '@spartan-ng/brain/core/pure';

export type BrnComboboxLiveRegionState =
	{ readonly kind: 'quiet' } | { readonly kind: 'marked' } | { readonly kind: 'gone' };

export type BrnComboboxLiveRegionEvent =
	| { readonly type: 'region-mounted'; readonly hasText: boolean }
	| { readonly type: 'marker-elapsed' }
	| { readonly type: 'region-destroyed' };

export type BrnComboboxLiveRegionOutsideEvent = never;

export type BrnComboboxLiveRegionCommand =
	| { readonly type: 'mark-text' }
	| { readonly type: 'unmark-text' }
	| { readonly type: 'start-timer'; readonly duration: BrnMs }
	| { readonly type: 'cancel-timer' };

export interface BrnComboboxLiveRegionStep {
	readonly state: BrnComboboxLiveRegionState;
	readonly commands: readonly BrnComboboxLiveRegionCommand[];
	readonly result: null;
}

export const BRN_COMBOBOX_LIVE_REGION_RESET_DELAY: BrnMs = brnMs(200);

export const BRN_COMBOBOX_LIVE_REGION_QUIET: BrnComboboxLiveRegionState = { kind: 'quiet' };

function stepped(
	state: BrnComboboxLiveRegionState,
	commands: readonly BrnComboboxLiveRegionCommand[] = [],
): BrnComboboxLiveRegionStep {
	return { state, commands, result: null };
}

function quiet(state: BrnComboboxLiveRegionState, event: BrnComboboxLiveRegionEvent): BrnComboboxLiveRegionStep {
	switch (event.type) {
		case 'region-mounted': {
			if (!event.hasText) return stepped(state);
			return stepped({ kind: 'marked' }, [
				{ type: 'mark-text' },
				{ type: 'start-timer', duration: BRN_COMBOBOX_LIVE_REGION_RESET_DELAY },
			]);
		}
		case 'marker-elapsed': {
			return stepped(state);
		}
		case 'region-destroyed': {
			return stepped({ kind: 'gone' });
		}
	}
}

function marked(state: BrnComboboxLiveRegionState, event: BrnComboboxLiveRegionEvent): BrnComboboxLiveRegionStep {
	switch (event.type) {
		case 'region-mounted': {
			return stepped(state);
		}
		case 'marker-elapsed': {
			return stepped(BRN_COMBOBOX_LIVE_REGION_QUIET, [{ type: 'unmark-text' }]);
		}
		case 'region-destroyed': {
			return stepped({ kind: 'gone' }, [{ type: 'cancel-timer' }, { type: 'unmark-text' }]);
		}
	}
}

export function nextBrnComboboxLiveRegion(
	state: BrnComboboxLiveRegionState,
	event: BrnComboboxLiveRegionEvent,
): BrnComboboxLiveRegionStep {
	switch (state.kind) {
		case 'quiet': {
			return quiet(state, event);
		}
		case 'marked': {
			return marked(state, event);
		}
		case 'gone': {
			return stepped(state);
		}
	}
}
