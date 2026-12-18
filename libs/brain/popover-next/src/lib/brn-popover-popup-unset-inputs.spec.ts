import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopoverImports, BrnPopoverPopup } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover defaultOpen>
			<div *brnPopoverPortal brnPopoverPopup [aria-describedby]="null">Text</div>
		</div>
	`,
})
class NullInputs {
	public readonly popup = viewChild(BrnPopoverPopup);
}

describe.each(brnChangeDetectionModes)('BrnPopoverPopup inputs without a value (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('reads undefined for null, and writes no aria-describedby', async () => {
		const fixture = TestBed.createComponent(NullInputs);
		fixture.detectChanges();
		await fixture.whenStable();
		const popup = fixture.componentInstance.popup();
		expect(popup).toBeInstanceOf(BrnPopoverPopup);
		expect(popup?.ariaDescribedby()).toBeUndefined();
		expect(document.querySelector('[role="dialog"]')?.hasAttribute('aria-describedby')).toBe(false);
	});
});
