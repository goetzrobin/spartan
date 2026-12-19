import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox (valueChange)="values.push($event)">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="Apple" data-testid="Apple">Apple</div>
					<div brnComboboxItem value="Date" disabled data-testid="Date" (click)="clicks.push($event)">Date</div>
				</div>
			</div>
		</div>
	`,
})
class DisabledItemHost {
	public readonly values: unknown[] = [];
	public readonly clicks: Event[] = [];
}

describe('BrnComboboxItem', () => {
	let fixture: ComponentFixture<DisabledItemHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(DisabledItemHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('swallows the click on a disabled item: no pick, no close, no click handler, default prevented', async () => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('true');
		});
		const click = new MouseEvent('click', { bubbles: true, cancelable: true });
		get('Date').dispatchEvent(click);
		await settle(fixture);
		expect(click.defaultPrevented).toBe(true);
		expect(fixture.componentInstance.clicks).toEqual([]);
		expect(fixture.componentInstance.values).toEqual([]);
		expect(input().getAttribute('aria-expanded')).toBe('true');
	});

	it('picks an enabled item on click and closes', async () => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('true');
		});
		get('Apple').click();
		await until(fixture, () => {
			expect(fixture.componentInstance.values).toEqual(['Apple']);
			expect(input().getAttribute('aria-expanded')).toBe('false');
		});
	});
});
