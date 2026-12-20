import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { AutocompleteHost, input, listbox, option, settle, until } from './brn-autocomplete-testing.test';

describe('BrnAutocompleteItem', () => {
	let fixture: ComponentFixture<AutocompleteHost>;

	async function create(setup: (host: AutocompleteHost) => void = () => undefined): Promise<AutocompleteHost> {
		fixture = TestBed.createComponent(AutocompleteHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	afterEach(() => {
		fixture.destroy();
	});

	describe('prop: onClick', () => {
		it('calls onClick when clicked with a pointer [ac-1]', async () => {
			const host = await create((component) => {
				component.items.set(['apple', 'banana']);
				component.openOnInputClick.set(true);
			});
			await userEvent.click(input());
			await until(fixture, () => {
				expect(listbox()).not.toBeNull();
			});
			await userEvent.click(option('banana'));

			expect(host.clicks.length).toBe(1);
		});

		it('calls onClick when selected with Enter key (via root interaction) [ac-2]', async () => {
			const host = await create((component) => {
				component.items.set(['one', 'two']);
				component.openOnInputClick.set(true);
			});
			await userEvent.click(input());
			await until(fixture, () => {
				expect(listbox()).not.toBeNull();
			});

			await userEvent.keyboard('{ArrowDown}');
			await userEvent.keyboard('{ArrowDown}');
			await userEvent.keyboard('{Enter}');

			expect(host.clicks.length).toBe(1);
		});
	});

	it('does not expose data-selected when reopening after a value is chosen [ac-3]', async () => {
		await create((component) => {
			component.items.set(['apple', 'banana']);
			component.openOnInputClick.set(true);
		});
		await userEvent.click(input());
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.click(option('banana'));
		await until(fixture, () => {
			expect(listbox()).toBeNull();
		});
		await userEvent.click(input());

		await until(fixture, () => {
			expect(option('banana').hasAttribute('data-selected')).toBe(false);
		});
	});
});
