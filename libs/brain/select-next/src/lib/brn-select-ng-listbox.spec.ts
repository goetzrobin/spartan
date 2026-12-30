import {
	closed,
	expanded,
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

describe('ng-primitives listbox-primitive.test.ts on the select popup', () => {
	describe('roles & attributes', () => {
		it('sets role="listbox" on the popup and role="option" on each option [nglb-1, nglb-19, nglb-20, ngsel-105]', async () => {
			const fixture = await renderNg();
			await openWithClick(fixture);

			expect(get('popup').getAttribute('role')).toBe('listbox');
			expect(option('Apple').getAttribute('role')).toBe('option');
			expect(option('Banana').getAttribute('role')).toBe('option');
			expect(option('Cherry').getAttribute('role')).toBe('option');
		});
	});

	describe('keyboard navigation', () => {
		it('should navigate options with ArrowDown [nglb-28]', async () => {
			const fixture = await renderNg();
			await openWithKey(fixture, '{ArrowDown}');
			await litIs(fixture, 'Apple');

			await press(fixture, '{ArrowDown}');
			await litIs(fixture, 'Banana');

			await press(fixture, '{ArrowDown}');
			await litIs(fixture, 'Cherry');
		});

		it('should navigate options with ArrowUp [nglb-29, ngsel-70]', async () => {
			const fixture = await renderNg();
			await openWithKey(fixture, '{ArrowDown}');
			await press(fixture, '{ArrowDown}{ArrowDown}');
			await litIs(fixture, 'Cherry');

			await press(fixture, '{ArrowUp}');

			await litIs(fixture, 'Banana');
		});

		it('should navigate to first option with Home key [nglb-30, ngsel-72]', async () => {
			const fixture = await renderNg();
			await openWithKey(fixture, '{ArrowDown}');
			await press(fixture, '{ArrowDown}{ArrowDown}');
			await litIs(fixture, 'Cherry');

			await press(fixture, '{Home}');

			await litIs(fixture, 'Apple');
		});

		it('should navigate to last option with End key [nglb-31, ngsel-73]', async () => {
			const fixture = await renderNg();
			await openWithKey(fixture, '{ArrowDown}');
			await litIs(fixture, 'Apple');

			await press(fixture, '{End}');

			await litIs(fixture, 'Cherry');
		});

		it('should prevent default on arrow keys to stop the page scrolling [nglb-32]', async () => {
			const fixture = await renderNg();
			await openWithKey(fixture, '{ArrowDown}');
			await litIs(fixture, 'Apple');
			const key = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });

			option('Apple').dispatchEvent(key);

			expect(key.defaultPrevented).toBe(true);
		});

		it('should cycle through matches when a typeahead character is repeated [nglb-34]', async () => {
			const fixture = await renderNg((host) => host.options.set(['Apple', 'Avocado', 'Banana']));
			await openWithKey(fixture, '{ArrowDown}');
			await litIs(fixture, 'Apple');

			await press(fixture, 'a');
			await litIs(fixture, 'Avocado');

			await press(fixture, 'a');
			await litIs(fixture, 'Apple');
		});

		it('should keep the active option when no option matches the typed character [nglb-35]', async () => {
			const fixture = await renderNg();
			await openWithKey(fixture, '{ArrowDown}');
			await litIs(fixture, 'Apple');

			await press(fixture, 'z');

			expect(lit()).toBe('Apple');
		});

		it('should skip disabled options during typeahead [nglb-36]', async () => {
			const fixture = await renderNg((host) => {
				host.options.set(['Apple', 'Banana', 'Blueberry']);
				host.disabledOptions.set(['Banana']);
			});
			await openWithKey(fixture, '{ArrowDown}');
			await litIs(fixture, 'Apple');

			await press(fixture, 'b');

			await litIs(fixture, 'Blueberry');
		});

		it('should not wrap past the last option with ArrowDown [nglb-37]', async () => {
			const fixture = await renderNg((host) => host.options.set(['Apple', 'Banana']));
			await openWithKey(fixture, '{ArrowDown}');
			await press(fixture, '{ArrowDown}');
			await litIs(fixture, 'Banana');

			await press(fixture, '{ArrowDown}');

			expect(lit()).toBe('Banana');
		});

		it('should not wrap before the first option with ArrowUp [nglb-38]', async () => {
			const fixture = await renderNg((host) => host.options.set(['Apple', 'Banana']));
			await openWithKey(fixture, '{ArrowDown}');
			await litIs(fixture, 'Apple');

			await press(fixture, '{ArrowUp}');

			expect(lit()).toBe('Apple');
		});

		it('should make the selected option the active one when the popup opens [nglb-39]', async () => {
			const fixture = await renderNg((host) => host.value.set('Banana'));

			await openWithKey(fixture, '{ArrowDown}');

			await litIs(fixture, 'Banana');
			expect(option('Apple').hasAttribute('data-highlighted')).toBe(false);
		});
	});

	describe('single selection', () => {
		it('should select option on click [nglb-42, nglb-4]', async () => {
			const fixture = await renderNg();
			await openWithClick(fixture);

			await pick(fixture, 'Banana');

			expect(fixture.componentInstance.changes).toEqual(['Banana']);
		});

		it('should replace the selection when a different option is clicked [nglb-43, nglb-5]', async () => {
			const fixture = await renderNg();
			await openWithClick(fixture);
			await pick(fixture, 'Apple');
			await closed(fixture);
			await openWithClick(fixture);

			await pick(fixture, 'Banana');

			expect(fixture.componentInstance.changes).toEqual(['Apple', 'Banana']);
			expect(fixture.componentInstance.value()).toBe('Banana');
		});

		it('should set aria-selected on every option and move it with the selection [nglb-45]', async () => {
			const fixture = await renderNg((host) => host.value.set('Banana'));
			await openWithClick(fixture);
			expect(option('Apple').getAttribute('aria-selected')).toBe('false');
			expect(option('Banana').getAttribute('aria-selected')).toBe('true');

			await pick(fixture, 'Apple');
			await closed(fixture);
			await openWithClick(fixture);

			expect(option('Apple').getAttribute('aria-selected')).toBe('true');
			expect(option('Banana').getAttribute('aria-selected')).toBe('false');
		});

		it('should move aria-selected with a selection made from the keyboard [nglb-46]', async () => {
			const fixture = await renderNg();
			await openWithKey(fixture, '{ArrowDown}');
			await litIs(fixture, 'Apple');
			await press(fixture, '{Enter}');
			await closed(fixture);
			await openWithKey(fixture, '{ArrowDown}');
			expect(selected()).toEqual(['Apple']);

			await press(fixture, '{ArrowDown}');
			await litIs(fixture, 'Banana');
			await press(fixture, ' ');
			await closed(fixture);
			await openWithKey(fixture, '{ArrowDown}');

			expect(selected()).toEqual(['Banana']);
		});
	});

	describe('multiple selection', () => {
		it('should accumulate selected values and stay open [nglb-47, nglb-6, nglb-100, ngsel-11, ngsel-74]', async () => {
			const fixture = await renderNg((host) => host.multiple.set(true));
			await openWithClick(fixture);

			await pick(fixture, 'Apple');
			expect(fixture.componentInstance.changes).toEqual([['Apple']]);
			expect(expanded()).toBe('true');

			await pick(fixture, 'Cherry');
			expect(fixture.componentInstance.changes).toEqual([['Apple'], ['Apple', 'Cherry']]);
			expect(expanded()).toBe('true');
		});

		it('should show data-multiple attribute when multiple is enabled [ngsel-75]', async () => {
			const fixture = await renderNg((host) => host.multiple.set(true));
			expect(get('trigger').getAttribute('data-multiple')).toBe('');

			fixture.componentInstance.multiple.set(false);
			await settle(fixture);

			expect(get('trigger').hasAttribute('data-multiple')).toBe(false);
		});

		it('should deselect an already-selected value on click [nglb-48]', async () => {
			const fixture = await renderNg((host) => host.multiple.set(true));
			await openWithClick(fixture);
			await pick(fixture, 'Apple');
			await pick(fixture, 'Banana');
			expect(fixture.componentInstance.value()).toEqual(['Apple', 'Banana']);

			await pick(fixture, 'Apple');

			expect(fixture.componentInstance.value()).toEqual(['Banana']);
		});

		it('should set aria-selected on every option as options are selected and deselected [nglb-49]', async () => {
			const fixture = await renderNg((host) => {
				host.multiple.set(true);
				host.value.set(['Apple', 'Banana']);
			});
			await openWithClick(fixture);
			expect(selected()).toEqual(['Apple', 'Banana']);
			expect(option('Cherry').getAttribute('aria-selected')).toBe('false');

			await pick(fixture, 'Apple');
			await pick(fixture, 'Cherry');

			await until(fixture, () => {
				expect(selected()).toEqual(['Banana', 'Cherry']);
			});
			expect(option('Apple').getAttribute('aria-selected')).toBe('false');
		});

		it('should set aria-selected from a two-way bound value and keep both in step [nglb-50]', async () => {
			const fixture = await renderNg((host) => {
				host.multiple.set(true);
				host.value.set(['Banana']);
			});
			await openWithClick(fixture);
			expect(selected()).toEqual(['Banana']);

			await pick(fixture, 'Apple');

			expect(fixture.componentInstance.value()).toEqual(['Banana', 'Apple']);
			await until(fixture, () => {
				expect(selected()).toEqual(['Apple', 'Banana']);
			});
		});
	});
});
