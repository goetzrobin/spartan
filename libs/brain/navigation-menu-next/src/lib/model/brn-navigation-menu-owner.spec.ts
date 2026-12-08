import { type BrnPopoverOwnerChange, type BrnTriggerId, toBrnTriggerId } from '@spartan-ng/brain/popover-next';
import { brnNavigationMenuShownTrigger } from './brn-navigation-menu-owner';

const a = toBrnTriggerId('a');
const b = toBrnTriggerId('b');

const table: readonly [string, BrnPopoverOwnerChange, BrnTriggerId | null][] = [
	['moved from nothing shows the new trigger', { kind: 'moved', from: null, to: a }, a],
	['moved between triggers shows the new trigger', { kind: 'moved', from: a, to: b }, b],
	['renamed shows the trigger under its new id', { kind: 'renamed', from: a, to: b }, b],
	['unowned-open shows no trigger', { kind: 'unowned-open' }, null],
	['closing shows no trigger', { kind: 'closing' }, null],
	['closed shows no trigger', { kind: 'closed' }, null],
];

describe('brnNavigationMenuShownTrigger', () => {
	it.each(table)('%s', (_name, change, expected) => {
		expect(brnNavigationMenuShownTrigger(change)).toBe(expected);
	});

	it('has a row for every owner change kind', () => {
		expect(table.map(([, change]) => change.kind).sort()).toEqual(
			['moved', 'moved', 'renamed', 'unowned-open', 'closing', 'closed'].sort(),
		);
	});
});
