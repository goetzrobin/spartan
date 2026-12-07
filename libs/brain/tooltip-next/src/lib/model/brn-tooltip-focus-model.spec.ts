import {
	type BrnTooltipFocusEvent,
	type BrnTooltipFocusState,
	brnTooltipKeptBy,
	brnTooltipNotKept,
	nextBrnTooltipFocusState,
} from './brn-tooltip-focus-model';

type Trigger = 'a' | 'b';

type Kind = BrnTooltipFocusState<Trigger>['kind'];
type Column = BrnTooltipFocusEvent<Trigger>['type'] | 'focus-left/other';

const starts: { readonly [K in Kind]: BrnTooltipFocusState<Trigger> } = {
	'not-kept': brnTooltipNotKept(),
	kept: { kind: 'kept', trigger: 'a' },
};

const sent: { readonly [C in Column]: BrnTooltipFocusEvent<Trigger> } = {
	'focus-entered': { type: 'focus-entered', trigger: 'b' },
	'focus-left': { type: 'focus-left', trigger: 'a' },
	'focus-left/other': { type: 'focus-left', trigger: 'b' },
	'tooltip-closed': { type: 'tooltip-closed' },
};

const table: { readonly [K in Kind]: { readonly [C in Column]: BrnTooltipFocusState<Trigger> } } = {
	'not-kept': {
		'focus-entered': { kind: 'kept', trigger: 'b' },
		'focus-left': { kind: 'not-kept' },
		'focus-left/other': { kind: 'not-kept' },
		'tooltip-closed': { kind: 'not-kept' },
	},
	kept: {
		'focus-entered': { kind: 'kept', trigger: 'b' },
		'focus-left': { kind: 'not-kept' },
		'focus-left/other': { kind: 'kept', trigger: 'a' },
		'tooltip-closed': { kind: 'not-kept' },
	},
};

describe('tooltip focus transition table', () => {
	it.each(
		(Object.keys(table) as Kind[]).flatMap((kind) =>
			(Object.keys(sent) as Column[]).map((column) => [kind, column] as const),
		),
	)('%s × %s gives the listed state', (kind, column) => {
		expect(nextBrnTooltipFocusState(starts[kind], sent[column])).toEqual(table[kind][column]);
	});
});

describe('tooltip focus', () => {
	it('keeps the tooltip only for the trigger that is active', () => {
		expect(brnTooltipKeptBy(starts.kept, 'a')).toBe(true);
		expect(brnTooltipKeptBy(starts.kept, 'b')).toBe(false);
		expect(brnTooltipKeptBy(starts.kept, null)).toBe(false);
		expect(brnTooltipKeptBy(starts['not-kept'], 'a')).toBe(false);
	});
});
