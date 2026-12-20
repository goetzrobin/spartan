import { describe, expect, it } from 'vitest';
import {
	BRN_TOAST_NO_LABELS,
	brnToastActionRendered,
	brnToastLabelId,
	brnToastLabelPartRendered,
	brnToastLabelRendered,
	brnToastLabelsUpdate,
	type BrnToastLabelEntry,
	type BrnToastLabelsEvent,
	type BrnToastLabelsState,
} from './brn-toast-labels';

type BrnToastLabelsColumns = {
	readonly [Type in BrnToastLabelsEvent['type']]: Readonly<
		Record<string, Extract<BrnToastLabelsEvent, { type: Type }>>
	>;
};

const columnsByType: BrnToastLabelsColumns = {
	'part-mounted': {
		'part-mounted/a/projected': { type: 'part-mounted', part: 'title', id: 'a', source: 'projected' },
		'part-mounted/b/fallback': { type: 'part-mounted', part: 'title', id: 'b', source: 'fallback' },
	},
	'part-unmounted': {
		'part-unmounted/a': { type: 'part-unmounted', part: 'title', id: 'a' },
		'part-unmounted/b': { type: 'part-unmounted', part: 'title', id: 'b' },
	},
};

const columns: Readonly<Record<string, BrnToastLabelsEvent>> = {
	...columnsByType['part-mounted'],
	...columnsByType['part-unmounted'],
};

function projected(id: string): BrnToastLabelEntry {
	return { id, source: 'projected' };
}

function fallback(id: string): BrnToastLabelEntry {
	return { id, source: 'fallback' };
}

const rows: readonly BrnToastLabelsState[] = [
	BRN_TOAST_NO_LABELS,
	{ title: [projected('a')], description: [] },
	{ title: [fallback('b')], description: [] },
	{ title: [projected('a'), fallback('b'), projected('a')], description: [projected('d')] },
	{ title: [], description: [fallback('d')] },
];

function describeEntries(entries: readonly BrnToastLabelEntry[]): string {
	return entries.map((entry) => `${entry.id}${entry.source === 'projected' ? 'p' : 'f'}`).join(',');
}

function describeParts(state: BrnToastLabelsState): string {
	return `t[${describeEntries(state.title)}] d[${describeEntries(state.description)}]`;
}

describe('BrnToast label parts transition table', () => {
	it('keeps the mounted parts of each kind in mount order and drops only the last part with the id', () => {
		const table = rows.map((state) =>
			Object.values(columns).map((event) => describeParts(brnToastLabelsUpdate(state, event))),
		);
		expect(table).toEqual([
			['t[ap] d[]', 't[bf] d[]', 't[] d[]', 't[] d[]'],
			['t[ap,ap] d[]', 't[ap,bf] d[]', 't[] d[]', 't[ap] d[]'],
			['t[bf,ap] d[]', 't[bf,bf] d[]', 't[bf] d[]', 't[] d[]'],
			['t[ap,bf,ap,ap] d[dp]', 't[ap,bf,ap,bf] d[dp]', 't[ap,bf] d[dp]', 't[ap,ap] d[dp]'],
			['t[ap] d[df]', 't[bf] d[df]', 't[] d[df]', 't[] d[df]'],
		]);
	});

	it('reports whether a mounted part renders from its own entry: projected always, fallback with text', () => {
		const state: BrnToastLabelsState = { title: [projected('a'), fallback('b')], description: [] };
		expect(
			['a', 'b', 'z'].map((id) =>
				['Text', '', null].map((text) => brnToastLabelPartRendered(state, 'title', id, text)),
			),
		).toEqual([
			[true, true, true],
			[true, false, false],
			[false, false, false],
		]);
	});

	it('leaves the state as it was when no part has the unmounted id', () => {
		const state: BrnToastLabelsState = { title: [projected('a')], description: [] };
		expect(brnToastLabelsUpdate(state, { type: 'part-unmounted', part: 'title', id: 'z' })).toBe(state);
		expect(brnToastLabelsUpdate(state, { type: 'part-unmounted', part: 'description', id: 'a' })).toBe(state);
	});

	it('labels the root with the newest part of the kind that renders: projected always, fallback with text', () => {
		const texts = ['Text', '', null] as const;
		expect(
			rows.map((state) =>
				texts.flatMap((text) => [brnToastLabelId(state, 'title', text), brnToastLabelId(state, 'description', text)]),
			),
		).toEqual([
			[null, null, null, null, null, null],
			['a', null, 'a', null, 'a', null],
			['b', null, null, null, null, null],
			['a', 'd', 'a', 'd', 'a', 'd'],
			[null, 'd', null, null, null, null],
		]);
		expect(brnToastLabelId({ title: [projected('a'), fallback('b')], description: [] }, 'title', 'Text')).toBe('b');
		expect(brnToastLabelId({ title: [projected('a'), fallback('b')], description: [] }, 'title', '')).toBe('a');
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
