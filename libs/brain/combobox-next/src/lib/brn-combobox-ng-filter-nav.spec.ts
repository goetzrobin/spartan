import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox>
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="combobox-button">▼</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList>
					@for (option of options; track option) {
						<div brnComboboxItem [value]="option" [attr.data-testid]="option">{{ option }}</div>
					}
				</div>
			</div>
		</div>
		<div data-testid="outside">Outside</div>
	`,
})
class FilterNavHost {
	public readonly options = ['Apple', 'Banana', 'Cherry', 'Dragon Fruit', 'Elderberry'];
}

describe('BrnCombobox, ported from ng-primitives combobox-primitive.test.ts › open / close, filtering, keyboard navigation', () => {
	let fixture: ComponentFixture<FilterNavHost>;

	afterEach(() => fixture.destroy());

	async function mount(): Promise<void> {
		fixture = TestBed.createComponent(FilterNavHost);
		await settle(fixture);
	}

	async function highlights(name: string): Promise<void> {
		await until(fixture, () => {
			expect(get(name).hasAttribute('data-highlighted')).toBe(true);
			expect(input().getAttribute('aria-activedescendant')).toBe(get(name).id);
		});
	}

	it('should close dropdown when clicking outside [ngcbx-102]', async () => {
		await mount();
		await userEvent.click(get('combobox-button'));
		await until(fixture, () => expect(find('Apple')).not.toBeNull());
		await userEvent.click(get('outside'));
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('false');
			expect(shownOnPage(find('Apple'))).toBe(false);
		});
	});

	it('drops aria-activedescendant when the active option is filtered out while open, unlike ng-primitives [ngcbx-113]', async () => {
		await mount();
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await highlights('Apple');
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await highlights('Cherry');
		const staleId = get('Cherry').id;

		await userEvent.keyboard('App');
		await until(fixture, () => {
			expect(find('Cherry') === null || get('Cherry').hidden).toBe(true);
			expect(input().hasAttribute('aria-activedescendant')).toBe(false);
		});
		expect(get('Apple').hasAttribute('data-highlighted')).toBe(false);
		const stale = document.getElementById(staleId);
		expect(stale === null || stale.hidden).toBe(true);
	});

	it('escapes to the input past the last option before it wraps, unlike ng-primitives [ngcbx-118]', async () => {
		await mount();
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await highlights('Apple');
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
		await highlights('Elderberry');

		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => expect(input().hasAttribute('aria-activedescendant')).toBe(false));
		expect(document.querySelector('[brnComboboxItem][data-highlighted]')).toBeNull();

		await userEvent.keyboard('{ArrowDown}');
		await highlights('Apple');

		await userEvent.keyboard('{ArrowUp}');
		await until(fixture, () => expect(input().hasAttribute('aria-activedescendant')).toBe(false));
		await userEvent.keyboard('{ArrowUp}');
		await highlights('Elderberry');
	});
});
