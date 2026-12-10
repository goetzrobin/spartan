import { ChangeDetectionStrategy, Component, type OnInit, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type BrnFinalFocus, type BrnInitialFocus, BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { itemAt } from '@spartan-ng/brain/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialog, BrnDialogImports, createBrnDialogHandle } from '../index';
import { backdrops, find, get, settle, wait } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="elsewhere">Elsewhere</button>
		<div
			brnDialog
			#dialog="brnDialog"
			[modal]="modal()"
			[disablePointerDismissal]="disablePointerDismissal()"
			[closeOnEscape]="closeOnEscape()"
			[initialFocus]="initialFocus()"
			[finalFocus]="finalFocus()"
			[dialogRole]="role()"
			(openChangeDetails)="reasons.push($event.reason)"
		>
			<button brnDialogTrigger data-testid="trigger" [disabled]="triggerDisabled()">Open</button>
			<div brnDialogContent *brnDialogPortal data-testid="content" style="position: fixed; top: 100px; left: 100px">
				<input data-testid="first" />
				<input data-testid="second" />
				<button brnDialogClose data-testid="close" [disabled]="closeDisabled()">Close</button>
				<span brnDialogClose data-testid="custom-close" [disabled]="closeDisabled()">Close</span>
			</div>
		</div>
	`,
})
class Host {
	public readonly dialog = viewChild.required<BrnDialog>('dialog');
	public readonly modal = signal<boolean | 'trap-focus'>(true);
	public readonly disablePointerDismissal = signal(false);
	public readonly closeOnEscape = signal(true);
	public readonly initialFocus = signal<BrnInitialFocus>(true);
	public readonly finalFocus = signal<BrnFinalFocus>(true);
	public readonly role = signal<'dialog' | 'alertdialog'>('dialog');
	public readonly triggerDisabled = signal(false);
	public readonly closeDisabled = signal(false);
	public readonly reasons: string[] = [];
}

describe('BrnDialog options', () => {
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

	async function open(): Promise<void> {
		await userEvent.click(get('trigger'));
		await settle(fixture);
	}

	const isOpen = () => find('content')?.hasAttribute('data-open') === true;

	it.each([
		{ modal: true as const, disabled: true, stays: true },
		{ modal: true as const, disabled: false, stays: false },
		{ modal: false as const, disabled: true, stays: true },
		{ modal: false as const, disabled: false, stays: false },
	])(
		'with modal $modal and disablePointerDismissal $disabled a press outside leaves it open: $stays [dlg-13, ngdlg-20, ngdlg-21, ngdlg-22]',
		async ({ modal, disabled, stays }) => {
			host.modal.set(modal);
			host.disablePointerDismissal.set(disabled);
			await open();
			await userEvent.click(modal ? itemAt(backdrops(), 0, 'backdrops()') : document.body, {
				position: { x: 5, y: 400 },
			});
			await settle(fixture);
			expect(isOpen()).toBe(stays);
			expect(host.reasons).toEqual(stays ? ['trigger-press'] : ['trigger-press', 'outside-press']);
		},
	);

	it.each([
		{ disabled: true, stays: true },
		{ disabled: false, stays: false },
	])(
		'a non-modal dialog with disablePointerDismissal $disabled left open by a press on a focusable control outside: $stays',
		async ({ disabled, stays }) => {
			host.modal.set(false);
			host.disablePointerDismissal.set(disabled);
			await open();
			await userEvent.click(get('elsewhere'));
			await settle(fixture);
			expect(isOpen()).toBe(stays);
			expect(document.activeElement).toBe(get('elsewhere'));
		},
	);

	it('takes the role alertdialog from dialogRole and stays a dialog that a press outside closes [ngdlg-2]', async () => {
		host.role.set('alertdialog');
		await open();
		expect(get('content').getAttribute('role')).toBe('alertdialog');
		expect(get('content').getAttribute('aria-modal')).toBe('true');
		await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'));
		await settle(fixture);
		expect(find('content')).toBeNull();
	});

	it('does not close on a press of the right mouse button outside [dlg-36]', async () => {
		host.modal.set(false);
		await open();
		await userEvent.click(document.body, { button: 'right', position: { x: 5, y: 400 } });
		await settle(fixture);
		expect(isOpen()).toBe(true);
		expect(host.reasons).toEqual(['trigger-press']);
	});

	it('does not close on a press inside the dialog, and the click still reaches a listener on the document [ngdlg-18, ngdlg-23, ngdlg-44]', async () => {
		let clicks = 0;
		const count = () => clicks++;
		await open();
		document.addEventListener('click', count);
		await userEvent.click(get('content'), { position: { x: 2, y: 2 } });
		await settle(fixture);
		document.removeEventListener('click', count);
		expect(isOpen()).toBe(true);
		expect(clicks).toBe(1);
	});

	it('with disablePointerDismissal, Escape and the Close part still close it', async () => {
		host.disablePointerDismissal.set(true);
		await open();
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('content')).toBeNull();
	});

	it('gives focus back to the field after a backdrop press that cannot close the dialog [ngdlg-151]', async () => {
		host.disablePointerDismissal.set(true);
		await open();
		get('second').focus();
		await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'));
		await wait(50);
		expect(isOpen()).toBe(true);
		expect(document.activeElement).toBe(get('second'));
	});

	it('does not close on Escape when closeOnEscape is false, and still closes on a press outside [ngdlg-26, ngdlg-27]', async () => {
		host.closeOnEscape.set(false);
		await open();
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(isOpen()).toBe(true);
		expect(host.reasons).toEqual(['trigger-press']);

		await userEvent.click(itemAt(backdrops(), 0, 'backdrops()'));
		await settle(fixture);
		expect(find('content')).toBeNull();
	});

	it('focuses the element given as initialFocus [dlg-168]', async () => {
		const outside = get('elsewhere');
		host.initialFocus.set(outside);
		host.modal.set(false);
		await open();
		expect(document.activeElement).toBe(outside);
	});

	it.each([
		{ name: 'an element', returns: () => get('second'), focused: 'second' },
		{ name: 'true', returns: () => true, focused: 'first' },
		{ name: 'null', returns: () => null, focused: 'first' },
	])(
		'focuses the right element when the initialFocus function returns $name [dlg-169]',
		async ({ returns, focused }) => {
			host.initialFocus.set(returns);
			await open();
			expect(document.activeElement).toBe(get(focused));
		},
	);

	it('does not move focus when initialFocus is false [dlg-170]', async () => {
		host.initialFocus.set(false);
		host.modal.set(false);
		await open();
		expect(document.activeElement).toBe(get('trigger'));
	});

	it('passes the input type to the initialFocus function, moves no focus when it returns undefined, and does not call it on close [dlg-171, dlg-172]', async () => {
		const inputs: unknown[] = [];
		host.initialFocus.set((input) => {
			inputs.push(input);
		});
		host.modal.set(false);
		await open();
		expect(inputs).toEqual(['mouse']);
		expect(document.activeElement).toBe(get('trigger'));

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(inputs).toEqual(['mouse', 'keyboard']);

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(inputs).toHaveLength(2);
	});

	it.each([
		{ name: 'an element', returns: () => get('elsewhere'), focused: 'elsewhere' },
		{ name: 'true', returns: () => true, focused: 'trigger' },
		{ name: 'null', returns: () => null, focused: 'trigger' },
	])('focuses the right element when the finalFocus function returns $name [dlg-175]', async ({ returns, focused }) => {
		host.finalFocus.set(returns);
		await open();
		await userEvent.click(get('close'));
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(document.activeElement).toBe(get(focused));
	});

	it('a disabled Close part is a disabled button and does not close [dlg-107]', async () => {
		host.closeDisabled.set(true);
		await open();
		const close = get('close');
		expect(close.hasAttribute('disabled')).toBe(true);
		expect(close.hasAttribute('data-disabled')).toBe(true);
		close.click();
		await userEvent.click(close, { force: true });
		await settle(fixture);
		expect(isOpen()).toBe(true);
	});

	it('a disabled Close part on another element gets aria-disabled and does not close [dlg-108]', async () => {
		host.closeDisabled.set(true);
		await open();
		const close = get('custom-close');
		expect(close.hasAttribute('disabled')).toBe(false);
		expect(close.getAttribute('aria-disabled')).toBe('true');
		await userEvent.click(close);
		await settle(fixture);
		expect(isOpen()).toBe(true);

		host.closeDisabled.set(false);
		await settle(fixture);
		expect(close.hasAttribute('aria-disabled')).toBe(false);
		await userEvent.click(close);
		await settle(fixture);
		expect(find('content')).toBeNull();
	});

	it('a disabled trigger button is disabled, cannot be reached with Tab and does not open [dlg-116]', async () => {
		host.triggerDisabled.set(true);
		await settle(fixture);
		const trigger = get('trigger');
		expect(trigger.hasAttribute('disabled')).toBe(true);
		expect(trigger.hasAttribute('data-disabled')).toBe(true);
		get('elsewhere').focus();
		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).not.toBe(trigger);
		trigger.click();
		await settle(fixture);
		expect(find('content')).toBeNull();
	});
});

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="opener" (pointerdown)="open.set(true)">Open on pointer down</button>
		<div brnDialog [open]="open()" [modal]="false" (openChange)="open.set($event)">
			<div brnDialogContent *brnDialogPortal data-testid="content" style="position: fixed; top: 100px; left: 100px">
				<button brnDialogClose>Close</button>
			</div>
		</div>
	`,
})
class PointerDownHost {
	public readonly open = signal(false);
}

describe('BrnDialog opened on pointerdown', () => {
	it('ignores the click of the press that opened it, and closes on the next press outside [dlg-1]', async () => {
		const fixture = TestBed.createComponent(PointerDownHost);
		await settle(fixture);
		await userEvent.click(get('opener'));
		await settle(fixture);
		expect(fixture.componentInstance.open()).toBe(true);
		expect(get('content').hasAttribute('data-open')).toBe(true);

		await userEvent.click(document.body, { position: { x: 5, y: 400 } });
		await settle(fixture);
		expect(fixture.componentInstance.open()).toBe(false);
		fixture.destroy();
	});
});

@Component({
	selector: 'brn-test-closer',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '',
})
class Closer implements OnInit {
	ngOnInit(): void {
		handle.close();
	}
}

const handle = createBrnDialogHandle();

@Component({
	imports: [BrnDialogImports, Closer],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog defaultOpen [handle]="handle" (openChangeComplete)="completed.push($event)">
			<brn-test-closer />
			<div brnDialogContent *brnDialogPortal data-testid="content">
				<button brnDialogClose>Close</button>
			</div>
		</div>
	`,
})
class DefaultOpenHost {
	public readonly handle = handle;
	public readonly completed: boolean[] = [];
}

describe('BrnDialog with defaultOpen', () => {
	it('stays closed when a child closes it through the handle in its ngOnInit [dlg-69]', async () => {
		const fixture = TestBed.createComponent(DefaultOpenHost);
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(handle.isOpen()).toBe(false);
		fixture.destroy();
	});
});

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialogContent></div>
	`,
})
class OrphanContent {}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnDialogTrigger>Open</button>
	`,
})
class OrphanTrigger {}

@Component({
	imports: [BrnDialogImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnDialogClose>Close</button>
		</div>
	`,
})
class OrphanCloseInPopover {}

describe('BrnDialog parts outside a dialog', () => {
	it('name the dialog part and the dialog in the error', () => {
		expect(() => TestBed.createComponent(OrphanContent)).toThrowError(
			'BrnDialog: brnDialogContent must be placed inside an element with brnDialog.',
		);
		expect(() => {
			TestBed.createComponent(OrphanTrigger).detectChanges();
		}).toThrowError('BrnDialog: brnDialogTrigger must be placed inside an element with brnDialog, or given a handle.');
		expect(() => TestBed.createComponent(OrphanCloseInPopover)).toThrowError(
			'BrnDialog: brnDialogClose must be placed inside an element with brnDialog.',
		);
	});
});
