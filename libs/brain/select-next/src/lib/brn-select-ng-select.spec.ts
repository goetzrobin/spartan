import { userEvent } from 'vitest/browser';
import {
	closed,
	expanded,
	openWithClick,
	openWithKey,
	option,
	pick,
	press,
	pressOutside,
	renderNg,
	selected,
} from './brn-select-ported-host.test';
import { get, settle, until } from './brn-select-testing.test';

describe('ng-primitives select-primitive.test.ts and select-component.test.ts on the rewrite', () => {
	describe('Basic functionality', () => {
		it('should render with placeholder when no value is selected [ngsel-54, ngsel-6]', async () => {
			await renderNg();

			expect(get('value').textContent).toBe('Select an option');
			expect(get('value').hasAttribute('data-placeholder')).toBe(true);
		});

		it('should open when clicked and close when clicked again [ngsel-56, ngsel-57]', async () => {
			const fixture = await renderNg();

			await openWithClick(fixture);
			expect(get('popup').checkVisibility()).toBe(true);

			await userEvent.click(get('trigger'));

			await closed(fixture);
		});

		it('should render all options when the popup is open [ngsel-59]', async () => {
			const fixture = await renderNg();

			await openWithClick(fixture);

			expect(option('Apple').checkVisibility()).toBe(true);
			expect(option('Banana').checkVisibility()).toBe(true);
			expect(option('Cherry').checkVisibility()).toBe(true);
		});

		it('opens on click and selects an option [ngsel-7, ngsel-10]', async () => {
			const fixture = await renderNg();
			await openWithClick(fixture);

			await pick(fixture, 'Apple');

			await closed(fixture);
			expect(fixture.componentInstance.changes).toEqual(['Apple']);
			expect(fixture.componentInstance.value()).toBe('Apple');
			expect(get('value').textContent).toBe('Apple');
		});

		it('should update the selected value when the value input changes [ngsel-61, ngsel-13]', async () => {
			const fixture = await renderNg();

			fixture.componentInstance.value.set('Banana');

			await until(fixture, () => {
				expect(get('value').textContent).toBe('Banana');
			});
			expect(fixture.componentInstance.changes).toEqual([]);
		});

		it('closes on an outside click and re-opens cleanly [ngsel-14, ngsel-20]', async () => {
			const fixture = await renderNg();
			await openWithClick(fixture);

			await pressOutside(fixture);
			await closed(fixture);

			await openWithClick(fixture);
			expect(option('Apple').checkVisibility()).toBe(true);
		});
	});

	describe('ARIA attributes', () => {
		it('should set aria-selected on selected options [ngsel-101]', async () => {
			const fixture = await renderNg((host) => host.value.set('Banana'));

			await openWithClick(fixture);

			expect(option('Banana').getAttribute('aria-selected')).toBe('true');
			expect(option('Apple').getAttribute('aria-selected')).toBe('false');
			expect(selected()).toEqual(['Banana']);
		});
	});

	describe('openChange events', () => {
		it('should emit when clicking outside [ngsel-128]', async () => {
			const fixture = await renderNg();
			await openWithClick(fixture);
			expect(fixture.componentInstance.opens).toEqual([true]);

			await pressOutside(fixture);

			await closed(fixture);
			expect(fixture.componentInstance.opens).toEqual([true, false]);
		});

		it('should emit when pressing Escape key [ngsel-129]', async () => {
			const fixture = await renderNg();
			await openWithClick(fixture);

			await press(fixture, '{Escape}');

			await closed(fixture);
			expect(fixture.componentInstance.opens).toEqual([true, false]);
		});

		it('should emit on outside click after selecting an option in multi-select [ngsel-130]', async () => {
			const fixture = await renderNg((host) => host.multiple.set(true));
			await openWithClick(fixture);
			await pick(fixture, 'Apple');
			expect(expanded()).toBe('true');

			await pressOutside(fixture);

			await closed(fixture);
			expect(fixture.componentInstance.opens).toEqual([true, false]);
		});

		it('should emit on Escape key after selecting an option in multi-select [ngsel-131]', async () => {
			const fixture = await renderNg((host) => host.multiple.set(true));
			await openWithClick(fixture);
			await pick(fixture, 'Apple');

			await press(fixture, '{Escape}');

			await closed(fixture);
			expect(fixture.componentInstance.opens).toEqual([true, false]);
		});
	});

	describe('focus restore', () => {
		it('returns focus to the trigger after a mouse pick [ngsel-29]', async () => {
			const fixture = await renderNg();
			await openWithClick(fixture);

			await pick(fixture, 'Banana');

			await closed(fixture);
			await until(fixture, () => {
				expect(document.activeElement).toBe(get('trigger'));
			});
		});

		it('returns focus to the trigger on Escape [ngsel-30]', async () => {
			const fixture = await renderNg();
			await openWithKey(fixture, '{ArrowDown}');
			expect(document.activeElement).not.toBe(get('trigger'));

			await press(fixture, '{Escape}');

			await closed(fixture);
			await until(fixture, () => {
				expect(document.activeElement).toBe(get('trigger'));
			});
		});

		it('returns focus to the trigger on an outside click on empty space [ngsel-31]', async () => {
			const fixture = await renderNg();
			await openWithClick(fixture);

			await pressOutside(fixture);

			await closed(fixture);
			await settle(fixture);
			expect(document.activeElement).toBe(get('trigger'));
		});
	});
});
