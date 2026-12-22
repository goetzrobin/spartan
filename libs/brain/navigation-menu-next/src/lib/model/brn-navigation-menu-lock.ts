import type { BrnPopoverState, BrnTriggerId } from '@spartan-ng/brain/popover-next';

export type BrnNavigationMenuLockMenu = 'closed' | 'pinned' | 'open';

export type BrnNavigationMenuLockState<L> =
	{ readonly kind: 'free' } | { readonly kind: 'locked'; readonly trigger: BrnTriggerId; readonly target: L };

export type BrnNavigationMenuLockEvent<L> =
	| {
			readonly type: 'pointer-on-trigger';
			readonly trigger: BrnTriggerId;
			readonly target: L;
			readonly menu: BrnNavigationMenuLockMenu;
			readonly owner: boolean;
	  }
	| { readonly type: 'hover-opened'; readonly trigger: BrnTriggerId; readonly target: L }
	| { readonly type: 'popup-entered' }
	| { readonly type: 'trigger-pressed' }
	| { readonly type: 'traversal-ended' }
	| { readonly type: 'closed' }
	| { readonly type: 'scope-taken' }
	| { readonly type: 'trigger-removed'; readonly trigger: BrnTriggerId };

export type BrnNavigationMenuLockOutsideEvent = never;

export type BrnNavigationMenuLockCommand<L> =
	{ readonly type: 'block-pointer'; readonly target: L } | { readonly type: 'restore-pointer'; readonly target: L };

export interface BrnNavigationMenuLockStep<L> {
	readonly state: BrnNavigationMenuLockState<L>;
	readonly commands: readonly BrnNavigationMenuLockCommand<L>[];
	readonly result: null;
}

type Locked<L> = Extract<BrnNavigationMenuLockState<L>, { kind: 'locked' }>;
type OnTrigger<L> = Extract<BrnNavigationMenuLockEvent<L>, { type: 'pointer-on-trigger' }>;

export function initialBrnNavigationMenuLock<L>(): BrnNavigationMenuLockState<L> {
	return { kind: 'free' };
}

function unchanged<L>(state: BrnNavigationMenuLockState<L>): BrnNavigationMenuLockStep<L> {
	return { state, commands: [], result: null };
}

function release<L>(state: Locked<L>): BrnNavigationMenuLockStep<L> {
	return { state: { kind: 'free' }, commands: [{ type: 'restore-pointer', target: state.target }], result: null };
}

function lock<L>(state: BrnNavigationMenuLockState<L>, trigger: BrnTriggerId, target: L): BrnNavigationMenuLockStep<L> {
	const block: BrnNavigationMenuLockCommand<L> = { type: 'block-pointer', target };
	const locked: BrnNavigationMenuLockState<L> = { kind: 'locked', trigger, target };
	switch (state.kind) {
		case 'free': {
			return { state: locked, commands: [block], result: null };
		}
		case 'locked': {
			if (state.trigger === trigger) return unchanged(state);
			return { state: locked, commands: [{ type: 'restore-pointer', target: state.target }, block], result: null };
		}
	}
}

export function brnNavigationMenuLocksOnTrigger(menu: BrnNavigationMenuLockMenu, owner: boolean): boolean {
	switch (menu) {
		case 'closed': {
			return false;
		}
		case 'pinned': {
			return !owner;
		}
		case 'open': {
			return true;
		}
	}
}

export function brnNavigationMenuLockMenu(state: BrnPopoverState): BrnNavigationMenuLockMenu {
	switch (state.kind) {
		case 'open': {
			return state.mode.kind === 'pinned' && state.mode.since !== 'program' ? 'pinned' : 'open';
		}
		case 'closed':
		case 'closing':
		case 'suspended':
		case 'destroyed': {
			return 'closed';
		}
	}
}

export function brnNavigationMenuHoverOpened(state: BrnPopoverState): boolean {
	return state.kind === 'open' && state.mode.kind === 'hovering';
}

function onTrigger<L>(state: BrnNavigationMenuLockState<L>, event: OnTrigger<L>): BrnNavigationMenuLockStep<L> {
	if (brnNavigationMenuLocksOnTrigger(event.menu, event.owner)) return lock(state, event.trigger, event.target);
	return state.kind === 'locked' ? release(state) : unchanged(state);
}

function fromLocked<L>(state: Locked<L>, event: BrnNavigationMenuLockEvent<L>): BrnNavigationMenuLockStep<L> {
	switch (event.type) {
		case 'pointer-on-trigger': {
			return onTrigger(state, event);
		}
		case 'hover-opened': {
			return lock(state, event.trigger, event.target);
		}
		case 'popup-entered':
		case 'trigger-pressed':
		case 'traversal-ended':
		case 'closed': {
			return release(state);
		}
		case 'scope-taken': {
			return { state: { kind: 'free' }, commands: [], result: null };
		}
		case 'trigger-removed': {
			return event.trigger === state.trigger ? release(state) : unchanged(state);
		}
	}
}

function fromFree<L>(
	state: Extract<BrnNavigationMenuLockState<L>, { kind: 'free' }>,
	event: BrnNavigationMenuLockEvent<L>,
): BrnNavigationMenuLockStep<L> {
	switch (event.type) {
		case 'pointer-on-trigger': {
			return onTrigger(state, event);
		}
		case 'hover-opened': {
			return lock(state, event.trigger, event.target);
		}
		case 'popup-entered':
		case 'trigger-pressed':
		case 'traversal-ended':
		case 'closed':
		case 'scope-taken':
		case 'trigger-removed': {
			return unchanged(state);
		}
	}
}

export function nextBrnNavigationMenuLock<L>(
	state: BrnNavigationMenuLockState<L>,
	event: BrnNavigationMenuLockEvent<L>,
): BrnNavigationMenuLockStep<L> {
	switch (state.kind) {
		case 'free': {
			return fromFree(state, event);
		}
		case 'locked': {
			return fromLocked(state, event);
		}
	}
}
