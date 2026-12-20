import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { AutocompleteHost, input, option, settle, until, visibleOptions } from './brn-autocomplete-testing.test';

describe('BrnAutocomplete object item stringification', () => {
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

	it('filters and displays using label for {label} objects [ac-87]', async () => {
		await create((component) => {
			component.items.set([{ label: 'United States' }, { label: 'Canada' }, { label: 'Australia' }]);
			component.text.set((item) => (item as { label: string }).label);
		});
		await userEvent.click(input());
		await userEvent.type(input(), 'can');
		await until(fixture, () => {
			expect(visibleOptions().length).toBe(1);
		});

		await userEvent.click(option('Canada'));
		await settle(fixture);

		expect(input().value).toBe('Canada');
	});

	it('uses itemToStringValue when object lacks label [ac-88]', async () => {
		await create((component) => {
			component.items.set([{ country: 'United States' }, { country: 'Canada' }, { country: 'Australia' }]);
			component.itemToStringValue.set((item: { country: string }) => item.country);
		});
		await userEvent.click(input());
		await userEvent.type(input(), 'can');
		await until(fixture, () => {
			expect(visibleOptions().length).toBe(1);
		});

		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');
		await settle(fixture);

		expect(input().value).toBe('Canada');
	});

	it('filters and displays using value for {value} objects [ac-89]', async () => {
		await create((component) => {
			component.items.set([{ value: 'United States' }, { value: 'Canada' }, { value: 'Australia' }]);
			component.text.set((item) => (item as { value: string }).value);
		});
		await userEvent.type(input(), 'can');
		await until(fixture, () => {
			expect(visibleOptions().length).toBe(1);
		});

		await userEvent.click(option('Canada'));
		await settle(fixture);

		expect(input().value).toBe('Canada');
	});
});
