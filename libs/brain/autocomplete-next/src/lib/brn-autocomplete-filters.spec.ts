import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnComboboxFilter } from '@spartan-ng/brain/combobox-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { brnAutocompleteFilters } from './brn-autocomplete-filters';
import { get, settle, visibleOptions } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [filter]="filter()" [locale]="locale()">
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList>
					@for (item of items; track item) {
						<div brnAutocompleteItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class FilterHost {
	public readonly items = ['T-Shirt', 'Shirt', 'Ångström', 'Trousers'];
	public readonly filter = signal<BrnComboboxFilter | undefined>(undefined);
	public readonly locale = signal<string | undefined>(undefined);
}

describe('the filter of an autocomplete', () => {
	let fixture: ComponentFixture<FilterHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function type(text: string, setup: (host: FilterHost) => void = () => undefined): Promise<readonly string[]> {
		fixture = TestBed.createComponent(FilterHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		await userEvent.click(get('input'));
		await userEvent.fill(get('input'), text);
		await settle(fixture);
		return visibleOptions().map((option) => option.textContent.trim());
	}

	it.each([undefined, 'en'])('ignores punctuation by default with the locale %s', async (locale) => {
		expect(await type('t shirt', (host) => host.locale.set(locale))).toEqual(['T-Shirt']);
	});

	it('takes a function of brnAutocompleteFilters', async () => {
		const { startsWith } = brnAutocompleteFilters();
		expect(await type('shi', (host) => host.filter.set(startsWith))).toEqual(['Shirt']);
	});

	it('compares by the locale of the filter, not by the one of the autocomplete', async () => {
		const swedish = brnAutocompleteFilters({ locale: 'sv' });
		expect(swedish.contains('Ångström', 'ang')).toBe(false);
		expect(
			await type('ang', (host) => {
				host.locale.set('en');
				host.filter.set(swedish.contains);
			}),
		).toEqual([]);
	});
});
