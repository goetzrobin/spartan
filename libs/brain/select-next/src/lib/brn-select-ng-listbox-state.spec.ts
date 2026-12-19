import { userEvent } from 'vitest/browser';
import {
	closed,
	expanded,
	leaveItems,
	lit,
	litIs,
	openWithClick,
	openWithKey,
	option,
	pick,
	press,
	renderNg,
	selected,
} from './brn-select-ported-host.test';
import { get, settle, until } from './brn-select-testing.test';

describe('ng-primitives listbox-primitive.test.ts on the select popup: state', () => {
	describe('disabled options', () => {
		it('should set data-disabled and aria-disabled on disabled options [nglb-51, nglb-52]', async () => {
			const fixture = await renderNg((host) => host.disabledOptions.set(['Apple']));
			await openWithClick(fixture);

			expect(option('Apple').hasAttribute('data-disabled')).toBe(true);
			expect(option('Apple').getAttribute('aria-disabled')).toBe('true');
			expect(option('Banana').hasAttribute('data-disabled')).toBe(false);
		});

		it('should set aria-disabled on a disabled option and follow its disabled input [ngsel-80]', async () => {
			const fixture = await renderNg((host) => host.disabledOptions.set(['Cherry']));
			await openWithClick(fixture);
			expect(option('Cherry').getAttribute('aria-disabled')).toBe('true');
			expect(option('Apple').getAttribute('aria-disabled')).not.toBe('true');

			fixture.componentInstance.disabledOptions.set([]);
			await until(fixture, () => {
				expect(option('Cherry').getAttribute('aria-disabled')).not.toBe('true');
			});

			fixture.componentInstance.disabledOptions.set(['Cherry']);
			await until(fixture, () => {
				expect(option('Cherry').getAttribute('aria-disabled')).toBe('true');
			});
		});

		it('should not select disabled options on click [nglb-53, nglb-7]', async () => {
			const fixture = await renderNg((host) => host.disabledOptions.set(['Apple']));
			await openWithClick(fixture);

			await userEvent.click(option('Apple'), { force: true });
			await settle(fixture);

			expect(fixture.componentInstance.changes).toEqual([]);
			expect(option('Apple').getAttribute('aria-selected')).toBe('false');
		});

		it('should set aria-selected on a disabled option selected by the default value [nglb-54]', async () => {
			const fixture = await renderNg((host) => {
				host.disabledOptions.set(['Apple']);
				host.value.set('Apple');
			});
			await openWithClick(fixture);
			expect(option('Apple').getAttribute('aria-selected')).toBe('true');

			await userEvent.click(option('Apple'), { force: true });
			await settle(fixture);

			expect(option('Apple').getAttribute('aria-selected')).toBe('true');
			expect(fixture.componentInstance.changes).toEqual([]);
		});
	});

	describe('disabled listbox', () => {
		it('should not select an option on click when the select is disabled [nglb-57, ngsel-81, old-sel-2]', async () => {
			const fixture = await renderNg((host) => host.disabledOptions.set(['Cherry']));
			await openWithClick(fixture);

			fixture.componentInstance.disabled.set(true);
			await until(fixture, () => {
				expect(option('Apple').getAttribute('aria-disabled')).toBe('true');
			});
			expect(option('Apple').hasAttribute('data-disabled')).toBe(true);
			expect(option('Cherry').getAttribute('aria-disabled')).toBe('true');
			expect(get('trigger').hasAttribute('disabled')).toBe(true);
			await userEvent.click(option('Apple'), { force: true });
			await settle(fixture);
			expect(fixture.componentInstance.changes).toEqual([]);
			expect(fixture.componentInstance.value()).toBe(null);

			fixture.componentInstance.disabled.set(false);
			await until(fixture, () => {
				expect(option('Apple').hasAttribute('data-disabled')).toBe(false);
			});
			expect(option('Apple').getAttribute('aria-disabled')).not.toBe('true');
			expect(option('Cherry').getAttribute('aria-disabled')).toBe('true');
			expect(option('Cherry').hasAttribute('data-disabled')).toBe(true);
		});

		it('should not select an option via keyboard when the select is disabled [nglb-58]', async () => {
			const fixture = await renderNg();
			await openWithKey(fixture, '{ArrowDown}');
			await litIs(fixture, 'Apple');

			fixture.componentInstance.disabled.set(true);
			await settle(fixture);
			await press(fixture, '{Enter}');
			await press(fixture, ' ');

			expect(fixture.componentInstance.changes).toEqual([]);
		});

		it('cascades data-disabled onto options when the select is disabled [nglb-59]', async () => {
			const fixture = await renderNg();
			await openWithClick(fixture);

			fixture.componentInstance.disabled.set(true);

			await until(fixture, () => {
				expect(option('Apple').getAttribute('data-disabled')).toBe('');
				expect(option('Apple').getAttribute('aria-disabled')).toBe('true');
			});
		});

		it('should not open when clicked and disabled [ngsel-9, ngsel-82]', async () => {
			const fixture = await renderNg((host) => host.disabled.set(true));

			await userEvent.click(get('trigger'), { force: true });
			await settle(fixture, 50);

			expect(expanded()).toBe('false');
		});

		it('should not respond to keyboard events when disabled [ngsel-83]', async () => {
			const fixture = await renderNg((host) => host.disabled.set(true));

			for (const key of ['ArrowDown', 'Enter', ' ']) {
				get('trigger').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
				await settle(fixture);
				expect(expanded()).toBe('false');
			}
		});
	});

	describe('mouse activation', () => {
		it('should activate option on pointer enter [nglb-68, ngsel-85]', async () => {
			const fixture = await renderNg();
			await openWithClick(fixture);

			await userEvent.hover(option('Banana'));

			await litIs(fixture, 'Banana');
		});

		it('should deactivate option on pointer leave [ngsel-86]', async () => {
			const fixture = await renderNg();
			await openWithClick(fixture);
			await userEvent.hover(option('Banana'));
			await litIs(fixture, 'Banana');

			await leaveItems(fixture);

			await litIs(fixture, null);
		});
	});

	describe('compareWith', () => {
		it('should use the comparison function to determine the selected option [nglb-73]', async () => {
			const fixture = await renderNg((host) => {
				host.equal.set((item, value) => item.toLowerCase() === value.toLowerCase());
				host.value.set('banana');
			});

			await openWithClick(fixture);

			expect(selected()).toEqual(['Banana']);
		});
	});

	describe('controlled mode', () => {
		it('should move aria-selected when the parent writes a new value [nglb-74, nglb-75]', async () => {
			const fixture = await renderNg((host) => host.value.set('Apple'));
			await openWithClick(fixture);
			expect(selected()).toEqual(['Apple']);

			fixture.componentInstance.value.set('Cherry');

			await until(fixture, () => {
				expect(selected()).toEqual(['Cherry']);
			});
		});

		it('should update the DOM when a controlled value changes via two-way binding on click [nglb-76]', async () => {
			const fixture = await renderNg((host) => host.value.set('Apple'));
			await openWithClick(fixture);

			await pick(fixture, 'Banana');
			await closed(fixture);
			expect(fixture.componentInstance.value()).toBe('Banana');
			await openWithClick(fixture);

			expect(selected()).toEqual(['Banana']);
		});
	});

	describe('trigger', () => {
		it('opens the popup on ArrowUp, on the last option [nglb-96, ngsel-63, ngsel-64]', async () => {
			const fixture = await renderNg();

			await openWithKey(fixture, '{ArrowUp}');

			await litIs(fixture, 'Cherry');
		});

		it('should keep the selected option active when ArrowUp opens the popup [ngsel-67]', async () => {
			const fixture = await renderNg((host) => host.value.set('Banana'));

			await openWithKey(fixture, '{ArrowUp}');

			await litIs(fixture, 'Banana');
		});

		it.each([
			['Enter', '{Enter}', 'ngsel-68'],
			['Space', ' ', 'ngsel-69'],
		])('should open the popup when %s is pressed [ngsel-68, ngsel-69]', async (_name, key) => {
			const fixture = await renderNg();

			await openWithKey(fixture, key);

			expect(expanded()).toBe('true');
		});

		it('closes the popup when an option is selected in single mode [nglb-98, ngsel-8, ngsel-60]', async () => {
			const fixture = await renderNg();
			await openWithKey(fixture, '{ArrowDown}');

			await pick(fixture, 'Apple');

			await closed(fixture);
			expect(fixture.componentInstance.value()).toBe('Apple');
			expect(get('value').textContent).toBe('Apple');
			expect(lit()).toBe(null);
		});
	});
});
