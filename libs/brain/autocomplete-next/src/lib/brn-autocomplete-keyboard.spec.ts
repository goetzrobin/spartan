import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { AutocompleteHost, input, listbox, option, settle, until } from './brn-autocomplete-testing.test';

describe('BrnAutocomplete keyboard interactions', () => {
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

	it('does not fill the input with the highlighted item on an Enter that commits IME text [ac-108]', async () => {
		const host = await create((component) => {
			component.items.set(['apple', 'banana']);
		});
		input().focus();
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await until(fixture, () => {
			expect(option('apple').hasAttribute('data-highlighted')).toBe(true);
		});

		input().dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, which: 229, bubbles: true, cancelable: true }),
		);
		await settle(fixture);

		expect(input().value).toBe('');
		expect(host.values).toEqual([]);
		expect(input().getAttribute('aria-expanded')).toBe('true');
	});

	it('closes popup on Tab after selecting with Enter and typing again [ac-17]', async () => {
		await create((component) => {
			component.items.set(['alpha', 'alpine', 'beta']);
			component.autoHighlight.set(true);
		});
		await userEvent.click(input());
		await userEvent.type(input(), 'al');
		await until(fixture, () => {
			expect(option('alpha').hasAttribute('data-highlighted')).toBe(true);
		});

		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(input().value).toBe('alpha');
		await until(fixture, () => {
			expect(listbox()).toBeNull();
		});

		await userEvent.clear(input());
		await userEvent.type(input(), 'a');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});

		await userEvent.tab();
		await until(fixture, () => {
			expect(listbox()).toBeNull();
		});
	});

	it('fills the input with the highlighted item on Space while the input is empty [ac-18]', async () => {
		const host = await create();
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(option('alpha').hasAttribute('data-highlighted')).toBe(true);
		});
		expect(input().value).toBe('');

		await userEvent.keyboard(' ');
		await settle(fixture);

		expect(input().value).toBe('alpha');
		expect(host.values.at(-1)).toBe('alpha');
	});
});
