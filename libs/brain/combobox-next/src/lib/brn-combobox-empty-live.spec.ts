import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox defaultOpen>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxEmpty data-testid="empty">No results</div>
				<div brnComboboxList>
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class LiveRegionHost {
	public readonly items = signal<readonly string[]>([]);
}

describe('BrnComboboxEmpty a11y, ported from ComboboxEmpty.test.tsx', () => {
	let fixture: ComponentFixture<LiveRegionHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(items: readonly string[]): Promise<void> {
		fixture = TestBed.createComponent(LiveRegionHost);
		fixture.componentInstance.items.set(items);
		await settle(fixture);
	}

	it('removes the initial text mutation after the reset delay [cbx-71]', async () => {
		await mount([]);
		const empty = get('empty');
		expect(document.querySelector('[role="status"]')).toBe(empty);
		expect(empty.textContent).toBe('No results\u2060');
		await until(fixture, () => {
			expect(empty.textContent).toBe('No results');
		});
	});

	it('updates the live region immediately when the empty content appears after mount [cbx-72]', async () => {
		await mount(['a']);
		const empty = get('empty');
		expect(empty.textContent).toBe('');
		expect(document.querySelector('[role="status"]')).toBe(empty);
		fixture.componentInstance.items.set([]);
		await settle(fixture);
		expect(empty.textContent).toContain('No results');
	});
});
