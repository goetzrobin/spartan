import {
	BRN_NO_REGISTRATIONS,
	type BrnRegistrations,
	type BrnRegistrationsEvent,
	nextBrnRegistrations,
} from '@spartan-ng/brain/core/pure';

export interface BrnDatePickerPartsState<Control, Element> {
	readonly inputs: BrnRegistrations<Control>;
	readonly triggers: BrnRegistrations<Control>;
	readonly anchors: BrnRegistrations<Element>;
	readonly values: BrnRegistrations<string>;
}

export type BrnDatePickerPart<Control, Element> =
	| { readonly kind: 'input'; readonly item: Control }
	| { readonly kind: 'trigger'; readonly item: Control }
	| { readonly kind: 'anchor'; readonly item: Element }
	| { readonly kind: 'value'; readonly item: string };

export type BrnDatePickerPartsEvent<Control, Element> =
	| { readonly type: 'part-attached'; readonly part: BrnDatePickerPart<Control, Element> }
	| { readonly type: 'part-detached'; readonly part: BrnDatePickerPart<Control, Element> };

export type BrnDatePickerPartsOutsideEvent = never;

export interface BrnDatePickerPartsStep<Control, Element> {
	readonly state: BrnDatePickerPartsState<Control, Element>;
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

function withPart<Control, Element>(
	state: BrnDatePickerPartsState<Control, Element>,
	part: BrnDatePickerPart<Control, Element>,
	type: BrnRegistrationsEvent<unknown>['type'],
): BrnDatePickerPartsState<Control, Element> {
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

export function nextBrnDatePickerParts<Control, Element>(
	state: BrnDatePickerPartsState<Control, Element>,
	event: BrnDatePickerPartsEvent<Control, Element>,
): BrnDatePickerPartsStep<Control, Element> {
	switch (event.type) {
		case 'part-attached': {
			return { state: withPart(state, event.part, 'registered'), commands: [], result: null };
		}
		case 'part-detached': {
			return { state: withPart(state, event.part, 'unregistered'), commands: [], result: null };
		}
	}
}
