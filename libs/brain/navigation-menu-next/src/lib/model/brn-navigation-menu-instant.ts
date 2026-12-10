export type BrnNavigationMenuInstantState =
	| { readonly kind: 'closed'; readonly step: number }
	| { readonly kind: 'animated'; readonly step: number }
	| { readonly kind: 'mounting'; readonly step: number }
	| { readonly kind: 'resizing'; readonly step: number };

export type BrnNavigationMenuInstantEvent =
	| { readonly type: 'opened' }
	| { readonly type: 'closed' }
	| { readonly type: 'popup-mounted'; readonly open: boolean }
	| { readonly type: 'window-resized' }
	| { readonly type: 'mount-settled'; readonly step: number }
	| { readonly type: 'resize-settled'; readonly step: number };

export type BrnNavigationMenuInstantCommand =
	| { readonly type: 'listen-resize' }
	| { readonly type: 'unlisten-resize' }
	| { readonly type: 'await-mount-settled'; readonly step: number }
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

function mounting(state: BrnNavigationMenuInstantState, open: boolean): BrnNavigationMenuInstantStep {
	if (!open) return unchanged(state);
	const step = state.step + 1;
	return { state: { kind: 'mounting', step }, commands: [{ type: 'await-mount-settled', step }] };
}

function mountingBeforeOpened(
	state: Extract<BrnNavigationMenuInstantState, { kind: 'closed' }>,
	open: boolean,
): BrnNavigationMenuInstantStep {
	const step = mounting(state, open);
	return step.state === state ? step : { state: step.state, commands: [{ type: 'listen-resize' }, ...step.commands] };
}

function resizing(state: BrnNavigationMenuInstantState): BrnNavigationMenuInstantStep {
	const step = state.step + 1;
	return { state: { kind: 'resizing', step }, commands: [{ type: 'await-resize-settled', step }] };
}

function settled(
	state: BrnNavigationMenuInstantState,
	waiting: 'mounting' | 'resizing',
	step: number,
): BrnNavigationMenuInstantStep {
	return state.kind === waiting && state.step === step
		? unchanged({ kind: 'animated', step: state.step })
		: unchanged(state);
}

function fromClosed(
	state: Extract<BrnNavigationMenuInstantState, { kind: 'closed' }>,
	event: BrnNavigationMenuInstantEvent,
): BrnNavigationMenuInstantStep {
	switch (event.type) {
		case 'opened': {
			return { state: { kind: 'animated', step: state.step }, commands: [{ type: 'listen-resize' }] };
		}
		case 'popup-mounted': {
			return mountingBeforeOpened(state, event.open);
		}
		case 'closed':
		case 'window-resized':
		case 'mount-settled':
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
		case 'opened': {
			return unchanged(state);
		}
		case 'closed': {
			return { state: { kind: 'closed', step: state.step }, commands: [{ type: 'unlisten-resize' }] };
		}
		case 'popup-mounted': {
			return mounting(state, event.open);
		}
		case 'window-resized': {
			return resizing(state);
		}
		case 'mount-settled': {
			return settled(state, 'mounting', event.step);
		}
		case 'resize-settled': {
			return settled(state, 'resizing', event.step);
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
