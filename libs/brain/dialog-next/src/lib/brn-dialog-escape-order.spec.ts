import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports, createBrnDialogHandle } from '../index';
import { find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog defaultOpen [initialFocus]="false">
			<div *brnDialogPortal style="position: fixed; top: 20px; left: 20px">
				@for (key of keys(); track key) {
					<div brnDialogContent data-testid="a">A</div>
				}
			</div>
		</div>
		<div brnDialog defaultOpen [initialFocus]="false">
			<div brnDialogContent *brnDialogPortal data-testid="b" style="position: fixed; top: 80px; left: 80px">B</div>
		</div>
	`,
})
class SiblingsHost {
	public readonly keys = signal([0]);
}

@Component({
	imports: [BrnDialogImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog defaultOpen [modal]="false" [initialFocus]="false">
			<div brnDialogContent *brnDialogPortal data-testid="parent" style="position: fixed; top: 20px; left: 20px">
				<div brnDialog [open]="nestedOpen()" [modal]="false" [initialFocus]="false">
					<div brnDialogContent *brnDialogPortal data-testid="nested" style="position: fixed; top: 80px; left: 80px">
						Nested
					</div>
				</div>
			</div>
		</div>
		<div
			brnPopover
			[open]="popoverOpen()"
			(openChangeDetails)="popoverChanges.push($event.open + ':' + $event.reason)"
			(openChange)="popoverOpen.set($event)"
		>
			<div brnPopoverContent *brnPopoverPortal data-testid="popover" style="position: fixed; top: 300px; left: 300px">
				Popover
			</div>
		</div>
	`,
})
class NestedThenPopoverHost {
	public readonly nestedOpen = signal(true);
	public readonly popoverOpen = signal(false);
	public readonly popoverChanges: string[] = [];
}

@Component({
	imports: [BrnDialogImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover defaultOpen>
			<button brnPopoverTrigger>Popover trigger</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="popover" style="position: fixed; top: 20px; left: 20px">
				<div brnDialog [handle]="handle" [modal]="false">
					<button brnDialogTrigger [handle]="handle" data-testid="first">Dialog trigger 1</button>
					<button brnDialogTrigger [handle]="handle" data-testid="second">Dialog trigger 2</button>
					<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 200px; left: 200px">
						Dialog
					</div>
				</div>
			</div>
		</div>
	`,
})
class DialogInPopoverHost {
	public readonly handle = createBrnDialogHandle();
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnDialogTrigger id="opener" data-testid="opener" [handle]="handle">Open</button>
		@if (outgoing()) {
			<div brnDialog [handle]="handle">
				<div brnDialogContent *brnDialogPortal data-testid="outgoing">Outgoing</div>
			</div>
		}
		@if (incoming()) {
			<div brnDialog [handle]="handle">
				<div brnDialogContent *brnDialogPortal data-testid="incoming">Incoming</div>
			</div>
		}
	`,
})
class OverlappingRootsHost {
	public readonly handle = createBrnDialogHandle();
	public readonly outgoing = signal(true);
	public readonly incoming = signal(false);
}

describe('BrnDialog Escape and press order', () => {
	afterEach(() => {
		TestBed.resetTestingModule();
	});

	it('closes the newer sibling dialog on Escape after the older one creates its content again [dlg-38]', async () => {
		const fixture = TestBed.createComponent(SiblingsHost);
		await settle(fixture);
		const first = get('a');

		fixture.componentInstance.keys.set([1]);
		await settle(fixture);
		expect(get('a')).not.toBe(first);
		expect(document.activeElement).toBe(document.body);

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('b')).toBeNull();
		expect(find('a')).not.toBeNull();
		fixture.destroy();
	});

	it('closes a popover opened while a nested dialog was open, not the parent, on Escape once the nested dialog has closed [dlg-39]', async () => {
		const fixture = TestBed.createComponent(NestedThenPopoverHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		expect(get('nested')).not.toBeNull();

		host.popoverOpen.set(true);
		await settle(fixture);
		expect(get('popover')).not.toBeNull();

		host.nestedOpen.set(false);
		await settle(fixture);
		expect(find('nested')).toBeNull();
		expect(get('popover').contains(document.activeElement)).toBe(true);

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(host.popoverChanges).toEqual(['false:escape-key']);
		expect(find('popover')).toBeNull();
		expect(find('parent')).not.toBeNull();
		fixture.destroy();
	});

	it('closes a non-modal dialog on Escape from its other trigger inside a popover, every time, and leaves the popover open [dlg-62]', async () => {
		const fixture = TestBed.createComponent(DialogInPopoverHost);
		await settle(fixture);

		for (let round = 0; round < 3; round++) {
			await userEvent.click(get('first'));
			await settle(fixture);
			expect(get('dialog')).not.toBeNull();

			get('second').focus();
			await settle(fixture);
			await userEvent.keyboard('{Escape}');
			await settle(fixture);
			expect(find('dialog')).toBeNull();
			expect(find('popover')).not.toBeNull();
		}
		fixture.destroy();
	});

	it('warns about nothing when one dialog on a handle replaces another, and the handle opens the new one [dlg-73]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const fixture = TestBed.createComponent(OverlappingRootsHost);
		const host = fixture.componentInstance;
		await settle(fixture);

		host.incoming.set(true);
		await settle(fixture);
		host.outgoing.set(false);
		await settle(fixture);
		expect(warn).not.toHaveBeenCalled();

		host.handle.open('opener');
		await settle(fixture);
		expect(get('incoming')).not.toBeNull();
		expect(find('outgoing')).toBeNull();
		fixture.destroy();
		warn.mockRestore();
	});
});
