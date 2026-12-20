import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { AutocompleteHost, get, input, listbox, option, settle, until } from './brn-autocomplete-testing.test';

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

	it('does not click a disabled highlighted item on Enter', async () => {
		const host = await create((component) => {
			component.items.set(['alpha', 'beta']);
			component.disabledItems.set(['alpha']);
		});
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await until(fixture, () => {
			expect(option('alpha').hasAttribute('data-highlighted')).toBe(true);
		});

		await userEvent.keyboard('{Enter}');
		await settle(fixture);

		expect(host.clicks).toEqual([]);
		expect(host.values).toEqual([]);
		expect(listbox()).not.toBeNull();
	});

	it('fills the input and closes the popup on Enter pressed on the list', async () => {
		const host = await create();
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await until(fixture, () => {
			expect(option('alpha').hasAttribute('data-highlighted')).toBe(true);
		});

		get('list').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
		await settle(fixture);

		expect(host.values).toEqual(['alpha']);
		expect(host.clicks).toEqual(['alpha']);
		await until(fixture, () => {
			expect(listbox()).toBeNull();
		});
	});

	it('takes a real press on an item whose keyboard pick click never arrived', async () => {
		const host = await create((component) => {
			component.openOnInputClick.set(true);
			component.keepMounted.set(true);
		});
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(option('alpha').hasAttribute('data-highlighted')).toBe(true);
		});
		const stop = (event: Event): void => {
			event.stopPropagation();
		};
		get('popup').addEventListener('click', stop, { capture: true });

		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(input().value).toBe('alpha');
		expect(host.clicks).toEqual([]);
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('false');
		});
		get('popup').removeEventListener('click', stop, { capture: true });

		await userEvent.keyboard('{Backspace}{Backspace}');
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('true');
		});
		expect(input().value).toBe('alp');
		await userEvent.click(option('alpha'));
		await settle(fixture);

		expect(input().value).toBe('alpha');
		expect(host.clicks).toEqual(['alpha']);
	});

	it('answers the click of a keyboard pick without a second pick', async () => {
		const host = await create();
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await until(fixture, () => {
			expect(option('alpha').hasAttribute('data-highlighted')).toBe(true);
		});

		await userEvent.keyboard('{Enter}');
		await settle(fixture);

		expect(host.clicks).toEqual(['alpha']);
		expect(host.values).toEqual(['alpha']);
		expect(host.details.map((detail) => detail.reason)).toEqual(['item-press']);
	});

	it('takes a pointer press on an item after its keyboard pick click was stopped and the popup stayed open', async () => {
		const host = await create((component) => {
			component.items.set(['alpha', 'alpine']);
			component.open.set(true);
			component.value.set('');
			component.controlled.set(true);
		});
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(option('alpha').hasAttribute('data-highlighted')).toBe(true);
		});
		const stop = (event: Event): void => {
			event.stopPropagation();
		};
		get('popup').addEventListener('click', stop, { capture: true });
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		get('popup').removeEventListener('click', stop, { capture: true });
		expect(input().value).toBe('alpha');
		expect(listbox()).not.toBeNull();

		host.value.set('al');
		await settle(fixture);
		expect(input().value).toBe('al');
		await userEvent.hover(option('alpine'));
		await userEvent.click(option('alpha'));
		await settle(fixture);

		expect(host.values.at(-1)).toBe('alpha');
		expect(input().value).toBe('alpha');
	});
});
