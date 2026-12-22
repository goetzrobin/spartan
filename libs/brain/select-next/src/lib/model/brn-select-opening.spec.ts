import { describe, expect, it } from 'vitest';
import {
	after,
	changed,
	describeCommands,
	describeResult,
	entry,
	listed,
	single,
	step,
} from './brn-select-table-fixture.test';

describe('select-next opening phase: settle-opening carries its opening', () => {
	const reopened = after(listed(single('banana')), [
		{ type: 'popup-opened' },
		{ type: 'popup-closed' },
		{ type: 'popup-opened' },
	]);

	it('asks to settle the second opening when the popup reopens', () => {
		const closing = after(listed(single('banana')), [{ type: 'popup-opened' }, { type: 'popup-closed' }]);
		expect(describeCommands(step(closing, { type: 'popup-opened' }).commands)).toContain('settle opening 2');
	});

	it('ignores the settle of an earlier opening, so a reopened popup stays entering', () => {
		const stale = step(reopened, { type: 'opening-settled', opening: 1 });
		expect(describeResult(stale.result)).toBe('ignored');
		expect(stale.state).toMatchObject({ phase: { kind: 'entering', opening: 2 } });
	});

	it('settles on the settle of the current opening', () => {
		const current = step(reopened, { type: 'opening-settled', opening: 2 });
		expect(current.state).toMatchObject({ phase: { kind: 'settled' } });
	});

	it('keeps the reason of the item an opening highlighted when that item only changes', () => {
		const keyboard = { openInput: 'keyboard', openAction: 'activate' } as const;
		const opened = after(listed(single(null)), [{ type: 'popup-opened' }], keyboard);
		expect(opened).toMatchObject({ highlight: { key: 'a', reason: 'none' } });
		const renamed = step(opened, changed(entry('a', 'Apple pie')), keyboard).state;
		expect(renamed).toMatchObject({ highlight: { key: 'a', reason: 'none' } });
	});
});
