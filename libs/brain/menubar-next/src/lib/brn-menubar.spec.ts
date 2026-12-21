import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenubarImports } from '../index';
import { find, focused, get, settle } from './brn-menubar-testing.test';

const MENU = 'display: block; min-width: 140px; background: white; border: 1px solid black';

@Component({
	imports: [BrnMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div
			brnMenubar
			data-testid="bar"
			[orientation]="orientation()"
			[loopFocus]="loop()"
			[disabled]="disabled()"
			[attr.dir]="dir()"
			[style.flex-direction]="orientation() === 'vertical' ? 'column' : 'row'"
			style="display: flex; gap: 8px; width: max-content; margin: 60px 200px; padding: 4px"
		>
			<div brnMenubarMenu [modal]="modal()" (openChange)="log.push('file:' + $event)">
				<button brnMenubarTrigger data-testid="file" [disabled]="fileDisabled()">File</button>
				<div brnMenuPopup *brnMenuPortal data-testid="file-menu" style="${MENU}">
					<div brnMenuItem data-testid="open" (click)="log.push('open')">Open</div>
					<div brnMenuItem data-testid="save">Save</div>
					<ng-container brnSubmenu>
						<div brnSubmenuTrigger data-testid="share">Share</div>
						<div brnMenuPopup *brnMenuPortal data-testid="share-menu" style="${MENU}">
							<div brnMenuItem data-testid="email">Email</div>
							<div brnMenuItem data-testid="print" [closeOnClick]="false">Print</div>
						</div>
					</ng-container>
				</div>
			</div>
			<div brnMenubarMenu [modal]="modal()" (openChange)="log.push('edit:' + $event)">
				<button brnMenubarTrigger data-testid="edit">Edit</button>
				<div brnMenuPopup *brnMenuPortal data-testid="edit-menu" style="${MENU}">
					<div brnMenuItem data-testid="undo">Undo</div>
					<div brnMenuItem data-testid="redo">Redo</div>
				</div>
			</div>
			<div brnMenubarMenu [modal]="modal()" (openChange)="log.push('view:' + $event)">
				<button brnMenubarTrigger data-testid="view">View</button>
				<div brnMenuPopup *brnMenuPortal data-testid="view-menu" style="${MENU}">
					<div brnMenuItem data-testid="zoom">Zoom</div>
				</div>
			</div>
		</div>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class Host {
	public readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
	public readonly loop = signal(true);
	public readonly disabled = signal(false);
	public readonly fileDisabled = signal(false);
	public readonly modal = signal(true);
	public readonly dir = signal<'ltr' | 'rtl' | null>(null);
	public readonly log: string[] = [];
}

@Component({
	imports: [BrnMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenubarMenu><button brnMenubarTrigger>File</button></div>
	`,
})
class Orphan {}

describe('BrnMenubar', () => {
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

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	async function click(id: string): Promise<void> {
		await userEvent.click(get(id));
		await settle(fixture);
	}

	async function hover(id: string, ms = 0): Promise<void> {
		await userEvent.hover(get(id));
		await settle(fixture, ms);
	}

	async function focus(id: string): Promise<void> {
		get(id).focus();
		await settle(fixture);
	}

	function tabStops(): (string | null)[] {
		return ['file', 'edit', 'view'].map((id) => get(id).getAttribute('tabindex'));
	}

	describe('roles', () => {
		it('gives the bar the menubar role and says which way it runs [mb-35, mb-36]', async () => {
			const bar = get('bar');
			expect(bar.getAttribute('role')).toBe('menubar');
			expect(bar.getAttribute('aria-orientation')).toBe('horizontal');
			expect(bar.getAttribute('data-orientation')).toBe('horizontal');
			host.orientation.set('vertical');
			await settle(fixture);
			expect(bar.getAttribute('aria-orientation')).toBe('vertical');
			expect(bar.getAttribute('data-orientation')).toBe('vertical');
		});

		it('makes every trigger a menu item that announces its closed menu [mb-39]', () => {
			const items = [...document.querySelectorAll('[data-testid="bar"] [role="menuitem"]')];
			expect(items.map((item) => item.getAttribute('data-testid'))).toEqual(['file', 'edit', 'view']);
			for (const item of items) {
				expect(item.getAttribute('aria-haspopup')).toBe('menu');
				expect(item.getAttribute('aria-expanded')).toBe('false');
				expect(item.hasAttribute('aria-controls')).toBe(false);
			}
		});

		it('points an open trigger at its menu and names the menu after the trigger', async () => {
			await click('edit');
			const trigger = get('edit');
			const menu = get('edit-menu');
			expect(trigger.getAttribute('aria-expanded')).toBe('true');
			expect(trigger.getAttribute('aria-controls')).toBe(menu.id);
			expect(trigger.hasAttribute('data-popup-open')).toBe(true);
			expect(menu.getAttribute('role')).toBe('menu');
			expect(menu.getAttribute('aria-labelledby')).toBe(trigger.id);
			expect(get('file').getAttribute('aria-expanded')).toBe('false');
		});

		it('throws when a menu is placed outside a menubar [mb-1]', () => {
			expect(() => TestBed.createComponent(Orphan)).toThrow(
				'BrnMenubar: brnMenubarMenu must be placed inside an element with brnMenubar.',
			);
		});
	});

	describe('moving between triggers', () => {
		it('has one tab stop, and Tab focuses the first trigger without opening its menu [mb-11]', async () => {
			expect(tabStops()).toEqual(['0', '-1', '-1']);
			await focus('before');
			await press('{Tab}');
			expect(focused()).toBe('file');
			expect(find('file-menu')).toBeNull();
			await press('{Enter}');
			expect(get('file-menu').hasAttribute('data-open')).toBe(true);
			expect(focused()).toBe('open');
		});

		it('moves focus and the tab stop with ArrowRight and ArrowLeft, and opens nothing [mb-14]', async () => {
			await focus('file');
			await press('{ArrowRight}');
			expect(focused()).toBe('edit');
			expect(tabStops()).toEqual(['-1', '0', '-1']);
			await press('{ArrowRight}');
			expect(focused()).toBe('view');
			await press('{ArrowLeft}');
			expect(focused()).toBe('edit');
			expect(document.querySelector('[role="menu"]')).toBeNull();
			expect(get('bar').hasAttribute('data-has-submenu-open')).toBe(false);
		});

		it('jumps to the last trigger with End and to the first with Home [mb-15]', async () => {
			await focus('file');
			await press('{End}');
			expect(focused()).toBe('view');
			await press('{Home}');
			expect(focused()).toBe('file');
		});

		it('wraps around from the last trigger to the first and back [mb-29, mb-30]', async () => {
			await focus('view');
			await press('{ArrowRight}');
			expect(focused()).toBe('file');
			await press('{ArrowLeft}');
			expect(focused()).toBe('view');
		});

		it('stops at both ends when loopFocus is off [mb-31, mb-32]', async () => {
			host.loop.set(false);
			await settle(fixture);
			await focus('view');
			await press('{ArrowRight}');
			expect(focused()).toBe('view');
			await focus('file');
			await press('{ArrowLeft}');
			expect(focused()).toBe('file');
		});

		it('swaps ArrowLeft and ArrowRight in a right-to-left bar', async () => {
			host.dir.set('rtl');
			await settle(fixture);
			await focus('file');
			await press('{ArrowLeft}');
			expect(focused()).toBe('edit');
			await press('{ArrowRight}');
			expect(focused()).toBe('file');
		});

		it('moves with ArrowDown and ArrowUp in a vertical bar, and opens nothing [mb-37]', async () => {
			host.orientation.set('vertical');
			await settle(fixture);
			await focus('file');
			await press('{ArrowDown}');
			expect(focused()).toBe('edit');
			await press('{ArrowUp}');
			expect(focused()).toBe('file');
			expect(document.querySelector('[role="menu"]')).toBeNull();
		});

		it.each([
			{ dir: 'ltr', openKey: '{ArrowRight}', otherKey: '{ArrowLeft}', side: 'right' },
			{ dir: 'rtl', openKey: '{ArrowLeft}', otherKey: '{ArrowRight}', side: 'left' },
		] as const)(
			'opens a menu of a vertical $dir bar with $openKey, beside its trigger, and closes it with the opposite key [mb-38]',
			async ({ dir, openKey, otherKey, side }) => {
				host.orientation.set('vertical');
				host.dir.set(dir);
				await settle(fixture);
				await focus('file');
				await press(otherKey);
				expect(find('file-menu')).toBeNull();
				await press(openKey);
				const menu = get('file-menu').getBoundingClientRect();
				const trigger = get('file').getBoundingClientRect();
				expect(get('file-menu').getAttribute('data-side')).toBe('inline-end');
				if (side === 'right') expect(menu.left).toBeGreaterThanOrEqual(trigger.right - 1);
				else expect(menu.right).toBeLessThanOrEqual(trigger.left + 1);
				expect(focused()).toBe('open');
				await press(otherKey);
				expect(find('file-menu')).toBeNull();
				expect(focused()).toBe('file');
			},
		);
	});

	describe('disabled', () => {
		it('skips a disabled first trigger and keeps the bar reachable with Tab [mb-43]', async () => {
			host.fileDisabled.set(true);
			await settle(fixture);
			expect(get('file').hasAttribute('disabled')).toBe(true);
			expect(get('file').hasAttribute('data-disabled')).toBe(true);
			expect(tabStops()).toEqual(['-1', '0', '-1']);
			await focus('before');
			await press('{Tab}');
			expect(focused()).toBe('edit');
			await press('{ArrowLeft}');
			expect(focused()).toBe('view');
			await press('{Home}');
			expect(focused()).toBe('edit');
		});

		it('disables every trigger of a disabled bar: no tab stop, no opening on click [mb-33]', async () => {
			host.disabled.set(true);
			await settle(fixture);
			expect(get('bar').hasAttribute('data-disabled')).toBe(true);
			for (const id of ['file', 'edit', 'view']) expect(get(id).hasAttribute('disabled')).toBe(true);
			await focus('before');
			await press('{Tab}');
			expect(focused()).toBe('after');
			get('file').click();
			await settle(fixture);
			expect(find('file-menu')).toBeNull();
		});
	});

	describe('opening one menu', () => {
		it('opens on a click, marks the bar, and closes on a second click [mb-6]', async () => {
			await click('file');
			expect(get('file-menu').hasAttribute('data-open')).toBe(true);
			expect(get('file-menu').getAttribute('data-side')).toBe('bottom');
			expect(get('bar').hasAttribute('data-has-submenu-open')).toBe(true);
			expect(focused()).toBe('file-menu');
			expect(document.querySelector('[data-highlighted]')).toBeNull();
			await click('file');
			expect(find('file-menu')).toBeNull();
			expect(get('bar').hasAttribute('data-has-submenu-open')).toBe(false);
			expect(host.log).toEqual(['file:true', 'file:false']);
		});

		it.each([' ', '{Enter}', '{ArrowDown}'])(
			'opens with the "%s" key and highlights the first item [mb-16]',
			async (key) => {
				await focus('file');
				await press(key);
				expect(get('file-menu').hasAttribute('data-open')).toBe(true);
				expect(focused()).toBe('open');
			},
		);

		it('opens with ArrowUp and highlights the last item', async () => {
			await focus('file');
			await press('{ArrowUp}');
			expect(focused()).toBe('share');
		});

		it('moves through the items of the open menu with ArrowDown and ArrowUp [mb-17]', async () => {
			await focus('file');
			await press('{Enter}');
			await press('{ArrowDown}');
			expect(focused()).toBe('save');
			await press('{ArrowDown}');
			expect(focused()).toBe('share');
			await press('{ArrowUp}');
			expect(focused()).toBe('save');
		});

		it('lets the arrow keys take over after a click opened the menu [mb-23]', async () => {
			await click('file');
			await press('{ArrowDown}');
			expect(focused()).toBe('open');
			await press('{ArrowDown}');
			expect(focused()).toBe('save');
		});

		it('opens a submenu with ArrowRight and closes it with ArrowLeft, back on its trigger [mb-18, mb-20]', async () => {
			await focus('file');
			await press('{Enter}');
			await press('{ArrowDown}{ArrowDown}');
			expect(focused()).toBe('share');
			await press('{ArrowRight}');
			expect(get('share-menu').hasAttribute('data-open')).toBe(true);
			expect(focused()).toBe('email');
			await press('{ArrowLeft}');
			expect(find('share-menu')).toBeNull();
			expect(focused()).toBe('share');
			expect(get('file-menu').hasAttribute('data-open')).toBe(true);
		});

		it('closes on Escape and returns focus to the trigger [mb-19]', async () => {
			await focus('edit');
			await press('{Enter}');
			expect(get('edit-menu').hasAttribute('data-open')).toBe(true);
			await press('{Escape}');
			expect(find('edit-menu')).toBeNull();
			expect(focused()).toBe('edit');
			expect(tabStops()).toEqual(['-1', '0', '-1']);
		});

		it('closes on an item click, returns focus to the trigger and reports the click', async () => {
			await click('file');
			await click('open');
			expect(find('file-menu')).toBeNull();
			expect(focused()).toBe('file');
			expect(host.log).toEqual(['file:true', 'file:false', 'open']);
		});

		it('closes the menu and its submenu on one press outside [mb-25]', async () => {
			await click('file');
			await hover('share');
			await expect.poll(() => find('share-menu')).not.toBeNull();
			expect(get('share-menu').hasAttribute('data-open')).toBe(true);
			await userEvent.click(document.querySelector('[data-brn-popover-backdrop]') as HTMLElement, {
				position: { x: 5, y: 400 },
			});
			await settle(fixture);
			expect(find('share-menu')).toBeNull();
			expect(find('file-menu')).toBeNull();
			expect(get('bar').hasAttribute('data-has-submenu-open')).toBe(false);
		});

		it('leaves the bar with Tab and closes the menu', async () => {
			await focus('file');
			await press('{Enter}');
			await press('{Tab}');
			expect(find('file-menu')).toBeNull();
			expect(focused()).toBe('after');
		});
	});

	describe('switching menus with the pointer', () => {
		it('does not open a menu on hover while no menu is open [mb-7]', async () => {
			await hover('file', 150);
			expect(find('file-menu')).toBeNull();
		});

		it('opens the hovered menu and closes the other once one menu is open [mb-8]', async () => {
			await click('file');
			await hover('edit');
			expect(get('edit-menu').hasAttribute('data-open')).toBe(true);
			expect(find('file-menu')).toBeNull();
			await hover('view');
			expect(get('view-menu').hasAttribute('data-open')).toBe(true);
			expect(find('edit-menu')).toBeNull();
			expect(get('bar').hasAttribute('data-has-submenu-open')).toBe(true);
			expect(host.log).toEqual(['file:true', 'file:false', 'edit:true', 'edit:false', 'view:true']);
		});

		it('opens a submenu on hover inside a menu of the bar [mb-9]', async () => {
			await click('file');
			await hover('share', 200);
			expect(get('share-menu').hasAttribute('data-open')).toBe(true);
		});

		it('closes a menu with its open submenu when another trigger is hovered [mb-10]', async () => {
			await click('file');
			await hover('share', 200);
			await hover('email');
			await hover('edit');
			expect(get('edit-menu').hasAttribute('data-open')).toBe(true);
			expect(find('share-menu')).toBeNull();
			expect(find('file-menu')).toBeNull();
		});

		it('closes a menu opened by hover on a click of its trigger, and hover opens again after the next click [mb-34]', async () => {
			await click('file');
			await hover('edit');
			expect(get('edit-menu').hasAttribute('data-open')).toBe(true);
			await click('edit');
			expect(find('edit-menu')).toBeNull();
			expect(get('bar').hasAttribute('data-has-submenu-open')).toBe(false);
			await click('file');
			expect(get('file-menu').hasAttribute('data-open')).toBe(true);
			await hover('edit');
			expect(get('edit-menu').hasAttribute('data-open')).toBe(true);
			expect(find('file-menu')).toBeNull();
		});

		it('returns focus to the trigger of the hovered menu on Escape', async () => {
			await click('file');
			await hover('edit');
			await press('{Escape}');
			expect(find('edit-menu')).toBeNull();
			expect(focused()).toBe('edit');
		});

		it.each(['click', 'hover'])(
			'keeps a submenu open after a click on an item with closeOnClick off, in a menu opened by %s [mb-12, mb-13]',
			async (how) => {
				if (how === 'click') {
					await click('file');
				} else {
					await click('edit');
					await hover('file');
				}
				await hover('share', 200);
				await click('print');
				expect(get('share-menu').hasAttribute('data-open')).toBe(true);
				expect(get('file-menu').hasAttribute('data-open')).toBe(true);
			},
		);

		it('does not open a disabled trigger on hover', async () => {
			host.fileDisabled.set(true);
			await settle(fixture);
			await click('edit');
			await hover('file');
			expect(find('file-menu')).toBeNull();
			expect(get('edit-menu').hasAttribute('data-open')).toBe(true);
		});

		it('locks page scroll while a modal menu is open, across a switch, and releases it on close', async () => {
			const root = document.documentElement;
			await click('file');
			expect(root.style.overflow).toBe('hidden');
			expect(document.querySelectorAll('[data-brn-popover-backdrop]').length).toBe(1);
			await hover('edit');
			expect(root.style.overflow).toBe('hidden');
			expect(document.querySelectorAll('[data-brn-popover-backdrop]').length).toBe(1);
			await press('{Escape}');
			expect(root.style.overflow).toBe('');
			expect(document.querySelector('[data-brn-popover-backdrop]')).toBeNull();
		});

		it('adds no backdrop and no scroll lock when the menus are not modal', async () => {
			host.modal.set(false);
			await settle(fixture);
			await click('file');
			expect(document.documentElement.style.overflow).toBe('');
			expect(document.querySelector('[data-brn-popover-backdrop]')).toBeNull();
			await hover('edit');
			expect(get('edit-menu').hasAttribute('data-open')).toBe(true);
		});
	});

	describe('switching menus with the keyboard', () => {
		it('moves to the neighbouring menu with ArrowRight and ArrowLeft, on the menu with no item highlighted [mb-22]', async () => {
			await focus('file');
			await press('{Enter}');
			await press('{ArrowRight}');
			expect(find('file-menu')).toBeNull();
			expect(get('edit-menu').hasAttribute('data-open')).toBe(true);
			expect(focused()).toBe('edit-menu');
			expect(document.querySelector('[data-highlighted]')).toBeNull();
			expect(tabStops()).toEqual(['-1', '0', '-1']);
			await press('{ArrowDown}');
			expect(focused()).toBe('undo');
			await press('{ArrowLeft}');
			expect(find('edit-menu')).toBeNull();
			expect(get('file-menu').hasAttribute('data-open')).toBe(true);
			expect(host.log).toEqual(['file:true', 'file:false', 'edit:true', 'edit:false', 'file:true']);
		});

		it('moves to the next menu with ArrowRight after a click opened the first [mb-24]', async () => {
			await click('file');
			await press('{ArrowRight}');
			expect(find('file-menu')).toBeNull();
			expect(get('edit-menu').hasAttribute('data-open')).toBe(true);
		});

		it('closes the menu and its submenu and opens the next menu on ArrowRight inside the submenu [mb-21]', async () => {
			await focus('file');
			await press('{Enter}');
			await press('{ArrowUp}');
			expect(focused()).toBe('share');
			await press('{ArrowRight}');
			expect(focused()).toBe('email');
			await press('{ArrowRight}');
			expect(get('edit-menu').hasAttribute('data-open')).toBe(true);
			expect(find('share-menu')).toBeNull();
			expect(find('file-menu')).toBeNull();
			expect(host.log).toEqual(['file:true', 'file:false', 'edit:true']);
		});

		it('wraps from the last menu to the first, and stays when loopFocus is off', async () => {
			await focus('view');
			await press('{Enter}');
			await press('{ArrowRight}');
			expect(get('file-menu').hasAttribute('data-open')).toBe(true);
			expect(find('view-menu')).toBeNull();
			host.loop.set(false);
			await settle(fixture);
			await press('{ArrowLeft}');
			expect(get('file-menu').hasAttribute('data-open')).toBe(true);
			expect(find('view-menu')).toBeNull();
		});

		it('skips the menu of a disabled trigger', async () => {
			host.fileDisabled.set(true);
			await settle(fixture);
			await focus('view');
			await press('{Enter}');
			await press('{ArrowRight}');
			expect(get('edit-menu').hasAttribute('data-open')).toBe(true);
			expect(find('file-menu')).toBeNull();
		});

		it('swaps the keys in a right-to-left bar: ArrowLeft opens the next menu', async () => {
			host.dir.set('rtl');
			await settle(fixture);
			await focus('file');
			await press('{Enter}');
			await press('{ArrowLeft}');
			expect(get('edit-menu').hasAttribute('data-open')).toBe(true);
			expect(get('edit-menu').getAttribute('dir')).toBe('rtl');
			await press('{ArrowRight}');
			expect(get('file-menu').hasAttribute('data-open')).toBe(true);
		});

		it('returns focus to the trigger of the menu that is open when Escape is pressed after a switch', async () => {
			await focus('file');
			await press('{Enter}');
			await press('{ArrowRight}');
			await press('{Escape}');
			expect(find('edit-menu')).toBeNull();
			expect(focused()).toBe('edit');
			await press('{ArrowRight}');
			expect(focused()).toBe('view');
			expect(document.querySelector('[role="menu"]')).toBeNull();
		});
	});
});
