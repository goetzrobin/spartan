import {
	BRN_DATE_PICKER_NO_PARTS,
	type BrnDatePickerPart,
	type BrnDatePickerPartsEvent,
	type BrnDatePickerPartsState,
	nextBrnDatePickerParts,
} from './brn-date-picker-parts-model';

type State = BrnDatePickerPartsState<string, string, string>;

const some = (...items: [string, ...string[]]) => ({ kind: 'some', items }) as const;
const full: State = {
	inputs: some('a'),
	triggers: some('a'),
	anchors: some('a'),
	values: some('a'),
	calendars: some('a'),
};
const kinds = ['input', 'trigger', 'anchor', 'value', 'calendar'] as const;
const listed = (state: State): string =>
	[state.inputs, state.triggers, state.anchors, state.values, state.calendars]
		.map((list) => (list.kind === 'none' ? '-' : list.items.join('')))
		.join(' ');

const table: Record<
	BrnDatePickerPart<string, string, string>['kind'],
	Record<BrnDatePickerPartsEvent<string, string, string>['type'], readonly [string, string]>
> = {
	input: { 'part-attached': ['a - - - -', 'aa a a a a'], 'part-detached': ['- - - - -', '- a a a a'] },
	trigger: { 'part-attached': ['- a - - -', 'a aa a a a'], 'part-detached': ['- - - - -', 'a - a a a'] },
	anchor: { 'part-attached': ['- - a - -', 'a a aa a a'], 'part-detached': ['- - - - -', 'a a - a a'] },
	calendar: { 'part-attached': ['- - - - a', 'a a a a aa'], 'part-detached': ['- - - - -', 'a a a a -'] },
	value: { 'part-attached': ['- - - a -', 'a a a aa a'], 'part-detached': ['- - - - -', 'a a a - a'] },
};

describe('the parts of a date picker', () => {
	const pairs = kinds.flatMap((kind) =>
		(['part-attached', 'part-detached'] as const).map((type) => [kind, type] as const),
	);

	it.each(pairs)('%s, %s: from no parts and from one of each', (kind, type) => {
		const event = { type, part: { kind, item: 'a' } };
		const starts: readonly State[] = [BRN_DATE_PICKER_NO_PARTS, full];
		expect(starts.map((state) => listed(nextBrnDatePickerParts(state, event).state))).toEqual(table[kind][type]);
	});
});
