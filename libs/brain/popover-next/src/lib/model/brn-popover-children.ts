export type BrnPopoverChildrenState<Child> =
	{ readonly kind: 'none' } | { readonly kind: 'some'; readonly children: readonly [Child, ...Child[]] };

export type BrnPopoverChildrenEvent<Child> =
	{ readonly type: 'child-added'; readonly child: Child } | { readonly type: 'child-removed'; readonly child: Child };

export type BrnPopoverChildrenOutsideEvent = never;

export interface BrnPopoverChildrenStep<Child> {
	readonly state: BrnPopoverChildrenState<Child>;
	readonly commands: readonly never[];
	readonly result: null;
}

export function brnPopoverChildren<Child>(state: BrnPopoverChildrenState<Child>): readonly Child[] {
	switch (state.kind) {
		case 'none': {
			return [];
		}
		case 'some': {
			return state.children;
		}
	}
}

function stateOf<Child>(children: readonly Child[]): BrnPopoverChildrenState<Child> {
	const [first, ...rest] = children;
	return first === undefined ? { kind: 'none' } : { kind: 'some', children: [first, ...rest] };
}

export function nextBrnPopoverChildren<Child>(
	state: BrnPopoverChildrenState<Child>,
	event: BrnPopoverChildrenEvent<Child>,
): BrnPopoverChildrenStep<Child> {
	const children = brnPopoverChildren(state);
	switch (event.type) {
		case 'child-added': {
			const added = children.includes(event.child) ? children : [...children, event.child];
			return { state: stateOf(added), commands: [], result: null };
		}
		case 'child-removed': {
			return { state: stateOf(children.filter((child) => child !== event.child)), commands: [], result: null };
		}
	}
}
