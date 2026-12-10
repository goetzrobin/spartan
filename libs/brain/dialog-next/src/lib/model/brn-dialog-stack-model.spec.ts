import {
	type BrnDialogStackCommand,
	type BrnDialogStackEvent,
	type BrnDialogStackState,
	type BrnDialogStackStep,
	brnDialogStackEmpty,
	brnDialogStackOpen,
	nextBrnDialogStackState,
} from './brn-dialog-stack-model';

type Dialog = 'a' | 'b' | 'c';
type Kind = BrnDialogStackState<Dialog>['kind'];
type Row = 'active/none' | 'active/one' | 'active/two' | 'destroyed';
type EventType = BrnDialogStackEvent<Dialog>['type'];
type Column = EventType | 'dialog-opened/listed' | 'dialog-closed/unlisted';

const kindOf: { readonly [R in Row]: Kind } = {
	'active/none': 'active',
	'active/one': 'active',
	'active/two': 'active',
	destroyed: 'destroyed',
};

const starts: { readonly [R in Row]: BrnDialogStackState<Dialog> } = {
	'active/none': { kind: 'active', dialogs: [] },
	'active/one': { kind: 'active', dialogs: ['a'] },
	'active/two': { kind: 'active', dialogs: ['a', 'b'] },
	destroyed: { kind: 'destroyed' },
};

const sent: { readonly [C in Column]: BrnDialogStackEvent<Dialog> } = {
	'dialog-opened': { type: 'dialog-opened', dialog: 'c' },
	'dialog-opened/listed': { type: 'dialog-opened', dialog: 'a' },
	'dialog-closed': { type: 'dialog-closed', dialog: 'a' },
	'dialog-closed/unlisted': { type: 'dialog-closed', dialog: 'c' },
	'program-close-all': { type: 'program-close-all' },
	'service-destroyed': { type: 'service-destroyed' },
};

function step(
	state: BrnDialogStackState<Dialog>,
	commands: readonly BrnDialogStackCommand<Dialog>[] = [],
): BrnDialogStackStep<Dialog> {
	return { state, commands, result: null };
}

const disposeA = { type: 'dispose', dialog: 'a' } as const;
const disposeC = { type: 'dispose', dialog: 'c' } as const;
const announce = { type: 'announce-all-closed' } as const;
const complete = { type: 'complete-all-closed' } as const;

const table: { readonly [R in Row]: { readonly [C in Column]: BrnDialogStackStep<Dialog> } } = {
	'active/none': {
		'dialog-opened': step({ kind: 'active', dialogs: ['c'] }),
		'dialog-opened/listed': step({ kind: 'active', dialogs: ['a'] }),
		'dialog-closed': step(starts['active/none'], [disposeA]),
		'dialog-closed/unlisted': step(starts['active/none'], [disposeC]),
		'program-close-all': step(starts['active/none']),
		'service-destroyed': step({ kind: 'destroyed' }, [complete]),
	},
	'active/one': {
		'dialog-opened': step({ kind: 'active', dialogs: ['a', 'c'] }),
		'dialog-opened/listed': step(starts['active/one']),
		'dialog-closed': step({ kind: 'active', dialogs: [] }, [disposeA, announce]),
		'dialog-closed/unlisted': step(starts['active/one'], [disposeC]),
		'program-close-all': step(starts['active/one'], [{ type: 'close', dialog: 'a' }]),
		'service-destroyed': step({ kind: 'destroyed' }, [{ type: 'finish', dialog: 'a' }, announce, complete]),
	},
	'active/two': {
		'dialog-opened': step({ kind: 'active', dialogs: ['a', 'b', 'c'] }),
		'dialog-opened/listed': step(starts['active/two']),
		'dialog-closed': step({ kind: 'active', dialogs: ['b'] }, [disposeA]),
		'dialog-closed/unlisted': step(starts['active/two'], [disposeC]),
		'program-close-all': step(starts['active/two'], [
			{ type: 'close', dialog: 'b' },
			{ type: 'close', dialog: 'a' },
		]),
		'service-destroyed': step({ kind: 'destroyed' }, [
			{ type: 'finish', dialog: 'a' },
			{ type: 'finish', dialog: 'b' },
			announce,
			complete,
		]),
	},
	destroyed: {
		'dialog-opened': step({ kind: 'destroyed' }),
		'dialog-opened/listed': step({ kind: 'destroyed' }),
		'dialog-closed': step({ kind: 'destroyed' }, [disposeA]),
		'dialog-closed/unlisted': step({ kind: 'destroyed' }, [disposeC]),
		'program-close-all': step({ kind: 'destroyed' }),
		'service-destroyed': step({ kind: 'destroyed' }),
	},
};

describe('BrnDialogService stack transition table', () => {
	for (const [row, cells] of Object.entries(table) as [Row, (typeof table)[Row]][]) {
		for (const [column, expected] of Object.entries(cells) as [Column, BrnDialogStackStep<Dialog>][]) {
			it(`${row} + ${column}`, () => {
				expect(nextBrnDialogStackState(starts[row], sent[column])).toEqual(expected);
			});
		}
	}

	it('has a row for every state kind and a column for every event type', () => {
		const kinds: Kind[] = ['active', 'destroyed'];
		const types: EventType[] = ['dialog-opened', 'dialog-closed', 'program-close-all', 'service-destroyed'];
		const covered = (Object.keys(table) as Row[]).map((row) => kindOf[row]);
		expect([...new Set(covered)].sort()).toEqual([...kinds].sort());
		for (const [row, state] of Object.entries(starts) as [Row, BrnDialogStackState<Dialog>][]) {
			expect(state.kind).toBe(kindOf[row]);
		}
		for (const cells of Object.values(table)) {
			for (const type of types) expect(Object.keys(cells)).toContain(type);
		}
	});

	it('starts with no dialog open and lists none once destroyed', () => {
		expect(brnDialogStackEmpty<Dialog>()).toEqual({ kind: 'active', dialogs: [] });
		expect(brnDialogStackOpen(starts['active/two'])).toEqual(['a', 'b']);
		expect(brnDialogStackOpen(starts.destroyed)).toEqual([]);
	});

	it('announces that all are closed once, after the last of several dialogs closed', () => {
		const events: BrnDialogStackEvent<Dialog>[] = [
			{ type: 'dialog-opened', dialog: 'a' },
			{ type: 'dialog-opened', dialog: 'b' },
			{ type: 'dialog-closed', dialog: 'b' },
			{ type: 'dialog-closed', dialog: 'a' },
		];
		const run = events.reduce<{ state: BrnDialogStackState<Dialog>; commands: BrnDialogStackCommand<Dialog>[] }>(
			(current, event) => {
				const next = nextBrnDialogStackState(current.state, event);
				return { state: next.state, commands: [...current.commands, ...next.commands] };
			},
			{ state: brnDialogStackEmpty<Dialog>(), commands: [] },
		);
		expect(run.commands).toEqual([{ type: 'dispose', dialog: 'b' }, disposeA, announce]);
	});
});
