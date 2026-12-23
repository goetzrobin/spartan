import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, hover, pointer, settle, until } from './brn-menu-testing.test';

const SETTLE_MS = 50;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<div brnMenu [modal]="false">
				<button brnMenuTrigger data-testid="root-trigger">Open Menu</button>
				<div brnMenuPopup *brnMenuPortal data-testid="root-menu">
					<button brnMenuItem data-testid="item-1">Item 1</button>
					<ng-container brnSubmenu>
						<button brnSubmenuTrigger data-testid="submenu-trigger" [openOnHover]="openOnHover()">Open Submenu</button>
						<div brnMenuPopup *brnMenuPortal data-testid="submenu">
							<button brnMenuItem data-testid="submenu-item-1">Submenu Item 1</button>
							<button brnMenuItem data-testid="submenu-item-2">Submenu Item 2</button>
						</div>
					</ng-container>
				</div>
			</div>
		</div>
	`,
})
class SubmenuHost {
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
	public readonly openOnHover = signal(true);
}

function press(target: HTMLElement, pointerType: 'mouse' | 'touch'): void {
	const buttons = pointerType === 'mouse' ? 1 : 0;
	target.dispatchEvent(new PointerEvent('pointerdown', { pointerType, buttons, bubbles: true }));
	target.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
}

describe('BrnSubmenuTrigger click activation', () => {
	let fixture: ComponentFixture<SubmenuHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(SubmenuHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openRootMenu(): Promise<HTMLElement> {
		await userEvent.click(get('root-trigger'));
		await until(fixture, () => {
			expect(find('submenu-trigger')).not.toBeNull();
		});
		return get('submenu-trigger');
	}

	async function hoverOpenSubmenu(): Promise<HTMLElement> {
		const trigger = await openRootMenu();
		hover(trigger);
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});
		return trigger;
	}

	async function expectSubmenuOpenAfterSettling(): Promise<void> {
		await settle(fixture, SETTLE_MS);
		expect(find('submenu')).not.toBeNull();
	}

	it('should keep a hover-opened submenu open when its trigger is clicked with a mouse [ngmenu-285]', async () => {
		const trigger = await hoverOpenSubmenu();

		press(trigger, 'mouse');
		await expectSubmenuOpenAfterSettling();

		press(trigger, 'mouse');
		await expectSubmenuOpenAfterSettling();
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
	});

	it('opens the submenu on a mouse click with hover opening off, and closes it on a second click, as Base UI useClick toggles [ngmenu-286]', async () => {
		fixture.componentInstance.openOnHover.set(false);
		const trigger = await openRootMenu();

		press(trigger, 'mouse');
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});

		press(trigger, 'mouse');
		await until(fixture, () => {
			expect(find('submenu')).toBeNull();
		});
	});

	it('keeps a submenu the pointer opened open through two mouse clicks on its trigger [ngmenu-286]', async () => {
		const trigger = await hoverOpenSubmenu();

		press(trigger, 'mouse');
		await expectSubmenuOpenAfterSettling();

		press(trigger, 'mouse');
		await expectSubmenuOpenAfterSettling();
	});

	it('leaves the submenu closed on a mouse click with no hover before it, with hover opening on [menu-522]', async () => {
		const trigger = await openRootMenu();

		press(trigger, 'mouse');
		await settle(fixture, SETTLE_MS);
		expect(find('submenu')).toBeNull();
	});

	it('stays open once the pointer reports it is over the submenu, however long it rests [ngmenu-273]', async () => {
		const trigger = await hoverOpenSubmenu();
		const submenu = get('submenu');
		const { right, top, height } = trigger.getBoundingClientRect();
		pointer('pointerleave', trigger, { x: right, y: top + height / 2 }, submenu);
		pointer('pointerenter', submenu);
		await settle(fixture, 400);
		expect(find('submenu')).toBe(submenu);
	});

	it('should open the submenu on a touch tap and close it on a second tap [ngmenu-287]', async () => {
		const trigger = await openRootMenu();

		press(trigger, 'touch');
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});

		press(trigger, 'touch');
		await until(fixture, () => {
			expect(find('submenu')).toBeNull();
		});
	});

	it('should still toggle the submenu on keyboard activation [ngmenu-290]', async () => {
		const trigger = await openRootMenu();

		trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});

		trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
		await until(fixture, () => {
			expect(find('submenu')).toBeNull();
		});
	});

	it('should move focus into the open submenu on ArrowLeft in RTL [ngmenu-294]', async () => {
		fixture.componentInstance.dir.set('rtl');
		await settle(fixture);
		const trigger = await hoverOpenSubmenu();

		trigger.focus();
		await userEvent.keyboard('{ArrowLeft}');

		await until(fixture, () => {
			expect(focused()).toBe('submenu-item-1');
		});
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
	});
});
