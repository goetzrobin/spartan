export type BrnRegistrations<Item> =
	{ readonly kind: 'none' } | { readonly kind: 'some'; readonly items: readonly [Item, ...Item[]] };

export type BrnRegistrationsEvent<Item> =
	{ readonly type: 'registered'; readonly item: Item } | { readonly type: 'unregistered'; readonly item: Item };

export type BrnRegistrationsOutsideEvent<Item> = Extract<
	BrnRegistrationsEvent<Item>,
	{ readonly type: 'registered' | 'unregistered' }
>;

export interface BrnRegistrationsStep<Item> {
	readonly state: BrnRegistrations<Item>;
	readonly commands: readonly never[];
	readonly result: null;
}

export const BRN_NO_REGISTRATIONS: BrnRegistrations<never> = { kind: 'none' };

export function brnRegistered<Item>(state: BrnRegistrations<Item>): readonly Item[] {
	switch (state.kind) {
		case 'none': {
			return [];
		}
		case 'some': {
			return state.items;
		}
	}
}

function registrationsOf<Item>(items: readonly Item[]): BrnRegistrations<Item> {
	const [first, ...rest] = items;
	return first === undefined ? BRN_NO_REGISTRATIONS : { kind: 'some', items: [first, ...rest] };
}

export function nextBrnRegistrations<Item>(
	state: BrnRegistrations<Item>,
	event: BrnRegistrationsEvent<Item>,
): BrnRegistrationsStep<Item> {
	const items = brnRegistered(state);
	switch (event.type) {
		case 'registered': {
			return { state: registrationsOf([...items, event.item]), commands: [], result: null };
		}
		case 'unregistered': {
			return { state: registrationsOf(items.filter((item) => item !== event.item)), commands: [], result: null };
		}
	}
}
