import { ChangeDetectionStrategy, Component, input, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnDialog, BrnDialogImports } from '../index';
import { brnDialogChangeDetectionModes, find, get, settle, wait } from './brn-dialog-testing';

const AWAITED_MS = 50;
const AFTER_AWAIT_MS = 100;
const EXIT_MS = 200;
const AFTER_EXIT_MS = 400;

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnDialog
			#dialog="brnDialog"
			(openChangeDetails)="details($event)"
			(openChangeComplete)="completed.push($event)"
		>
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 100px; left: 100px">
				<button brnDialogClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class HeldHost {
	public readonly dialog = viewChild.required<BrnDialog>('dialog');
	public readonly completed: boolean[] = [];
	public holdNext = true;
	public cancelFirst = false;
	public closes = 0;

	public details(details: BrnPopoverChangeDetails): void {
		if (details.open) return;
		this.closes++;
		if (!this.holdNext) return;
		this.holdNext = false;
		details.preventUnmountOnClose();
		if (this.cancelFirst) details.cancel();
	}
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [open]="open()" (openChangeDetails)="details($event)" (openChangeComplete)="completed.push($event)">
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 100px; left: 100px">
				Content
			</div>
		</div>
	`,
})
class AwaitingHost {
	public readonly synchronous = input(false);
	public readonly open = signal(true);
	public readonly completed: boolean[] = [];
	public closes = 0;
	private _busy = false;

	public async details(details: BrnPopoverChangeDetails): Promise<void> {
		if (details.open) {
			this.open.set(true);
			return;
		}
		this.closes++;
		if (this._busy) return;
		this._busy = true;
		if (this.synchronous()) details.preventUnmountOnClose();
		await wait(AWAITED_MS);
		if (!this.synchronous()) details.preventUnmountOnClose();
		this.open.set(false);
	}
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<style>
			@keyframes brn-test-held-exit {
				to {
					opacity: 0;
				}
			}
			.held-exit[data-ending-style] {
				animation: brn-test-held-exit ${EXIT_MS}ms !important;
			}
		</style>
		<div
			brnDialog
			[defaultOpen]="true"
			(openChangeDetails)="details($event)"
			(openChangeComplete)="completed.push($event)"
		>
			<div
				brnDialogContent
				*brnDialogPortal
				class="held-exit"
				data-testid="dialog"
				style="position: fixed; top: 100px; left: 100px"
			>
				Content
			</div>
		</div>
	`,
})
class AnimatedHeldHost {
	public readonly completed: boolean[] = [];

	public async details(details: BrnPopoverChangeDetails): Promise<void> {
		if (details.open) return;
		await Promise.resolve();
		details.preventUnmountOnClose();
	}
}

describe.each(brnDialogChangeDetectionModes)('BrnDialog kept mounted on close (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	describe('preventUnmountOnClose() and api.unmount()', () => {
		let fixture: ComponentFixture<HeldHost>;
		let host: HeldHost;

		beforeEach(async () => {
			fixture = TestBed.createComponent(HeldHost);
			host = fixture.componentInstance;
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		async function click(id: string): Promise<void> {
			await userEvent.click(get(id));
			await settle(fixture);
		}

		it('unmounts the popup when the `unmount` method is called [dlg-163]', async () => {
			await click('trigger');
			expect(get('dialog')).toBeVisible();

			get('trigger').click();
			await settle(fixture);
			expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
			expect(get('dialog').hasAttribute('data-closed')).toBe(true);

			host.dialog().api.unmount();
			await settle(fixture);
			expect(find('dialog')).toBeNull();
		});

		it('clears manual unmount state after the `unmount` method is called [dlg-164]', async () => {
			await click('trigger');
			expect(get('dialog')).toBeVisible();

			await click('close');
			expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
			expect(get('dialog').hasAttribute('data-closed')).toBe(true);

			host.dialog().api.unmount();
			await settle(fixture);
			expect(find('dialog')).toBeNull();

			await click('trigger');
			expect(get('dialog')).toBeVisible();
			await click('close');
			expect(find('dialog')).toBeNull();
		});

		it('closes normally after a canceled close that asked to keep the popup mounted [dlg-132]', async () => {
			host.cancelFirst = true;
			await click('trigger');

			await userEvent.keyboard('{Escape}');
			await settle(fixture);
			expect(get('dialog')).toBeVisible();

			await userEvent.keyboard('{Escape}');
			await settle(fixture);
			expect(host.closes).toBe(2);
			expect(find('dialog')).toBeNull();
			expect(host.completed).toEqual([true, false]);
		});
	});

	it.each([
		{ name: 'one close', closes: 1, synchronous: false },
		{ name: 'a second close during the wait', closes: 2, synchronous: false },
		{ name: 'a synchronous request and a second close during the wait', closes: 2, synchronous: true },
	])(
		'keeps a controlled popup from finishing its close when it prevents unmounting after an await, with $name [dlg-133]',
		async ({ closes, synchronous }) => {
			const fixture = TestBed.createComponent(AwaitingHost);
			fixture.componentRef.setInput('synchronous', synchronous);
			const host = fixture.componentInstance;
			await settle(fixture);
			expect(get('dialog')).toBeVisible();

			await userEvent.keyboard('{Escape}');
			if (closes === 2) await userEvent.keyboard('{Escape}');
			expect(host.closes).toBe(closes);
			await wait(AWAITED_MS);
			await settle(fixture);
			expect(get('trigger').hasAttribute('data-popup-open')).toBe(false);
			await wait(AFTER_AWAIT_MS);
			await settle(fixture);

			expect(host.completed).not.toContain(false);
			expect(get('dialog').hasAttribute('data-closed')).toBe(true);
			fixture.destroy();
		},
	);

	it('does not report a finished close when the handler prevents unmounting after an await [dlg-142]', async () => {
		const fixture = TestBed.createComponent(AnimatedHeldHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		expect(get('dialog')).toBeVisible();

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(get('dialog').hasAttribute('data-ending-style')).toBe(true);
		await wait(AFTER_EXIT_MS);
		await settle(fixture);

		expect(host.completed).not.toContain(false);
		expect(find('dialog')).not.toBeNull();
		fixture.destroy();
	});
});
