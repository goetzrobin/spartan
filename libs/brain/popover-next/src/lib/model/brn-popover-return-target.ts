export type BrnReturnTarget<Element> =
	| { readonly seen: 'nothing' }
	| { readonly seen: 'at-open'; readonly element: Element | null }
	| { readonly seen: 'at-press'; readonly element: Element | null };

export type BrnReturnTargetEvent<Element> =
	| { readonly type: 'focus-seen-at-open'; readonly element: Element | null }
	| { readonly type: 'focus-seen-at-press'; readonly element: Element | null };

export type BrnReturnTargetOutsideEvent = never;

export interface BrnReturnTargetStep<Element> {
	readonly state: BrnReturnTarget<Element>;
	readonly commands: readonly never[];
	readonly result: null;
}

export const BRN_NO_RETURN_TARGET: BrnReturnTarget<never> = { seen: 'nothing' };

export function nextBrnReturnTarget<Element>(
	_state: BrnReturnTarget<Element>,
	event: BrnReturnTargetEvent<Element>,
): BrnReturnTargetStep<Element> {
	switch (event.type) {
		case 'focus-seen-at-open': {
			return { state: { seen: 'at-open', element: event.element }, commands: [], result: null };
		}
		case 'focus-seen-at-press': {
			return { state: { seen: 'at-press', element: event.element }, commands: [], result: null };
		}
	}
}

export function brnReturnElement<Element>(state: BrnReturnTarget<Element>): Element | null {
	switch (state.seen) {
		case 'nothing': {
			return null;
		}
		case 'at-open':
		case 'at-press': {
			return state.element;
		}
	}
}
