import {
	BRN_NO_REGISTRATIONS,
	type BrnRegistrations,
	type BrnRegistrationsEvent,
	nextBrnRegistrations,
} from '@spartan-ng/brain/core/pure';

export interface BrnDatePickerPartsState<Field, Element> {
	readonly inputs: BrnRegistrations<Field>;
	readonly triggers: BrnRegistrations<Element>;
	readonly anchors: BrnRegistrations<Element>;
	readonly values: BrnRegistrations<string>;
}

export type BrnDatePickerPart<Field, Element> =
	| { readonly kind: 'input'; readonly item: Field }
	| { readonly kind: 'trigger'; readonly item: Element }
	| { readonly kind: 'anchor'; readonly item: Element }
	| { readonly kind: 'value'; readonly item: string };

export type BrnDatePickerPartsEvent<Field, Element> =
	| { readonly type: 'part-attached'; readonly part: BrnDatePickerPart<Field, Element> }
	| { readonly type: 'part-detached'; readonly part: BrnDatePickerPart<Field, Element> };

export type BrnDatePickerPartsOutsideEvent = never;

export interface BrnDatePickerPartsStep<Field, Element> {
	readonly state: BrnDatePickerPartsState<Field, Element>;
	readonly commands: readonly never[];
	readonly result: null;
}

export const BRN_DATE_PICKER_NO_PARTS: BrnDatePickerPartsState<never, never> = {
	inputs: BRN_NO_REGISTRATIONS,
	triggers: BRN_NO_REGISTRATIONS,
	anchors: BRN_NO_REGISTRATIONS,
	values: BRN_NO_REGISTRATIONS,
};

function changed<Item>(
	items: BrnRegistrations<Item>,
	type: BrnRegistrationsEvent<Item>['type'],
	item: Item,
): BrnRegistrations<Item> {
	return nextBrnRegistrations(items, { type, item }).state;
}

function withPart<Field, Element>(
	state: BrnDatePickerPartsState<Field, Element>,
	part: BrnDatePickerPart<Field, Element>,
	type: BrnRegistrationsEvent<unknown>['type'],
): BrnDatePickerPartsState<Field, Element> {
	switch (part.kind) {
		case 'input': {
			return { ...state, inputs: changed(state.inputs, type, part.item) };
		}
		case 'trigger': {
			return { ...state, triggers: changed(state.triggers, type, part.item) };
		}
		case 'anchor': {
			return { ...state, anchors: changed(state.anchors, type, part.item) };
		}
		case 'value': {
			return { ...state, values: changed(state.values, type, part.item) };
		}
	}
}

export function nextBrnDatePickerParts<Field, Element>(
	state: BrnDatePickerPartsState<Field, Element>,
	event: BrnDatePickerPartsEvent<Field, Element>,
): BrnDatePickerPartsStep<Field, Element> {
	switch (event.type) {
		case 'part-attached': {
			return { state: withPart(state, event.part, 'registered'), commands: [], result: null };
		}
		case 'part-detached': {
			return { state: withPart(state, event.part, 'unregistered'), commands: [], result: null };
		}
	}
}
