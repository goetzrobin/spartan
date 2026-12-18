export interface BrnDrawerNestingState<Child> {
	readonly kind: 'tracking';
	readonly open: readonly Child[];
}

export type BrnDrawerNestingEvent<Child> =
	| { readonly type: 'nested-drawer-opened'; readonly child: Child }
	| { readonly type: 'nested-drawer-closed'; readonly child: Child };

export type BrnDrawerNestingOutsideEvent = never;

export interface BrnDrawerNestingStep<Child> {
	readonly state: BrnDrawerNestingState<Child>;
	readonly commands: readonly never[];
}

export function brnInitialDrawerNestingState<Child>(): BrnDrawerNestingState<Child> {
	return { kind: 'tracking', open: [] };
}

export function nextBrnDrawerNestingState<Child>(
	state: BrnDrawerNestingState<Child>,
	event: BrnDrawerNestingEvent<Child>,
): BrnDrawerNestingStep<Child> {
	switch (event.type) {
		case 'nested-drawer-opened': {
			return state.open.includes(event.child)
				? { state, commands: [] }
				: { state: { kind: 'tracking', open: [...state.open, event.child] }, commands: [] };
		}
		case 'nested-drawer-closed': {
			return state.open.includes(event.child)
				? { state: { kind: 'tracking', open: state.open.filter((child) => child !== event.child) }, commands: [] }
				: { state, commands: [] };
		}
	}
}

export function brnDrawerNestedOpenCount<Child>(
	state: BrnDrawerNestingState<Child>,
	nestedIn: (child: Child) => number,
): number {
	return state.open.reduce((sum, child) => sum + 1 + nestedIn(child), 0);
}
