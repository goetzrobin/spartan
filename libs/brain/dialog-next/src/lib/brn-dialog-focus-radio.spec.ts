import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports } from '../index';
import { get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog>
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogPopup *brnDialogPortal data-testid="popup">
				<input type="radio" name="group" value="one" data-testid="radio-one" />
				<input type="radio" name="group" value="two" data-testid="radio-two" checked />
			</div>
		</div>
	`,
})
class RadioHost {}

describe('BrnDialog initial focus in a radio group', () => {
	let fixture: ComponentFixture<RadioHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(RadioHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('focuses the checked radio of a named group by default [dlg-220]', async () => {
		await userEvent.click(get('trigger'));

		await expect.poll(() => document.activeElement).toBe(get('radio-two'));
	});
});
