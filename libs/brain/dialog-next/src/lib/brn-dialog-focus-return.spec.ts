import { ChangeDetectionStrategy, Component, Directive, ElementRef, type OnInit, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports, type BrnDialogRef, BrnDialogService, createBrnDialogHandle } from '../index';
import { find, get, settle } from './brn-dialog-testing';

@Directive({ selector: '[brnTestFocusOnInit]' })
class FocusOnInit implements OnInit {
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	ngOnInit(): void {
		queueMicrotask(() => {
			this._element.focus();
		});
	}
}

@Component({
	imports: [BrnDialogImports, FocusOnInit],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [modal]="false" (openChangeDetails)="$event.open || $event.cancel()">
			<button brnDialogTrigger data-testid="trigger">Open dialog</button>
			@if (!editing()) {
				<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 20px; left: 300px">
					<button>In the dialog</button>
				</div>
			}
		</div>
		@if (editing()) {
			@if (autofocus()) {
				<input brnTestFocusOnInit data-testid="editor" />
			} @else {
				<input data-testid="editor" />
			}
		} @else {
			<button data-testid="edit" (keydown.enter)="editing.set(true)">Edit</button>
		}
	`,
})
class ReplacedOutsideHost {
	public readonly editing = signal(false);
	public readonly autofocus = signal(false);
}

@Component({
	imports: [BrnDialogImports, BrnPopoverImports, FocusOnInit],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [modal]="false" (openChangeDetails)="$event.open || $event.cancel()">
			<button brnDialogTrigger data-testid="trigger">Open dialog</button>
			@if (!editing()) {
				<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 20px; left: 300px">
					<button>In the dialog</button>
				</div>
			}
		</div>
		<div brnPopover [open]="actionsOpen() && !editing()" (openChange)="actionsOpen.set($event)" [finalFocus]="false">
			<button brnPopoverTrigger data-testid="actions">Actions</button>
			<div brnPopoverContent *brnPopoverPortal style="position: fixed; top: 200px; left: 20px">
				<button data-testid="edit" (click)="editing.set(true)">Edit</button>
			</div>
		</div>
		@if (editing()) {
			@if (autofocus()) {
				<input brnTestFocusOnInit data-testid="editor" />
			} @else {
				<input data-testid="editor" />
			}
		}
	`,
})
class UnmountsWithPopoverHost {
	public readonly editing = signal(false);
	public readonly actionsOpen = signal(false);
	public readonly autofocus = signal(false);
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="surface" style="width: 100px; height: 100px" (click)="confirmationOpen.set(true)">surface</div>
		<div brnDialog [open]="true" [modal]="false">
			<div brnDialogContent *brnDialogPortal style="position: fixed; top: 20px; left: 300px">
				<textarea data-testid="nonmodal-field"></textarea>
			</div>
		</div>
		<div brnDialog dialogRole="alertdialog" [open]="confirmationOpen()" (openChange)="confirmationOpen.set($event)">
			<div brnDialogContent *brnDialogPortal style="position: fixed; top: 200px; left: 300px">
				<button brnDialogClose data-testid="go-back">Go back</button>
			</div>
		</div>
	`,
})
class NonModalFieldHost {
	public readonly confirmationOpen = signal(false);
}

@Component({
	imports: [BrnDialogImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover defaultOpen>
			<button brnPopoverTrigger data-testid="tip">Tip</button>
			<div brnPopoverContent *brnPopoverPortal style="position: fixed; top: 200px; left: 20px">
				<button brnPopoverClose data-testid="got-it">Got it</button>
			</div>
		</div>
		<div brnDialog [open]="open()" (openChange)="open.set($event)">
			<div brnDialogContent *brnDialogPortal style="position: fixed; top: 20px; left: 300px">
				<button brnDialogClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class DefaultOpenPopoverHost {
	public readonly open = signal(false);
}

@Component({
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="in-drawer">In the drawer</button>
	`,
})
class Drawer {}

@Component({
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="in-nested">In the nested dialog</button>
	`,
})
class Nested {}

@Component({
	imports: [BrnDialogImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog>
			<button brnDialogTrigger data-testid="outer-trigger">Open</button>
			<div brnDialogContent *brnDialogPortal data-testid="outer" style="position: fixed; top: 20px; left: 20px">
				<button data-testid="in-outer">In the outer dialog</button>
				@if (show()) {
					<div brnPopover>
						<button brnPopoverTrigger data-testid="popover-trigger">Popover</button>
						<div
							brnPopoverContent
							*brnPopoverPortal
							data-testid="popover"
							style="position: fixed; top: 200px; left: 20px"
						>
							<button brnDialogTrigger [handle]="handle" data-testid="item">Open nested</button>
						</div>
					</div>
				}
			</div>
		</div>
		<div brnDialog [handle]="handle">
			<div brnDialogContent *brnDialogPortal data-testid="inner" style="position: fixed; top: 100px; left: 300px">
				<button brnDialogClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class PopoverInDialogHost {
	public readonly handle = createBrnDialogHandle();
	public readonly show = signal(true);
}

describe('BrnDialog focus return', () => {
	afterEach(() => {
		TestBed.resetTestingModule();
		document.querySelectorAll('[data-brn-dialog-host]').forEach((host) => host.remove());
	});

	for (const autofocus of [true, false]) {
		const name = autofocus ? 'an element that focuses itself' : 'an element that does not take focus';

		it(`does not give focus back when its content goes away together with a focused outside element, replaced by ${name} [dlg-51]`, async () => {
			const fixture = TestBed.createComponent(ReplacedOutsideHost);
			fixture.componentInstance.autofocus.set(autofocus);
			await settle(fixture);
			await userEvent.click(get('trigger'));
			await settle(fixture);
			expect(get('dialog').contains(document.activeElement)).toBe(true);

			get('edit').focus();
			await settle(fixture);
			expect(document.activeElement).toBe(get('edit'));
			expect(find('dialog')).not.toBeNull();

			await userEvent.keyboard('{Enter}');
			await settle(fixture);
			expect(find('dialog')).toBeNull();
			expect(document.activeElement).toBe(autofocus ? get('editor') : document.body);
			fixture.destroy();
		});

		it(`does not give focus back when its content goes away together with a popover that has focus, mounting ${name} [dlg-52]`, async () => {
			const fixture = TestBed.createComponent(UnmountsWithPopoverHost);
			fixture.componentInstance.autofocus.set(autofocus);
			await settle(fixture);
			await userEvent.click(get('trigger'));
			await settle(fixture);
			expect(get('dialog').contains(document.activeElement)).toBe(true);

			await userEvent.click(get('actions'));
			await settle(fixture);
			const edit = get('edit');
			edit.focus();
			expect(document.activeElement).toBe(edit);
			expect(find('dialog')).not.toBeNull();

			await userEvent.keyboard('{Enter}');
			await settle(fixture);
			expect(edit.isConnected).toBe(false);
			expect(find('dialog')).toBeNull();
			expect(document.activeElement).toBe(autofocus ? get('editor') : document.body);
			fixture.destroy();
		});
	}

	it('does not give focus to a field of a non-modal dialog when an unrelated dialog closes [dlg-59]', async () => {
		const fixture = TestBed.createComponent(NonModalFieldHost);
		await settle(fixture);
		const field = get('nonmodal-field');
		await userEvent.click(field);
		expect(document.activeElement).toBe(field);

		await userEvent.click(get('surface'));
		await settle(fixture);
		expect(document.activeElement).toBe(get('go-back'));

		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(find('go-back')).toBeNull();
		expect(document.activeElement).not.toBe(field);
		fixture.destroy();
	});

	it('does not give focus to the trigger of a popover that opened by default [dlg-95]', async () => {
		const fixture = TestBed.createComponent(DefaultOpenPopoverHost);
		await settle(fixture);
		await userEvent.click(get('got-it'));
		await settle(fixture);
		expect(find('got-it')).toBeNull();
		(document.activeElement as HTMLElement | null)?.blur();

		fixture.componentInstance.open.set(true);
		await settle(fixture);
		expect(document.activeElement).toBe(get('close'));
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('close')).toBeNull();
		expect(document.activeElement).not.toBe(get('tip'));
		fixture.destroy();
	});

	it('leaves focus in a dialog opened from a non-modal one when that one closes [ngdlg-76]', async () => {
		const service = TestBed.inject(BrnDialogService);
		const drawer: BrnDialogRef = service.open(Drawer, { modal: false });
		await settle();
		get('in-drawer').focus();
		service.open(Nested, { modal: false });
		await settle();
		const nested = get('in-nested');
		expect(nested.closest('[role="dialog"]')?.contains(document.activeElement)).toBe(true);

		drawer.close();
		await settle();
		expect(find('in-drawer')).toBeNull();
		expect(nested.isConnected).toBe(true);
		expect(nested.closest('[role="dialog"]')?.contains(document.activeElement)).toBe(true);
		service.closeAll();
		await settle();
	});

	it('does not give focus to a trigger outside the dialog its opener sat in [ngdlg-123]', async () => {
		const fixture = TestBed.createComponent(PopoverInDialogHost);
		await settle(fixture);
		await userEvent.click(get('outer-trigger'));
		await settle(fixture);
		await userEvent.click(get('popover-trigger'));
		await settle(fixture);
		await userEvent.click(get('item'));
		await settle(fixture);
		expect(get('inner')).not.toBeNull();

		fixture.componentInstance.show.set(false);
		await settle(fixture);
		expect(find('popover')).toBeNull();
		let outerTriggerFocused = false;
		get('outer-trigger').addEventListener('focus', () => {
			outerTriggerFocused = true;
		});

		await userEvent.click(get('close'));
		await settle(fixture);
		expect(find('inner')).toBeNull();
		expect(outerTriggerFocused).toBe(false);
		fixture.destroy();
	});
});
