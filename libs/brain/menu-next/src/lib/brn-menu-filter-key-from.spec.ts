import { press, renderFilterMenu } from './brn-menu-filter-testing.test';
import { BrnMenuStore } from './brn-menu-store';
import { get } from './brn-menu-testing.test';

function spySend() {
	return vi.spyOn(BrnMenuStore.prototype, 'send');
}

function keysFrom(send: ReturnType<typeof spySend>): string[] {
	return send.mock.calls.flatMap(([event]) => (event.type === 'input-key-pressed' ? [event.from] : []));
}

describe('a key a filterable menu hands to its input', () => {
	it('says it was pressed in the input', async () => {
		const fixture = await renderFilterMenu();
		const send = spySend();
		await press(fixture, '{ArrowDown}');
		expect(keysFrom(send)).toEqual(['input']);
		send.mockRestore();
	});

	it('says it was pressed on the trigger', async () => {
		const fixture = await renderFilterMenu();
		get('trigger').focus();
		const send = spySend();
		await press(fixture, '{ArrowDown}');
		expect(keysFrom(send)).toEqual(['trigger']);
		send.mockRestore();
	});

	it('says it was pressed in the list', async () => {
		const fixture = await renderFilterMenu();
		get('list').tabIndex = -1;
		get('list').focus();
		const send = spySend();
		await press(fixture, '{ArrowDown}');
		expect(keysFrom(send)).toEqual(['list']);
		send.mockRestore();
	});
});
