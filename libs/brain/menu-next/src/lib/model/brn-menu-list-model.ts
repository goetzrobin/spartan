export type BrnMenuListState<List> =
	| { readonly kind: 'none' }
	| { readonly kind: 'rendered'; readonly list: List }
	/** Two or more lists at once: one that replaces another and is created first, or a mistake. */
	| { readonly kind: 'contested'; readonly lists: readonly [List, List, ...List[]] };

export type BrnMenuListEvent<List> =
	| { readonly type: 'list-rendered'; readonly list: List }
	| { readonly type: 'list-removed'; readonly list: List }
	| { readonly type: 'render-settled' };

export type BrnMenuListOutsideEvent = never;

export type BrnMenuListCommand = { readonly type: 'await-render' } | { readonly type: 'report-second-list' };

export interface BrnMenuListStep<List> {
	readonly state: BrnMenuListState<List>;
	readonly commands: readonly BrnMenuListCommand[];
	readonly result: null;
}

export const BRN_NO_MENU_LIST: BrnMenuListState<never> = { kind: 'none' };

function listsOf<List>(state: BrnMenuListState<List>): readonly List[] {
	switch (state.kind) {
		case 'none': {
			return [];
		}
		case 'rendered': {
			return [state.list];
		}
		case 'contested': {
			return state.lists;
		}
	}
}

function stateOf<List>(lists: readonly List[]): BrnMenuListState<List> {
	const [first, second, ...rest] = lists;
	if (first === undefined) return BRN_NO_MENU_LIST;
	return second === undefined
		? { kind: 'rendered', list: first }
		: { kind: 'contested', lists: [first, second, ...rest] };
}

function afterRendered<List>(state: BrnMenuListState<List>, list: List): BrnMenuListStep<List> {
	const lists = listsOf(state);
	if (lists.includes(list)) return { state, commands: [], result: null };
	const next = stateOf([...lists, list]);
	return { state: next, commands: next.kind === 'contested' ? [{ type: 'await-render' }] : [], result: null };
}

function afterSettled<List>(state: BrnMenuListState<List>): BrnMenuListStep<List> {
	switch (state.kind) {
		case 'none':
		case 'rendered': {
			return { state, commands: [], result: null };
		}
		case 'contested': {
			return { state, commands: [{ type: 'report-second-list' }], result: null };
		}
	}
}

export function nextBrnMenuListState<List>(
	state: BrnMenuListState<List>,
	event: BrnMenuListEvent<List>,
): BrnMenuListStep<List> {
	switch (event.type) {
		case 'list-rendered': {
			return afterRendered(state, event.list);
		}
		case 'list-removed': {
			return { state: stateOf(listsOf(state).filter((list) => list !== event.list)), commands: [], result: null };
		}
		case 'render-settled': {
			return afterSettled(state);
		}
	}
}

/** The list that has the menu role: the newest, as it replaces the others or is the mistake to report. */
export function brnMenuListOf<List>(state: BrnMenuListState<List>): List | null {
	return listsOf(state).at(-1) ?? null;
}
