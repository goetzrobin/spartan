import type { BrnDrawerNestedReport } from './brn-drawer-nesting';

export interface BrnDrawerRegistryState<Drawer> {
	readonly kind: 'tracking';
	readonly open: readonly Drawer[];
}

export type BrnDrawerRegistryEvent<Drawer> =
	| { readonly type: 'drawer-opened'; readonly drawer: Drawer }
	| { readonly type: 'drawer-closed'; readonly drawer: Drawer }
	| { readonly type: 'drawer-hidden'; readonly drawer: Drawer };

export type BrnDrawerRegistryOutsideEvent = never;

export interface BrnDrawerRegistryStep<Drawer> {
	readonly state: BrnDrawerRegistryState<Drawer>;
	readonly commands: readonly never[];
}

export function brnInitialDrawerRegistry<Drawer>(): BrnDrawerRegistryState<Drawer> {
	return { kind: 'tracking', open: [] };
}

export function brnDrawerRegistryReport<Drawer>(
	drawer: Drawer,
	send: (event: BrnDrawerRegistryEvent<Drawer>) => void,
): BrnDrawerNestedReport {
	return {
		opened: () => {
			send({ type: 'drawer-opened', drawer });
		},
		closed: () => {
			send({ type: 'drawer-closed', drawer });
		},
		hidden: () => {
			send({ type: 'drawer-hidden', drawer });
		},
	};
}

function tracking<Drawer>(open: readonly Drawer[]): BrnDrawerRegistryStep<Drawer> {
	return { state: { kind: 'tracking', open }, commands: [] };
}

export function nextBrnDrawerRegistry<Drawer>(
	state: BrnDrawerRegistryState<Drawer>,
	event: BrnDrawerRegistryEvent<Drawer>,
): BrnDrawerRegistryStep<Drawer> {
	const others = state.open.filter((drawer) => drawer !== event.drawer);
	switch (event.type) {
		case 'drawer-opened': {
			return others.length === state.open.length ? tracking([...state.open, event.drawer]) : tracking(state.open);
		}
		case 'drawer-closed': {
			return tracking(others);
		}
		case 'drawer-hidden': {
			return tracking(state.open);
		}
	}
}

export function brnDrawerRegistryActive<Drawer>(state: BrnDrawerRegistryState<Drawer>): boolean {
	return state.open.length > 0;
}
