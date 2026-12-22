import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { page, userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, hover, pointer, settle } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 100px">
			<div brnMenu [modal]="false">
				<button brnMenuTrigger data-testid="trigger">Actions</button>
				<div brnMenuPopup *brnMenuPortal data-testid="menu" style="display: flex; flex-direction: column; width: 140px">
					<ng-container brnSubmenu>
						<div brnSubmenuTrigger data-testid="share" [delay]="0" style="height: 32px">Share</div>
						<div
							brnMenuPopup
							*brnMenuPortal
							data-testid="submenu"
							style="display: flex; flex-direction: column; width: 140px"
						>
							<button brnMenuItem data-testid="email">Email</button>
							<button brnMenuItem data-testid="link">Copy link</button>
						</div>
					</ng-container>
					<button brnMenuItem data-testid="rename">Rename</button>
					<button brnMenuItem data-testid="duplicate">Duplicate</button>
					@if (fields()) {
						<input aria-label="Filter" data-testid="filter" />
						<textarea aria-label="Note" data-testid="note"></textarea>
						<div contenteditable="true" aria-label="Comment" data-testid="comment"></div>
						<input type="checkbox" aria-label="Pin" data-testid="pin" />
					}
				</div>
			</div>
		</div>
	`,
})
class HoverHost {
	public readonly fields = signal(false);
}

describe('BrnMenu items under the pointer', () => {
	let fixture: ComponentFixture<HoverHost>;

	beforeEach(async () => {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(HoverHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openWithClick(): Promise<void> {
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(find('menu')).not.toBeNull();
	}

	function move(target: HTMLElement, pointerType: string, movement: number): void {
		const box = target.getBoundingClientRect();
		target.dispatchEvent(
			new PointerEvent('pointermove', {
				pointerType,
				clientX: box.left + 10,
				clientY: box.top + 10,
				movementX: movement,
				movementY: movement,
				bubbles: true,
			}),
		);
	}

	it('focuses the hovered item without a focus ring [ngmenu-114]', async () => {
		await openWithClick();
		await userEvent.hover(get('duplicate'));
		await settle(fixture);
		expect(focused()).toBe('duplicate');
		expect(get('duplicate').matches(':focus-visible')).toBe(false);
	});

	it('keeps focus in an open submenu when the pointer goes back over its trigger [ngmenu-123]', async () => {
		await openWithClick();
		await userEvent.hover(get('share'));
		await expect.poll(() => find('submenu')).not.toBeNull();
		await userEvent.hover(get('link'));
		await settle(fixture);
		expect(focused()).toBe('link');
		await userEvent.hover(get('share'));
		await settle(fixture);
		expect(find('submenu')).not.toBeNull();
		expect(focused()).toBe('submenu');
	});

	it('focuses an item on the first pointer move after a keyboard open, even without movement [old-menu-9, ngmenu-117]', async () => {
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(focused()).toBe('share');
		move(get('duplicate'), 'mouse', 0);
		await settle(fixture);
		expect(focused()).toBe('duplicate');
	});

	it('keeps the keyboard highlight on a second move to the point the pointer rests on [menu-605]', async () => {
		await openWithClick();
		move(get('duplicate'), 'mouse', 4);
		await settle(fixture);
		expect(focused()).toBe('duplicate');
		await userEvent.keyboard('{ArrowUp}');
		await settle(fixture);
		expect(focused()).toBe('rename');
		move(get('duplicate'), 'mouse', 0);
		await settle(fixture);
		expect(focused()).toBe('rename');
	});

	it.each(['filter', 'note', 'comment'])('leaves focus in the text field %s of the menu [ngmenu-118]', async (id) => {
		fixture.componentInstance.fields.set(true);
		await openWithClick();
		get(id).focus();
		move(get('duplicate'), 'mouse', 4);
		await settle(fixture);
		expect(focused()).toBe(id);
	});

	it('takes focus from a control of the menu that is not a text field [ngmenu-119]', async () => {
		fixture.componentInstance.fields.set(true);
		await openWithClick();
		get('pin').focus();
		move(get('duplicate'), 'mouse', 4);
		await settle(fixture);
		expect(focused()).toBe('duplicate');
	});

	it('leaves focus in a submenu while the pointer crosses a sibling toward it [ngmenu-120]', async () => {
		await openWithClick();
		hover(get('share'));
		await settle(fixture, 30);
		expect(find('submenu')).not.toBeNull();
		get('email').focus();
		expect(get('submenu').getAttribute('data-side')).toBe('inline-end');
		const share = get('share').getBoundingClientRect();
		const exit = { x: share.right - 30, y: share.bottom - 1 };
		pointer('pointerleave', get('share'), exit, get('rename'));
		pointer('pointerenter', get('rename'), { x: exit.x + 2, y: exit.y + 2 }, get('share'));
		pointer('pointermove', get('rename'), { x: exit.x + 12, y: exit.y + 5 });
		await settle(fixture);
		expect(focused()).toBe('email');
	});

	it('does not focus an item a touch passes over [ngmenu-122]', async () => {
		await openWithClick();
		move(get('duplicate'), 'touch', 4);
		await settle(fixture);
		expect(focused()).toBe('menu');
	});
});
