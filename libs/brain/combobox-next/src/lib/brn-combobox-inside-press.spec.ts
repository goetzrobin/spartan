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
		<div brnCombobox multiple [defaultOpen]="defaultOpen()" [defaultValue]="initial()">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxChips>
				@for (chip of initial(); track chip) {
					<div brnComboboxChip [attr.data-testid]="'chip-' + chip">
						{{ chip }}
						@if (removable().includes(chip)) {
							<button brnComboboxChipRemove [attr.data-testid]="'remove-' + chip">×</button>
						}
					</div>
				}
			</div>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="'option-' + item">{{ item }} option</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ChipsInsideHost {
	public readonly defaultOpen = signal(false);
	public readonly initial = signal<string[]>([]);
	public readonly removable = signal<string[]>([]);
	public readonly items = signal<string[]>([]);
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="['a', 'b']">
			<div brnComboboxInputGroup style="padding: 10px">
				<span data-testid="pad">padding</span>
				<input brnComboboxInput data-testid="input" />
				<button brnComboboxTrigger data-testid="trigger">Open</button>
			</div>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					<div brnComboboxItem value="a">a</div>
					<div brnComboboxItem value="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class InputGroupInsideHost {}

describe('presses inside the combobox but outside the popup, on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(options: {
		values: string[];
		removable?: string[];
		items: string[];
		defaultOpen?: boolean;
	}): Promise<void> {
		const created = TestBed.createComponent(ChipsInsideHost);
		fixture = created;
		const host = created.componentInstance;
		host.initial.set(options.values);
		host.removable.set(options.removable ?? options.values);
		host.items.set(options.items);
		host.defaultOpen.set(options.defaultOpen ?? false);
		await settle(fixture);
	}

	function listShown(): boolean {
		return shownOnPage(find('list'));
	}

	function highlighted(item: string): boolean {
		return get(`option-${item}`).hasAttribute('data-highlighted');
	}

	it('should keep the popup open while removing a chip [cbx-8]', async () => {
		await mount({ values: ['apple'], items: ['apple', 'banana'] });
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(listShown()).toBe(true);
		});
		await userEvent.click(get('remove-apple'));
		await settle(fixture);
		expect(listShown()).toBe(true);
		expect(document.activeElement).toBe(input());
	});

	it('keeps a different active item highlighted when removing a chip [cbx-14]', async () => {
		await mount({ values: ['apple', 'banana'], items: ['apple', 'banana'], defaultOpen: true });
		await userEvent.hover(get('option-apple'));
		await until(fixture, () => {
			expect(highlighted('apple')).toBe(true);
		});
		get('remove-banana').click();
		await settle(fixture);
		expect(highlighted('apple')).toBe(true);
	});

	it('removes a filtered-out chip without clearing the visible highlight [cbx-15]', async () => {
		await mount({ values: ['apple', 'banana'], removable: ['apple'], items: ['banana'], defaultOpen: true });
		await userEvent.hover(get('option-banana'));
		await until(fixture, () => {
			expect(highlighted('banana')).toBe(true);
		});
		get('remove-apple').click();
		await settle(fixture);
		expect(highlighted('banana')).toBe(true);
	});

	it('records pointer-origin removal when clearing the highlighted item [cbx-16]', async () => {
		await mount({ values: ['apple'], items: ['apple'], defaultOpen: true });
		get('option-apple').dispatchEvent(new PointerEvent('pointermove', { bubbles: true, movementX: 1 }));
		await until(fixture, () => {
			expect(highlighted('apple')).toBe(true);
		});
		await userEvent.click(get('remove-apple'));
		await settle(fixture);
		expect(highlighted('apple')).toBe(false);
	});

	it('does not dismiss the popup when clicking a chip (outsidePress is blocked) [cbx-28]', async () => {
		await mount({ values: ['apple', 'banana'], removable: [], items: ['a', 'b'], defaultOpen: true });
		await until(fixture, () => {
			expect(listShown()).toBe(true);
		});
		await userEvent.click(get('chip-apple'));
		await settle(fixture);
		expect(listShown()).toBe(true);
	});

	it('should not dismiss the popup when clicking inside the input group [cbx-84]', async () => {
		fixture = TestBed.createComponent(InputGroupInsideHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(listShown()).toBe(true);
		});
		await userEvent.click(get('pad'));
		await settle(fixture);
		expect(listShown()).toBe(true);
	});
});
