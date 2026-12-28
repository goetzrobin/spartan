import {
	type BrnRegisteredTrigger,
	brnHoldersAfterOwner,
	brnTriggerHolders,
	brnWithFreeIds,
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

describe('who holds an id after a rename by the owner', () => {
	const entry = (trigger: string, id: BrnTriggerId, holdsId: boolean) => ({ trigger, id, holdsId });

	it.each([
		{
			name: 'every holder keeps its hold',
			renamed: [entry('one', b, true), entry('two', a, true)],
			remembered: null,
			held: { one: true, two: true },
		},
		{
			name: 'a trigger that lost its id does not take it from its holder',
			renamed: [entry('one', b, false), entry('two', b, true)],
			remembered: null,
			held: { one: false, two: true },
		},
		{
			name: 'it holds an id that nobody else has',
			renamed: [entry('one', a, false), entry('two', b, true)],
			remembered: null,
			held: { one: true, two: true },
		},
		{
			name: 'but not the one the popover remembers for a row that is gone',
			renamed: [entry('one', b, false)],
			remembered: b,
			held: { one: false },
		},
		{
			name: 'of two that lost their id, the first holds it',
			renamed: [entry('one', a, false), entry('two', a, false)],
			remembered: null,
			held: { one: true, two: false },
		},
	])('$name', ({ renamed, remembered, held }) => {
		const result = brnHoldersAfterOwner({ renamed, open: undefined, remembered });
		expect(Object.fromEntries(result.map(({ trigger, holdsId }) => [trigger, holdsId]))).toEqual(held);
	});

	it('of two holders that get one id, the trigger of the open popup keeps it, else the last one', () => {
		const renamed = [entry('one', a, true), entry('two', a, true)];
		const holder = (open: string | undefined) =>
			brnTriggerHolders(brnHoldersAfterOwner({ renamed, open, remembered: null })).get(a);
		expect([holder('one'), holder('two'), holder(undefined)]).toEqual(['one', 'two', 'two']);
	});
});

describe('the free ids at the end of the pass', () => {
	const entry = (trigger: string, id: BrnTriggerId, holdsId: boolean) => ({ trigger, id, holdsId });
	const waiting = [entry('one', b, false), entry('two', b, false)];

	it('of two that wait for one id, the first gets it', () => {
		expect(brnTriggerHolders(brnWithFreeIds({ registered: waiting, before: [], remembered: null })).get(b)).toBe('one');
	});

	it('the id that the popover remembers goes to one that took it in this pass, not to one that had it before', () => {
		const before = [entry('one', b, true), entry('two', a, true)];
		expect(brnTriggerHolders(brnWithFreeIds({ registered: waiting, before, remembered: b })).get(b)).toBe('two');
		expect(brnTriggerHolders(brnWithFreeIds({ registered: waiting, before, remembered: a })).get(b)).toBe('one');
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
