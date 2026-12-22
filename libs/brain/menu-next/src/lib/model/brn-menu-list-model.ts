export type BrnMenuListState<List> =
	| { readonly kind: 'none' }
	| { readonly kind: 'rendered'; readonly list: List }
	/** Two or more lists at once: one that replaces another and is created first, or a mistake. */
	| {
			readonly kind: 'contested';
			readonly lists: readonly [List, List, ...List[]];
			readonly report: BrnMenuSecondListReport;
	  };

/** Whether the render that decides if a second list stays is still awaited, or the mistake was reported. */
export type BrnMenuSecondListReport = 'awaiting' | 'reported';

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

function stateOf<List>(lists: readonly List[], report: BrnMenuSecondListReport): BrnMenuListState<List> {
	const [first, second, ...rest] = lists;
	if (first === undefined) return BRN_NO_MENU_LIST;
	return second === undefined
		? { kind: 'rendered', list: first }
		: { kind: 'contested', lists: [first, second, ...rest], report };
}

function stepOf<List>(
	state: BrnMenuListState<List>,
	commands: readonly BrnMenuListCommand[] = [],
): BrnMenuListStep<List> {
	return { state, commands, result: null };
}

function afterRendered<List>(state: BrnMenuListState<List>, list: List): BrnMenuListStep<List> {
	const lists = listsOf(state);
	if (lists.includes(list)) return stepOf(state);
	switch (state.kind) {
		case 'none': {
			return stepOf({ kind: 'rendered', list });
		}
		case 'rendered': {
			return stepOf({ kind: 'contested', lists: [state.list, list], report: 'awaiting' }, [{ type: 'await-render' }]);
		}
		case 'contested': {
			return stepOf(stateOf([...lists, list], state.report));
		}
	}
}

function afterRemoved<List>(state: BrnMenuListState<List>, removed: List): BrnMenuListState<List> {
	switch (state.kind) {
		case 'none': {
			return state;
		}
		case 'rendered': {
			return state.list === removed ? BRN_NO_MENU_LIST : state;
		}
		case 'contested': {
			return stateOf(
				state.lists.filter((list) => list !== removed),
				state.report,
			);
		}
	}
}

function afterSettled<List>(state: BrnMenuListState<List>): BrnMenuListStep<List> {
	switch (state.kind) {
		case 'none':
		case 'rendered': {
			return stepOf(state);
		}
		case 'contested': {
			return state.report === 'reported'
				? stepOf(state)
				: stepOf({ ...state, report: 'reported' }, [{ type: 'report-second-list' }]);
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
			return stepOf(afterRemoved(state, event.list));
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
