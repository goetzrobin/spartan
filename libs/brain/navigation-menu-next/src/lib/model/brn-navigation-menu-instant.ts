export type BrnNavigationMenuInstantState =
	| { readonly kind: 'closed'; readonly step: number }
	| { readonly kind: 'animated'; readonly step: number }
	| { readonly kind: 'mounting'; readonly step: number }
	| { readonly kind: 'resizing'; readonly step: number };

export type BrnNavigationMenuInstantEvent =
	| { readonly type: 'shown-changed'; readonly to: unknown }
	| { readonly type: 'popup-mounted' }
	| { readonly type: 'window-resized' }
	| { readonly type: 'frame-painted'; readonly step: number }
	| { readonly type: 'resize-settled'; readonly step: number };

export type BrnNavigationMenuInstantCommand =
	| { readonly type: 'await-frame'; readonly step: number }
	| { readonly type: 'await-resize-settled'; readonly step: number };

export interface BrnNavigationMenuInstantStep {
	readonly state: BrnNavigationMenuInstantState;
	readonly commands: readonly BrnNavigationMenuInstantCommand[];
}

export function initialBrnNavigationMenuInstant(): BrnNavigationMenuInstantState {
	return { kind: 'closed', step: 0 };
}

function unchanged(state: BrnNavigationMenuInstantState): BrnNavigationMenuInstantStep {
	return { state, commands: [] };
}

function mounting(state: BrnNavigationMenuInstantState): BrnNavigationMenuInstantStep {
	const step = state.step + 1;
	return { state: { kind: 'mounting', step }, commands: [{ type: 'await-frame', step }] };
}

function resizing(state: BrnNavigationMenuInstantState): BrnNavigationMenuInstantStep {
	const step = state.step + 1;
	return {
		state: { kind: 'resizing', step },
		commands: [{ type: 'await-resize-settled', step }],
	};
}

function fromClosed(
	state: Extract<BrnNavigationMenuInstantState, { kind: 'closed' }>,
	event: BrnNavigationMenuInstantEvent,
): BrnNavigationMenuInstantStep {
	switch (event.type) {
		case 'shown-changed': {
			return event.to === null ? unchanged(state) : unchanged({ kind: 'animated', step: state.step });
		}
		case 'popup-mounted':
		case 'window-resized':
		case 'frame-painted':
		case 'resize-settled': {
			return unchanged(state);
		}
	}
}

function fromOpen(
	state: Exclude<BrnNavigationMenuInstantState, { kind: 'closed' }>,
	event: BrnNavigationMenuInstantEvent,
): BrnNavigationMenuInstantStep {
	switch (event.type) {
		case 'shown-changed': {
			return event.to === null ? unchanged({ kind: 'closed', step: state.step }) : unchanged(state);
		}
		case 'popup-mounted': {
			return mounting(state);
		}
		case 'window-resized': {
			return resizing(state);
		}
		case 'frame-painted': {
			return state.kind === 'mounting' && state.step === event.step
				? unchanged({ kind: 'animated', step: state.step })
				: unchanged(state);
		}
		case 'resize-settled': {
			return state.kind === 'resizing' && state.step === event.step
				? unchanged({ kind: 'animated', step: state.step })
				: unchanged(state);
		}
	}
}

export function nextBrnNavigationMenuInstant(
	state: BrnNavigationMenuInstantState,
	event: BrnNavigationMenuInstantEvent,
): BrnNavigationMenuInstantStep {
	switch (state.kind) {
		case 'closed': {
			return fromClosed(state, event);
		}
		case 'animated':
		case 'mounting':
		case 'resizing': {
			return fromOpen(state, event);
		}
	}
}

export function brnNavigationMenuIsInstant(state: BrnNavigationMenuInstantState): boolean {
	switch (state.kind) {
		case 'closed':
		case 'animated': {
			return false;
		}
		case 'mounting':
		case 'resizing': {
			return true;
		}
	}
}
