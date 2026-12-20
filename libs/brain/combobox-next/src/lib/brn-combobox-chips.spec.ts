import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [defaultValue]="initial()" (valueChange)="values.push($event)">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxChips>
				@for (chip of chips(); track chip) {
					<div brnComboboxChip [attr.data-testid]="'chip-' + chip" (click)="chipClicks.push($event)">
						{{ chip }}
						<button brnComboboxChipRemove [attr.data-testid]="'remove-' + chip">×</button>
					</div>
				}
			</div>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList>
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="'option-' + item">{{ item }} option</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ChipsHost {
	public readonly initial = signal<string[]>([]);
	public readonly chips = signal<string[]>([]);
	public readonly items = signal<string[]>(['apple', 'banana']);
	public readonly values: unknown[] = [];
	public readonly chipClicks: Event[] = [];
}

describe('BrnComboboxChipRemove', () => {
	let fixture: ComponentFixture<ChipsHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(values: string[], options: { items?: string[]; chips?: string[] } = {}) {
		fixture = TestBed.createComponent(ChipsHost);
		const host = fixture.componentInstance;
		host.initial.set(values);
		host.chips.set(options.chips ?? values);
		host.items.set(options.items ?? ['apple', 'banana']);
		await settle(fixture);
	}

	it('should remove chip on click when enabled [cbx-6]', async () => {
		await mount(['apple', 'banana']);
		await userEvent.click(get('remove-apple'));
		await until(fixture, () => {
			expect(fixture.componentInstance.values).toEqual([['banana']]);
		});
	});

	it('should focus input after removing chip [cbx-7]', async () => {
		await mount(['apple']);
		await userEvent.click(get('remove-apple'));
		await until(fixture, () => {
			expect(document.activeElement).toBe(input());
		});
	});

	it('should prevent event propagation [cbx-10]', async () => {
		await mount(['apple']);
		await userEvent.click(get('remove-apple'));
		await until(fixture, () => {
			expect(fixture.componentInstance.values).toEqual([[]]);
		});
		expect(fixture.componentInstance.chipClicks).toEqual([]);
	});
});
