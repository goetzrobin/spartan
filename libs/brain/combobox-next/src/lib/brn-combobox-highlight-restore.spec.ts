import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="withItems() ? items : undefined" [defaultValue]="initial()">
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<input brnComboboxInput data-testid="input" aria-label="Search" />
				<div brnComboboxList data-testid="list">
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class PopupInputHost {
	public readonly items = ['apple', 'banana', 'cherry'];
	public readonly withItems = signal(true);
	public readonly initial = signal<string | null>('cherry');
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="items" [defaultValue]="items[1]" [itemToStringLabel]="label">
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<input brnComboboxInput data-testid="input" aria-label="Search" />
				<div brnComboboxList>
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="label(item)">{{ label(item) }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ArrayValueHost {
	public readonly items = [
		[1, 2],
		[3, 4],
		[5, 6],
	];
	public readonly label = (item: unknown) => (Array.isArray(item) ? item.join('-') : String(item));
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="items">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class OutsideInputHost {
	public readonly items = ['apple', 'banana', 'cherry'];
}

function activeText(): string | undefined {
	const id = input().getAttribute('aria-activedescendant');
	return id === null ? undefined : document.getElementById(id)?.textContent?.trim();
}

describe('ComboboxRoot.test.tsx › highlight restoration when clearing the query on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function typedThenCleared(query: string, shown: string): Promise<void> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('input')).not.toBeNull();
			expect(document.activeElement).toBe(input());
		});
		await userEvent.type(input(), query);
		await until(fixture, () => {
			expect(find(shown)?.hidden).toBe(false);
		});
		await userEvent.clear(input());
	}

	it('returns the highlight to the selected item when the input is cleared [cbx-545]', async () => {
		fixture = TestBed.createComponent(PopupInputHost);
		await settle(fixture);
		await typedThenCleared('ap', 'apple');
		await until(fixture, () => {
			expect(activeText()).toBe('cherry');
		});
	});

	it('returns the highlight to the selected item without the items prop [cbx-546]', async () => {
		const created = TestBed.createComponent(PopupInputHost);
		fixture = created;
		created.componentInstance.withItems.set(false);
		await settle(fixture);
		await typedThenCleared('ap', 'apple');
		await until(fixture, () => {
			expect(activeText()).toBe('cherry');
		});
	});

	it('restores an array-valued single selection when the query is cleared [cbx-547]', async () => {
		fixture = TestBed.createComponent(ArrayValueHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(get('3-4').hasAttribute('data-highlighted')).toBe(true);
		});
		await until(fixture, () => {
			expect(document.activeElement).toBe(input());
		});
		await userEvent.type(input(), '1');
		await until(fixture, () => {
			expect(get('3-4').hidden).toBe(true);
		});
		await userEvent.clear(input());
		await until(fixture, () => {
			expect(get('3-4').hasAttribute('data-highlighted')).toBe(true);
			expect(input().getAttribute('aria-activedescendant')).toBe(get('3-4').id);
		});
	});

	it('does not highlight anything when there is no selected item [cbx-548]', async () => {
		fixture = TestBed.createComponent(OutsideInputHost);
		await settle(fixture);
		await userEvent.click(input());
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
		});
		await userEvent.type(input(), 'ap');
		await until(fixture, () => {
			expect(get('cherry').hidden).toBe(true);
		});
		await userEvent.clear(input());
		await until(fixture, () => {
			expect(get('cherry').hidden).toBe(false);
		});
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
	});
});
