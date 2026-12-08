export type BrnProgressLabelState =
	{ readonly kind: 'unlabelled' } | { readonly kind: 'labelled'; readonly labelId: string };

export type BrnProgressLabelEvent =
	| { readonly type: 'label-added'; readonly labelId: string }
	| { readonly type: 'label-id-changed'; readonly previousId: string; readonly labelId: string }
	| { readonly type: 'label-removed'; readonly labelId: string };

export type BrnProgressLabelOutsideEvent = never;

export type BrnProgressLabelCommand = never;

export interface BrnProgressLabelStep {
	readonly state: BrnProgressLabelState;
	readonly commands: readonly BrnProgressLabelCommand[];
	readonly result: null;
}

export const BRN_PROGRESS_UNLABELLED: BrnProgressLabelState = { kind: 'unlabelled' };

function settled(state: BrnProgressLabelState): BrnProgressLabelStep {
	return { state, commands: [], result: null };
}

function withoutLabel(state: BrnProgressLabelState, labelId: string): BrnProgressLabelState {
	switch (state.kind) {
		case 'unlabelled': {
			return state;
		}
		case 'labelled': {
			return state.labelId === labelId ? BRN_PROGRESS_UNLABELLED : state;
		}
	}
}

export function nextBrnProgressLabelState(
	state: BrnProgressLabelState,
	event: BrnProgressLabelEvent,
): BrnProgressLabelStep {
	switch (event.type) {
		case 'label-added':
		case 'label-id-changed': {
			return settled({ kind: 'labelled', labelId: event.labelId });
		}
		case 'label-removed': {
			return settled(withoutLabel(state, event.labelId));
		}
	}
}

export function brnLabelledBy(state: BrnProgressLabelState, explicit: string | null): string | null {
	if (explicit !== null) return explicit;
	switch (state.kind) {
		case 'unlabelled': {
			return null;
		}
		case 'labelled': {
			return state.labelId;
		}
	}
}
