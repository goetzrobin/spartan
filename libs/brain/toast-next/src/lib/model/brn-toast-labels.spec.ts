import { describe, expect, it } from 'vitest';
import {
	BRN_TOAST_NO_LABELS,
	brnToastActionRendered,
	brnToastLabelled,
	brnToastLabelRendered,
	brnToastLabelsUpdate,
	type BrnToastLabelParts,
	type BrnToastLabelsEvent,
	type BrnToastLabelsState,
} from './brn-toast-labels';

const columns: Record<`${BrnToastLabelsEvent['type']}/${BrnToastLabelsEvent['source']}`, BrnToastLabelsEvent> = {
	'part-mounted/projected': { type: 'part-mounted', part: 'title', source: 'projected' },
	'part-mounted/fallback': { type: 'part-mounted', part: 'title', source: 'fallback' },
	'part-unmounted/projected': { type: 'part-unmounted', part: 'title', source: 'projected' },
	'part-unmounted/fallback': { type: 'part-unmounted', part: 'title', source: 'fallback' },
};

function parts(projected: number, fallback: number): BrnToastLabelParts {
	return { projected, fallback };
}

const rows: readonly BrnToastLabelsState[] = [
	BRN_TOAST_NO_LABELS,
	{ title: parts(1, 0), description: parts(0, 0) },
	{ title: parts(0, 1), description: parts(0, 0) },
	{ title: parts(2, 1), description: parts(1, 0) },
	{ title: parts(0, 0), description: parts(0, 1) },
];

function describeParts(state: BrnToastLabelsState): string {
	return `t${state.title.projected}/${state.title.fallback} d${state.description.projected}/${state.description.fallback}`;
}

describe('BrnToast label parts transition table', () => {
	it('counts the mounted parts of each kind and source and never goes below none', () => {
		const table = rows.map((state) =>
			Object.values(columns).map((event) => describeParts(brnToastLabelsUpdate(state, event))),
		);
		expect(table).toEqual([
			['t1/0 d0/0', 't0/1 d0/0', 't0/0 d0/0', 't0/0 d0/0'],
			['t2/0 d0/0', 't1/1 d0/0', 't0/0 d0/0', 't1/0 d0/0'],
			['t1/1 d0/0', 't0/2 d0/0', 't0/1 d0/0', 't0/0 d0/0'],
			['t3/1 d1/0', 't2/2 d1/0', 't1/1 d1/0', 't2/0 d1/0'],
			['t1/0 d0/1', 't0/1 d0/1', 't0/0 d0/1', 't0/0 d0/1'],
		]);
	});

	it('labels the root while a projected part, or a fallback part with text, of the kind is mounted', () => {
		const texts = ['Text', '', null] as const;
		expect(
			rows.map((state) =>
				texts.flatMap((text) => [brnToastLabelled(state, 'title', text), brnToastLabelled(state, 'description', text)]),
			),
		).toEqual([
			[false, false, false, false, false, false],
			[true, false, true, false, true, false],
			[true, false, false, false, false, false],
			[true, true, true, true, true, true],
			[false, true, false, false, false, false],
		]);
	});

	it('renders a projected part always and a fallback part only with text', () => {
		expect(
			(['projected', 'fallback'] as const).map((source) =>
				['Text', '', null].map((text) => brnToastLabelRendered(source, text)),
			),
		).toEqual([
			[true, true, true],
			[true, false, false],
		]);
	});

	it('renders an action from its children when the toast has them, else only with projected content', () => {
		expect(
			(['projected', 'fallback'] as const).map((source) =>
				['Undo', '', null].map((children) => brnToastActionRendered(source, children)),
			),
		).toEqual([
			[true, false, true],
			[true, false, false],
		]);
	});
});
