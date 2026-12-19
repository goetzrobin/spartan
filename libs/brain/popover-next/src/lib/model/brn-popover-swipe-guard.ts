export type BrnPopoverSwipeGuardSource = string;

export type BrnPopoverSwipeGuardState =
	| { readonly kind: 'idle' }
	| { readonly kind: 'swiping'; readonly source: BrnPopoverSwipeGuardSource }
	| { readonly kind: 'awaiting-release-click'; readonly source: BrnPopoverSwipeGuardSource };

export type BrnPopoverSwipeGuardEvent =
	| { readonly type: 'swipe-started'; readonly source: BrnPopoverSwipeGuardSource }
	| { readonly type: 'swipe-finished'; readonly source: BrnPopoverSwipeGuardSource }
	| { readonly type: 'pointer-pressed' }
	| { readonly type: 'clicked'; readonly release: boolean }
	| { readonly type: 'guard-removed'; readonly source: BrnPopoverSwipeGuardSource };

export type BrnPopoverSwipeGuardOutsideEvent = BrnPopoverSwipeGuardEvent;

export interface BrnPopoverSwipeGuardStep {
	readonly state: BrnPopoverSwipeGuardState;
	readonly commands: readonly never[];
}

type Guarding = Exclude<BrnPopoverSwipeGuardState, { readonly kind: 'idle' }>;

const IDLE: BrnPopoverSwipeGuardState = { kind: 'idle' };

export function brnInitialSwipeGuard(): BrnPopoverSwipeGuardState {
	return IDLE;
}

function to(state: BrnPopoverSwipeGuardState): BrnPopoverSwipeGuardStep {
	return { state, commands: [] };
}

function swiping(source: BrnPopoverSwipeGuardSource): BrnPopoverSwipeGuardStep {
	return to({ kind: 'swiping', source });
}

function awaiting(source: BrnPopoverSwipeGuardSource): BrnPopoverSwipeGuardStep {
	return to({ kind: 'awaiting-release-click', source });
}

function removed(state: Guarding, source: BrnPopoverSwipeGuardSource): BrnPopoverSwipeGuardStep {
	return to(state.source === source ? IDLE : state);
}

function whileAwaiting(
	state: Extract<BrnPopoverSwipeGuardState, { readonly kind: 'awaiting-release-click' }>,
	event: BrnPopoverSwipeGuardEvent,
): BrnPopoverSwipeGuardStep {
	switch (event.type) {
		case 'swipe-started': {
			return swiping(event.source);
		}
		case 'swipe-finished': {
			return to(state);
		}
		case 'clicked': {
			return to(event.release ? state : IDLE);
		}
		case 'pointer-pressed': {
			return to(IDLE);
		}
		case 'guard-removed': {
			return removed(state, event.source);
		}
	}
}

function whileSwiping(
	state: Extract<BrnPopoverSwipeGuardState, { readonly kind: 'swiping' }>,
	event: BrnPopoverSwipeGuardEvent,
): BrnPopoverSwipeGuardStep {
	switch (event.type) {
		case 'swipe-started': {
			return swiping(event.source);
		}
		case 'swipe-finished': {
			return event.source === state.source ? awaiting(state.source) : to(state);
		}
		case 'guard-removed': {
			return removed(state, event.source);
		}
		case 'pointer-pressed':
		case 'clicked': {
			return to(state);
		}
	}
}

function whileIdle(event: BrnPopoverSwipeGuardEvent): BrnPopoverSwipeGuardStep {
	switch (event.type) {
		case 'swipe-started': {
			return swiping(event.source);
		}
		case 'swipe-finished':
		case 'pointer-pressed':
		case 'clicked':
		case 'guard-removed': {
			return to(IDLE);
		}
	}
}

export function nextBrnSwipeGuard(
	state: BrnPopoverSwipeGuardState,
	event: BrnPopoverSwipeGuardEvent,
): BrnPopoverSwipeGuardStep {
	switch (state.kind) {
		case 'idle': {
			return whileIdle(event);
		}
		case 'swiping': {
			return whileSwiping(state, event);
		}
		case 'awaiting-release-click': {
			return whileAwaiting(state, event);
		}
	}
}

export function brnSwipeGuardAllowsOutsidePress(state: BrnPopoverSwipeGuardState): boolean {
	return state.kind === 'idle';
}
