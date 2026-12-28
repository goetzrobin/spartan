import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { get, settle } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [open]="true">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList id="first"><div brnComboboxItem value="a">a</div></div>
				@if (second()) {
					<div brnComboboxList id="second"><div brnComboboxItem value="b">b</div></div>
				}
			</div>
		</div>
	`,
})
class TwoListsHost {
	public readonly second = signal(false);
}

describe('a combobox whose list is replaced', () => {
	it('names the list that came last, and the earlier one again once that is gone', async () => {
		const fixture = TestBed.createComponent(TwoListsHost);
		for (const [second, controls] of [
			[false, 'first'],
			[true, 'second'],
			[false, 'first'],
		] as const) {
			fixture.componentInstance.second.set(second);
			await settle(fixture);
			expect(get('input').getAttribute('aria-controls')).toBe(controls);
		}
		fixture.destroy();
	});
});
