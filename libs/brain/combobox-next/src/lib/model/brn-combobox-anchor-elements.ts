import type { BrnComboboxInputPlacement } from './brn-combobox-model';

export type BrnComboboxAnchorRole = 'anchor' | 'input-group';

export interface BrnComboboxAnchorElement<Element> {
	readonly element: Element;
	readonly role: BrnComboboxAnchorRole;
}

export interface BrnComboboxAnchorElementsState<Element> {
	readonly elements: readonly BrnComboboxAnchorElement<Element>[];
}

export type BrnComboboxAnchorElementsEvent<Element> =
	| { readonly type: 'element-registered'; readonly anchor: BrnComboboxAnchorElement<Element> }
	| { readonly type: 'element-unregistered'; readonly anchor: BrnComboboxAnchorElement<Element> };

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
		case 'element-registered': {
			return { state: { elements: [...others, event.anchor] }, commands: [], result: null };
		}
		case 'element-unregistered': {
			return { state: { elements: others }, commands: [], result: null };
		}
	}
}

function lastOf<Element>(state: BrnComboboxAnchorElementsState<Element>, role: BrnComboboxAnchorRole): Element | null {
	return state.elements.filter((anchor) => anchor.role === role).at(-1)?.element ?? null;
}

export function brnComboboxAnchorOf<Element>(
	state: BrnComboboxAnchorElementsState<Element>,
	placement: BrnComboboxInputPlacement,
): Element | null {
	const own = lastOf(state, 'anchor');
	if (own !== null) return own;
	switch (placement) {
		case 'in-popup': {
			return null;
		}
		case 'beside-trigger': {
			return lastOf(state, 'input-group');
		}
	}
}
