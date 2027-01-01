import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[multiple]="multiple()"
			[disabled]="disabled()"
			[value]="value()"
			(valueChange)="value.set($event)"
		>
			<input brnComboboxInput placeholder="Select options" data-testid="input" />
			<button brnComboboxTrigger data-testid="combobox-button">▼</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList data-testid="list">
					@for (option of options; track option) {
						<div brnComboboxItem [value]="option" [attr.data-testid]="option">
							<span [attr.data-testid]="'icon-' + option">*</span>
							{{ option }}
						</div>
					}
				</div>
			</div>
		</div>
	`,
})
class NgMultipleHost {
	public readonly options = ['Apple', 'Banana', 'Cherry', 'Dragon Fruit', 'Elderberry'];
	public readonly multiple = signal(true);
	public readonly disabled = signal(false);
	public readonly value = signal<unknown>(undefined);
}

describe('BrnCombobox, ported from ng-primitives combobox-primitive.test.ts: disabled, multiple, option, input, portal', () => {
	let fixture: ComponentFixture<NgMultipleHost>;
	const errors: unknown[] = [];
	const recordError = (event: ErrorEvent) => {
		errors.push(event.error);
	};

	afterEach(() => {
		window.removeEventListener('error', recordError);
		errors.length = 0;
		fixture.destroy();
	});

	async function mount(setup: (host: NgMultipleHost) => void = () => undefined): Promise<NgMultipleHost> {
		fixture = TestBed.createComponent(NgMultipleHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		window.addEventListener('error', recordError);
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

	it('should respect disabled state [ngcbx-123]', async () => {
		const host = await mount((setup) => setup.multiple.set(false));
		host.disabled.set(true);
		await settle(fixture);
		expect(input().disabled).toBe(true);
		await userEvent.click(get('combobox-button'), { force: true });
		await settle(fixture);
		expect(shownOnPage(find('Apple'))).toBe(false);
		expect(input().getAttribute('aria-expanded')).toBe('false');
	});

	it('should set aria-multiselectable="true" on the dropdown [ngcbx-124]', async () => {
		await mount();
		await openedWithButton();
		expect(get('list').getAttribute('role')).toBe('listbox');
		expect(get('list').getAttribute('aria-multiselectable')).toBe('true');
	});

	it('should allow multiple selections [ngcbx-125]', async () => {
		const host = await mount();
		await openedWithButton();
		await userEvent.click(get('Apple'));
		await until(fixture, () => {
			expect(host.value()).toEqual(['Apple']);
		});
		expect(shownOnPage(find('Banana'))).toBe(true);
		await userEvent.click(get('Banana'));
		await until(fixture, () => {
			expect(host.value()).toEqual(['Apple', 'Banana']);
		});
		expect(shownOnPage(find('Banana'))).toBe(true);
	});

	it('should toggle selections when clicking on already selected options [ngcbx-126]', async () => {
		const host = await mount((setup) => setup.value.set(['Apple', 'Cherry']));
		await openedWithButton();
		expect(get('Apple').getAttribute('aria-selected')).toBe('true');
		expect(get('Cherry').getAttribute('aria-selected')).toBe('true');
		expect(get('Banana').getAttribute('aria-selected')).toBe('false');
		await userEvent.click(get('Apple'));
		await until(fixture, () => {
			expect(host.value()).toEqual(['Cherry']);
		});
		await userEvent.click(get('Banana'));
		await until(fixture, () => {
			expect(host.value()).toEqual(['Cherry', 'Banana']);
		});
	});

	it('should support keyboard navigation with multi-select [ngcbx-127]', async () => {
		const host = await mount();
		input().focus();
		await press('{ArrowDown}');
		await press('{ArrowDown}');
		await press('{Enter}');
		await until(fixture, () => {
			expect(host.value()).toEqual(['Banana']);
		});
		expect(shownOnPage(find('Apple'))).toBe(true);
		await press('{ArrowUp}');
		await press('{Enter}');
		await until(fixture, () => {
			expect(host.value()).toEqual(['Banana', 'Apple']);
		});
	});

	it('should close multi-select dropdown with Escape key [ngcbx-128]', async () => {
		await mount();
		input().focus();
		await press('{ArrowDown}');
		expect(shownOnPage(find('Apple'))).toBe(true);
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(shownOnPage(find('Apple'))).toBe(false);
		});
	});

	it('should deselect an already selected option when pressing Enter key [ngcbx-129]', async () => {
		const host = await mount();
		input().focus();
		await press('{ArrowDown}');
		await press('{Enter}');
		await until(fixture, () => {
			expect(host.value()).toEqual(['Apple']);
		});
		expect(shownOnPage(find('Apple'))).toBe(true);
		await press('{Enter}');
		await until(fixture, () => {
			expect(host.value()).toEqual([]);
		});
		expect(shownOnPage(find('Apple'))).toBe(true);
	});

	it('should render custom content inside option [ngcbx-130]', async () => {
		await mount((setup) => setup.multiple.set(false));
		await openedWithButton();
		expect(get('Apple').contains(get('icon-Apple'))).toBe(true);
		expect(shownOnPage(get('icon-Apple'))).toBe(true);
		expect(get('Apple').textContent).toContain('Apple');
		await userEvent.click(get('icon-Apple'));
		await until(fixture, () => {
			expect(fixture.componentInstance.value()).toBe('Apple');
		});
	});

	it('should not throw when text in entered that does not match any options and committed with enter [ngcbx-131]', async () => {
		const host = await mount((setup) => setup.multiple.set(false));
		await userEvent.type(input(), 'Nonexistent Option');
		await settle(fixture);
		expect(input().value).toBe('Nonexistent Option');
		expect(input().getAttribute('aria-expanded')).toBe('true');
		await press('{Enter}');
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('false');
		});
		expect(errors).toEqual([]);
		expect(host.value()).toBeUndefined();
		expect(input().value).toBe('');
	});

	it('should not throw when a synthetic keydown omits key (browser autofill) [ngcbx-132]', async () => {
		await mount((setup) => setup.multiple.set(false));
		const event = new KeyboardEvent('keydown', { bubbles: true });
		Object.defineProperty(event, 'key', { value: undefined });
		expect(() => input().dispatchEvent(event)).not.toThrow();
		await settle(fixture);
		expect(errors).toEqual([]);
		expect(find('list')).toBeNull();
		expect(input().getAttribute('aria-expanded')).toBe('false');
	});

	it('should render the dropdown in a portal outside the component [ngcbx-133]', async () => {
		await mount((setup) => setup.multiple.set(false));
		await openedWithButton();
		const root = get('combobox-button').parentElement;
		expect(root).not.toBeNull();
		expect(root?.contains(get('popup'))).toBe(false);
		expect(document.body.contains(get('popup'))).toBe(true);
	});
});
