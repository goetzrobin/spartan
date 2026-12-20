import { ChangeDetectionStrategy, Component, getDebugNode } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
	BrnPopover,
	type BrnPopoverChangeDetails,
	BrnPopoverImports,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { page, userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

const COLUMN = 'display: flex; flex-direction: column; width: 140px';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 100px">
			<div brnMenu #menu="brnMenu" [modal]="false" (openChangeDetails)="onChange($event)">
				<button brnMenuTrigger data-testid="trigger">Actions</button>
				<div brnMenuPopup *brnMenuPortal data-testid="menu" [style]="column">
					<ng-container brnSubmenu>
						<div brnSubmenuTrigger id="share" data-testid="share" [delay]="0" [closeDelay]="5000" style="height: 32px">
							Share
						</div>
						<div brnMenuPopup *brnMenuPortal data-testid="share-menu" [style]="column">
							<button brnMenuItem style="height: 32px">Mail</button>
							<button brnMenuItem style="height: 32px">Chat</button>
							<button brnMenuItem style="height: 32px">Link</button>
							<button brnMenuItem style="height: 32px">Print</button>
							<button brnMenuItem style="height: 32px">Fax</button>
						</div>
					</ng-container>
					<ng-container brnSubmenu>
						<div brnSubmenuTrigger data-testid="export" [delay]="0" style="height: 32px">Export</div>
						<div brnMenuPopup *brnMenuPortal data-testid="export-menu" [style]="column">
							<button brnMenuItem>PDF</button>
						</div>
					</ng-container>
					<button brnMenuItem data-testid="rename">Rename</button>
				</div>
			</div>
		</div>
	`,
})
class TreeHost {
	public readonly column = COLUMN;
	public readonly refused: string[] = [];

	public onChange(details: BrnPopoverChangeDetails): void {
		if (details.reason !== 'trigger-press' || !this.refused.includes('trigger-press')) return;
		details.cancel();
	}
}

@Component({
	imports: [BrnMenuImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger data-testid="popover-trigger">Settings</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popover">
				<div brnMenu [modal]="false">
					<button brnMenuTrigger data-testid="trigger">Actions</button>
					<button data-testid="after">After the menu</button>
					<div #box></div>
					<div brnMenuPopup *brnMenuPortal="let ctx; container: box" data-testid="menu">
						<button brnMenuItem data-testid="rename">Rename</button>
					</div>
				</div>
			</div>
		</div>
	`,
})
class MenuInPopoverHost {}

function popoverOf(id: string): BrnPopover {
	const popover = getDebugNode(get(id))?.injector.get(BrnPopover);
	if (popover === undefined) throw new Error(`no popover around "${id}"`);
	return popover;
}

describe('BrnMenu on the explicit model', () => {
	beforeEach(async () => {
		await page.viewport(1000, 700);
	});

	describe('in a tree of submenus', () => {
		let fixture: ComponentFixture<TreeHost>;

		beforeEach(async () => {
			fixture = TestBed.createComponent(TreeHost);
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		async function openRoot(): Promise<void> {
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(find('menu')).not.toBeNull());
		}

		it('opens the submenu of a trigger that already has focus when the pointer rests on it inside the grace area', async () => {
			await openRoot();
			await userEvent.hover(get('share'));
			await until(fixture, () => expect(find('share-menu')).not.toBeNull());
			get('export').focus();
			await settle(fixture);
			expect(focused()).toBe('export');
			expect(find('share-menu')).not.toBeNull();

			await userEvent.hover(get('export'));

			await until(fixture, () => expect(find('export-menu')).not.toBeNull());
			expect(focused()).toBe('export');
		});

		it('registers the submenu trigger with its own close delay', async () => {
			await openRoot();
			expect(popoverOf('share').parts.closeDelayOf(toBrnTriggerId('share'))).toBe(5000);
		});

		it('leaves no highlight behind when a keyboard open is refused and the menu then opens by program', async () => {
			fixture.componentInstance.refused.push('trigger-press');
			const trigger = get('trigger');
			trigger.focus();
			trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
			expect(find('menu')).toBeNull();

			popoverOf('trigger').api.open();
			await until(fixture, () => expect(find('menu')).not.toBeNull());
			await settle(fixture);

			expect(focused()).not.toBe('share');
			expect(document.querySelector('[data-highlighted]')).toBeNull();
		});

		it('highlights the first item when a screen reader presses the trigger with a click that reports a pointer', async () => {
			const trigger = get('trigger');
			trigger.dispatchEvent(
				new PointerEvent('pointerdown', {
					bubbles: true,
					pointerType: 'mouse',
					width: 1,
					height: 1,
					pressure: 0,
					detail: 0,
					buttons: 0,
				}),
			);
			trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));

			await until(fixture, () => expect(focused()).toBe('share'));
		});
	});

	describe('inside the popup of a popover', () => {
		it('keeps the popover open and moves focus past the menu trigger when Tab leaves the menu at the end of the popup', async () => {
			const fixture = TestBed.createComponent(MenuInPopoverHost);
			await settle(fixture);
			await userEvent.click(get('popover-trigger'));
			await until(fixture, () => expect(find('popover')).not.toBeNull());
			get('trigger').focus();
			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => expect(focused()).toBe('rename'));

			await userEvent.keyboard('{Tab}');

			await until(fixture, () => expect(find('menu')).toBeNull());
			expect(focused()).toBe('after');
			expect(get('popover-trigger').getAttribute('aria-expanded')).toBe('true');
			fixture.destroy();
		});
	});
});
