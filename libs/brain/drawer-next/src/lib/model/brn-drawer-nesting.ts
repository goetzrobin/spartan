export type BrnDrawerNestedEntry<Child> =
	{ readonly kind: 'open'; readonly child: Child } | { readonly kind: 'closing'; readonly child: Child };

export interface BrnDrawerNestingState<Child> {
	readonly kind: 'tracking';
	readonly present: readonly BrnDrawerNestedEntry<Child>[];
}

export type BrnDrawerNestingEvent<Child> =
	| { readonly type: 'nested-drawer-opened'; readonly child: Child }
	| { readonly type: 'nested-drawer-closed'; readonly child: Child }
	| { readonly type: 'nested-drawer-hidden'; readonly child: Child };

export type BrnDrawerNestingOutsideEvent = never;

export interface BrnDrawerNestedReport {
	opened(): void;
	closed(): void;
	hidden(): void;
}

export function brnDrawerNestedReport<Child>(
	child: Child,
	send: (event: BrnDrawerNestingEvent<Child>) => void,
): BrnDrawerNestedReport {
	return {
		opened: () => {
			send({ type: 'nested-drawer-opened', child });
		},
		closed: () => {
			send({ type: 'nested-drawer-closed', child });
		},
		hidden: () => {
			send({ type: 'nested-drawer-hidden', child });
		},
	};
}

export type BrnDrawerNestingCommand =
	{ readonly type: 'nested-drawer-present' } | { readonly type: 'nested-drawer-absent' };

export interface BrnDrawerNestingStep<Child> {
	readonly state: BrnDrawerNestingState<Child>;
	readonly commands: readonly BrnDrawerNestingCommand[];
}

export function brnInitialDrawerNestingState<Child>(): BrnDrawerNestingState<Child> {
	return { kind: 'tracking', present: [] };
}

function without<Child>(state: BrnDrawerNestingState<Child>, child: Child): readonly BrnDrawerNestedEntry<Child>[] {
	return state.present.filter((entry) => entry.child !== child);
}

function tracked<Child>(
	state: BrnDrawerNestingState<Child>,
	present: readonly BrnDrawerNestedEntry<Child>[],
): BrnDrawerNestingStep<Child> {
	return { state: { kind: 'tracking', present }, commands: presenceChange(state.present.length, present.length) };
}

function presenceChange(before: number, after: number): readonly BrnDrawerNestingCommand[] {
	if (before === 0 && after > 0) {
		return [{ type: 'nested-drawer-present' }];
	}
	if (before > 0 && after === 0) {
		return [{ type: 'nested-drawer-absent' }];
	}
	return [];
}

export function nextBrnDrawerNestingState<Child>(
	state: BrnDrawerNestingState<Child>,
	event: BrnDrawerNestingEvent<Child>,
): BrnDrawerNestingStep<Child> {
	const known = state.present.some((entry) => entry.child === event.child);
	switch (event.type) {
		case 'nested-drawer-opened': {
			return tracked(state, [...without(state, event.child), { kind: 'open', child: event.child }]);
		}
		case 'nested-drawer-closed': {
			return known
				? tracked(
						state,
						state.present.map((entry) =>
							entry.child === event.child ? { kind: 'closing', child: entry.child } : entry,
						),
					)
				: { state, commands: [] };
		}
		case 'nested-drawer-hidden': {
			return known ? tracked(state, without(state, event.child)) : { state, commands: [] };
		}
	}
}

export function brnDrawerNestedOpen<Child>(state: BrnDrawerNestingState<Child>): readonly Child[] {
	return state.present.flatMap((entry) => (entry.kind === 'open' ? [entry.child] : []));
}

export function brnDrawerNestedPresent<Child>(state: BrnDrawerNestingState<Child>): boolean {
	return state.present.length > 0;
}

export function brnDrawerNestedOpenCount<Child>(
	state: BrnDrawerNestingState<Child>,
	nestedIn: (child: Child) => number,
): number {
	return brnDrawerNestedOpen(state).reduce((sum, child) => sum + 1 + nestedIn(child), 0);
}

export function brnDrawerFrontmostHeight<Child>(
	state: BrnDrawerNestingState<Child>,
	ownHeight: number,
	frontmostOf: (child: Child) => number,
): number {
	const nested = brnDrawerNestedOpen(state)
		.map(frontmostOf)
		.filter((height) => Number.isFinite(height) && height > 0);
	return nested.at(-1) ?? (Number.isFinite(ownHeight) && ownHeight > 0 ? ownHeight : 0);
}

export function brnDrawerNestedSwiping<Child>(
	state: BrnDrawerNestingState<Child>,
	swipingOf: (child: Child) => boolean,
	nestedSwipingOf: (child: Child) => boolean,
): boolean {
	return brnDrawerNestedOpen(state).some((child) => swipingOf(child) || nestedSwipingOf(child));
}

export function brnDrawerNestedSwipeProgress<Child>(
	state: BrnDrawerNestingState<Child>,
	relayedOf: (child: Child) => number,
): number {
	return brnDrawerNestedOpen(state)
		.map(relayedOf)
		.filter((progress) => Number.isFinite(progress))
		.reduce((highest, progress) => Math.max(highest, progress), 0);
}
