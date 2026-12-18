export type BrnPopoverSwipeGuardState =
	{ readonly kind: 'idle' } | { readonly kind: 'swiping' } | { readonly kind: 'awaiting-release-click' };

export type BrnPopoverSwipeGuardEvent =
	| { readonly type: 'swipe-started' }
	| { readonly type: 'swipe-finished' }
	| { readonly type: 'pointer-pressed' }
	| { readonly type: 'clicked'; readonly release: boolean }
	| { readonly type: 'guard-removed' };

export type BrnPopoverSwipeGuardOutsideEvent = BrnPopoverSwipeGuardEvent;

export interface BrnPopoverSwipeGuardStep {
	readonly state: BrnPopoverSwipeGuardState;
	readonly commands: readonly never[];
}

export function brnInitialSwipeGuard(): BrnPopoverSwipeGuardState {
	return { kind: 'idle' };
}

function to(kind: BrnPopoverSwipeGuardState['kind']): BrnPopoverSwipeGuardStep {
	return { state: { kind }, commands: [] };
}

function whileAwaiting(event: BrnPopoverSwipeGuardEvent): BrnPopoverSwipeGuardStep {
	switch (event.type) {
		case 'swipe-started': {
			return to('swiping');
		}
		case 'swipe-finished': {
			return to('awaiting-release-click');
		}
		case 'clicked': {
			return to(event.release ? 'awaiting-release-click' : 'idle');
		}
		case 'pointer-pressed':
		case 'guard-removed': {
			return to('idle');
		}
	}
}

function whileSwiping(event: BrnPopoverSwipeGuardEvent): BrnPopoverSwipeGuardStep {
	switch (event.type) {
		case 'swipe-finished': {
			return to('awaiting-release-click');
		}
		case 'guard-removed': {
			return to('idle');
		}
		case 'swipe-started':
		case 'pointer-pressed':
		case 'clicked': {
			return to('swiping');
		}
	}
}

function whileIdle(event: BrnPopoverSwipeGuardEvent): BrnPopoverSwipeGuardStep {
	switch (event.type) {
		case 'swipe-started': {
			return to('swiping');
		}
		case 'swipe-finished':
		case 'pointer-pressed':
		case 'clicked':
		case 'guard-removed': {
			return to('idle');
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
			return whileSwiping(event);
		}
		case 'awaiting-release-click': {
			return whileAwaiting(event);
		}
	}
}

export function brnSwipeGuardAllowsOutsidePress(state: BrnPopoverSwipeGuardState): boolean {
	return state.kind === 'idle';
}
