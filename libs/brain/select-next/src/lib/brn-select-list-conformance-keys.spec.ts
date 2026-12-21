import { userEvent } from 'vitest/browser';
import {
	type NgFixture,
	expanded,
	litIs,
	openWithClick,
	openWithKey,
	option,
	press,
	renderNg,
} from './brn-select-ported-host.test';
import { get, settle, wait } from './brn-select-testing.test';

const ITEMS = Array.from({ length: 6 }, (_, index) => `Item ${index}`);

function nothingCommitted(fixture: NgFixture): void {
	expect(fixture.componentInstance.activated).toEqual([]);
	expect(fixture.componentInstance.changes).toEqual([]);
}

function focusOwner(): string {
	const active = document.activeElement;
	if (active === get('trigger')) return 'trigger';
	if (active === get('popup')) return 'popup';
	return active?.getAttribute('role') === 'option' ? 'item' : 'other';
}

async function navigate(fixture: NgFixture, steps: number): Promise<void> {
	for (let step = 0; step < steps; step += 1) await press(fixture, '{ArrowDown}');
}

describe('popupListConformanceTests: select keys and pointer', () => {
	it('lets the pointer take the highlight back after keyboard navigation [sel-463]', async () => {
		const fixture = await renderNg((host) => host.options.set(ITEMS));
		await openWithKey(fixture, '{ArrowDown}');
		await litIs(fixture, 'Item 0');
		await navigate(fixture, 3);
		await litIs(fixture, 'Item 3');

		await userEvent.hover(option('Item 1'));

		await litIs(fixture, 'Item 1');
		expect(document.activeElement).toBe(option('Item 1'));
	});

	it('ignores right clicks on the trigger and on items [sel-468]', async () => {
		const fixture = await renderNg((host) => host.options.set(ITEMS));

		await userEvent.click(get('trigger'), { button: 'right' });
		await settle(fixture);
		expect(expanded()).toBe('false');

		await openWithClick(fixture);
		await userEvent.click(option('Item 2'), { button: 'right' });
		await settle(fixture);

		expect(expanded()).toBe('true');
		nothingCommitted(fixture);
	});

	it('opens past a disabled first item [sel-475]', async () => {
		const fixture = await renderNg((host) => {
			host.options.set(ITEMS);
			host.disabledOptions.set(['Item 0']);
		});

		await openWithKey(fixture, '{ArrowDown}');

		await litIs(fixture, 'Item 1');
	});

	it.each(['{Enter}', ' '])('opens with %s without activating an item [sel-476]', async (key) => {
		const fixture = await renderNg((host) => host.options.set(ITEMS));

		await openWithKey(fixture, key);

		expect(expanded()).toBe('true');
		nothingCommitted(fixture);
		await litIs(fixture, 'Item 0');
		expect(document.activeElement).toBe(option('Item 0'));
	});

	it('moves to disabled ends with End and Home [sel-488]', async () => {
		const fixture = await renderNg((host) => {
			host.options.set(ITEMS);
			host.disabledOptions.set(['Item 0', 'Item 5']);
		});
		await openWithKey(fixture, '{ArrowDown}');

		await press(fixture, '{End}');
		await litIs(fixture, 'Item 5');

		await press(fixture, '{Home}');
		await litIs(fixture, 'Item 0');
	});

	it('starts a new typeahead search after a pause [sel-491]', async () => {
		const fixture = await renderNg((host) => host.options.set(['Alpha', 'Bravo', 'Charlie']));
		await openWithKey(fixture, '{ArrowDown}');

		await press(fixture, 'b');
		await litIs(fixture, 'Bravo');

		await wait(1000);
		await press(fixture, 'c');

		await litIs(fixture, 'Charlie');
	});

	it('opens and handles keys without losing focus when the list is empty [sel-497]', async () => {
		const fixture = await renderNg((host) => host.options.set([]));
		get('trigger').focus();

		await press(fixture, '{ArrowDown}');
		expect(expanded()).toBe('true');
		expect(focusOwner()).toBe('popup');

		await press(fixture, '{ArrowDown}{ArrowUp}{Enter}');

		expect(focusOwner()).toBe('popup');
	});

	it('does not activate anything when every item is disabled [sel-498]', async () => {
		const fixture = await renderNg((host) => {
			host.options.set(ITEMS);
			host.disabledOptions.set(ITEMS);
		});
		get('trigger').focus();

		await press(fixture, '{ArrowDown}');
		await press(fixture, '{ArrowDown}{ArrowUp}{Enter}');

		nothingCommitted(fixture);
		expect(['trigger', 'item', 'popup']).toContain(focusOwner());
	});
});
