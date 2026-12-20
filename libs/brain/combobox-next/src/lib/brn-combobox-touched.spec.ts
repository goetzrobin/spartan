import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox (touched)="touches = touches + 1">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="1">Option 1</div>
				</div>
			</div>
		</div>
		<button type="button" data-testid="after">after</button>
	`,
})
class TouchedHost {
	public touches = 0;
}

describe('BrnCombobox touched', () => {
	let fixture: ComponentFixture<TouchedHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it('marks the control touched when the input beside the trigger loses focus', async () => {
		fixture = TestBed.createComponent(TouchedHost);
		await settle(fixture);
		input().focus();
		await settle(fixture);
		expect(fixture.componentInstance.touches).toBe(0);
		get('after').focus();
		await until(fixture, () => {
			expect(fixture.componentInstance.touches).toBe(1);
		});
	});

	it('marks the control touched once when Tab moves focus out of the input', async () => {
		fixture = TestBed.createComponent(TouchedHost);
		await settle(fixture);
		input().focus();
		await userEvent.tab();
		await settle(fixture);
		expect(document.activeElement).toBe(get('after'));
		expect(fixture.componentInstance.touches).toBe(1);
	});
});
