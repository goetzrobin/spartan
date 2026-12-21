export type BrnMenuListState<List> = { readonly kind: 'none' } | { readonly kind: 'rendered'; readonly list: List };

export type BrnMenuListEvent<List> =
	{ readonly type: 'list-rendered'; readonly list: List } | { readonly type: 'list-removed'; readonly list: List };

export type BrnMenuListOutsideEvent = never;

/** `refused`: the popup holds another list already, and only one element can have its menu role. */
export type BrnMenuListAnswer = 'accepted' | 'refused';

export interface BrnMenuListStep<List> {
	readonly state: BrnMenuListState<List>;
	readonly commands: readonly never[];
	readonly result: BrnMenuListAnswer;
}

export const BRN_NO_MENU_LIST: BrnMenuListState<never> = { kind: 'none' };

function afterRemoval<List>(state: BrnMenuListState<List>, list: List): BrnMenuListState<List> {
	switch (state.kind) {
		case 'none': {
			return state;
		}
		case 'rendered': {
			return state.list === list ? BRN_NO_MENU_LIST : state;
		}
	}
}

function afterRendered<List>(state: BrnMenuListState<List>, list: List): BrnMenuListStep<List> {
	switch (state.kind) {
		case 'none': {
			return { state: { kind: 'rendered', list }, commands: [], result: 'accepted' };
		}
		case 'rendered': {
			return { state, commands: [], result: state.list === list ? 'accepted' : 'refused' };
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
			return { state: afterRemoval(state, event.list), commands: [], result: 'accepted' };
		}
	}
}

export function brnMenuListOf<List>(state: BrnMenuListState<List>): List | null {
	switch (state.kind) {
		case 'none': {
			return null;
		}
		case 'rendered': {
			return state.list;
		}
	}
}
