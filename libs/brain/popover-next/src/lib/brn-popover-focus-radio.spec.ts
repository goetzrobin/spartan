import { ChangeDetectionStrategy, Component, input, inputBinding } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="modal()">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				<input type="radio" name="group" value="one" data-testid="radio-one" />
				<input type="radio" name="group" value="two" data-testid="radio-two" checked />
			</div>
		</div>
	`,
})
class RadioHost {
	public readonly modal = input.required<boolean>();
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await new Promise((resolve) => setTimeout(resolve, 25));
		fixture.detectChanges();
		await fixture.whenStable();
	}
	expect(done()).toBe(true);
}

describe.each(brnChangeDetectionModes)('BrnPopover initial focus in a radio group (%s)', (_mode, providers) => {
	describe.each([false, true])('modal: %s', (modal) => {
		let fixture: ComponentFixture<RadioHost>;

		beforeEach(async () => {
			TestBed.configureTestingModule({ providers });
			fixture = TestBed.createComponent(RadioHost, { bindings: [inputBinding('modal', () => modal)] });
			fixture.detectChanges();
			await fixture.whenStable();
		});

		afterEach(() => {
			fixture.destroy();
		});

		it('focuses the checked radio of a named group by default [focus-conformance-3]', async () => {
			await userEvent.click(get('trigger'));

			await until(fixture, () => document.activeElement === document.querySelector('[data-testid="radio-two"]'));
		});
	});
});
