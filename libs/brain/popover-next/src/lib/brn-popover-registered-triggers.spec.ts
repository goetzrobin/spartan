import {
	type BrnRegisteredTrigger,
	brnEvictedIds,
	brnHoldersAfterOwner,
	brnTriggerHolders,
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

	it('keeps the place of a renamed trigger', () => {
		const c = toBrnTriggerId('c');
		expect([...brnTriggerHolders(brnWithRenamedTrigger(two, c, 'first'))]).toEqual([
			[c, 'first'],
			[b, 'second'],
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
	const c = toBrnTriggerId('c');
	const entry = (trigger: string, id: BrnTriggerId, holdsId: boolean) => ({ trigger, id, holdsId });
	const toB = (id: BrnTriggerId) => (id === a ? b : id);

	it.each([
		{
			name: 'every holder keeps its hold, also when two swap',
			before: [entry('one', a, true), entry('two', b, true)],
			ids: { one: b, two: a },
			held: { one: true, two: true },
		},
		{
			name: 'a trigger that lost its id gets no hold when the id has a new name',
			before: [entry('one', a, false), entry('two', a, true)],
			ids: { one: b, two: b },
			held: { one: false, two: true },
		},
		{
			name: 'nor when the one that took it is gone',
			before: [entry('one', a, false)],
			ids: { one: b },
			held: { one: false },
		},
		{
			name: 'it holds an id that sets it apart from the one that took its id',
			before: [entry('one', a, false), entry('two', a, true)],
			ids: { one: b, two: a },
			held: { one: true, two: true },
		},
		{
			name: 'and an id the old one was not renamed to',
			before: [entry('one', a, false)],
			ids: { one: c },
			held: { one: true },
		},
		{
			name: 'but not one that another trigger holds',
			before: [entry('one', a, false), entry('two', a, true), entry('three', b, true)],
			ids: { one: b, two: a, three: b },
			held: { one: false, two: true, three: true },
		},
	])('$name', ({ before, ids, held }) => {
		const given = new Map(Object.entries(ids));
		const after = before.map((each) => ({ ...each, id: given.get(each.trigger) ?? each.id }));
		const evictedIds = brnEvictedIds(before, toB);
		const result = brnHoldersAfterOwner({ before, after, open: undefined, evictedIds });
		expect(Object.fromEntries(result.map(({ trigger, holdsId }) => [trigger, holdsId]))).toEqual(held);
	});

	it('of two holders that get one id, the trigger of the open popup keeps it, else the last one', () => {
		const before = [entry('one', a, true), entry('two', b, true)];
		const after = [entry('one', c, true), entry('two', c, true)];
		const holder = (open: string | undefined) =>
			brnTriggerHolders(brnHoldersAfterOwner({ before, after, open, evictedIds: new Map() })).get(c);
		expect([holder('one'), holder('two'), holder(undefined)]).toEqual(['one', 'two', 'two']);
	});
});
