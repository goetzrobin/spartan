export interface BrnFocusMemory<Element> {
	readonly last: Element | null;
	readonly lastTabbable: Element | null;
}

export interface BrnFocusMemoryEvent<Element> {
	readonly type: 'focused-inside';
	readonly element: Element;
	readonly tabbable: boolean;
}

export type BrnFocusMemoryOutsideEvent = never;

export interface BrnFocusMemoryStep<Element> {
	readonly state: BrnFocusMemory<Element>;
	readonly commands: readonly never[];
	readonly result: null;
}

export const BRN_NO_FOCUS_MEMORY: BrnFocusMemory<never> = { last: null, lastTabbable: null };

export function nextBrnFocusMemory<Element>(
	state: BrnFocusMemory<Element>,
	event: BrnFocusMemoryEvent<Element>,
): BrnFocusMemoryStep<Element> {
	const lastTabbable = event.tabbable ? event.element : state.lastTabbable;
	return { state: { last: event.element, lastTabbable }, commands: [], result: null };
}
