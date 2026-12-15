import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { page, userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle, wait } from './brn-menu-testing';

const EXIT_MS = 300;
const PAST_EVERY_DELAY_MS = 300;

const exitCss = `
	[data-testid='root-menu'][data-ending-style] { animation: brn-menu-nested-exit ${EXIT_MS}ms !important; }
	@keyframes brn-menu-nested-exit { from { opacity: 1; } to { opacity: 0; } }
`;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 40px">
			<div brnMenu [modal]="false" (openChangeDetails)="record('root', $event)">
				<button brnMenuTrigger data-testid="root-trigger">Open Menu</button>
				<div brnMenuContent *brnMenuPortal data-testid="root-menu" style="min-width: 140px; background: white">
					<button brnMenuItem data-testid="root-item">Root item</button>
					<ng-container brnSubmenu closeParentOnEsc (openChangeDetails)="record('level1', $event)">
						<button brnSubmenuTrigger [delay]="0" data-testid="level1-trigger">Level 1</button>
						<div brnMenuContent *brnMenuPortal data-testid="level1-menu" style="min-width: 140px; background: white">
							<button brnMenuItem data-testid="level1-item">Sub Item</button>
							<button brnMenuItem [closeOnClick]="false" data-testid="keep-open">Keep open</button>
							<div brnMenuCheckboxItem data-testid="submenu-checkbox">Show grid</div>
							<ng-container brnSubmenu closeParentOnEsc (openChangeDetails)="record('level2', $event)">
								<button brnSubmenuTrigger [delay]="0" data-testid="level2-trigger">Level 2</button>
								<div
									brnMenuContent
									*brnMenuPortal
									data-testid="level2-menu"
									style="min-width: 140px; background: white"
								>
									<button brnMenuItem data-testid="nested-item">Nested Item</button>
									<button brnMenuItem data-testid="nested-other">Other Item</button>
								</div>
							</ng-container>
						</div>
					</ng-container>
				</div>
			</div>
		</div>
	`,
})
class NestedHost {
	public readonly closes: string[] = [];

	public record(menu: string, details: { open: boolean; reason: string }): void {
		if (!details.open) this.closes.push(`${menu}:${details.reason}`);
	}
}

describe('BrnMenu nested submenus', () => {
	let fixture: ComponentFixture<NestedHost>;

	beforeEach(async () => {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(NestedHost);
		await settle(fixture);
	});

	afterEach(async () => {
		fixture.destroy();
		await userEvent.unhover(document.body);
	});

	async function move(id: string): Promise<void> {
		await userEvent.hover(get(id));
		await settle(fixture);
	}

	async function openLevelOne(): Promise<void> {
		await userEvent.click(get('root-trigger'));
		await settle(fixture);
		await move('level1-trigger');
		expect(find('level1-menu')).not.toBeNull();
	}

	async function openLevelTwo(): Promise<void> {
		await openLevelOne();
		await move('level2-trigger');
		expect(find('level2-menu')).not.toBeNull();
	}

	async function escape(): Promise<void> {
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
	}

	function allClosed(): boolean {
		return find('root-menu') === null && find('level1-menu') === null && find('level2-menu') === null;
	}

	it('keeps a nested submenu open once the pointer reaches its panel [ngmenu-267]', async () => {
		await openLevelTwo();
		await move('nested-other');
		await settle(fixture, PAST_EVERY_DELAY_MS);
		expect(find('level2-menu')).not.toBeNull();
		expect(find('level1-menu')).not.toBeNull();
		await move('nested-item');
		await settle(fixture, PAST_EVERY_DELAY_MS);
		expect(find('level2-menu')).not.toBeNull();
		expect(find('level1-menu')).not.toBeNull();
	});

	it('keeps the level-1 submenu open while the pointer moves within its panel [ngmenu-268]', async () => {
		await openLevelOne();
		await move('level1-item');
		await settle(fixture, PAST_EVERY_DELAY_MS);
		await move('keep-open');
		await settle(fixture, PAST_EVERY_DELAY_MS);
		expect(find('level1-menu')).not.toBeNull();
		expect(find('root-menu')).not.toBeNull();
	});

	it('closes every open menu with the item-press reason when a nested item is clicked', async () => {
		await openLevelTwo();
		await userEvent.click(get('nested-item'));
		await settle(fixture);
		expect(allClosed()).toBe(true);
		expect([...fixture.componentInstance.closes].sort()).toEqual([
			'level1:item-press',
			'level2:item-press',
			'root:item-press',
		]);
		expect(focused()).toBe('root-trigger');
	});

	it('closes the root menu with the item-press reason when a root item is clicked', async () => {
		await userEvent.click(get('root-trigger'));
		await settle(fixture);
		await userEvent.click(get('root-item'));
		await settle(fixture);
		expect(find('root-menu')).toBeNull();
		expect(fixture.componentInstance.closes).toEqual(['root:item-press']);
	});

	it('closes the whole chain when Escape is pressed inside the nested submenu [ngmenu-271]', async () => {
		await openLevelTwo();
		get('nested-item').focus();
		await escape();
		expect(allClosed()).toBe(true);
		expect(focused()).toBe('root-trigger');
	});

	it('should close all menus when Escape is pressed on checkbox in submenu [ngmenu-110]', async () => {
		await openLevelOne();
		get('submenu-checkbox').focus();
		await escape();
		expect(allClosed()).toBe(true);
		expect(get('root-trigger').getAttribute('aria-expanded')).toBe('false');
	});

	it('should still close all menus on Escape even with closeOnSelect=false items [ngmenu-223]', async () => {
		await openLevelOne();
		await userEvent.click(get('keep-open'));
		await settle(fixture);
		expect(find('level1-menu')).not.toBeNull();
		await escape();
		expect(allClosed()).toBe(true);
	});
});

describe('BrnMenu closing state', () => {
	const style = document.createElement('style');

	beforeAll(() => {
		style.textContent = exitCss;
		document.head.append(style);
	});

	afterAll(() => {
		style.remove();
	});

	it('should set aria-expanded="false" as soon as closing starts, before the exit animation ends [ngmenu-202]', async () => {
		const fixture = TestBed.createComponent(NestedHost);
		await settle(fixture);
		const trigger = get('root-trigger');
		await userEvent.click(trigger);
		await settle(fixture);
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		await userEvent.click(trigger);
		await settle(fixture);
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		expect(get('root-menu').hasAttribute('data-ending-style')).toBe(true);
		await wait(EXIT_MS);
		await settle(fixture);
		expect(find('root-menu')).toBeNull();
		fixture.destroy();
	});
});
