import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { BrnDialogImports, createBrnDialogHandle } from '../index';
import { fire } from './brn-dialog-dismiss-testing.test';
import { brnDialogChangeDetectionModes, find, get, settle, wait } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog (openChangeDetails)="changes.push($event)">
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogPopup *brnDialogPortal data-testid="popup" style="position: fixed; top: 100px; left: 100px">
				Content
			</div>
		</div>
	`,
})
class TapHost {
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnDialogTrigger id="trigger-1" [handle]="handle">Trigger 1</button>
		<button brnDialogTrigger id="trigger-2" [handle]="handle">Trigger 2</button>
		<div brnDialog [handle]="handle" [open]="true" [triggerId]="triggerId()">
			<div brnDialogPopup *brnDialogPortal data-testid="popup" style="position: fixed; top: 100px; left: 100px">
				<button brnDialogClose data-testid="close">Close popup</button>
			</div>
		</div>
	`,
})
class ControlledTriggerHost {
	public readonly handle = createBrnDialogHandle();
	public readonly triggerId = signal('trigger-1');
}

async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await wait(25);
		await settle(fixture);
	}
	expect(done()).toBe(true);
}

function tapWithTouch(target: HTMLElement): void {
	fire(target, 'pointerdown', { pointerType: 'touch' });
	target.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true }));
	fire(target, 'pointerup', { pointerType: 'touch' });
	target.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true }));
	fire(target, 'mousedown');
	fire(target, 'mouseup');
	fire(target, 'click', { detail: 1 });
}

describe.each(brnDialogChangeDetectionModes)('BrnDialog conformance on touch (%s)', (_mode, providers) => {
	describe('touch', () => {
		let fixture: ComponentFixture<TapHost>;
		let host: TapHost;

		beforeEach(async () => {
			TestBed.configureTestingModule({ providers });
			fixture = TestBed.createComponent(TapHost);
			host = fixture.componentInstance;
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		it('opens on a tap on the trigger [dlg-215]', async () => {
			tapWithTouch(get('trigger'));

			await until(fixture, () => find('popup') !== null);
			const last = host.changes.at(-1);
			expect([last?.open, last?.reason]).toEqual([true, 'trigger-press']);
		});

		it('closes on another tap on the trigger [dlg-216]', async () => {
			tapWithTouch(get('trigger'));
			await until(fixture, () => find('popup') !== null);

			tapWithTouch(get('trigger'));

			await until(fixture, () => find('popup') === null);
		});

		it('covers the page with a backdrop when a tap opens it [dlg-217]', async () => {
			tapWithTouch(get('trigger'));
			await until(fixture, () => find('popup') !== null);
			await settle(fixture);

			const backdrops = Array.from(document.querySelectorAll<HTMLElement>('[role="presentation"]'));
			expect(backdrops.some((element) => element.style.position === 'fixed')).toBe(true);
		});
	});

	describe('detached triggers only', () => {
		it('keeps focus in the popup when a controlled `triggerId` moves it to another trigger [dlg-218]', async () => {
			TestBed.configureTestingModule({ providers });
			const fixture = TestBed.createComponent(ControlledTriggerHost);
			await until(fixture, () => find('popup') !== null);
			const close = get('close');
			close.focus();
			expect(document.activeElement).toBe(close);

			fixture.componentInstance.triggerId.set('trigger-2');
			await until(fixture, () => document.getElementById('trigger-2')?.hasAttribute('data-popup-open') === true);
			await settle(fixture);

			expect(document.activeElement).toBe(close);
			fixture.destroy();
		});
	});
});
