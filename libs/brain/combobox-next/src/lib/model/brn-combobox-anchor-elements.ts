export type BrnComboboxAnchorRole = 'anchor' | 'input-group';

export interface BrnComboboxAnchorElement<Element> {
	readonly element: Element;
	readonly role: BrnComboboxAnchorRole;
}

export interface BrnComboboxAnchorElementsState<Element> {
	readonly elements: readonly BrnComboboxAnchorElement<Element>[];
}

export type BrnComboboxAnchorElementsEvent<Element> =
	| { readonly type: 'anchor-registered'; readonly anchor: BrnComboboxAnchorElement<Element> }
	| { readonly type: 'anchor-unregistered'; readonly anchor: BrnComboboxAnchorElement<Element> };

export type BrnComboboxAnchorElementsOutsideEvent = never;

export interface BrnComboboxAnchorElementsStep<Element> {
	readonly state: BrnComboboxAnchorElementsState<Element>;
	readonly commands: readonly never[];
	readonly result: null;
}

export const BRN_COMBOBOX_NO_ANCHORS: { readonly elements: readonly never[] } = { elements: [] };

export function nextBrnComboboxAnchorElements<Element>(
	state: BrnComboboxAnchorElementsState<Element>,
	event: BrnComboboxAnchorElementsEvent<Element>,
): BrnComboboxAnchorElementsStep<Element> {
	const { element, role } = event.anchor;
	const others = state.elements.filter((other) => other.element !== element || other.role !== role);
	switch (event.type) {
		case 'anchor-registered': {
			return { state: { elements: [...others, event.anchor] }, commands: [], result: null };
		}
		case 'anchor-unregistered': {
			return { state: { elements: others }, commands: [], result: null };
		}
	}
}

export function brnComboboxAnchorOf<Element>(
	state: BrnComboboxAnchorElementsState<Element>,
	role: BrnComboboxAnchorRole,
): Element | null {
	return state.elements.find((anchor) => anchor.role === role)?.element ?? null;
}
