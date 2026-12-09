export type BrnLabelableDecision = 'accepted' | 'ignored';

export type BrnLabelableScope = 'field' | 'item';

export type BrnLabelableRole = 'own' | 'governed' | 'group';

export interface BrnLabelableControl {
	readonly source: string;
	readonly id: string;
	readonly role: BrnLabelableRole;
}

export type BrnLabelableLabel = { readonly kind: 'none' } | { readonly kind: 'registered'; readonly id: string };

export type BrnLabelableMessage =
	| { readonly kind: 'description'; readonly id: string }
	| { readonly kind: 'error'; readonly id: string; readonly match: boolean | string };

export interface BrnLabelableState {
	readonly scope: BrnLabelableScope;
	readonly controls: readonly BrnLabelableControl[];
	readonly label: BrnLabelableLabel;
	readonly messages: readonly BrnLabelableMessage[];
}

export type BrnLabelableEvent =
	| { readonly type: 'control-id-registered'; readonly source: string; readonly id: string }
	| {
			readonly type: 'grouped-control-id-registered';
			readonly source: string;
			readonly id: string;
			readonly role: Exclude<BrnLabelableRole, 'own'>;
	  }
	| { readonly type: 'control-id-unregistered'; readonly source: string }
	| { readonly type: 'label-registered'; readonly id: string }
	| { readonly type: 'label-unregistered'; readonly id: string }
	| { readonly type: 'message-registered'; readonly message: BrnLabelableMessage }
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

export const BRN_LABELABLE_EMPTY: BrnLabelableState = {
	scope: 'field',
	controls: [],
	label: { kind: 'none' },
	messages: [],
};

export function brnLabelableInitial(scope: BrnLabelableScope): BrnLabelableState {
	return { ...BRN_LABELABLE_EMPTY, scope };
}

const ACCEPTED: BrnLabelableResult = { decision: 'accepted' };
const IGNORED: BrnLabelableResult = { decision: 'ignored' };

function stay(state: BrnLabelableState): BrnLabelableStep {
	return { state, commands: [], result: IGNORED };
}

function moved(state: BrnLabelableState): BrnLabelableStep {
	return { state, commands: [], result: ACCEPTED };
}

function controlRegistered(state: BrnLabelableState, entry: BrnLabelableControl): BrnLabelableStep {
	const known = state.controls.find((control) => control.source === entry.source);
	if (known === undefined) return moved({ ...state, controls: [...state.controls, entry] });
	if (known.id === entry.id && known.role === entry.role) return stay(state);
	return moved({
		...state,
		controls: state.controls.map((control) => (control.source === entry.source ? entry : control)),
	});
}

function labelTarget(scope: BrnLabelableScope, control: BrnLabelableControl): boolean {
	switch (control.role) {
		case 'own': {
			return true;
		}
		case 'governed': {
			return scope === 'item';
		}
		case 'group': {
			return false;
		}
	}
}

function sameMessage(a: BrnLabelableMessage, b: BrnLabelableMessage): boolean {
	switch (a.kind) {
		case 'description': {
			return b.kind === 'description' && a.id === b.id;
		}
		case 'error': {
			return b.kind === 'error' && a.id === b.id && a.match === b.match;
		}
	}
}

function messageRegistered(state: BrnLabelableState, message: BrnLabelableMessage): BrnLabelableStep {
	const known = state.messages.find((other) => other.id === message.id);
	if (known === undefined) return moved({ ...state, messages: [...state.messages, message] });
	if (sameMessage(known, message)) return stay(state);
	return moved({ ...state, messages: state.messages.map((other) => (other.id === message.id ? message : other)) });
}

export function nextBrnLabelableState(state: BrnLabelableState, event: BrnLabelableEvent): BrnLabelableStep {
	switch (event.type) {
		case 'control-id-registered': {
			return controlRegistered(state, { source: event.source, id: event.id, role: 'own' });
		}
		case 'grouped-control-id-registered': {
			return controlRegistered(state, { source: event.source, id: event.id, role: event.role });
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
			return messageRegistered(state, event.message);
		}
		case 'message-unregistered': {
			if (!state.messages.some((message) => message.id === event.id)) return stay(state);
			return moved({ ...state, messages: state.messages.filter((message) => message.id !== event.id) });
		}
	}
}

export function brnLabelableControlId(state: BrnLabelableState): string | null {
	return state.controls.find((control) => labelTarget(state.scope, control))?.id ?? null;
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

export function brnLabelableMessageIds(
	state: BrnLabelableState,
	shows: (match: boolean | string) => boolean,
): readonly string[] {
	return state.messages.flatMap((message) => {
		switch (message.kind) {
			case 'description': {
				return [message.id];
			}
			case 'error': {
				return shows(message.match) ? [message.id] : [];
			}
		}
	});
}

export function brnLabelableDescribedBy(
	own: string | null,
	inherited: readonly string[],
	messages: readonly string[],
): string | null {
	const ids = [...new Set([...idsOf(own), ...inherited, ...messages])].filter((id) => id.length > 0);
	return ids.length === 0 ? null : ids.join(' ');
}
