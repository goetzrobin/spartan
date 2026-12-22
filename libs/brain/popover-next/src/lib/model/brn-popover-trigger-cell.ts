import type { BrnPressInput, BrnTriggerId } from './brn-popover-model';

export type BrnTriggerRenamedBy = 'trigger' | 'owner';

export type BrnTriggerLink<Owner, Link> =
	| { readonly kind: 'unregistered' }
	| {
			readonly kind: 'registering';
			readonly owner: Owner;
			readonly id: BrnTriggerId;
			readonly namedBy: BrnTriggerRenamedBy;
	  }
	| { readonly kind: 'registered'; readonly owner: Owner; readonly id: BrnTriggerId; readonly link: Link };

/** A screen reader press that opened at its pointerdown, until the click that follows it. */
export type BrnTriggerCellPress = 'none' | 'virtual';

/** Whether a click was the trailing click of a virtual press, already handled at its pointerdown. */
export type BrnTriggerCellClick = 'free' | 'consumed';

export interface BrnTriggerCellState<Owner, Link> {
	readonly registration: BrnTriggerLink<Owner, Link>;
	readonly lastInput: BrnPressInput;
	readonly press: BrnTriggerCellPress;
}

export type BrnTriggerCellEvent<Owner, Link> =
	| { readonly type: 'register'; readonly owner: Owner; readonly id: BrnTriggerId }
	| { readonly type: 'linked'; readonly id: BrnTriggerId; readonly link: Link }
	| { readonly type: 'rename'; readonly id: BrnTriggerId; readonly by: BrnTriggerRenamedBy }
	| { readonly type: 'payload-changed' }
	| { readonly type: 'unregister' }
	| { readonly type: 'pointer-down'; readonly input: BrnPressInput }
	| { readonly type: 'virtual-press' }
	| { readonly type: 'key-down' }
	| { readonly type: 'clicked' };

export type BrnTriggerCellOutsideEvent = never;

export type BrnTriggerCellCommand<Owner, Link> =
	| { readonly type: 'link'; readonly owner: Owner; readonly id: BrnTriggerId }
	| {
			readonly type: 'relink';
			readonly link: Link;
			readonly id: BrnTriggerId;
			readonly by: BrnTriggerRenamedBy;
	  }
	| { readonly type: 'notify-payload'; readonly link: Link }
	| { readonly type: 'unlink'; readonly link: Link };

export interface BrnTriggerCellStep<Owner, Link> {
	readonly state: BrnTriggerCellState<Owner, Link>;
	readonly commands: readonly BrnTriggerCellCommand<Owner, Link>[];
	readonly result: BrnTriggerCellClick;
}

export function brnInitialTriggerCell<Owner, Link>(): BrnTriggerCellState<Owner, Link> {
	return { registration: { kind: 'unregistered' }, lastInput: 'mouse', press: 'none' };
}

function step<Owner, Link>(
	state: BrnTriggerCellState<Owner, Link>,
	registration: BrnTriggerLink<Owner, Link>,
	commands: readonly BrnTriggerCellCommand<Owner, Link>[] = [],
): BrnTriggerCellStep<Owner, Link> {
	return { state: registration === state.registration ? state : { ...state, registration }, commands, result: 'free' };
}

function linked<Owner, Link>(
	state: BrnTriggerCellState<Owner, Link>,
	event: Extract<BrnTriggerCellEvent<Owner, Link>, { type: 'linked' }>,
): BrnTriggerCellStep<Owner, Link> {
	const registration = state.registration;
	switch (registration.kind) {
		case 'unregistered':
		case 'registered': {
			return step(state, registration, [{ type: 'unlink', link: event.link }]);
		}
		case 'registering': {
			if (registration.id !== event.id) {
				return step(state, registration, [
					{ type: 'relink', link: event.link, id: registration.id, by: registration.namedBy },
				]);
			}
			return step(state, { kind: 'registered', owner: registration.owner, id: registration.id, link: event.link });
		}
	}
}

function registering<Owner, Link>(
	state: BrnTriggerCellState<Owner, Link>,
	registration: Extract<BrnTriggerLink<Owner, Link>, { kind: 'registering' }>,
	event: Exclude<
		BrnTriggerCellEvent<Owner, Link>,
		{ type: 'linked' | 'pointer-down' | 'virtual-press' | 'key-down' | 'clicked' }
	>,
): BrnTriggerCellStep<Owner, Link> {
	switch (event.type) {
		case 'register':
		case 'payload-changed': {
			return step(state, registration);
		}
		case 'rename': {
			if (event.id === registration.id) return step(state, registration);
			return step(state, { ...registration, id: event.id, namedBy: event.by });
		}
		case 'unregister': {
			return step(state, { kind: 'unregistered' });
		}
	}
}

function registered<Owner, Link>(
	state: BrnTriggerCellState<Owner, Link>,
	registration: Extract<BrnTriggerLink<Owner, Link>, { kind: 'registered' }>,
	event: Exclude<
		BrnTriggerCellEvent<Owner, Link>,
		{ type: 'linked' | 'pointer-down' | 'virtual-press' | 'key-down' | 'clicked' }
	>,
): BrnTriggerCellStep<Owner, Link> {
	switch (event.type) {
		case 'register': {
			return step(state, registration);
		}
		case 'rename': {
			if (event.id === registration.id) return step(state, registration);
			return step(state, { kind: 'registering', owner: registration.owner, id: event.id, namedBy: event.by }, [
				{ type: 'relink', link: registration.link, id: event.id, by: event.by },
			]);
		}
		case 'payload-changed': {
			return step(state, registration, [{ type: 'notify-payload', link: registration.link }]);
		}
		case 'unregister': {
			return step(state, { kind: 'unregistered' }, [{ type: 'unlink', link: registration.link }]);
		}
	}
}

function lifecycle<Owner, Link>(
	state: BrnTriggerCellState<Owner, Link>,
	event: Exclude<
		BrnTriggerCellEvent<Owner, Link>,
		{ type: 'linked' | 'pointer-down' | 'virtual-press' | 'key-down' | 'clicked' }
	>,
): BrnTriggerCellStep<Owner, Link> {
	const registration = state.registration;
	switch (registration.kind) {
		case 'unregistered': {
			if (event.type !== 'register') return step(state, registration);
			return step(state, { kind: 'registering', owner: event.owner, id: event.id, namedBy: 'trigger' }, [
				{ type: 'link', owner: event.owner, id: event.id },
			]);
		}
		case 'registering': {
			return registering(state, registration, event);
		}
		case 'registered': {
			return registered(state, registration, event);
		}
	}
}

export function nextBrnTriggerCell<Owner, Link>(
	state: BrnTriggerCellState<Owner, Link>,
	event: BrnTriggerCellEvent<Owner, Link>,
): BrnTriggerCellStep<Owner, Link> {
	switch (event.type) {
		case 'pointer-down': {
			return { state: { ...state, lastInput: event.input, press: 'none' }, commands: [], result: 'free' };
		}
		case 'virtual-press': {
			return { state: { ...state, lastInput: 'keyboard', press: 'virtual' }, commands: [], result: 'free' };
		}
		case 'key-down': {
			return { state: state.press === 'none' ? state : { ...state, press: 'none' }, commands: [], result: 'free' };
		}
		case 'clicked': {
			const result = state.press === 'virtual' ? 'consumed' : 'free';
			return { state: state.press === 'none' ? state : { ...state, press: 'none' }, commands: [], result };
		}
		case 'linked': {
			return linked(state, event);
		}
		case 'register':
		case 'rename':
		case 'payload-changed':
		case 'unregister': {
			return lifecycle(state, event);
		}
	}
}

export function brnTriggerCellOwner<Owner, Link>(state: BrnTriggerCellState<Owner, Link>): Owner | null {
	const registration = state.registration;
	switch (registration.kind) {
		case 'unregistered': {
			return null;
		}
		case 'registering':
		case 'registered': {
			return registration.owner;
		}
	}
}

export function brnTriggerCellId<Owner, Link>(state: BrnTriggerCellState<Owner, Link>): BrnTriggerId | null {
	const registration = state.registration;
	switch (registration.kind) {
		case 'unregistered': {
			return null;
		}
		case 'registering':
		case 'registered': {
			return registration.id;
		}
	}
}
