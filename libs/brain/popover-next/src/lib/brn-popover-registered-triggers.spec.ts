import {
	type BrnRegisteredTrigger,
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
