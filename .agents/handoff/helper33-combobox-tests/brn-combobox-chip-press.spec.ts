import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [value]="value()" (valueChange)="changed($event)">
			<div brnComboboxChips>
				@for (item of value(); track item) {
					<div brnComboboxChip [value]="item">
						{{ item }}
						<button brnComboboxChipRemove [attr.data-testid]="'remove-' + item">remove</button>
					</div>
				}
			</div>
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList>
					<div brnComboboxItem value="apple" data-testid="apple">apple</div>
					<div brnComboboxItem value="banana">banana</div>
				</div>
			</div>
		</div>
	`,
})
class ChipsHost {
	public readonly value = signal<readonly string[]>(['apple']);

	protected changed(value: unknown): void {
		this.value.set(Array.isArray(value) ? value.map(String) : []);
	}
}

describe('single tests of the combobox parts of Base UI', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function render(host: new () => unknown): Promise<void> {
		fixture = TestBed.createComponent<unknown>(host);
		await settle(fixture);
	}

	it('keeps a popup input focused when removing a chip rendered outside the popup [cbx-9]', async () => {
		await render(ChipsHost);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(document.activeElement).toBe(find('input'));
		});

		await userEvent.click(get('remove-apple'));
		await settle(fixture);

		expect(find('remove-apple')).toBeNull();
		expect(find('popup')?.hasAttribute('data-open')).toBe(true);
		expect(document.activeElement).toBe(get('input'));
		expect(get('apple').getAttribute('aria-selected')).toBe('false');
	});
});
