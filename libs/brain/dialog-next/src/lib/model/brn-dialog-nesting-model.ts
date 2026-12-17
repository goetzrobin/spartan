export type BrnDialogNestingState<Child> =
	{ readonly kind: 'hidden' } | { readonly kind: 'shown'; readonly nested: readonly Child[] };

export type BrnDialogNestingEvent<Child> =
	| { readonly type: 'opened' }
	| { readonly type: 'closed' }
	| { readonly type: 'hidden' }
	| { readonly type: 'nested-opened'; readonly child: Child }
	| { readonly type: 'nested-closed'; readonly child: Child };

export type BrnDialogNestingOutsideEvent = never;

export type BrnDialogNestingCommand = {
	readonly type: 'tell-parent';
	readonly event: 'nested-opened' | 'nested-closed';
};

export interface BrnDialogNestingStep<Child> {
	readonly state: BrnDialogNestingState<Child>;
	readonly commands: readonly BrnDialogNestingCommand[];
	readonly result: null;
}

export function brnDialogNestingHidden<Child>(): BrnDialogNestingState<Child> {
	return { kind: 'hidden' };
}

function step<Child>(
	state: BrnDialogNestingState<Child>,
	commands: readonly BrnDialogNestingCommand[] = [],
): BrnDialogNestingStep<Child> {
	return { state, commands, result: null };
}

function opened<Child>(state: BrnDialogNestingState<Child>): BrnDialogNestingStep<Child> {
	const told: BrnDialogNestingCommand[] = [{ type: 'tell-parent', event: 'nested-opened' }];
	switch (state.kind) {
		case 'hidden': {
			return step({ kind: 'shown', nested: [] }, told);
		}
		case 'shown': {
			return step(state, told);
		}
	}
}

function nestedOpened<Child>(state: BrnDialogNestingState<Child>, child: Child): BrnDialogNestingStep<Child> {
	switch (state.kind) {
		case 'hidden': {
			return step(state);
		}
		case 'shown': {
			if (state.nested.includes(child)) return step(state);
			return step({ kind: 'shown', nested: [...state.nested, child] });
		}
	}
}

function nestedClosed<Child>(state: BrnDialogNestingState<Child>, child: Child): BrnDialogNestingStep<Child> {
	switch (state.kind) {
		case 'hidden': {
			return step(state);
		}
		case 'shown': {
			if (!state.nested.includes(child)) return step(state);
			return step({ kind: 'shown', nested: state.nested.filter((other) => other !== child) });
		}
	}
}

export function nextBrnDialogNestingState<Child>(
	state: BrnDialogNestingState<Child>,
	event: BrnDialogNestingEvent<Child>,
): BrnDialogNestingStep<Child> {
	switch (event.type) {
		case 'opened': {
			return opened(state);
		}
		case 'closed': {
			return step(state, [{ type: 'tell-parent', event: 'nested-closed' }]);
		}
		case 'hidden': {
			return step(brnDialogNestingHidden());
		}
		case 'nested-opened': {
			return nestedOpened(state, event.child);
		}
		case 'nested-closed': {
			return nestedClosed(state, event.child);
		}
	}
}

export function brnDialogNestedChildren<Child>(state: BrnDialogNestingState<Child>): readonly Child[] {
	switch (state.kind) {
		case 'hidden': {
			return [];
		}
		case 'shown': {
			return state.nested;
		}
	}
}
