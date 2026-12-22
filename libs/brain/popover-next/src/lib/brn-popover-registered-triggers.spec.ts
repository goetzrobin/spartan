import {
	type BrnRegisteredTrigger,
	brnHoldersLast,
	brnTriggerHolders,
	brnWithRenamedTrigger,
	brnWithTrigger,
} from './brn-popover-registered-triggers';
import { toBrnTriggerId } from './model/brn-popover-model';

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

	it('renames the holders last', () => {
		expect(brnHoldersLast(brnWithRenamedTrigger(two, a, 'second'))).toEqual(['first', 'second']);
		expect(brnHoldersLast(brnWithRenamedTrigger(two, b, 'first'))).toEqual(['second', 'first']);
	});

	it('puts a new trigger in the place of the one whose id it takes', () => {
		expect([...brnTriggerHolders(brnWithTrigger(two, a, 'third'))]).toEqual([
			[a, 'third'],
			[b, 'second'],
		]);
	});
});
