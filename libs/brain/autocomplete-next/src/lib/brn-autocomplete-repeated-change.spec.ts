import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { AutocompleteHost, input, option, settle, until } from './brn-autocomplete-testing.test';

describe('BrnAutocomplete with a change repeated before a render', () => {
	let fixture: ComponentFixture<AutocompleteHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it('still treats the value as typed, and highlights its first match', async () => {
		fixture = TestBed.createComponent(AutocompleteHost);
		const host = fixture.componentInstance;
		host.autoHighlight.set(true);
		host.value.set('');
		host.controlled.set(true);
		await settle(fixture);
		input().focus();
		input().value = 'al';
		for (let edit = 0; edit < 2; edit++) {
			input().dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'l' }));
		}
		expect(host.values).toEqual(['al']);
		await until(fixture, () => {
			expect(option('alpha')).toHaveAttribute('data-highlighted');
		});
	});
});
