import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	AutocompleteHost,
	get,
	hiddenInput,
	input,
	listbox,
	option,
	settle,
	until,
} from './brn-autocomplete-testing.test';

describe('BrnAutocomplete read-only and attributes', () => {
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

	it('opens the list with the arrow keys but does not commit on item press when readOnly [ac-23]', async () => {
		const host = await create((component) => {
			component.defaultValue.set('');
			component.readOnly.set(true);
		});
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(listbox()?.getAttribute('aria-readonly')).toBe('true');
		});

		await userEvent.click(option('beta'));
		await settle(fixture);

		expect(host.values).toEqual([]);
		expect(input().value).toBe('');
	});

	it('does not fill the input with the highlighted item when readOnly [ac-24]', async () => {
		await create((component) => {
			component.defaultValue.set('');
			component.readOnly.set(true);
			component.mode.set('both');
		});
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(option('alpha').hasAttribute('data-highlighted')).toBe(true);
		});

		expect(input().value).toBe('');
	});

	it('drops a pending inline completion when readOnly is turned on [ac-25]', async () => {
		const host = await create((component) => {
			component.defaultValue.set('');
			component.mode.set('both');
		});
		await userEvent.click(input());
		await userEvent.keyboard('a');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(input().value).toBe('alpha');

		host.readOnly.set(true);
		await settle(fixture);
		expect(input().value).toBe('a');

		host.readOnly.set(false);
		await settle(fixture);
		expect(input().value).toBe('a');
	});

	it('exposes aria-autocomplete="none" when readOnly [ac-26]', async () => {
		await create((component) => {
			component.defaultValue.set('');
			component.readOnly.set(true);
			component.mode.set('both');
		});

		expect(input().getAttribute('aria-autocomplete')).toBe('none');
	});

	it('should pass autoComplete to the visible input [ac-28]', async () => {
		await create((component) => {
			component.name.set('search');
			component.autocomplete.set('on');
		});

		expect(input().getAttribute('name')).toBe('search');
		expect(input().getAttribute('autocomplete')).toBe('on');
		expect(hiddenInput().type).toBe('text');
		expect(hiddenInput().hasAttribute('name')).toBe(false);
		expect(hiddenInput().id).not.toBe('');
		expect(hiddenInput().hasAttribute('autocomplete')).toBe(false);
	});

	it('leaves the type attribute of the input to the consumer', async () => {
		await create();

		expect(input().hasAttribute('type')).toBe(false);
		expect(input().type).toBe('text');
	});

	it('does not expose data-placeholder on Trigger or InputGroup [ac-29]', async () => {
		await create((component) => {
			component.openOnInputClick.set(true);
		});
		const group = get('group');
		const trigger = get('trigger');
		expect(group.hasAttribute('data-placeholder')).toBe(false);
		expect(trigger.hasAttribute('data-placeholder')).toBe(false);

		await userEvent.type(input(), 'al');
		await settle(fixture);

		expect(input().value).toBe('al');
		expect(group.hasAttribute('data-placeholder')).toBe(false);
		expect(trigger.hasAttribute('data-placeholder')).toBe(false);
	});
});
