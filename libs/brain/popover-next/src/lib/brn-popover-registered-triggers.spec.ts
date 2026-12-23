import {
	type BrnRegisteredTrigger,
	type BrnTriggerHold,
	brnHoldersAfterOwner,
	brnTriggerHolders,
	brnWithFreeIds,
	brnWithoutTrigger,
	brnWithRenamedTrigger,
	brnWithTrigger,
} from './brn-popover-registered-triggers';
import { type BrnTriggerId, toBrnTriggerId } from './model/brn-popover-model';

const a = toBrnTriggerId('a');
const b = toBrnTriggerId('b');
const none: readonly BrnRegisteredTrigger<string>[] = [];
const two = brnWithTrigger(brnWithTrigger(none, a, 'first'), b, 'second');

describe('the registered triggers of a popover', () => {
	it('finds each trigger by its id, in the order of registration', () => {
		expect([...brnTriggerHolders(two)]).toEqual([
			[a, 'first'],
			[b, 'second'],
		]);
	});

	it('puts a trigger that renames itself behind the others', () => {
		const c = toBrnTriggerId('c');
		expect([...brnTriggerHolders(brnWithRenamedTrigger(two, c, 'first'))]).toEqual([
			[b, 'second'],
			[c, 'first'],
		]);
	});

	it('gives an id to the trigger that took it last, for good', () => {
		const taken = brnWithRenamedTrigger(two, b, 'first');
		expect([...brnTriggerHolders(taken)]).toEqual([[b, 'first']]);
		expect([...brnTriggerHolders(brnWithRenamedTrigger(taken, a, 'first'))]).toEqual([[a, 'first']]);
		expect([...brnTriggerHolders(brnWithRenamedTrigger(taken, b, 'second'))]).toEqual([[b, 'second']]);
	});

	it('keeps a trigger whose id another one took, for a rename of all', () => {
		expect(brnWithRenamedTrigger(two, b, 'first').map(({ trigger }) => trigger)).toEqual(['first', 'second']);
	});

	it('puts a new trigger in the place of the one whose id it takes', () => {
		expect([...brnTriggerHolders(brnWithTrigger(two, a, 'third'))]).toEqual([
			[a, 'third'],
			[b, 'second'],
		]);
	});
});

const entry = (trigger: string, id: BrnTriggerId, hold: BrnTriggerHold): BrnRegisteredTrigger<string> => ({
	trigger,
	id,
	hold,
});
const holdsOf = (registered: readonly BrnRegisteredTrigger<string>[]) =>
	Object.fromEntries(registered.map(({ trigger, hold }) => [trigger, hold]));

describe('who holds an id after a rename by the owner', () => {
	/** `one` and `two` have the listed ids after the rename. */
	const cases: readonly {
		readonly name: string;
		readonly before: readonly BrnRegisteredTrigger<string>[];
		readonly after: readonly BrnTriggerId[];
		readonly open: string | undefined;
		readonly remembered: BrnTriggerId | null;
		readonly held: Readonly<Record<string, BrnTriggerHold>>;
	}[] = [
		{
			name: 'two that swap ids both hold theirs',
			before: [entry('one', a, 'holds'), entry('two', b, 'holds')],
			after: [b, a],
			open: undefined,
			remembered: null,
			held: { one: 'holds', two: 'holds' },
		},
		{
			name: 'one that gets the id of another one holds it, and that one has lost it',
			before: [entry('one', a, 'holds'), entry('two', b, 'holds')],
			after: [b, b],
			open: undefined,
			remembered: null,
			held: { one: 'holds', two: 'lost' },
		},
		{
			name: 'it waits if that is the trigger of the open popup',
			before: [entry('one', a, 'holds'), entry('two', b, 'holds')],
			after: [b, b],
			open: 'two',
			remembered: null,
			held: { one: 'waits', two: 'holds' },
		},
		{
			name: 'it still waits after a second call',
			before: [entry('one', b, 'waits'), entry('two', b, 'holds')],
			after: [b, b],
			open: 'two',
			remembered: null,
			held: { one: 'waits', two: 'holds' },
		},
		{
			name: 'the trigger of the open popup takes an id, and the one that had it does not wait',
			before: [entry('one', a, 'holds'), entry('two', b, 'holds')],
			after: [b, b],
			open: 'one',
			remembered: null,
			held: { one: 'holds', two: 'lost' },
		},
		{
			name: 'of two that share an id and both get the new one, the holder keeps it',
			before: [entry('one', a, 'holds'), entry('two', a, 'lost')],
			after: [b, b],
			open: undefined,
			remembered: null,
			held: { one: 'holds', two: 'lost' },
		},
		{
			name: 'one that had lost its id holds it when the holder gets another one',
			before: [entry('one', a, 'lost'), entry('two', a, 'holds')],
			after: [a, b],
			open: undefined,
			remembered: null,
			held: { one: 'holds', two: 'holds' },
		},
		{
			name: 'but not if the popover remembers the id for a row that is gone',
			before: [entry('one', b, 'lost'), entry('two', a, 'holds')],
			after: [b, a],
			open: undefined,
			remembered: b,
			held: { one: 'lost', two: 'holds' },
		},
		{
			name: 'of two that had lost it, the first holds it',
			before: [entry('one', a, 'lost'), entry('two', a, 'lost')],
			after: [a, a],
			open: undefined,
			remembered: null,
			held: { one: 'holds', two: 'lost' },
		},
	];

	it.each(cases)('$name', ({ before, after, open, remembered, held }) => {
		const renamed = before.map((each, index) => ({ ...each, id: after[index] ?? each.id }));
		expect(holdsOf(brnHoldersAfterOwner({ before, renamed, open, remembered }))).toEqual(held);
	});
});

describe('the triggers that wait for an id', () => {
	const waiting = [entry('one', b, 'waits'), entry('two', b, 'holds'), entry('three', b, 'waits')];

	it('the last one holds it at once when the holder is removed', () => {
		expect(holdsOf(brnWithoutTrigger(waiting, 'two'))).toEqual({ one: 'waits', three: 'holds' });
	});

	it('none holds it while another one does, or when one that waits is removed', () => {
		expect(brnWithFreeIds(waiting)).toEqual(waiting);
		expect(holdsOf(brnWithoutTrigger(waiting, 'one'))).toEqual({ two: 'holds', three: 'waits' });
	});

	it('the last one gets it at the end of the update when the holder renames itself', () => {
		const renamed = brnWithRenamedTrigger(waiting, a, 'two');
		expect(holdsOf(renamed)).toEqual({ one: 'waits', two: 'holds', three: 'waits' });
		expect(holdsOf(brnWithFreeIds(renamed))).toEqual({ one: 'waits', two: 'holds', three: 'holds' });
	});

	it('all have lost it when another one takes it by itself', () => {
		expect(holdsOf(brnWithTrigger(waiting, b, 'four'))).toEqual({
			one: 'lost',
			two: 'lost',
			three: 'lost',
			four: 'holds',
		});
	});

	it('one that has lost its id does not get it', () => {
		const lost = [entry('one', b, 'lost'), entry('two', b, 'holds')];
		expect(holdsOf(brnWithoutTrigger(lost, 'two'))).toEqual({ one: 'lost' });
	});
});

describe('without a rename by the owner', () => {
	const ids = ['a', 'b', 'c'].map((id) => toBrnTriggerId(id));
	const names = ['one', 'two', 'three'];
	type Entry = BrnRegisteredTrigger<string>;
	type Step = { readonly name: string; readonly id: BrnTriggerId | null };
	const steps: readonly Step[] = names.flatMap((name) => [...ids, null].map((id) => ({ name, id })));

	/** One map by id, as the handle had it before the list: a rename deletes the old id and sets the new one. */
	function onMap(held: ReadonlyMap<BrnTriggerId, string>, from: BrnTriggerId | undefined, { name, id }: Step) {
		const next = new Map(held);
		if (from !== undefined && next.get(from) === name && id !== from) next.delete(from);
		return id === null || id === from ? next : next.set(id, name);
	}

	function onList(list: readonly Entry[], from: BrnTriggerId | undefined, { name, id }: Step): readonly Entry[] {
		if (id === null) return list.filter(({ trigger }) => trigger !== name);
		if (id === from) return list;
		return from === undefined ? brnWithTrigger(list, id, name) : brnWithRenamedTrigger(list, id, name);
	}

	it('finds the same triggers in the same order as one map by id, in every sequence of five changes', () => {
		const different: string[] = [];
		const counted = { sequences: 0 };
		const walk = (
			list: readonly Entry[],
			held: ReadonlyMap<BrnTriggerId, string>,
			given: ReadonlyMap<string, BrnTriggerId | null>,
			path: readonly string[],
		): void => {
			if (JSON.stringify([...brnTriggerHolders(list)]) !== JSON.stringify([...held])) different.push(path.join(' '));
			if (path.length === 5) {
				counted.sequences += 1;
				return;
			}
			for (const step of steps) {
				const from = given.get(step.name) ?? undefined;
				if (from === undefined && step.id === null) continue;
				walk(onList(list, from, step), onMap(held, from, step), new Map(given).set(step.name, step.id), [
					...path,
					`${step.name}:${step.id ?? 'gone'}`,
				]);
			}
		};
		walk([], new Map(), new Map(), []);
		expect(different).toEqual([]);
		expect(counted.sequences).toBeGreaterThan(100_000);
	});
});
