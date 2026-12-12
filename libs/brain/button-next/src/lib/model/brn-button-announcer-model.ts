import type { BrnDecision } from '@spartan-ng/brain/core';

export type BrnButtonAnnouncerState =
	| { readonly kind: 'idle' }
	| { readonly kind: 'registering'; readonly queue: readonly string[] }
	| { readonly kind: 'ready' }
	| { readonly kind: 'destroyed' };

export type BrnButtonAnnouncerEvent =
	| { readonly type: 'announce'; readonly id: string }
	| { readonly type: 'region-registered' }
	| { readonly type: 'destroyed' };

export type BrnButtonAnnouncerOutsideEvent = never;

export type BrnButtonAnnouncerCommand =
	| { readonly type: 'create-region' }
	| { readonly type: 'append'; readonly id: string }
	| { readonly type: 'remove-region' };

export interface BrnButtonAnnouncerStep {
	readonly state: BrnButtonAnnouncerState;
	readonly commands: readonly BrnButtonAnnouncerCommand[];
	readonly result: BrnDecision;
}

export const BRN_BUTTON_ANNOUNCER_INITIAL_STATE: BrnButtonAnnouncerState = { kind: 'idle' };

function ignored(state: BrnButtonAnnouncerState): BrnButtonAnnouncerStep {
	return { state, commands: [], result: 'ignored' };
}

function destroyed(commands: readonly BrnButtonAnnouncerCommand[]): BrnButtonAnnouncerStep {
	return { state: { kind: 'destroyed' }, commands, result: 'accepted' };
}

function idle(state: BrnButtonAnnouncerState, event: BrnButtonAnnouncerEvent): BrnButtonAnnouncerStep {
	switch (event.type) {
		case 'announce': {
			return {
				state: { kind: 'registering', queue: [event.id] },
				commands: [{ type: 'create-region' }],
				result: 'accepted',
			};
		}
		case 'region-registered': {
			return ignored(state);
		}
		case 'destroyed': {
			return destroyed([]);
		}
	}
}

function registering(queue: readonly string[], event: BrnButtonAnnouncerEvent): BrnButtonAnnouncerStep {
	switch (event.type) {
		case 'announce': {
			return { state: { kind: 'registering', queue: [...queue, event.id] }, commands: [], result: 'accepted' };
		}
		case 'region-registered': {
			return {
				state: { kind: 'ready' },
				commands: queue.map((id) => ({ type: 'append', id })),
				result: 'accepted',
			};
		}
		case 'destroyed': {
			return destroyed([{ type: 'remove-region' }]);
		}
	}
}

function ready(state: BrnButtonAnnouncerState, event: BrnButtonAnnouncerEvent): BrnButtonAnnouncerStep {
	switch (event.type) {
		case 'announce': {
			return { state, commands: [{ type: 'append', id: event.id }], result: 'accepted' };
		}
		case 'region-registered': {
			return ignored(state);
		}
		case 'destroyed': {
			return destroyed([{ type: 'remove-region' }]);
		}
	}
}

export function nextBrnButtonAnnouncerState(
	state: BrnButtonAnnouncerState,
	event: BrnButtonAnnouncerEvent,
): BrnButtonAnnouncerStep {
	switch (state.kind) {
		case 'idle': {
			return idle(state, event);
		}
		case 'registering': {
			return registering(state.queue, event);
		}
		case 'ready': {
			return ready(state, event);
		}
		case 'destroyed': {
			return ignored(state);
		}
	}
}
