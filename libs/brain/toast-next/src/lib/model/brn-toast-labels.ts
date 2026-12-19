export type BrnToastLabelPart = 'title' | 'description';

export type BrnToastLabelSource = 'projected' | 'fallback';

export interface BrnToastLabelParts {
	readonly projected: number;
	readonly fallback: number;
}

export interface BrnToastLabelsState {
	readonly title: BrnToastLabelParts;
	readonly description: BrnToastLabelParts;
}

export type BrnToastLabelsEvent =
	| { readonly type: 'part-mounted'; readonly part: BrnToastLabelPart; readonly source: BrnToastLabelSource }
	| { readonly type: 'part-unmounted'; readonly part: BrnToastLabelPart; readonly source: BrnToastLabelSource };

export type BrnToastLabelsOutsideEvent = never;

const NO_PARTS: BrnToastLabelParts = { projected: 0, fallback: 0 };

export const BRN_TOAST_NO_LABELS: BrnToastLabelsState = { title: NO_PARTS, description: NO_PARTS };

export function brnToastLabelsUpdate(state: BrnToastLabelsState, event: BrnToastLabelsEvent): BrnToastLabelsState {
	const parts = state[event.part];
	const mounted = parts[event.source];
	switch (event.type) {
		case 'part-mounted': {
			return { ...state, [event.part]: { ...parts, [event.source]: mounted + 1 } };
		}
		case 'part-unmounted': {
			return mounted === 0 ? state : { ...state, [event.part]: { ...parts, [event.source]: mounted - 1 } };
		}
	}
}

export function brnToastLabelRendered(source: BrnToastLabelSource, text: string | null): boolean {
	switch (source) {
		case 'projected': {
			return true;
		}
		case 'fallback': {
			return text !== null && text !== '';
		}
	}
}

export function brnToastLabelled(state: BrnToastLabelsState, part: BrnToastLabelPart, text: string | null): boolean {
	const parts = state[part];
	return parts.projected > 0 || (parts.fallback > 0 && brnToastLabelRendered('fallback', text));
}

export function brnToastActionRendered(source: BrnToastLabelSource, children: string | null): boolean {
	return children === null ? source === 'projected' : children !== '';
}
