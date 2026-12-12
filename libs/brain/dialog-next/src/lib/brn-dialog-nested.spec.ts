import { ChangeDetectionStrategy, Component, Directive, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports, BrnDialogNesting, BrnDialogNestingHooks, provideBrnDialogBackdrop } from '../index';
import { find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog>
			<button brnDialogTrigger data-testid="open-parent">Open</button>
			<div brnDialogContent *brnDialogPortal data-testid="parent" style="position: fixed; top: 20px; left: 20px">
				@if (showChild()) {
					<div brnDialog [keepMounted]="keepChild()">
						<button brnDialogTrigger data-testid="open-child">Open child</button>
						<div brnDialogContent *brnDialogPortal data-testid="child" style="position: fixed; top: 80px; left: 80px">
							<div brnDialog>
								<button brnDialogTrigger data-testid="open-grandchild">Open grandchild</button>
								<div
									brnDialogContent
									*brnDialogPortal
									data-testid="grandchild"
									style="position: fixed; top: 140px; left: 140px"
								>
									<button brnDialogClose data-testid="close-grandchild">Close</button>
								</div>
							</div>
							<button brnDialogClose data-testid="close-child">Close</button>
						</div>
					</div>
				}
				<button brnDialogClose data-testid="close-parent">Close</button>
			</div>
		</div>
	`,
})
class Host {
	public readonly showChild = signal(true);
	public readonly keepChild = signal(false);
}

describe('BrnDialog nested in a dialog', () => {
	let fixture: ComponentFixture<Host>;
	const count = (id: string) => get(id).style.getPropertyValue('--nested-dialogs');

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function press(id: string): Promise<void> {
		await userEvent.click(get(id));
		await settle(fixture);
	}

	it('counts the open dialogs nested in it in --nested-dialogs [dlg-96]', async () => {
		await press('open-parent');
		expect(count('parent')).toBe('0');

		await press('open-child');
		expect(count('parent')).toBe('1');
		expect(count('child')).toBe('0');

		await press('open-grandchild');
		expect(count('parent')).toBe('2');
		expect(count('child')).toBe('1');
		expect(count('grandchild')).toBe('0');

		await press('close-grandchild');
		expect(count('parent')).toBe('1');
		await press('close-child');
		expect(count('parent')).toBe('0');
	});

	it('marks a nested dialog with data-nested and its parent with data-nested-dialog-open [dlg-100]', async () => {
		await press('open-parent');
		expect(get('parent').hasAttribute('data-nested')).toBe(false);
		expect(get('parent').hasAttribute('data-nested-dialog-open')).toBe(false);

		await press('open-child');
		expect(get('parent').hasAttribute('data-nested-dialog-open')).toBe(true);
		expect(get('child').hasAttribute('data-nested')).toBe(true);
		expect(get('child').hasAttribute('data-nested-dialog-open')).toBe(false);

		await press('close-child');
		expect(get('parent').hasAttribute('data-nested-dialog-open')).toBe(false);
	});

	it('lowers the count when an open nested dialog is removed [dlg-97]', async () => {
		await press('open-parent');
		await press('open-child');
		expect(count('parent')).toBe('1');

		fixture.componentInstance.showChild.set(false);
		await settle(fixture);
		expect(find('child')).toBeNull();
		expect(count('parent')).toBe('0');
		expect(get('parent').hasAttribute('data-nested-dialog-open')).toBe(false);
	});

	it('a press outside both dialogs closes only the nested one, as the parent is not topmost when it lands [dlg-28]', async () => {
		await press('open-parent');
		await press('open-child');
		expect(count('parent')).toBe('1');

		document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true, button: 0 }));
		document.body.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, composed: true, button: 0 }));
		document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, detail: 1 }));
		await settle(fixture);

		expect(find('child')).toBeNull();
		expect(find('parent')).not.toBeNull();
		expect(count('parent')).toBe('0');
	});

	it('keeps the count when a closed nested dialog is removed [dlg-98]', async () => {
		fixture.componentInstance.keepChild.set(true);
		await press('open-parent');
		await press('open-child');
		await press('close-child');
		expect(count('parent')).toBe('0');

		fixture.componentInstance.showChild.set(false);
		await settle(fixture);
		expect(count('parent')).toBe('0');
	});
});

@Directive({
	selector: '[brnTestSheet]',
	providers: [provideBrnDialogBackdrop('')],
	hostDirectives: [BrnPopover, BrnDialogNesting],
})
class TestSheet {}

@Directive({ selector: '[brnTestSheetContent]', hostDirectives: [BrnDialogNestingHooks] })
class TestSheetContent {}

@Component({
	imports: [BrnDialogImports, BrnPopoverImports, TestSheet, TestSheetContent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTestSheet>
			<button brnPopoverTrigger data-testid="open-sheet">Open</button>
			<div
				brnPopoverContent
				brnTestSheetContent
				*brnPopoverPortal
				data-testid="sheet"
				style="position: fixed; top: 20px; left: 20px"
			>
				<div brnDialog>
					<button brnDialogTrigger data-testid="open-dialog">Open dialog</button>
					<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 80px; left: 80px">
						<div brnTestSheet>
							<button brnPopoverTrigger data-testid="open-inner">Open inner</button>
							<div
								brnPopoverContent
								brnTestSheetContent
								*brnPopoverPortal
								data-testid="inner"
								style="position: fixed; top: 140px; left: 140px"
							>
								<button brnPopoverClose data-testid="close-inner">Close</button>
							</div>
						</div>
						<button brnDialogClose data-testid="close-dialog">Close</button>
					</div>
				</div>
			</div>
		</div>
	`,
})
class MixedHost {}

describe('BrnDialog nested with another kind of dialog', () => {
	it('counts and marks across kinds: any root that carries BrnDialogNesting, as the alert dialog does [dlg-99, dlg-101]', async () => {
		const fixture = TestBed.createComponent(MixedHost);
		await settle(fixture);
		const press = async (id: string) => {
			await userEvent.click(get(id));
			await settle(fixture);
		};
		const count = (id: string) => get(id).style.getPropertyValue('--nested-dialogs');

		await press('open-sheet');
		await press('open-dialog');
		expect(count('sheet')).toBe('1');
		expect(get('sheet').hasAttribute('data-nested-dialog-open')).toBe(true);
		expect(get('dialog').hasAttribute('data-nested')).toBe(true);

		await press('open-inner');
		expect(count('sheet')).toBe('2');
		expect(count('dialog')).toBe('1');
		expect(get('dialog').hasAttribute('data-nested-dialog-open')).toBe(true);
		expect(get('inner').hasAttribute('data-nested')).toBe(true);

		await press('close-inner');
		expect(count('dialog')).toBe('0');
		await press('close-dialog');
		expect(count('sheet')).toBe('0');
		expect(get('sheet').hasAttribute('data-nested-dialog-open')).toBe(false);
		fixture.destroy();
	});
});
