export type BrnToastLabelPart = 'title' | 'description';

export interface BrnToastLabelsState {
	readonly title: number;
	readonly description: number;
}

export type BrnToastLabelsEvent =
	| { readonly type: 'part-mounted'; readonly part: BrnToastLabelPart }
	| { readonly type: 'part-unmounted'; readonly part: BrnToastLabelPart };

export type BrnToastLabelsOutsideEvent = never;

export const BRN_TOAST_NO_LABELS: BrnToastLabelsState = { title: 0, description: 0 };

export function brnToastLabelsUpdate(state: BrnToastLabelsState, event: BrnToastLabelsEvent): BrnToastLabelsState {
	const mounted = state[event.part];
	switch (event.type) {
		case 'part-mounted': {
			return { ...state, [event.part]: mounted + 1 };
		}
		case 'part-unmounted': {
			return mounted === 0 ? state : { ...state, [event.part]: mounted - 1 };
		}
	}
}

export function brnToastLabelled(state: BrnToastLabelsState, part: BrnToastLabelPart): boolean {
	return state[part] > 0;
}
