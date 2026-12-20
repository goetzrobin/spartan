import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { AutocompleteHost, input, option, settle } from './brn-autocomplete-testing.test';

describe('BrnAutocomplete highlight when items change', () => {
	let fixture: ComponentFixture<AutocompleteHost>;

	async function create(setup: (host: AutocompleteHost) => void): Promise<AutocompleteHost> {
		fixture = TestBed.createComponent(AutocompleteHost);
		fixture.componentInstance.open.set(true);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	function highlighted(name: string): boolean {
		return option(name).hasAttribute('data-highlighted');
	}

	afterEach(() => {
		fixture.destroy();
	});

	it.each([{ mode: 'inline' as const }, { mode: 'both' as const }])(
		'updates the $mode keyboard completion when a moved item changes its label [ac-113]',
		async ({ mode }) => {
			const host = await create((component) => {
				component.items.set(['Apple', 'Apricot']);
				component.mode.set(mode);
			});
			await userEvent.type(input(), 'a');
			await userEvent.keyboard('{ArrowDown}{ArrowDown}');
			await settle(fixture);
			expect(highlighted('Apricot')).toBe(true);
			expect(input().value).toBe('Apricot');

			host.items.set(['Apricot', 'Apple']);
			host.itemToStringValue.set((item: string) => (item === 'Apricot' ? 'Ripe apricot' : item));
			await settle(fixture);

			expect(highlighted('Ripe apricot')).toBe(true);
			expect(input().value).toBe('Ripe apricot');
		},
	);
});
