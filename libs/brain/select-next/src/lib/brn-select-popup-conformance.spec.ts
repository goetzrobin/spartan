import { userEvent } from 'vitest/browser';
import {
	closed,
	expanded,
	litIs,
	openWithClick,
	openWithKey,
	option,
	press,
	pressOutside,
	renderNg,
} from './brn-select-ported-host.test';
import { find, get, settle, until } from './brn-select-testing.test';

describe('popupConformanceTests: select', () => {
	describe('controlled mode', () => {
		it('opens the popup with the `open` prop [sel-426]', async () => {
			const fixture = await renderNg((host) => host.open.set(false));
			expect(find('popup')).toBe(null);

			fixture.componentInstance.open.set(true);

			await until(fixture, () => {
				expect(get('popup').checkVisibility()).toBe(true);
			});
		});
	});

	describe('prop: defaultOpen', () => {
		it('opens initially and remains uncontrolled [sel-428]', async () => {
			const fixture = await renderNg((host) => host.defaultOpen.set(true));
			await until(fixture, () => {
				expect(get('popup').checkVisibility()).toBe(true);
			});

			await press(fixture, '{Escape}');

			await closed(fixture);
		});
	});

	describe('ARIA attributes', () => {
		it('has the listbox role on the popup [sel-445]', async () => {
			const fixture = await renderNg((host) => host.open.set(true));

			await until(fixture, () => {
				expect(get('popup').getAttribute('role')).toBe('listbox');
			});
		});

		it('has the `aria-controls` attribute on the trigger [sel-446]', async () => {
			const fixture = await renderNg((host) => host.open.set(true));

			await until(fixture, () => {
				expect(get('popup').id).not.toBe('');
				expect(get('trigger').getAttribute('aria-controls')).toBe(get('popup').id);
			});
		});

		it('opens on trigger click and sets `aria-expanded` on the trigger [sel-447]', async () => {
			const fixture = await renderNg();
			expect(find('popup')).toBe(null);
			expect(expanded()).toBe('false');

			await userEvent.click(get('trigger'));

			await until(fixture, () => {
				expect(get('popup').getAttribute('role')).toBe('listbox');
				expect(get('popup').checkVisibility()).toBe(true);
			});
			expect(expanded()).toBe('true');
		});

		it('has the `aria-haspopup` attribute on the trigger [sel-448]', async () => {
			const fixture = await renderNg((host) => host.open.set(false));
			expect(get('trigger').getAttribute('aria-haspopup')).toBe('listbox');

			fixture.componentInstance.open.set(true);
			await until(fixture, () => {
				expect(expanded()).toBe('true');
			});

			expect(get('trigger').getAttribute('aria-haspopup')).toBe('listbox');
		});

		it('allows a custom `id` prop [sel-449]', async () => {
			const fixture = await renderNg((host) => {
				host.open.set(true);
				host.popupId.set('TestId');
			});

			await until(fixture, () => {
				expect(get('popup').id).toBe('TestId');
				expect(get('trigger').getAttribute('aria-controls')).toBe('TestId');
			});
		});
	});
});

describe('popupListConformanceTests: select, ported after the first round', () => {
	it('prevents the default scrolling of navigation keys [sel-492]', async () => {
		const fixture = await renderNg();
		await openWithKey(fixture, '{ArrowDown}');
		await until(fixture, () => {
			expect(document.activeElement).toBe(option('Apple'));
		});

		for (const key of ['ArrowDown', 'ArrowUp', 'End', 'Home']) {
			const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
			(document.activeElement ?? document.body).dispatchEvent(event);
			expect(event.defaultPrevented).toBe(true);
		}
	});

	it('closes on Escape without committing, and keeps focus on the trigger [sel-499]', async () => {
		const fixture = await renderNg();
		await openWithKey(fixture, '{ArrowDown}');
		await press(fixture, '{ArrowDown}');
		await litIs(fixture, 'Banana');

		await press(fixture, '{Escape}');

		await closed(fixture);
		await until(fixture, () => {
			expect(document.activeElement).toBe(get('trigger'));
		});
		expect(get('trigger').hasAttribute('aria-activedescendant')).toBe(false);
		expect(fixture.componentInstance.activated).toEqual([]);
		expect(fixture.componentInstance.changes).toEqual([]);
	});

	it('closes on an outside press without committing [sel-502]', async () => {
		const fixture = await renderNg();
		await openWithClick(fixture);
		await userEvent.hover(option('Banana'));
		await litIs(fixture, 'Banana');

		await pressOutside(fixture);

		await closed(fixture);
		expect(fixture.componentInstance.activated).toEqual([]);
		expect(fixture.componentInstance.changes).toEqual([]);
	});

	it('closes when the trigger is clicked again [sel-504]', async () => {
		const fixture = await renderNg();
		await openWithClick(fixture);

		await userEvent.click(get('trigger'));

		await closed(fixture);
		await settle(fixture);
		expect(expanded()).toBe('false');
	});
});
