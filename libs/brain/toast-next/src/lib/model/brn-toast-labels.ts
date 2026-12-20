export type BrnToastLabelPart = 'title' | 'description';

export type BrnToastLabelSource = 'projected' | 'fallback';

export interface BrnToastLabelEntry {
	readonly id: string;
	readonly source: BrnToastLabelSource;
}

export interface BrnToastLabelsState {
	readonly title: readonly BrnToastLabelEntry[];
	readonly description: readonly BrnToastLabelEntry[];
}

export type BrnToastLabelsEvent =
	| {
			readonly type: 'part-mounted';
			readonly part: BrnToastLabelPart;
			readonly id: string;
			readonly source: BrnToastLabelSource;
	  }
	| { readonly type: 'part-unmounted'; readonly part: BrnToastLabelPart; readonly id: string };

export type BrnToastLabelsOutsideEvent = never;

export const BRN_TOAST_NO_LABELS: BrnToastLabelsState = { title: [], description: [] };

function withoutLast(entries: readonly BrnToastLabelEntry[], id: string): readonly BrnToastLabelEntry[] {
	const index = entries.map((entry) => entry.id).lastIndexOf(id);
	return index === -1 ? entries : [...entries.slice(0, index), ...entries.slice(index + 1)];
}

export function brnToastLabelsUpdate(state: BrnToastLabelsState, event: BrnToastLabelsEvent): BrnToastLabelsState {
	const entries = state[event.part];
	switch (event.type) {
		case 'part-mounted': {
			return { ...state, [event.part]: [...entries, { id: event.id, source: event.source }] };
		}
		case 'part-unmounted': {
			const remaining = withoutLast(entries, event.id);
			return remaining === entries ? state : { ...state, [event.part]: remaining };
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

export function brnToastLabelId(
	state: BrnToastLabelsState,
	part: BrnToastLabelPart,
	text: string | null,
): string | null {
	const rendered = state[part].filter((entry) => brnToastLabelRendered(entry.source, text));
	return rendered.at(-1)?.id ?? null;
}

export function brnToastLabelPartRendered(
	state: BrnToastLabelsState,
	part: BrnToastLabelPart,
	id: string,
	text: string | null,
): boolean {
	const entry = state[part].filter((candidate) => candidate.id === id).at(-1);
	return entry !== undefined && brnToastLabelRendered(entry.source, text);
}

export function brnToastActionRendered(source: BrnToastLabelSource, children: string | null): boolean {
	return children === null ? source === 'projected' : children !== '';
}
