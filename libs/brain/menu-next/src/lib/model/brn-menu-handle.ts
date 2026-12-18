export type BrnMenuHandleState<Root> =
	{ readonly kind: 'detached' } | { readonly kind: 'attached'; readonly roots: readonly [Root, ...Root[]] };

export type BrnMenuHandleEvent<Root> =
	{ readonly type: 'root-attached'; readonly root: Root } | { readonly type: 'root-detached'; readonly root: Root };

export type BrnMenuHandleOutsideEvent = never;

export interface BrnMenuHandleStep<Root> {
	readonly state: BrnMenuHandleState<Root>;
	readonly commands: readonly never[];
	readonly result: null;
}

export function brnInitialMenuHandle<Root>(): BrnMenuHandleState<Root> {
	return { kind: 'detached' };
}

function rootsOf<Root>(state: BrnMenuHandleState<Root>): readonly Root[] {
	switch (state.kind) {
		case 'detached': {
			return [];
		}
		case 'attached': {
			return state.roots;
		}
	}
}

function withRoots<Root>(roots: readonly Root[]): BrnMenuHandleState<Root> {
	const [first, ...rest] = roots;
	return first === undefined ? { kind: 'detached' } : { kind: 'attached', roots: [first, ...rest] };
}

export function nextBrnMenuHandle<Root>(
	state: BrnMenuHandleState<Root>,
	event: BrnMenuHandleEvent<Root>,
): BrnMenuHandleStep<Root> {
	const others = rootsOf(state).filter((root) => root !== event.root);
	switch (event.type) {
		case 'root-attached': {
			return { state: withRoots([...others, event.root]), commands: [], result: null };
		}
		case 'root-detached': {
			return { state: withRoots(others), commands: [], result: null };
		}
	}
}

export function brnMenuHandleRoot<Root>(state: BrnMenuHandleState<Root>): Root | null {
	switch (state.kind) {
		case 'detached': {
			return null;
		}
		case 'attached': {
			return state.roots.at(-1) ?? null;
		}
	}
}

export type BrnMenuHandleOpening =
	| { readonly kind: 'by-trigger'; readonly known: boolean }
	| {
			readonly kind: 'unowned';
			readonly triggerCount: number;
			readonly hasAnchor: boolean;
			readonly devMode: boolean;
	  }
	| { readonly kind: 'close' };

export type BrnMenuHandleVerdict = 'go' | 'ignore' | 'unknown-trigger' | 'nothing-to-position';

export function brnMenuHandleVerdict(
	state: BrnMenuHandleState<unknown>,
	opening: BrnMenuHandleOpening,
): BrnMenuHandleVerdict {
	if (state.kind === 'detached') return 'ignore';
	switch (opening.kind) {
		case 'by-trigger': {
			return opening.known ? 'go' : 'unknown-trigger';
		}
		case 'unowned': {
			if (opening.hasAnchor || opening.triggerCount > 0 || !opening.devMode) return 'go';
			return 'nothing-to-position';
		}
		case 'close': {
			return 'go';
		}
	}
}
