export type BrnMenuListState<List> = { readonly kind: 'none' } | { readonly kind: 'rendered'; readonly list: List };

export type BrnMenuListEvent<List> =
	{ readonly type: 'list-rendered'; readonly list: List } | { readonly type: 'list-removed'; readonly list: List };

export type BrnMenuListOutsideEvent = never;

export interface BrnMenuListStep<List> {
	readonly state: BrnMenuListState<List>;
	readonly commands: readonly never[];
	readonly result: null;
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

export function nextBrnMenuListState<List>(
	state: BrnMenuListState<List>,
	event: BrnMenuListEvent<List>,
): BrnMenuListStep<List> {
	switch (event.type) {
		case 'list-rendered': {
			return { state: { kind: 'rendered', list: event.list }, commands: [], result: null };
		}
		case 'list-removed': {
			return { state: afterRemoval(state, event.list), commands: [], result: null };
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
