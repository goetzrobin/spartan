import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDialog } from '@spartan-ng/brain/dialog-next';
import { HlmDialogImports } from '../index';

@Component({
	imports: [HlmDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmDialog #dialog [triggerRemoved]="removed"></ng-container>
	`,
})
class ForwardsHost {
	public readonly removed = 'close';
	public readonly dialog = viewChild.required('dialog', { read: BrnDialog });
}

@Component({
	imports: [HlmDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmDialog defaultOpen>
			<hlm-dialog-content *hlmDialogPortal [initialFocus]="second">
				<input />
				<input #second data-testid="second" />
			</hlm-dialog-content>
		</ng-container>
	`,
})
class InitialFocusHost {}

describe('HlmDialog forwards', () => {
	it('forwards triggerRemoved', async () => {
		const fixture = TestBed.createComponent(ForwardsHost);
		fixture.detectChanges();
		await fixture.whenStable();
		expect(fixture.componentInstance.dialog().triggerRemoved()).toBe('close');
		fixture.destroy();
	});

	it('forwards the initialFocus of its content', async () => {
		const fixture = TestBed.createComponent(InitialFocusHost);
		fixture.detectChanges();
		await expect.poll(() => document.activeElement?.getAttribute('data-testid')).toBe('second');
		fixture.destroy();
	});
});
