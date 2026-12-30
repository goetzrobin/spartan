import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

const FRUITS = ['Apple', 'Banana', 'Blueberry', 'Cherry', 'Elderberry'];

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [multiple]="multiple()" [value]="value()" (valueChange)="value.set($event)">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxEmpty data-testid="empty">No results</div>
				<div brnComboboxList data-testid="list">
					@if (scoped()) {
						<div brnComboboxSelectAll [of]="berries" data-testid="all">Select all</div>
					} @else {
						<div brnComboboxSelectAll data-testid="all">
							Select all
							<span brnComboboxSelectAllIndicator data-testid="mark">x</span>
						</div>
					}
					@for (option of options(); track option) {
						<div brnComboboxItem [value]="option" [disabled]="disabled().includes(option)" [attr.data-testid]="option">
							{{ option }}
						</div>
					}
				</div>
			</div>
		</div>
	`,
})
class SelectAllHost {
	public readonly options = signal<readonly string[]>(FRUITS);
	public readonly disabled = signal<readonly string[]>([]);
	public readonly multiple = signal(true);
	public readonly scoped = signal(false);
	public readonly value = signal<unknown>([]);
	public readonly berries = (value: unknown): boolean => typeof value === 'string' && value.endsWith('berry');
}

describe('BrnComboboxSelectAll', () => {
	let fixture: ComponentFixture<SelectAllHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function opened(setup: (host: SelectAllHost) => void = () => undefined): Promise<SelectAllHost> {
		fixture = TestBed.createComponent(SelectAllHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
		});
		return fixture.componentInstance;
	}

	async function press(id: string, expected: unknown): Promise<void> {
		await userEvent.click(get(id));
		await until(fixture, () => {
			expect(fixture.componentInstance.value()).toEqual(expected);
		});
	}

	function state(): string {
		const row = get('all');
		if (row.hasAttribute('data-selected')) return 'checked';
		return row.hasAttribute('data-indeterminate') ? 'mixed' : 'unchecked';
	}

	it('is an option that exposes only aria-selected', async () => {
		await opened();
		const row = get('all');
		expect(row.getAttribute('role')).toBe('option');
		expect(row.getAttribute('data-state')).toBe('unchecked');
		expect(row.getAttribute('aria-selected')).toBe('false');
		expect(row.hasAttribute('aria-checked')).toBe(false);
	});

	it('selects every item when none is selected and shows checked', async () => {
		await opened();
		expect(state()).toBe('unchecked');
		await press('all', FRUITS);
		expect(state()).toBe('checked');
		expect(get('all').getAttribute('aria-selected')).toBe('true');
	});

	it('shows mixed while some items are selected and completes the selection on a press', async () => {
		await opened((host) => host.value.set(['Cherry']));
		expect(state()).toBe('mixed');
		expect(get('all').getAttribute('aria-selected')).toBe('false');
		await press('all', ['Cherry', 'Apple', 'Banana', 'Blueberry', 'Elderberry']);
		expect(state()).toBe('checked');
	});

	it('clears the items in scope when all are selected and keeps values outside the scope', async () => {
		await opened((host) => host.value.set(['Kiwi', ...FRUITS]));
		expect(state()).toBe('checked');
		await press('all', ['Kiwi']);
		expect(state()).toBe('unchecked');
	});

	it('shows its indicator only while some or all items are selected', async () => {
		await opened();
		expect(get('mark').hidden).toBe(true);
		expect(get('mark').getAttribute('aria-hidden')).toBe('true');
		await press('Apple', ['Apple']);
		expect(get('mark').hidden).toBe(false);
		expect(get('mark').getAttribute('data-state')).toBe('mixed');
		await press('all', FRUITS);
		expect(get('mark').getAttribute('data-state')).toBe('checked');
	});

	it('follows a selection made item by item', async () => {
		await opened();
		for (const fruit of FRUITS.slice(0, -1)) {
			await userEvent.click(get(fruit));
		}
		await until(fixture, () => {
			expect(state()).toBe('mixed');
		});
		await press('Elderberry', FRUITS);
		expect(state()).toBe('checked');
	});

	it('takes only the items for which [of] is true', async () => {
		await opened((host) => {
			host.scoped.set(true);
			host.value.set(['Apple']);
		});
		expect(state()).toBe('unchecked');
		await press('all', ['Apple', 'Blueberry', 'Elderberry']);
		expect(state()).toBe('checked');
		await press('all', ['Apple']);
	});

	it('skips disabled items, in the press and in the state', async () => {
		await opened((host) => host.disabled.set(['Banana']));
		await press('all', ['Apple', 'Blueberry', 'Cherry', 'Elderberry']);
		expect(state()).toBe('checked');
		await press('all', []);
	});

	it('takes only the items the filter text leaves', async () => {
		await opened();
		await userEvent.type(input(), 'berr');
		await until(fixture, () => {
			expect(shownOnPage(find('Apple'))).toBe(false);
			expect(shownOnPage(find('Blueberry'))).toBe(true);
		});
		expect(shownOnPage(find('all'))).toBe(true);
		await userEvent.click(get('all'));
		await until(fixture, () => {
			expect(fixture.componentInstance.value()).toEqual(['Blueberry', 'Elderberry']);
		});
	});

	it('hides the row with the items when the filter text leaves none', async () => {
		await opened();
		await userEvent.type(input(), 'zzz');
		await until(fixture, () => {
			expect(shownOnPage(find('empty'))).toBe(true);
		});
		expect(shownOnPage(find('all'))).toBe(false);
	});

	it('is highlighted by the arrow keys and pressed with Enter', async () => {
		fixture = TestBed.createComponent(SelectAllHost);
		await settle(fixture);
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(get('all').hasAttribute('data-highlighted')).toBe(true);
		});
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(fixture.componentInstance.value()).toEqual(FRUITS);
		});
	});

	it('does nothing in a single combobox', async () => {
		const host = await opened((setup) => {
			setup.multiple.set(false);
			setup.value.set(null);
		});
		await userEvent.click(get('all'));
		await settle(fixture);
		expect(host.value()).toBeNull();
		expect(get('all').getAttribute('aria-selected')).toBe('false');
	});

	it('does nothing when the list has no items', async () => {
		const host = await opened((setup) => setup.options.set([]));
		expect(shownOnPage(find('all'))).toBe(true);
		await userEvent.click(get('all'));
		await settle(fixture);
		expect(host.value()).toEqual([]);
		expect(state()).toBe('unchecked');
	});
});
