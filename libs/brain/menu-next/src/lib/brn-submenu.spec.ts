import { ChangeDetectionStrategy, Component, getDebugNode, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { page, userEvent } from 'vitest/browser';
import { BrnMenu, BrnMenuImports, BrnSubmenu } from '../index';
import { BrnMenuStore } from './brn-menu-store';
import { find, focused, get, hover, pointer, settle } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()" style="padding: 40px 300px">
			<div brnMenu [modal]="false" (openChange)="changes.push('root:' + $event)">
				<button brnMenuTrigger data-testid="trigger">File</button>
				<div brnMenuPopup *brnMenuPortal data-testid="menu" style="min-width: 120px; background: white">
					<div brnMenuItem data-testid="new">New</div>
					<ng-container
						brnSubmenu
						[closeParentOnEsc]="escapeClosesAll()"
						(openChange)="changes.push('share:' + $event)"
						(openChangeDetails)="reasons.push($event.reason)"
					>
						<div brnSubmenuTrigger data-testid="share" [delay]="delay()" [disabled]="shareDisabled()">Share</div>
						<div brnMenuPopup *brnMenuPortal data-testid="share-menu" style="min-width: 120px; background: white">
							<div brnMenuItem data-testid="mail">Mail</div>
							<div brnMenuItem data-testid="link">Link</div>
							<ng-container brnSubmenu (openChange)="changes.push('social:' + $event)">
								<div brnSubmenuTrigger data-testid="social" [delay]="40">Social</div>
								<div brnMenuPopup *brnMenuPortal data-testid="social-menu" style="min-width: 120px">
									<div brnMenuItem data-testid="chirp" (click)="clicks.push('chirp')">Chirp</div>
								</div>
							</ng-container>
							<div brnMenuItem data-testid="airdrop">Airdrop</div>
						</div>
					</ng-container>
					<div brnMenuItem data-testid="print">Print</div>
					<ng-container brnSubmenu>
						<div brnSubmenuTrigger data-testid="recent" label="Archive" [delay]="40" [openOnHover]="recentOnHover()">
							Recent
						</div>
						<div brnMenuPopup *brnMenuPortal data-testid="recent-menu">
							<div brnMenuItem data-testid="notes">Notes</div>
						</div>
					</ng-container>
					<div brnMenuItem data-testid="quit">Quit</div>
				</div>
			</div>
		</div>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class Host {
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
	public readonly delay = signal(40);
	public readonly escapeClosesAll = signal(false);
	public readonly shareDisabled = signal(false);
	public readonly recentOnHover = signal(true);
	public readonly changes: string[] = [];
	public readonly reasons: string[] = [];
	public readonly clicks: string[] = [];
}

describe('BrnSubmenu', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(async () => {
		await page.viewport(1000, 700);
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

	async function openRoot(): Promise<void> {
		get('trigger').focus();
		await press('{Enter}');
	}

	async function tap(target: HTMLElement, pointerType: 'touch' | 'pen'): Promise<void> {
		target.dispatchEvent(new PointerEvent('pointerdown', { pointerType, bubbles: true }));
		target.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await settle(fixture);
	}

	async function hoverOpen(id: string, from: string | null = null): Promise<void> {
		hover(get(id), from === null ? null : get(from));
		await settle(fixture, 70);
	}

	describe('with the pointer', () => {
		it('opens after the delay while the pointer is on the trigger, and leaves focus on it [menu-79]', async () => {
			host.delay.set(300);
			await openRoot();
			hover(get('share'));
			await settle(fixture, 50);
			expect(find('share-menu')).toBeNull();
			await settle(fixture, 300);
			expect(get('share-menu').hasAttribute('data-open')).toBe(true);
			expect(focused()).toBe('share');
			expect(host.reasons).toEqual(['trigger-hover']);
		});

		it('does not open when the pointer leaves before the delay is over [menu-80]', async () => {
			await openRoot();
			hover(get('share'));
			hover(get('print'), get('share'));
			await settle(fixture, 70);
			expect(find('share-menu')).toBeNull();
			expect(focused()).toBe('print');
		});

		it('describes the submenu on its trigger [ngmenu-22, ngmenu-209, ngmenu-210, ngmenu-211]', async () => {
			await openRoot();
			const share = get('share');
			expect(share.getAttribute('role')).toBe('menuitem');
			expect(share.getAttribute('aria-haspopup')).toBe('menu');
			expect(share.getAttribute('aria-expanded')).toBe('false');
			await hoverOpen('share');
			expect(share.getAttribute('aria-expanded')).toBe('true');
			expect(share.getAttribute('aria-controls')).toBe(get('share-menu').id);
			expect(share.hasAttribute('data-popup-open')).toBe(true);
			expect(get('share-menu').getAttribute('role')).toBe('menu');
			expect(get('share-menu').getAttribute('aria-labelledby')).toBe(share.id);
			expect(get('share-menu').hasAttribute('data-nested')).toBe(true);
		});

		it('opens at once on hover when the delay is zero [menu-69]', async () => {
			host.delay.set(0);
			await openRoot();
			hover(get('share'));
			await settle(fixture);
			expect(get('share-menu').hasAttribute('data-open')).toBe(true);
		});

		it('places the submenu beside its trigger, aligned with its top [ngmenu-274]', async () => {
			await openRoot();
			await hoverOpen('share');
			const share = get('share').getBoundingClientRect();
			const submenu = get('share-menu').getBoundingClientRect();
			expect(get('share-menu').getAttribute('data-side')).toBe('inline-end');
			expect(Math.abs(submenu.left - share.right)).toBeLessThanOrEqual(1);
			expect(Math.abs(submenu.top - share.top)).toBeLessThanOrEqual(1);
		});

		it('closes the submenu when the pointer moves on to a sibling item [menu-77, ngmenu-85]', async () => {
			await openRoot();
			await hoverOpen('share');
			hover(get('new'), get('share'));
			await settle(fixture, 30);
			expect(find('share-menu')).toBeNull();
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			expect(focused()).toBe('new');
		});

		it('keeps the submenu open while the pointer crosses a sibling item on its way to the submenu [ngmenu-81, ngmenu-84, ngmenu-90]', async () => {
			await openRoot();
			await hoverOpen('share');
			const share = get('share').getBoundingClientRect();
			const exit = { x: share.right - 30, y: share.bottom - 1 };
			pointer('pointerleave', get('share'), exit, get('print'));
			pointer('pointerenter', get('print'), { x: exit.x + 2, y: exit.y + 2 }, get('share'));
			pointer('pointermove', get('print'), { x: exit.x + 12, y: exit.y + 5 });
			pointer('pointermove', get('print'), { x: exit.x + 24, y: exit.y + 9 });
			await settle(fixture, 30);
			expect(get('share-menu').hasAttribute('data-open')).toBe(true);
			expect(get('print').hasAttribute('data-highlighted')).toBe(false);

			hover(get('mail'), get('print'));
			await settle(fixture, 150);
			expect(get('share-menu').hasAttribute('data-open')).toBe(true);
			expect(focused()).toBe('mail');
			expect(get('share').hasAttribute('data-popup-open')).toBe(true);
		});

		it('closes the submenu when the pointer leaves the path to it [ngmenu-81]', async () => {
			await openRoot();
			await hoverOpen('share');
			const share = get('share').getBoundingClientRect();
			const exit = { x: share.left + 20, y: share.bottom - 1 };
			pointer('pointerleave', get('share'), exit, get('print'));
			pointer('pointerenter', get('print'), { x: exit.x, y: exit.y + 2 }, get('share'));
			pointer('pointermove', get('print'), { x: exit.x - 10, y: exit.y + 10 });
			await settle(fixture, 30);
			expect(find('share-menu')).toBeNull();
			expect(focused()).toBe('print');
		});

		it('closes a third level on a sibling hover and keeps the second level open [menu-73, ngmenu-272]', async () => {
			await openRoot();
			await hoverOpen('share');
			await hoverOpen('social', 'share');
			expect(get('social-menu').hasAttribute('data-open')).toBe(true);
			hover(get('mail'), get('social'));
			await settle(fixture, 30);
			expect(find('social-menu')).toBeNull();
			expect(get('share-menu').hasAttribute('data-open')).toBe(true);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});

		it('opens on a click, and only on a click when openOnHover is off [menu-31, ngmenu-216]', async () => {
			host.recentOnHover.set(false);
			await openRoot();
			await hoverOpen('recent');
			expect(find('recent-menu')).toBeNull();
			await userEvent.click(get('recent'));
			await settle(fixture);
			expect(get('recent-menu').hasAttribute('data-open')).toBe(true);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});

		it('should toggle submenu on click [ngmenu-214]', async () => {
			host.recentOnHover.set(false);
			await openRoot();
			await userEvent.click(get('recent'));
			await settle(fixture);
			expect(get('recent-menu').hasAttribute('data-open')).toBe(true);
			expect(get('recent').getAttribute('aria-expanded')).toBe('true');
			await userEvent.click(get('recent'));
			await settle(fixture);
			expect(find('recent-menu')).toBeNull();
			expect(get('recent').getAttribute('aria-expanded')).toBe('false');
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});

		it('closes a submenu that a tap opened on a second tap, also when it opens on hover', async () => {
			await openRoot();
			await tap(get('recent'), 'touch');
			expect(get('recent-menu').hasAttribute('data-open')).toBe(true);
			await tap(get('recent'), 'touch');
			expect(find('recent-menu')).toBeNull();
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});

		it('ignores a pen press on a submenu trigger that opens on hover, and keeps the submenu a pen hover opened open, as for a mouse (Base UI event.ts:50-58, useClick.ts:146-149)', async () => {
			await openRoot();
			await tap(get('recent'), 'pen');
			expect(find('recent-menu')?.hasAttribute('data-open') ?? false).toBe(false);

			const box = get('recent').getBoundingClientRect();
			const at = { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
			get('recent').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'pen', ...at }));
			get('recent').dispatchEvent(
				new PointerEvent('pointermove', { pointerType: 'pen', bubbles: true, movementX: 1, ...at }),
			);
			await settle(fixture, 70);
			expect(get('recent-menu').hasAttribute('data-open')).toBe(true);

			await tap(get('recent'), 'pen');
			expect(get('recent-menu').hasAttribute('data-open')).toBe(true);
			await tap(get('recent'), 'pen');
			expect(get('recent-menu').hasAttribute('data-open')).toBe(true);
		});

		it('does not open from a disabled trigger [menu-536, ngmenu-213]', async () => {
			host.shareDisabled.set(true);
			await openRoot();
			await hoverOpen('share');
			get('share').click();
			await settle(fixture);
			expect(find('share-menu')).toBeNull();
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});
	});

	describe('with the keyboard', () => {
		it('opens with ArrowRight and highlights the first item, closes with ArrowLeft and returns to the trigger [menu-30, menu-38, ngmenu-212, ngmenu-217, ngmenu-218]', async () => {
			await openRoot();
			await press('{ArrowDown}');
			expect(focused()).toBe('share');
			await press('{ArrowRight}');
			expect(get('share-menu').hasAttribute('data-open')).toBe(true);
			expect(focused()).toBe('mail');

			await press('{ArrowLeft}');
			expect(find('share-menu')).toBeNull();
			expect(focused()).toBe('share');
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});

		it.each(['{Enter}', ' '])('opens with the %s key and highlights the first item [menu-26]', async (key) => {
			await openRoot();
			await press('{ArrowDown}');
			await press(key);
			expect(focused()).toBe('mail');
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});

		it.each([
			['ltr', '{ArrowRight}'],
			['rtl', '{ArrowLeft}'],
		] as const)('opens the submenu in %s with %s and highlights a single item [menu-532]', async (dir, key) => {
			host.dir.set(dir);
			await settle(fixture);
			await openRoot();
			await press('{ArrowDown}');
			await press(key);
			expect(focused()).toBe('mail');
			const highlighted = [...document.querySelectorAll('[data-highlighted]')].map((item) =>
				item.getAttribute('data-testid'),
			);
			expect(highlighted).toEqual(['mail']);
		});

		it('does not open with ArrowRight from an ordinary item, nor close the root with ArrowLeft', async () => {
			await openRoot();
			await press('{ArrowRight}{ArrowLeft}');
			expect(find('share-menu')).toBeNull();
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			expect(focused()).toBe('new');
		});

		it('moves focus into a submenu the pointer opened with ArrowRight [ngmenu-293]', async () => {
			await openRoot();
			await hoverOpen('share');
			await press('{ArrowRight}');
			expect(focused()).toBe('mail');
		});

		it('keeps its own highlight and arrow keys in each level', async () => {
			await openRoot();
			await press('{ArrowDown}{ArrowRight}');
			await press('{ArrowDown}{ArrowDown}');
			expect(focused()).toBe('social');
			await press('{ArrowRight}');
			expect(focused()).toBe('chirp');
			await press('{ArrowLeft}');
			expect(focused()).toBe('social');
			expect(get('share-menu').hasAttribute('data-open')).toBe(true);
			await press('{ArrowUp}');
			expect(focused()).toBe('link');
		});

		it('closes the submenu when the highlight moves to a sibling of its trigger', async () => {
			await openRoot();
			await hoverOpen('share');
			await press('{ArrowDown}');
			await settle(fixture, 30);
			expect(focused()).toBe('print');
			expect(find('share-menu')).toBeNull();
		});

		it('opens with ArrowLeft and closes with ArrowRight in rtl, on the left of its trigger', async () => {
			host.dir.set('rtl');
			await settle(fixture);
			await openRoot();
			expect(get('menu').getAttribute('dir')).toBe('rtl');
			await press('{ArrowDown}');
			await press('{ArrowRight}');
			expect(find('share-menu')).toBeNull();
			await press('{ArrowLeft}');
			expect(focused()).toBe('mail');
			const share = get('share').getBoundingClientRect();
			const submenu = get('share-menu').getBoundingClientRect();
			expect(get('share-menu').getAttribute('data-side')).toBe('inline-end');
			expect(get('share-menu').getAttribute('dir')).toBe('rtl');
			expect(Math.abs(submenu.right - share.left)).toBeLessThanOrEqual(1);

			await press('{ArrowRight}');
			expect(find('share-menu')).toBeNull();
			expect(focused()).toBe('share');
		});
	});

	describe('typing', () => {
		it('uses the label input of a submenu trigger for text navigation [menu-534]', async () => {
			await openRoot();
			await press('a');
			expect(focused()).toBe('recent');
			expect(find('recent-menu')).toBeNull();
		});

		it('highlights a submenu trigger by its first letter without opening it, and Space while typing does not open it either [menu-25, ngmenu-265]', async () => {
			await openRoot();
			await press('s');
			expect(focused()).toBe('share');
			expect(find('share-menu')).toBeNull();
			await press(' ');
			expect(focused()).toBe('share');
			expect(find('share-menu')).toBeNull();
		});
	});

	describe('closing', () => {
		it('closes only the submenu on Escape and returns focus to its trigger [menu-50]', async () => {
			await openRoot();
			await press('{ArrowDown}{ArrowRight}');
			await press('{Escape}');
			expect(find('share-menu')).toBeNull();
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			expect(focused()).toBe('share');
		});

		it('closes only a submenu the pointer opened on Escape, focus still on its trigger [menu-29]', async () => {
			await openRoot();
			await hoverOpen('share');
			await press('{Escape}');
			expect(find('share-menu')).toBeNull();
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			expect(focused()).toBe('share');
		});

		it('closes the parent too on Escape with closeParentOnEsc [menu-52, ngmenu-196, ngmenu-197]', async () => {
			host.escapeClosesAll.set(true);
			await openRoot();
			await press('{ArrowDown}{ArrowRight}');
			await press('{Escape}');
			expect(find('share-menu')).toBeNull();
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('trigger');
		});

		it('closes every level once when an item in the deepest submenu is clicked, and focuses the root trigger [menu-37, ngmenu-107, ngmenu-194, ngmenu-222, ngmenu-270]', async () => {
			await openRoot();
			await press('{ArrowDown}{ArrowRight}');
			await press('{ArrowDown}{ArrowDown}{ArrowRight}');
			host.changes.length = 0;
			await userEvent.click(get('chirp'));
			await settle(fixture, 30);
			expect(host.clicks).toEqual(['chirp']);
			expect(find('social-menu')).toBeNull();
			expect(find('share-menu')).toBeNull();
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('trigger');
			expect(host.changes).toEqual(['social:false', 'share:false', 'root:false']);
		});

		it('closes the deepest level first when the root closes with two levels open by hover', async () => {
			await openRoot();
			await hoverOpen('share');
			await hoverOpen('social', 'share');
			host.changes.length = 0;
			fixture.debugElement.query(By.directive(BrnMenu)).injector.get(BrnMenu).api.close();
			expect(host.changes).toEqual(['social:false', 'share:false', 'root:false']);
		});

		it('closes an open child at once when its children are closed and a sibling is highlighted in the same task', async () => {
			await openRoot();
			await hoverOpen('share');
			host.changes.length = 0;
			getDebugNode(get('share'))?.injector.get(BrnSubmenu).api.close();
			get('new').focus();
			expect(host.changes).toEqual(['share:false']);
			await settle(fixture, 30);
			expect(find('share-menu')).toBeNull();
			expect(host.changes).toEqual(['share:false']);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});

		it('closes an open child exactly once when only the highlight moves to a sibling', async () => {
			host.delay.set(0);
			await openRoot();
			await hoverOpen('share');
			host.changes.length = 0;
			get('new').focus();
			await settle(fixture, 30);
			expect(find('share-menu')).toBeNull();
			expect(host.changes).toEqual(['share:false']);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});

		it('closes every level on a press outside the deepest submenu [menu-36, ngmenu-172, ngmenu-195]', async () => {
			await openRoot();
			await press('{ArrowDown}{ArrowRight}');
			await press('{ArrowDown}{ArrowDown}{ArrowRight}');
			await userEvent.click(get('after'));
			await settle(fixture);
			expect(find('social-menu')).toBeNull();
			expect(find('share-menu')).toBeNull();
			expect(find('menu')).toBeNull();
		});

		it('keeps the parent open on a press inside the submenu', async () => {
			await openRoot();
			await press('{ArrowDown}{ArrowRight}');
			pointer('pointerdown', get('share-menu'));
			get('share-menu').click();
			await settle(fixture);
			expect(get('share-menu').hasAttribute('data-open')).toBe(true);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});

		it('closes every level on Tab from a submenu', async () => {
			await openRoot();
			await press('{ArrowDown}{ArrowRight}');
			await press('{Tab}');
			await settle(fixture, 30);
			expect(find('share-menu')).toBeNull();
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('after');
		});

		it('closes only the submenu on Shift+Tab from it and focuses the submenu trigger [menu-35]', async () => {
			await openRoot();
			await press('{ArrowDown}{ArrowRight}');
			await press('{Shift>}{Tab}{/Shift}');
			await settle(fixture, 30);
			expect(find('share-menu')).toBeNull();
			expect(focused()).toBe('share');
			expect(find('menu')).not.toBeNull();
		});

		it('keeps a submenu open on direct trigger focus but closes it when focus returns backward [menu-527]', async () => {
			await openRoot();
			await press('{ArrowDown}{ArrowRight}');
			expect(focused()).toBe('mail');

			get('share').focus();
			await settle(fixture, 30);
			expect(find('share-menu')).not.toBeNull();

			get('mail').focus();
			await press('{Shift>}{Tab}{/Shift}');
			await settle(fixture, 30);
			expect(focused()).toBe('share');
			expect(find('share-menu')).toBeNull();
			expect(find('menu')).not.toBeNull();
		});
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">File</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem data-testid="new">New</button>
				@if (withSubmenu()) {
					<ng-container brnSubmenu>
						<div brnSubmenuTrigger data-testid="recent">Recent</div>
						<div brnMenuPopup *brnMenuPortal><button brnMenuItem>Notes</button></div>
					</ng-container>
				}
				<button brnMenuItem data-testid="save">Save</button>
			</div>
		</div>
	`,
})
class RemovableSubmenuHost {
	public readonly withSubmenu = signal(true);
}

describe('BrnSubmenu removed from its menu', () => {
	const closers: readonly (readonly [string, (fixture: ComponentFixture<RemovableSubmenuHost>) => void])[] = [
		['an item press', () => get('save').click()],
		['api.close()', (fixture) => fixture.debugElement.query(By.directive(BrnMenu)).injector.get(BrnMenu).api.close()],
	];

	it.each(closers)(
		'is no longer told about its parent once it is destroyed, on a sibling highlight and on %s [menu-107, menu-749]',
		async (_name, closeParent) => {
			const fixture = TestBed.createComponent(RemovableSubmenuHost);
			await settle(fixture);
			await userEvent.click(get('trigger'));
			await settle(fixture);
			const state = getDebugNode(get('recent'))?.injector.get(BrnMenuStore);
			if (state === undefined) throw new Error('no submenu state');
			const sent = vi.spyOn(state.popover, 'send');
			get('new').focus();
			await settle(fixture);
			expect(sent).toHaveBeenCalledWith(expect.objectContaining({ type: 'trigger-unhighlighted' }));
			fixture.componentInstance.withSubmenu.set(false);
			await settle(fixture);
			expect(find('recent')).toBeNull();
			sent.mockClear();
			get('save').focus();
			await settle(fixture);
			expect(sent).not.toHaveBeenCalled();
			closeParent(fixture);
			await settle(fixture, 30);
			expect(find('menu')).toBeNull();
			expect(sent).not.toHaveBeenCalled();
			expect(state.parent?.popover.nesting.hasChildren()).toBe(false);
			fixture.destroy();
		},
	);
});
