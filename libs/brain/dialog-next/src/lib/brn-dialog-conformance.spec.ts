import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '@spartan-ng/brain/menu-next';
import { userEvent } from 'vitest/browser';
import { BrnDialog, BrnDialogImports, createBrnDialogHandle } from '../index';
import { backdrops, find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside" style="position: fixed; right: 0; bottom: 0">Outside</button>
		<div
			brnDialog
			#dialog="brnDialog"
			[modal]="modal()"
			(openChangeDetails)="
				changes.push($event.open + ':' + $event.reason + ':' + $event.trigger);
				refuseClose() && !$event.open && $event.cancel()
			"
			(openChangeComplete)="completed.push($event)"
		>
			<button brnDialogTrigger id="first-trigger" data-testid="first-trigger">First</button>
			@if (secondTrigger()) {
				<button brnDialogTrigger id="second-trigger" data-testid="second-trigger">Second</button>
			}
			<div brnDialogContent *brnDialogPortal data-testid="content" style="position: fixed; top: 40px; left: 40px">
				<h2 brnDialogTitle>Title</h2>
				<button data-testid="inside">Inside</button>
			</div>
		</div>
	`,
})
class Host {
	public readonly dialog = viewChild.required<BrnDialog>('dialog');
	public readonly modal = signal<boolean | 'trap-focus'>(false);
	public readonly secondTrigger = signal(true);
	public readonly refuseClose = signal(false);
	public readonly changes: string[] = [];
	public readonly completed: boolean[] = [];
}

describe('BrnDialog conformance', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function press(id: string): Promise<void> {
		await userEvent.click(get(id));
		await settle(fixture);
	}

	it('dismisses on Escape and on an outside press again after closing and opening once more [dlg-3]', async () => {
		await press('first-trigger');
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('content')).toBeNull();

		await press('first-trigger');
		expect(get('content').hasAttribute('data-open')).toBe(true);
		await press('outside');
		expect(find('content')).toBeNull();

		await press('first-trigger');
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(host.changes).toEqual([
			'true:trigger-press:first-trigger',
			'false:escape-key:first-trigger',
			'true:trigger-press:first-trigger',
			'false:outside-press:first-trigger',
			'true:trigger-press:first-trigger',
			'false:escape-key:first-trigger',
		]);
	});

	it('reports an outside press, and the trigger that opened it, when a non-modal dialog closes [dlg-8]', async () => {
		await press('second-trigger');
		await press('outside');
		expect(find('content')).toBeNull();
		expect(host.changes).toEqual(['true:trigger-press:second-trigger', 'false:outside-press:second-trigger']);
	});

	it('closes with reason imperative-action when api.close() is called while open [dlg-131, dlg-165]', async () => {
		host.modal.set(true);
		await press('first-trigger');
		host.dialog().api.close();
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(host.changes.at(-1)).toBe('false:imperative-action:first-trigger');
		expect(backdrops()).toHaveLength(0);
	});

	it('reports completion once on open and once on close when nothing animates [dlg-140, dlg-141]', async () => {
		host.modal.set(true);
		await press('first-trigger');
		expect(host.completed).toEqual([true]);

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(host.completed).toEqual([true, false]);
	});

	it('stays open when its trigger is pressed again and every close is refused [ngdlg-74]', async () => {
		host.refuseClose.set(true);
		await press('first-trigger');
		await press('first-trigger');
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(host.changes).toEqual(['true:trigger-press:first-trigger', 'false:trigger-press:first-trigger']);
	});

	it('stays open when the trigger that opened it is removed, and focus lands on an element still in the page on close [ngdlg-136]', async () => {
		host.modal.set(true);
		await press('second-trigger');
		host.secondTrigger.set(false);
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(document.activeElement?.isConnected).toBe(true);
		expect(host.changes.at(-1)?.startsWith('false:escape-key')).toBe(true);
	});
});

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnDialogTrigger id="handle-trigger" data-testid="handle-trigger" [handle]="handle">Open</button>
		@if (shown()) {
			<div brnDialog [handle]="handle" (openChange)="opens.push($event)">
				<div brnDialogContent *brnDialogPortal data-testid="content">
					<button brnDialogClose data-testid="close">Close</button>
				</div>
			</div>
		}
	`,
})
class HandleHost {
	public readonly handle = createBrnDialogHandle();
	public readonly shown = signal(false);
	public readonly opens: boolean[] = [];
}

describe('BrnDialog handle without a dialog', () => {
	it('ignores calls while no dialog uses the handle, and follows the dialog across removal and re-creation [dlg-158]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const fixture = TestBed.createComponent(HandleHost);
		const host = fixture.componentInstance;
		await settle(fixture);

		host.handle.open('handle-trigger');
		host.handle.close();
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(warn).toHaveBeenCalledTimes(2);

		host.shown.set(true);
		await settle(fixture);
		host.handle.open('handle-trigger');
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);

		host.shown.set(false);
		await settle(fixture);
		expect(find('content')).toBeNull();
		host.handle.close();
		expect(warn).toHaveBeenCalledTimes(3);

		host.shown.set(true);
		await settle(fixture);
		expect(find('content')).toBeNull();
		host.handle.open('handle-trigger');
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		host.handle.close();
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(host.opens).toEqual([true, true, false]);
		fixture.destroy();
		warn.mockRestore();
	});
});

@Component({
	imports: [BrnDialogImports, BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="menu-trigger">Menu</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<div brnMenuItem [closeOnClick]="false" data-testid="item">Item</div>
			</div>
		</div>
		<div brnDialog #dialog="brnDialog" [modal]="false">
			<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 200px; left: 200px">
				<button data-testid="in-dialog">In the dialog</button>
			</div>
		</div>
	`,
})
class MenuHost {
	public readonly dialog = viewChild.required<BrnDialog>('dialog');
}

describe('BrnDialog opened from a menu', () => {
	it('keeps the menu open when a press lands in a dialog opened after it [ngdlg-36]', async () => {
		const fixture = TestBed.createComponent(MenuHost);
		await settle(fixture);
		await userEvent.click(get('menu-trigger'));
		await settle(fixture);
		expect(get('menu').hasAttribute('data-open')).toBe(true);

		fixture.componentInstance.dialog().api.open();
		await settle(fixture);
		await userEvent.click(get('in-dialog'));
		await settle(fixture);
		expect(get('dialog').hasAttribute('data-open')).toBe(true);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		fixture.destroy();
	});
});
