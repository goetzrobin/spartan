export type BrnCloseWatchState<Watcher> =
	| { readonly kind: 'idle' }
	| { readonly kind: 'arming' }
	| { readonly kind: 'armed'; readonly watcher: Watcher }
	| { readonly kind: 'spent' };

export type BrnCloseWatchEvent<Watcher> =
	| { readonly type: 'entered'; readonly wanted: boolean }
	| { readonly type: 'armed'; readonly watcher: Watcher }
	| { readonly type: 'unavailable' }
	| { readonly type: 'request-answered'; readonly kept: boolean }
	| { readonly type: 'watcher-closed' }
	| { readonly type: 'left' };

export type BrnCloseWatchOutsideEvent = never;

export type BrnCloseWatchCommand<Watcher> =
	| { readonly type: 'create-watcher' }
	| { readonly type: 'destroy-watcher'; readonly watcher: Watcher }
	| { readonly type: 'request-close' };

export interface BrnCloseWatchStep<Watcher> {
	readonly state: BrnCloseWatchState<Watcher>;
	readonly commands: readonly BrnCloseWatchCommand<Watcher>[];
	readonly result: null;
}

export const BRN_CLOSE_WATCH_IDLE: BrnCloseWatchState<never> = { kind: 'idle' };

function step<Watcher>(
	state: BrnCloseWatchState<Watcher>,
	commands: readonly BrnCloseWatchCommand<Watcher>[] = [],
): BrnCloseWatchStep<Watcher> {
	return { state, commands, result: null };
}

function left<Watcher>(state: BrnCloseWatchState<Watcher>): BrnCloseWatchStep<Watcher> {
	switch (state.kind) {
		case 'armed': {
			return step(BRN_CLOSE_WATCH_IDLE, [{ type: 'destroy-watcher', watcher: state.watcher }]);
		}
		case 'idle':
		case 'arming':
		case 'spent': {
			return step(BRN_CLOSE_WATCH_IDLE);
		}
	}
}

function armed<Watcher>(state: BrnCloseWatchState<Watcher>, watcher: Watcher): BrnCloseWatchStep<Watcher> {
	switch (state.kind) {
		case 'arming': {
			return step({ kind: 'armed', watcher });
		}
		case 'idle':
		case 'armed':
		case 'spent': {
			return step(state, [{ type: 'destroy-watcher', watcher }]);
		}
	}
}

function answered<Watcher>(state: BrnCloseWatchState<Watcher>, kept: boolean): BrnCloseWatchStep<Watcher> {
	switch (state.kind) {
		case 'armed': {
			return kept ? step(state) : step({ kind: 'spent' });
		}
		case 'idle':
		case 'arming':
		case 'spent': {
			return step(state);
		}
	}
}

export function nextBrnCloseWatch<Watcher>(
	state: BrnCloseWatchState<Watcher>,
	event: BrnCloseWatchEvent<Watcher>,
): BrnCloseWatchStep<Watcher> {
	switch (event.type) {
		case 'entered': {
			return state.kind === 'idle' && event.wanted
				? step({ kind: 'arming' }, [{ type: 'create-watcher' }])
				: step(state);
		}
		case 'watcher-closed': {
			return state.kind === 'armed' ? step({ kind: 'spent' }, [{ type: 'request-close' }]) : step(state);
		}
		case 'armed': {
			return armed(state, event.watcher);
		}
		case 'unavailable': {
			return state.kind === 'arming' ? step(BRN_CLOSE_WATCH_IDLE) : step(state);
		}
		case 'request-answered': {
			return answered(state, event.kept);
		}
		case 'left': {
			return left(state);
		}
	}
}

export function brnCloseWatchArmed<Watcher>(state: BrnCloseWatchState<Watcher>): boolean {
	switch (state.kind) {
		case 'armed': {
			return true;
		}
		case 'idle':
		case 'arming':
		case 'spent': {
			return false;
		}
	}
}
