export type BrnLabelableDecision = 'accepted' | 'ignored';

export interface BrnLabelableControl {
	readonly source: string;
	readonly id: string;
}

export type BrnLabelableLabel = { readonly kind: 'none' } | { readonly kind: 'registered'; readonly id: string };

export interface BrnLabelableState {
	readonly controls: readonly BrnLabelableControl[];
	readonly label: BrnLabelableLabel;
	readonly messages: readonly string[];
}

export type BrnLabelableEvent =
	| { readonly type: 'control-id-registered'; readonly source: string; readonly id: string }
	| { readonly type: 'control-id-unregistered'; readonly source: string }
	| { readonly type: 'label-registered'; readonly id: string }
	| { readonly type: 'label-unregistered'; readonly id: string }
	| { readonly type: 'message-registered'; readonly id: string }
	| { readonly type: 'message-unregistered'; readonly id: string };

export type BrnLabelableOutsideEvent = BrnLabelableEvent;

export interface BrnLabelableResult {
	readonly decision: BrnLabelableDecision;
}

export interface BrnLabelableStep {
	readonly state: BrnLabelableState;
	readonly commands: readonly never[];
	readonly result: BrnLabelableResult;
}

export const BRN_LABELABLE_EMPTY: BrnLabelableState = { controls: [], label: { kind: 'none' }, messages: [] };

const ACCEPTED: BrnLabelableResult = { decision: 'accepted' };
const IGNORED: BrnLabelableResult = { decision: 'ignored' };

function stay(state: BrnLabelableState): BrnLabelableStep {
	return { state, commands: [], result: IGNORED };
}

function moved(state: BrnLabelableState): BrnLabelableStep {
	return { state, commands: [], result: ACCEPTED };
}

function controlRegistered(state: BrnLabelableState, source: string, id: string): BrnLabelableStep {
	const known = state.controls.find((control) => control.source === source);
	if (known === undefined) return moved({ ...state, controls: [...state.controls, { source, id }] });
	if (known.id === id) return stay(state);
	return moved({
		...state,
		controls: state.controls.map((control) => (control.source === source ? { source, id } : control)),
	});
}

export function nextBrnLabelableState(state: BrnLabelableState, event: BrnLabelableEvent): BrnLabelableStep {
	switch (event.type) {
		case 'control-id-registered': {
			return controlRegistered(state, event.source, event.id);
		}
		case 'control-id-unregistered': {
			if (!state.controls.some((control) => control.source === event.source)) return stay(state);
			return moved({ ...state, controls: state.controls.filter((control) => control.source !== event.source) });
		}
		case 'label-registered': {
			if (state.label.kind === 'registered' && state.label.id === event.id) return stay(state);
			return moved({ ...state, label: { kind: 'registered', id: event.id } });
		}
		case 'label-unregistered': {
			if (state.label.kind === 'none' || state.label.id !== event.id) return stay(state);
			return moved({ ...state, label: { kind: 'none' } });
		}
		case 'message-registered': {
			if (state.messages.includes(event.id)) return stay(state);
			return moved({ ...state, messages: [...state.messages, event.id] });
		}
		case 'message-unregistered': {
			if (!state.messages.includes(event.id)) return stay(state);
			return moved({ ...state, messages: state.messages.filter((id) => id !== event.id) });
		}
	}
}

export function brnLabelableControlId(state: BrnLabelableState): string | null {
	return state.controls[0]?.id ?? null;
}

export function brnLabelableLabelId(state: BrnLabelableState): string | null {
	switch (state.label.kind) {
		case 'none': {
			return null;
		}
		case 'registered': {
			return state.label.id;
		}
	}
}

function idsOf(list: string | null): readonly string[] {
	return list === null ? [] : list.split(/\s+/).filter((id) => id.length > 0);
}

export function brnLabelableDescribedBy(
	own: string | null,
	inherited: readonly string[],
	state: BrnLabelableState,
): string | null {
	const ids = [...new Set([...idsOf(own), ...inherited, ...state.messages])];
	return ids.length === 0 ? null : ids.join(' ');
}
