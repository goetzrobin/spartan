import { ChangeDetectionStrategy, Component, input, inputBinding } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports } from '../index';
import { find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [modal]="false" (openChangeDetails)="asked.push($event.reason); !$event.open && $event.cancel()">
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogPopup *brnDialogPortal data-testid="drawer" style="position: fixed; top: 20px; left: 20px">
				<button data-testid="inside">Inside</button>
			</div>
		</div>
	`,
})
class GuardedDrawerHost {
	public readonly asked: string[] = [];
}

@Component({
	imports: [BrnDialogImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog (openChange)="changes.push('dialog:' + $event)">
			<button brnDialogTrigger data-testid="open-dialog">Open</button>
			<div brnDialogPopup *brnDialogPortal data-testid="dialog" style="position: fixed; top: 200px; left: 200px">
				<div
					brnPopover
					(openChange)="changes.push('overlay:' + $event)"
					(openChangeDetails)="!$event.open && $event.reason === 'outside-press' && $event.cancel()"
				>
					<button brnPopoverTrigger data-testid="open-overlay">Details</button>
					<div brnPopoverPopup *brnPopoverPortal data-testid="overlay">
						<button data-testid="overlay-button">Action</button>
					</div>
				</div>
			</div>
		</div>
	`,
})
class StickyOverlayHost {
	public readonly changes: string[] = [];
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [modal]="false" [disablePointerDismissal]="disablePointerDismissal()">
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogPopup *brnDialogPortal data-testid="dialog">
				<button brnDialogClose data-testid="close">Close</button>
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class TabOutHost {
	public readonly disablePointerDismissal = input.required<boolean>();
}

describe('BrnDialog dismissal', () => {
	it.each([
		{ disablePointerDismissal: true, expectDismissed: false, outcome: 'does not close' },
		{ disablePointerDismissal: false, expectDismissed: true, outcome: 'closes' },
	])(
		'$outcome a non-modal dialog when Tab moves focus out of it if disablePointerDismissal=$disablePointerDismissal [dlg-211]',
		async ({ disablePointerDismissal, expectDismissed }) => {
			const fixture = TestBed.createComponent(TabOutHost, {
				bindings: [inputBinding('disablePointerDismissal', () => disablePointerDismissal)],
			});
			await settle(fixture);
			await userEvent.click(get('trigger'));
			await settle(fixture);
			get('close').focus();
			expect(document.activeElement).toBe(get('close'));

			await userEvent.tab();
			await settle(fixture);

			expect(document.activeElement).toBe(get('after'));
			expect(find('dialog') === null).toBe(expectDismissed);
			fixture.destroy();
		},
	);

	it('asks about an Escape press while focus is inside a non-modal dialog, and stays open when refused [ngdlg-87]', async () => {
		const fixture: ComponentFixture<GuardedDrawerHost> = TestBed.createComponent(GuardedDrawerHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		get('inside').focus();

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(fixture.componentInstance.asked).toEqual(['trigger-press', 'escape-key']);
		expect(get('drawer').hasAttribute('data-open')).toBe(true);
		fixture.destroy();
	});

	it('closes the dialog on a backdrop press while an overlay in it that ignores outside presses is open [ngdlg-114]', async () => {
		const fixture: ComponentFixture<StickyOverlayHost> = TestBed.createComponent(StickyOverlayHost);
		await settle(fixture);
		await userEvent.click(get('open-dialog'));
		await settle(fixture);
		await userEvent.click(get('open-overlay'));
		await settle(fixture);
		expect(get('overlay')).toBeTruthy();

		await userEvent.click(document.body, { position: { x: 5, y: 5 } });
		await settle(fixture);
		expect(find('dialog')).toBeNull();
		expect(find('overlay')).toBeNull();
		expect(fixture.componentInstance.changes.slice(0, 2)).toEqual(['dialog:true', 'overlay:true']);
		expect(fixture.componentInstance.changes).toContain('dialog:false');
		fixture.destroy();
	});
});
