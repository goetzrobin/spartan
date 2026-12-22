export type BrnComboboxGroupElementState<Element> =
	{ readonly kind: 'none' } | { readonly kind: 'registered'; readonly element: Element };

export type BrnComboboxGroupElementEvent<Element> =
	| { readonly type: 'group-registered'; readonly element: Element }
	| { readonly type: 'group-unregistered'; readonly element: Element };

export type BrnComboboxGroupElementOutsideEvent = never;

export interface BrnComboboxGroupElementStep<Element> {
	readonly state: BrnComboboxGroupElementState<Element>;
	readonly commands: readonly never[];
	readonly result: null;
}

export const BRN_COMBOBOX_NO_GROUP: { readonly kind: 'none' } = { kind: 'none' };

function stepped<Element>(state: BrnComboboxGroupElementState<Element>): BrnComboboxGroupElementStep<Element> {
	return { state, commands: [], result: null };
}

export function nextBrnComboboxGroupElement<Element>(
	state: BrnComboboxGroupElementState<Element>,
	event: BrnComboboxGroupElementEvent<Element>,
): BrnComboboxGroupElementStep<Element> {
	switch (event.type) {
		case 'group-registered': {
			return stepped({ kind: 'registered', element: event.element });
		}
		case 'group-unregistered': {
			switch (state.kind) {
				case 'none': {
					return stepped(state);
				}
				case 'registered': {
					return stepped(state.element === event.element ? BRN_COMBOBOX_NO_GROUP : state);
				}
			}
		}
	}
}
