export interface BrnComboboxGroupElementsState<Element> {
	readonly elements: readonly Element[];
}

export type BrnComboboxGroupElementsEvent<Element> =
	| { readonly type: 'group-registered'; readonly element: Element }
	| { readonly type: 'group-unregistered'; readonly element: Element };

export type BrnComboboxGroupElementsOutsideEvent = never;

export interface BrnComboboxGroupElementsStep<Element> {
	readonly state: BrnComboboxGroupElementsState<Element>;
	readonly commands: readonly never[];
	readonly result: null;
}

export const BRN_COMBOBOX_NO_GROUPS: { readonly elements: readonly never[] } = { elements: [] };

export function nextBrnComboboxGroupElements<Element>(
	state: BrnComboboxGroupElementsState<Element>,
	event: BrnComboboxGroupElementsEvent<Element>,
): BrnComboboxGroupElementsStep<Element> {
	const others = state.elements.filter((element) => element !== event.element);
	switch (event.type) {
		case 'group-registered': {
			return { state: { elements: [...others, event.element] }, commands: [], result: null };
		}
		case 'group-unregistered': {
			return { state: { elements: others }, commands: [], result: null };
		}
	}
}

export function brnComboboxFirstGroup<Element>(state: BrnComboboxGroupElementsState<Element>): Element | null {
	return state.elements[0] ?? null;
}
