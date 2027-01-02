import { brnMenuInputHeld } from './brn-menu-derived';
import { afterFrom, context, type TestEvent, type TestState } from './brn-menu-table-fixture.test';
import { nextBrnMenuState } from './brn-menu-update';
import { entryOf, filtered, virtually } from './brn-menu-virtual-table-fixture.test';

const menu = virtually(
	{ type: 'input-rendered', input: 'box' },
	filtered({ type: 'item-registered', entry: entryOf('a', 'Apple') }),
	{ type: 'items-settled' },
	{ type: 'opened', input: 'keyboard' },
);
const nextState = (state: TestState, event: TestEvent) => nextBrnMenuState(state, event, context);
const held = afterFrom(menu, { type: 'input-focused', from: 'elsewhere' });

describe('whether the input of a filterable menu holds the focus', () => {
	it('holds it from the focus of the input to its blur', () => {
		expect(brnMenuInputHeld(menu)).toBe(false);
		expect(brnMenuInputHeld(held)).toBe(true);
		expect(brnMenuInputHeld(afterFrom(held, filtered({ type: 'input-blurred' })))).toBe(false);
	});

	it('no longer holds it once the input is removed or the menu is destroyed', () => {
		expect(brnMenuInputHeld(afterFrom(held, { type: 'input-removed', input: 'box' }))).toBe(false);
		expect(brnMenuInputHeld(afterFrom(held, { type: 'destroyed' }))).toBe(false);
	});

	it('re-announces the input after a render only while the input holds the focus', () => {
		expect(nextState(held, { type: 'input-return-rendered' }).commands).toEqual([{ type: 'reannounce-input' }]);
		expect(nextState(menu, { type: 'input-return-rendered' }).commands).toEqual([]);
	});
});
