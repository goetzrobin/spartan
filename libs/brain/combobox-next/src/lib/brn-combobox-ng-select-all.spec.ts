import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

const FRUITS = ['Apple', 'Banana', 'Cherry', 'Dragon Fruit', 'Elderberry'];

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[multiple]="multiple()"
			[filter]="null"
			[value]="value()"
			(valueChange)="value.set($event)"
			(inputValueChange)="query.set($event)"
		>
			<input brnComboboxInput placeholder="Select options" data-testid="input" />
			<button brnComboboxTrigger data-testid="select-all-combobox-button">▼</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					<div brnComboboxSelectAll [of]="isOption" data-testid="all">Select All</div>
					@for (option of filtered(); track option) {
						<div brnComboboxItem [value]="option" [attr.data-testid]="option">{{ option }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class NgSelectAllHost {
	public readonly options = signal<readonly string[]>(FRUITS);
	public readonly multiple = signal(true);
	public readonly value = signal<unknown>([]);
	public readonly query = signal('');
	public readonly isOption = (value: string): boolean => this.options().includes(value);
	public readonly filtered = computed(() => {
		const query = this.query().toLowerCase();
		return this.options().filter((option) => option.toLowerCase().includes(query));
	});
}

describe('BrnCombobox, ported from ng-primitives combobox-primitive.test.ts: Select All', () => {
	let fixture: ComponentFixture<NgSelectAllHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(setup: (host: NgSelectAllHost) => void = () => undefined): Promise<NgSelectAllHost> {
		fixture = TestBed.createComponent(NgSelectAllHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	async function openedWithButton(): Promise<void> {
		await userEvent.click(get('select-all-combobox-button'));
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
		});
	}

	async function pick(id: string, expected: unknown): Promise<void> {
		await userEvent.click(get(id));
		await until(fixture, () => {
			expect(fixture.componentInstance.value()).toEqual(expected);
		});
	}

	it('should display "Select All" option [ngcbx-134]', async () => {
		await mount();
		await openedWithButton();
		expect(shownOnPage(find('all'))).toBe(true);
		expect(get('all').getAttribute('role')).toBe('option');
		expect(shownOnPage(find('Apple'))).toBe(true);
		expect(shownOnPage(find('Banana'))).toBe(true);
	});

	it('should select all options when "Select All" is clicked [ngcbx-135]', async () => {
		await mount();
		await openedWithButton();
		await pick('all', FRUITS);
	});

	it('should deselect all options when "Select All" is clicked while all are selected [ngcbx-136]', async () => {
		await mount((setup) => setup.value.set(FRUITS));
		await openedWithButton();
		expect(get('all').hasAttribute('data-selected')).toBe(true);
		await pick('all', []);
	});

	it('should show "Select All" as selected when all individual options are selected [ngcbx-137]', async () => {
		await mount();
		await openedWithButton();
		await pick('Apple', ['Apple']);
		await pick('Banana', ['Apple', 'Banana']);
		await pick('Cherry', ['Apple', 'Banana', 'Cherry']);
		await pick('Dragon Fruit', ['Apple', 'Banana', 'Cherry', 'Dragon Fruit']);
		await pick('Elderberry', FRUITS);
		expect(get('all').hasAttribute('data-selected')).toBe(true);
		expect(get('all').getAttribute('aria-selected')).toBe('true');
	});

	it('should not show "Select All" as selected when only some options are selected [ngcbx-138]', async () => {
		await mount();
		await openedWithButton();
		await pick('Apple', ['Apple']);
		await pick('Banana', ['Apple', 'Banana']);
		expect(get('all').hasAttribute('data-selected')).toBe(false);
		expect(get('all').getAttribute('aria-selected')).toBe('false');
	});

	it('should work with keyboard navigation [ngcbx-139]', async () => {
		const host = await mount();
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(get('all').hasAttribute('data-highlighted')).toBe(true);
		});
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(host.value()).toEqual(FRUITS);
		});
	});

	it('should handle filtering correctly with "Select All" [ngcbx-140]', async () => {
		await mount();
		await openedWithButton();
		await userEvent.type(input(), 'Berr');
		await until(fixture, () => {
			expect(shownOnPage(find('all'))).toBe(true);
			expect(shownOnPage(find('Elderberry'))).toBe(true);
			expect(find('Apple')).toBeNull();
		});
		await pick('all', ['Elderberry']);
	});

	it('should not allow "Select All" in single selection mode [ngcbx-141]', async () => {
		const host = await mount((setup) => {
			setup.multiple.set(false);
			setup.value.set(undefined);
		});
		await openedWithButton();
		await userEvent.click(get('all'));
		await settle(fixture);
		expect(host.value()).toBeUndefined();
		expect(get('all').hasAttribute('data-selected')).toBe(false);
	});

	it('should handle empty options list gracefully [ngcbx-142]', async () => {
		await mount((setup) => setup.options.set([]));
		await openedWithButton();
		expect(document.querySelectorAll('[role="option"]').length).toBe(1);
		await userEvent.click(get('all'));
		await settle(fixture);
		expect(fixture.componentInstance.value()).toEqual([]);
		expect(get('all').hasAttribute('data-selected')).toBe(false);
	});
});
