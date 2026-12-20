import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[value]="value()"
			[defaultInputValue]="filter()"
			(valueChange)="value.set($event)"
			(openChange)="open = $event"
		>
			<input brnComboboxInput placeholder="Select an option" data-testid="input" />
			<button brnComboboxTrigger data-testid="combobox-button">▼</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					@for (option of options; track option) {
						<div brnComboboxItem [value]="option" [attr.data-testid]="option">{{ option }}</div>
					}
				</div>
				<div brnComboboxEmpty data-testid="empty-message">No options found</div>
			</div>
		</div>
	`,
})
class NgPrimitiveHost {
	public readonly options = ['Apple', 'Banana', 'Cherry', 'Dragon Fruit', 'Elderberry'];
	public readonly value = signal<unknown>(undefined);
	public readonly filter = signal<string | undefined>(undefined);
	public open = false;
}

function shown(id: string): boolean {
	const element = find(id);
	return element !== null && element.checkVisibility();
}

describe('BrnCombobox, ported from ng-primitives combobox-primitive.test.ts', () => {
	let fixture: ComponentFixture<NgPrimitiveHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(setup: (host: NgPrimitiveHost) => void = () => undefined): Promise<NgPrimitiveHost> {
		fixture = TestBed.createComponent(NgPrimitiveHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	async function openedWithButton(): Promise<void> {
		await userEvent.click(get('combobox-button'));
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
		});
	}

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	it('should initialize correctly [ngcbx-94]', async () => {
		await mount();
		expect(input().getAttribute('role')).toBe('combobox');
		expect(get('combobox-button')).not.toBeNull();
	});

	it('should have appropriate ARIA attributes on the input [ngcbx-95]', async () => {
		await mount();
		expect(input().getAttribute('aria-autocomplete')).toBe('list');
		expect(input().getAttribute('aria-haspopup')).toBe('listbox');
		await openedWithButton();
		expect(get('list').getAttribute('role')).toBe('listbox');
		expect(input().getAttribute('aria-expanded')).toBe('true');
		expect(input().getAttribute('aria-controls')).toBe(get('list').id);
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('false');
		});
	});

	it('should render the dropdown with role="listbox" [ngcbx-96]', async () => {
		await mount();
		await openedWithButton();
		expect(get('list').getAttribute('role')).toBe('listbox');
	});

	it('should render options with role="option" [ngcbx-98]', async () => {
		await mount();
		await openedWithButton();
		expect(visibleOptions().length).toBe(5);
	});

	it('should set aria-selected on the selected option [ngcbx-99]', async () => {
		await mount((host) => host.value.set('Banana'));
		await openedWithButton();
		expect(get('Banana').getAttribute('aria-selected')).toBe('true');
		expect(get('Apple').getAttribute('aria-selected')).toBe('false');
	});

	it('should open the dropdown when button is clicked [ngcbx-100]', async () => {
		await mount();
		await openedWithButton();
		expect(shown('Apple')).toBe(true);
		expect(shown('Banana')).toBe(true);
		expect(shown('Cherry')).toBe(true);
	});

	it('should emit open/close events [ngcbx-101]', async () => {
		const host = await mount();
		await openedWithButton();
		expect(host.open).toBe(true);
		await userEvent.click(document.body);
		await until(fixture, () => {
			expect(host.open).toBe(false);
		});
	});

	it('should close dropdown when pressing Escape key [ngcbx-103]', async () => {
		await mount();
		await openedWithButton();
		expect(shown('Apple')).toBe(true);
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(shown('Apple')).toBe(false);
		});
	});

	it('should select an option when clicked [ngcbx-108]', async () => {
		const host = await mount();
		await openedWithButton();
		await userEvent.click(get('Banana'));
		await until(fixture, () => {
			expect(host.value()).toBe('Banana');
			expect(input().value).toBe('Banana');
		});
		await until(fixture, () => {
			expect(shown('Apple')).toBe(false);
		});
	});

	it('should apply active state to the currently selected option [ngcbx-109]', async () => {
		await mount((host) => host.value.set('Banana'));
		await openedWithButton();
		await until(fixture, () => {
			expect(get('Banana').hasAttribute('data-highlighted')).toBe(true);
		});
	});

	it('should filter options based on input [ngcbx-110]', async () => {
		await mount();
		await userEvent.type(input(), 'berr');
		await until(fixture, () => {
			expect(shown('Elderberry')).toBe(true);
			expect(shown('Apple')).toBe(false);
		});
	});

	it('should allow typing and filtering in the input [ngcbx-111]', async () => {
		await mount();
		await userEvent.type(input(), 'Ba');
		await until(fixture, () => {
			expect(input().value).toBe('Ba');
			expect(find('list')).not.toBeNull();
			expect(shown('Banana')).toBe(true);
			expect(shown('Apple')).toBe(false);
		});
	});

	it('should display "No options found" when filter has no matches [ngcbx-112]', async () => {
		await mount();
		await userEvent.type(input(), 'xyz');
		await until(fixture, () => {
			expect(shown('empty-message')).toBe(true);
		});
	});

	it('should clear aria-activedescendant when filtering to no options while open [ngcbx-114]', async () => {
		await mount();
		input().focus();
		await press('{ArrowDown}{ArrowDown}');
		await until(fixture, () => {
			expect(get('Banana').hasAttribute('data-highlighted')).toBe(true);
		});
		const field = input();
		field.value = 'zzz';
		field.dispatchEvent(new Event('input', { bubbles: true }));
		await until(fixture, () => {
			expect(shown('empty-message')).toBe(true);
			expect(field.hasAttribute('aria-activedescendant')).toBe(false);
		});
	});

	it('should support keyboard navigation [ngcbx-116]', async () => {
		const host = await mount();
		input().focus();
		await press('{ArrowDown}');
		const options = visibleOptions();
		expect(options[0]?.hasAttribute('data-highlighted')).toBe(true);
		await press('{ArrowDown}');
		expect(options[1]?.hasAttribute('data-highlighted')).toBe(true);
		await press('{Enter}');
		await until(fixture, () => {
			expect(host.value()).toBe('Banana');
		});
	});

	it('should navigate options with keyboard up/down and select with Enter [ngcbx-117]', async () => {
		const host = await mount();
		input().focus();
		await press('{ArrowDown}');
		await press('{ArrowDown}');
		await press('{ArrowDown}');
		await press('{Enter}');
		await until(fixture, () => {
			expect(host.value()).toBe('Cherry');
		});
	});

	it('should allow caret navigation with Home and End keys when dropdown is closed [ngcbx-119]', async () => {
		await mount((host) => host.filter.set('test'));
		const field = input();
		field.focus();
		field.setSelectionRange(4, 4);
		await press('{Home}');
		expect(field.selectionStart).toBe(0);
		await press('{End}');
		expect(field.selectionStart).toBe(4);
	});
});
