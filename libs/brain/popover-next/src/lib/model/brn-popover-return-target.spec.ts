import {
	BRN_NO_RETURN_TARGET,
	type BrnReturnTarget,
	type BrnReturnTargetEvent,
	brnReturnElement,
	nextBrnReturnTarget,
} from './brn-popover-return-target';

type Row = BrnReturnTarget<string>['seen'];
type Column = BrnReturnTargetEvent<string>['type'];

const starts: { readonly [Key in Row]: BrnReturnTarget<string> } = {
	nothing: BRN_NO_RETURN_TARGET,
	'at-open': { seen: 'at-open', element: 'opened-from' },
	'at-press': { seen: 'at-press', element: 'pressed' },
};

const sent: { readonly [Key in Column]: BrnReturnTargetEvent<string> } = {
	'focus-seen-at-open': { type: 'focus-seen-at-open', element: 'active' },
	'focus-seen-at-press': { type: 'focus-seen-at-press', element: 'control' },
};

const table: { readonly [R in Row]: { readonly [C in Column]: readonly [Row, string | null] } } = {
	nothing: { 'focus-seen-at-open': ['at-open', 'active'], 'focus-seen-at-press': ['at-press', 'control'] },
	'at-open': { 'focus-seen-at-open': ['at-open', 'active'], 'focus-seen-at-press': ['at-press', 'control'] },
	'at-press': { 'focus-seen-at-open': ['at-open', 'active'], 'focus-seen-at-press': ['at-press', 'control'] },
};

describe('the element focus returns to when nothing else takes it', () => {
	describe.each(Object.keys(starts) as Row[])('from %s', (row) => {
		it.each(Object.keys(sent) as Column[])('%s keeps the element it saw last, and runs nothing', (column) => {
			const step = nextBrnReturnTarget(starts[row], sent[column]);
			expect([step.state.seen, brnReturnElement(step.state)]).toEqual(table[row][column]);
			expect(step.commands).toEqual([]);
		});
	});

	it('returns nothing before it saw anything, and keeps a null element seen as null', () => {
		expect(brnReturnElement(BRN_NO_RETURN_TARGET)).toBeNull();
		const lost = nextBrnReturnTarget<string>(BRN_NO_RETURN_TARGET, { type: 'focus-seen-at-open', element: null });
		expect(lost.state).toEqual({ seen: 'at-open', element: null });
	});
});
