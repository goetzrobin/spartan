import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { itemAt } from '@spartan-ng/brain/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports } from '../index';
import { backdrops, brnDialogChangeDetectionModes, find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [open]="open()" (openChangeDetails)="change($event)">
			<button brnDialogTrigger data-testid="trigger">Tweet</button>
			<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 100px; left: 100px">
				<textarea data-testid="textarea" (input)="value.set(textarea.value)" #textarea></textarea>
			</div>
			<div brnDialog dialogRole="alertdialog" [open]="confirmationOpen()" (openChange)="confirmationOpen.set($event)">
				<div
					brnDialogContent
					*brnDialogPortal
					data-testid="confirmation"
					style="position: fixed; top: 300px; left: 100px"
				>
					<button brnDialogClose data-testid="go-back">Go back</button>
				</div>
			</div>
		</div>
	`,
})
class ConfirmCloseHost {
	public readonly open = signal(false);
	public readonly confirmationOpen = signal(false);
	public readonly value = signal('');

	public change(details: BrnPopoverChangeDetails): void {
		if (!details.open && this.value()) {
			details.cancel();
			this.confirmationOpen.set(true);
			return;
		}
		this.open.set(details.open);
	}
}

describe.each(brnDialogChangeDetectionModes)('BrnDialog close confirmation (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<ConfirmCloseHost>;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(ConfirmCloseHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('returns focus into the dialog when a close confirmation opened by an outside press closes [dlg-58]', async () => {
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(get('dialog')).toBeTruthy();

		const textarea = get('textarea');
		await userEvent.click(textarea);
		await userEvent.keyboard('x');
		await settle(fixture);
		expect(document.activeElement).toBe(textarea);

		await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'), { position: { x: 5, y: 5 } });
		await settle(fixture);
		const goBack = get('go-back');
		expect(document.activeElement).toBe(goBack);

		await userEvent.keyboard('{Enter}');
		await settle(fixture);

		expect(find('go-back')).toBeNull();
		expect(document.activeElement).toBe(textarea);
	});
});
