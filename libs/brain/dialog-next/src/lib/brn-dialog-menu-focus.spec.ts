import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	ElementRef,
	type OnInit,
	inject,
	input,
	signal,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '@spartan-ng/brain/menu-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports, createBrnDialogHandle } from '../index';
import { find, get, settle } from './brn-dialog-testing';

type BrnTestPopup = 'input' | 'popover' | 'kept-popover' | 'hover-popover' | 'none';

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
	selector: 'brn-test-dialog-body',
	imports: [BrnDialogImports, BrnPopoverImports, FocusOnInit],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@switch (content()) {
			@case ('input') {
				<input brnTestFocusOnInit data-testid="field" />
			}
			@case ('none') {
				Dialog content
			}
			@default {
				<div brnPopover [keepMounted]="content() === 'kept-popover'">
					<button
						brnPopoverTrigger
						data-testid="popover-trigger"
						[openOnHover]="content() === 'hover-popover'"
						[delay]="0"
					>
						Open popover
					</button>
					<div brnPopoverContent *brnPopoverPortal data-testid="popover">
						<button brnDialogClose data-testid="close-all">Close all</button>
					</div>
				</div>
			}
		}
	`,
})
class DialogBody {
	public readonly content = input<BrnTestPopup>('none');
}

@Component({
	imports: [BrnDialogImports, BrnMenuImports, DialogBody],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="menu-trigger">Open menu</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				@if (detached()) {
					<button brnMenuItem brnDialogTrigger [handle]="handle" data-testid="item">Open dialog</button>
				} @else {
					<button brnMenuItem data-testid="item" (click)="open.set(true)">Open dialog</button>
				}
			</div>
		</div>
		@if (detached()) {
			<div brnDialog [handle]="handle">
				<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 100px; left: 100px">
					<brn-test-dialog-body [content]="content()" />
				</div>
			</div>
		} @else {
			<div brnDialog [open]="open()" (openChange)="open.set($event)">
				<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 100px; left: 100px">
					<brn-test-dialog-body [content]="content()" />
				</div>
			</div>
		}
	`,
})
class MenuDialogHost {
	public readonly detached = input(true);
	public readonly content = input<BrnTestPopup>('none');
	public readonly handle = createBrnDialogHandle();
	public readonly open = signal(false);
}

describe('BrnDialog focus return to a menu trigger', () => {
	let fixture: ComponentFixture<MenuDialogHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function openDialog(detached: boolean, content: BrnTestPopup): Promise<HTMLElement> {
		fixture = TestBed.createComponent(MenuDialogHost);
		fixture.componentRef.setInput('detached', detached);
		fixture.componentRef.setInput('content', content);
		await settle(fixture);
		const menuTrigger = get('menu-trigger');
		await userEvent.click(menuTrigger);
		await settle(fixture);
		await userEvent.click(get('item'));
		await settle(fixture);
		expect(get('dialog')).toBeTruthy();
		expect(find('menu')).toBeNull();
		return menuTrigger;
	}

	async function expectFocusReturn(menuTrigger: HTMLElement): Promise<void> {
		await settle(fixture);
		expect(find('dialog')).toBeNull();
		expect(document.activeElement).toBe(menuTrigger);
	}

	it('returns focus to the menu trigger when a detached dialog trigger unmounts [dlg-50]', async () => {
		const menuTrigger = await openDialog(true, 'none');

		await userEvent.keyboard('{Escape}');

		await expectFocusReturn(menuTrigger);
	});

	describe.each([
		{ name: 'a controlled dialog opened from a menu item', detached: false },
		{ name: 'a dialog opened by a detached trigger in a menu', detached: true },
	])('from $name', ({ detached }) => {
		it('returns focus when an autofocused input has focus [dlg-53]', async () => {
			const menuTrigger = await openDialog(detached, 'input');
			const field = get('field');
			await userEvent.click(field);
			expect(document.activeElement).toBe(field);

			await userEvent.keyboard('{Escape}');

			await expectFocusReturn(menuTrigger);
		});

		it.each([
			{ name: 'a nested popover', content: 'popover' as const },
			{ name: 'a nested popover that stays mounted', content: 'kept-popover' as const },
		])('returns focus when the dialog closes together with $name [dlg-54]', async ({ content }) => {
			const menuTrigger = await openDialog(detached, content);
			await userEvent.click(get('popover-trigger'));
			await settle(fixture);
			expect(get('popover').contains(document.activeElement)).toBe(true);

			await userEvent.click(get('close-all'));

			await expectFocusReturn(menuTrigger);
		});

		it('returns focus after a nested popover that stays mounted closed first [dlg-55]', async () => {
			const menuTrigger = await openDialog(detached, 'kept-popover');
			const popoverTrigger = get('popover-trigger');
			await userEvent.click(popoverTrigger);
			await settle(fixture);
			expect(get('popover').contains(document.activeElement)).toBe(true);

			await userEvent.keyboard('{Escape}');
			await settle(fixture);
			expect(document.activeElement).toBe(popoverTrigger);
			expect(find('dialog')).not.toBeNull();

			await userEvent.keyboard('{Escape}');

			await expectFocusReturn(menuTrigger);
		});

		it('returns focus when the dialog closes from a nested popover opened by hover [dlg-56]', async () => {
			const menuTrigger = await openDialog(detached, 'hover-popover');
			await userEvent.hover(get('popover-trigger'));
			await settle(fixture);
			const closeAll = get('close-all');
			closeAll.focus();
			expect(document.activeElement).toBe(closeAll);

			await userEvent.keyboard('{Enter}');

			await expectFocusReturn(menuTrigger);
		});
	});
});
