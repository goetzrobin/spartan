import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { centre, find, focused, get, hover, settle, wait } from './brn-menu-testing';

const EXIT_MS = 300;

const exitCss = `
	[data-testid='menu'][data-ending-style] { animation: brn-menu-test-exit ${EXIT_MS}ms !important; }
	@keyframes brn-menu-test-exit { from { opacity: 1; } to { opacity: 0; } }
`;

function isInert(element: Element): boolean {
	const at = centre(element);
	const hit = document.elementFromPoint(at.x, at.y);
	return hit === null || !element.contains(hit);
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="page-button" (click)="pageClicks.set(pageClicks() + 1)">Page</button>
		<input data-testid="outside-input" aria-label="Outside" />
		<div data-testid="empty" style="height: 40px"></div>
		<div brnMenu [modal]="modal()" [open]="open()" (openChange)="open.set($event)">
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<p data-testid="menu-label">Actions</p>
				<button brnMenuItem data-testid="item">Item</button>
				<ng-container brnSubmenu>
					<button brnSubmenuTrigger [delay]="0" data-testid="submenu-trigger">More</button>
					<div brnMenuContent *brnMenuPortal data-testid="submenu">
						<button brnMenuItem data-testid="submenu-item" (click)="subClicks.set(subClicks() + 1)">Sub item</button>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class ModalHost {
	public readonly modal = signal(true);
	public readonly open = signal(false);
	public readonly pageClicks = signal(0);
	public readonly subClicks = signal(0);
}

describe('BrnMenu modal', () => {
	let fixture: ComponentFixture<ModalHost>;
	let host: ModalHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ModalHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openMenu(): Promise<HTMLElement> {
		await userEvent.click(get('trigger'));
		await settle(fixture);
		return get('menu');
	}

	async function openSubmenu(): Promise<HTMLElement> {
		hover(get('submenu-trigger'));
		await settle(fixture);
		return get('submenu');
	}

	async function clickThrough(element: HTMLElement): Promise<void> {
		await userEvent.click(element, { force: true });
		await settle(fixture);
	}

	it('makes the rest of the page inert, but not the trigger [ngmenu-167]', async () => {
		const menu = await openMenu();
		expect(isInert(get('page-button'))).toBe(true);
		expect(isInert(get('trigger'))).toBe(false);
		expect(isInert(menu)).toBe(false);
	});

	it('closes on a click outside without letting the click through [ngmenu-168]', async () => {
		await openMenu();
		await clickThrough(get('page-button'));
		expect(find('menu')).toBeNull();
		expect(host.pageClicks()).toBe(0);
		expect(isInert(get('page-button'))).toBe(false);
	});

	it('returns focus to the trigger after a click outside [ngmenu-169]', async () => {
		await openMenu();
		await clickThrough(get('page-button'));
		expect(find('menu')).toBeNull();
		expect(focused()).toBe('trigger');
	});

	it('lets the click through when it is not modal [ngmenu-170]', async () => {
		host.modal.set(false);
		await settle(fixture);
		await openMenu();
		expect(isInert(get('page-button'))).toBe(false);
		await userEvent.click(get('page-button'));
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(host.pageClicks()).toBe(1);
	});

	it('keeps a submenu usable [ngmenu-171]', async () => {
		await openMenu();
		const submenu = await openSubmenu();
		expect(isInert(get('page-button'))).toBe(true);
		expect(isInert(submenu)).toBe(false);
		await userEvent.click(get('submenu-item'));
		await settle(fixture);
		expect(host.subClicks()).toBe(1);
		expect(find('submenu')).toBeNull();
		expect(find('menu')).toBeNull();
		expect(host.pageClicks()).toBe(0);
		expect(focused()).toBe('trigger');
	});

	it('closes only the submenu on a click in the root menu [ngmenu-173]', async () => {
		const menu = await openMenu();
		await openSubmenu();
		expect(isInert(get('page-button'))).toBe(true);
		await userEvent.click(get('menu-label'));
		await settle(fixture);
		expect(find('submenu')).toBeNull();
		expect(menu.isConnected).toBe(true);
	});

	describe('during its exit animation', () => {
		const style = document.createElement('style');

		beforeAll(() => {
			style.textContent = exitCss;
			document.head.append(style);
		});

		afterAll(() => {
			style.remove();
		});

		it('makes the page inert again when it reopens [ngmenu-177]', async () => {
			host.open.set(true);
			await settle(fixture);
			const menu = get('menu');
			expect(isInert(get('page-button'))).toBe(true);
			host.open.set(false);
			await settle(fixture);
			expect(menu.hasAttribute('data-ending-style')).toBe(true);
			expect(isInert(get('page-button'))).toBe(false);
			host.open.set(true);
			await settle(fixture);
			expect(menu.hasAttribute('data-ending-style')).toBe(false);
			expect(get('menu')).toBe(menu);
			expect(isInert(get('page-button'))).toBe(true);
			await wait(EXIT_MS);
			await settle(fixture);
			expect(isInert(get('page-button'))).toBe(true);
		});
	});
});

describe('BrnMenu focus on close', () => {
	let fixture: ComponentFixture<ModalHost>;
	let host: ModalHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ModalHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openMenu(): Promise<void> {
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(focused()).toBe('menu');
	}

	it('returns focus to the trigger on an outside click on empty space [ngmenu-65]', async () => {
		await openMenu();
		await userEvent.click(get('empty'), { force: true });
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(focused()).toBe('trigger');
	});

	it('returns focus to a clicked trigger the browser did not focus, as Safari does [ngmenu-66]', async () => {
		(document.activeElement as HTMLElement | null)?.blur();
		get('trigger').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await settle(fixture);
		expect(find('menu')).not.toBeNull();
		expect(focused()).not.toBe('trigger');
		await userEvent.click(get('item'));
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(focused()).toBe('trigger');
	});

	it('leaves focus on a control the outside click landed on [ngmenu-69]', async () => {
		host.modal.set(false);
		await settle(fixture);
		await openMenu();
		await userEvent.click(get('outside-input'));
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(focused()).toBe('outside-input');
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="display: flex; gap: 200px">
			<div brnMenu [modal]="false">
				<button brnMenuTrigger data-testid="trigger-a">A</button>
				<div brnMenuContent *brnMenuPortal data-testid="menu-a">
					<button brnMenuItem>A item</button>
				</div>
			</div>
			<div brnMenu [modal]="false">
				<button brnMenuTrigger data-testid="trigger-b">B</button>
				<div brnMenuContent *brnMenuPortal data-testid="menu-b">
					<button brnMenuItem data-testid="b-item">B item</button>
				</div>
			</div>
		</div>
	`,
})
class TwoMenusHost {}

describe('BrnMenu focus with two menus', () => {
	it('returns focus to a trigger clicked while another menu was open [ngmenu-67]', async () => {
		const fixture = TestBed.createComponent(TwoMenusHost);
		await settle(fixture);
		await userEvent.click(get('trigger-a'));
		await settle(fixture);
		expect(find('menu-a')).not.toBeNull();
		await userEvent.click(get('trigger-b'));
		await settle(fixture);
		expect(find('menu-b')).not.toBeNull();
		expect(find('menu-a')).toBeNull();
		await userEvent.click(get('b-item'));
		await settle(fixture);
		expect(find('menu-b')).toBeNull();
		expect(focused()).toBe('trigger-b');
		fixture.destroy();
	});
});
