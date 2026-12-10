import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnDialog, BrnDialogImports, provideBrnDialogConfig } from '../index';
import { find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog #dialog="brnDialog" [modal]="false" (openChangeDetails)="changes.push($event)">
			@if (show()) {
				<button brnDialogTrigger data-testid="trigger">Open</button>
			}
			<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 100px; left: 100px">
				Dialog
			</div>
		</div>
	`,
})
class TriggerHost {
	public readonly dialog = viewChild.required<BrnDialog>('dialog');
	public readonly show = signal(true);
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

describe('BrnDialog when its trigger is removed', () => {
	async function openThenRemove(close: boolean): Promise<ComponentFixture<TriggerHost>> {
		const fixture = TestBed.createComponent(TriggerHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		if (close) {
			fixture.componentInstance.dialog().api.close();
			await settle(fixture);
		}
		fixture.componentInstance.show.set(false);
		await settle(fixture);
		return fixture;
	}

	it('stays open by default, as in Base UI', async () => {
		const fixture = await openThenRemove(false);
		expect(get('dialog').hasAttribute('data-open')).toBe(true);
		fixture.destroy();
	});

	describe('with triggerRemoved set to close in the configuration', () => {
		beforeEach(() => {
			TestBed.configureTestingModule({ providers: [provideBrnDialogConfig({ triggerRemoved: 'close' })] });
		});

		it('closes the dialog when its trigger is removed [ngdlg-137]', async () => {
			const fixture = await openThenRemove(false);
			expect(find('dialog')).toBeNull();
			fixture.destroy();
		});

		it('reports one close from the dialog, with the id of the removed trigger, and no NG0953 warning [ngdlg-138]', async () => {
			const warn = vi.spyOn(console, 'warn');
			const fixture = TestBed.createComponent(TriggerHost);
			await settle(fixture);
			const trigger = get('trigger');
			await userEvent.click(trigger);
			await settle(fixture);
			fixture.componentInstance.show.set(false);
			await settle(fixture);

			expect(find('dialog')).toBeNull();
			expect(trigger.id).not.toBe('');
			const closes = fixture.componentInstance.changes.filter((change) => !change.open);
			expect(closes.map((change) => [change.reason, change.trigger])).toEqual([['none', trigger.id]]);
			expect(trigger.isConnected).toBe(false);
			expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('NG0953'));
			warn.mockRestore();
			fixture.destroy();
		});

		it('does nothing when the trigger is removed after the dialog closed [ngdlg-139]', async () => {
			const fixture = await openThenRemove(true);
			expect(find('dialog')).toBeNull();
			expect(fixture.componentInstance.changes.filter((change) => !change.open)).toHaveLength(1);
			fixture.destroy();
		});
	});
});
