import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxStatus data-testid="status">Searching…</div>
				<div brnComboboxList><div brnComboboxItem value="a">a</div></div>
			</div>
		</div>
	`,
})
class StatusHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="position: fixed; bottom: 120px; left: 100px">
			<div brnCombobox [open]="true" side="bottom" [sideOffset]="0">
				<input brnComboboxInput />
				<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
					<div
						brnComboboxList
						data-testid="list"
						style="max-height: min(80px, var(--available-height)); overflow-y: auto"
					>
						@for (item of items; track item) {
							<div brnComboboxItem [value]="item" style="height: 30px">{{ item }}</div>
						}
					</div>
				</div>
			</div>
		</div>
	`,
})
class TallListHost {
	public readonly items = Array.from({ length: 40 }, (_, index) => `item-${index}`);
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

	it('renders the status only when open [cbx-658]', async () => {
		await render(StatusHost);
		expect(find('status')).toBeNull();
		await userEvent.click(get('input'));
		await until(fixture, () => {
			expect(find('status')).not.toBeNull();
		});
	});

	it('keeps the popup on the preferred side when its capped height fits below tall content [cbx-268]', async () => {
		await render(TallListHost);
		expect(get('list').getBoundingClientRect().height).toBe(80);
		expect(get('popup').parentElement?.getAttribute('data-side')).toBe('bottom');
	});
});
