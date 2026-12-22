import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenuImports } from '../index';
import { find, get, settle } from './brn-navigation-menu-testing.test';

const OPEN_WAIT = 120;
const CLOSE_DELAY = 50;
const listStyle = 'display: flex; gap: 8px; list-style: none; margin: 0; padding: 0';
const popupStyle = 'display: block; background: white; border: 1px solid black';

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav
			brnNavigationMenu
			keepMounted
			[value]="value()"
			(valueChange)="value.set($event)"
			style="display: block; margin: 40px 200px"
		>
			<ul brnNavigationMenuList data-testid="list" [style]="_listStyle">
				@if (shownA()) {
					<li brnNavigationMenuItem value="a">
						<button brnNavigationMenuTrigger data-testid="trigger-1">Item 1</button>
						<ng-template brnNavigationMenuContent>
							<div data-testid="popup-1" style="padding: 8px; width: 200px">
								<a brnNavigationMenuLink href="#one" data-testid="link-1">Link 1</a>
							</div>
						</ng-template>
					</li>
				}
				<li brnNavigationMenuItem value="b">
					<button brnNavigationMenuTrigger data-testid="trigger-2">Item 2</button>
					<ng-template brnNavigationMenuContent>
						<div data-testid="popup-2" style="padding: 8px; width: 200px">
							<a brnNavigationMenuLink href="#two" data-testid="link-2">Link 2</a>
						</div>
					</ng-template>
				</li>
				<li brnNavigationMenuItem>
					<a brnNavigationMenuLink href="#top" data-testid="top-level-link">Top</a>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup data-testid="positioner" [style]="_popupStyle">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class Host {
	protected readonly _listStyle = listStyle;
	protected readonly _popupStyle = popupStyle;
	public readonly value = signal<unknown>(null);
	public readonly shownA = signal(true);
}

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu style="display: block; margin: 40px 200px">
			<div brnNavigationMenuList data-testid="custom-list" [style]="_listStyle">
				<div brnNavigationMenuItem value="a">
					<button brnNavigationMenuTrigger data-testid="trigger-1">Item 1</button>
					<ng-template brnNavigationMenuContent><p data-testid="popup-1">Content 1</p></ng-template>
				</div>
				<div brnNavigationMenuItem value="b">
					<button brnNavigationMenuTrigger data-testid="trigger-2">Item 2</button>
					<ng-template brnNavigationMenuContent><p data-testid="popup-2">Content 2</p></ng-template>
				</div>
			</div>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup [style]="_popupStyle">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
	`,
})
class CustomListHost {
	protected readonly _listStyle = listStyle;
	protected readonly _popupStyle = popupStyle;
}

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shownFirst()) {
			<nav brnNavigationMenu style="display: block; margin: 40px 200px">
				<div brnNavigationMenuList [style]="_listStyle">
					<div brnNavigationMenuItem value="first">
						<button brnNavigationMenuTrigger data-testid="first-trigger">First</button>
						<ng-template brnNavigationMenuContent><p data-testid="first-popup">First content</p></ng-template>
					</div>
				</div>
				<div *brnNavigationMenuPortal brnNavigationMenuPopup [style]="_popupStyle">
					<brn-navigation-menu-viewport />
				</div>
			</nav>
		}
		<nav brnNavigationMenu style="display: block; margin: 40px 200px">
			<div brnNavigationMenuList [style]="_listStyle">
				<div brnNavigationMenuItem value="second">
					<button brnNavigationMenuTrigger data-testid="second-trigger">Second</button>
					<ng-template brnNavigationMenuContent><p data-testid="second-popup">Second content</p></ng-template>
				</div>
			</div>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup [style]="_popupStyle">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
	`,
})
class SharedScopeHost {
	protected readonly _listStyle = listStyle;
	protected readonly _popupStyle = popupStyle;
	public readonly shownFirst = signal(true);
}

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu style="display: block; margin: 40px 200px">
			<ul brnNavigationMenuList data-testid="list" [style]="_listStyle">
				<li brnNavigationMenuItem value="item-1">
					<button brnNavigationMenuTrigger data-testid="trigger-1">Item 1</button>
					<ng-template brnNavigationMenuContent>
						<div data-testid="popup-1" style="padding: 8px">
							<div
								brnNavigationMenu
								orientation="vertical"
								[defaultValue]="nestedDefault()"
								[style]="'display: flex; align-items: flex-start; gap: 40px; flex-direction: ' + direction()"
							>
								<ul brnNavigationMenuList data-testid="nested-list" style="list-style: none; margin: 0; padding: 0">
									<li brnNavigationMenuItem value="nested-item-1">
										<button brnNavigationMenuTrigger data-testid="nested-trigger-1">Nested Item 1</button>
										<ng-template brnNavigationMenuContent>
											<div data-testid="nested-popup-1" style="width: 160px; height: 120px">
												<a brnNavigationMenuLink href="#n1">Nested Link 1</a>
											</div>
										</ng-template>
									</li>
									<li brnNavigationMenuItem value="nested-item-2">
										<button brnNavigationMenuTrigger data-testid="nested-trigger-2">Nested Item 2</button>
										<ng-template brnNavigationMenuContent>
											<div data-testid="nested-popup-2" style="width: 160px; height: 120px">
												<a brnNavigationMenuLink href="#n2">Nested Link 2</a>
											</div>
										</ng-template>
									</li>
								</ul>
								<brn-navigation-menu-viewport data-testid="inline-nested-viewport" />
							</div>
						</div>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup data-testid="positioner" [style]="_popupStyle">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
	`,
})
class InlineHost {
	protected readonly _listStyle = listStyle;
	protected readonly _popupStyle = popupStyle;
	public readonly nestedDefault = signal<unknown>('nested-item-1');
	public readonly direction = signal('row');
}

function fire(element: EventTarget, type: string, init: PointerEventInit = {}): void {
	element.dispatchEvent(
		new PointerEvent(type, {
			pointerType: 'mouse',
			bubbles: !type.endsWith('enter') && !type.endsWith('leave'),
			...init,
		}),
	);
}

function enter(id: string): void {
	fire(get(id), 'pointerenter');
	fire(get(id), 'pointermove');
}

function moveTo(x: number, y: number): void {
	fire(document, 'pointermove', { clientX: x, clientY: y });
}

function shown(id: string): boolean {
	return find(id)?.checkVisibility() ?? false;
}

function pointerEvents(id: string): string {
	return getComputedStyle(get(id)).pointerEvents;
}

async function open<T>(fixture: ComponentFixture<T>, id: string): Promise<void> {
	enter(id);
	await settle(fixture, OPEN_WAIT);
	expect(get(id).getAttribute('aria-expanded')).toBe('true');
}

describe('BrnNavigationMenu pointer lock on the way to the popup', () => {
	afterEach(async () => {
		document.body.style.removeProperty('pointer-events');
		await userEvent.unhover(document.body);
	});

	describe('top level', () => {
		let fixture: ComponentFixture<Host>;

		beforeEach(async () => {
			fixture = TestBed.createComponent(Host);
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		it('blocks pointer events on the list while traversing from a top-level trigger to the popup [nav-22]', async () => {
			await open(fixture, 'trigger-1');
			expect(get('list').style.pointerEvents).toBe('none');
			expect(document.body.style.pointerEvents).toBe('');
			expect(pointerEvents('trigger-2')).toBe('none');
			expect(pointerEvents('trigger-1')).toBe('auto');
			fire(get('positioner'), 'pointerenter');
			await settle(fixture);
			expect(get('list').style.pointerEvents).toBe('');
		});

		it('blocks the list for a hover-open menu, with no engine branch for WebKit [nav-117]', async () => {
			await open(fixture, 'trigger-1');
			expect(shown('popup-1')).toBe(true);
			expect(get('list').style.pointerEvents).toBe('none');
			expect(document.body.style.pointerEvents).toBe('');
		});

		it('reapplies top-level safePolygon pointer events after returning from the popup and switching triggers [nav-23]', async () => {
			await open(fixture, 'trigger-1');
			expect(get('list').style.pointerEvents).toBe('none');
			expect(pointerEvents('top-level-link')).toBe('none');
			fire(get('positioner'), 'pointerenter');
			await settle(fixture);
			expect(get('list').style.pointerEvents).toBe('');
			fire(get('positioner'), 'pointerleave', { relatedTarget: get('trigger-1') });
			enter('trigger-1');
			await settle(fixture);
			expect(get('list').style.pointerEvents).toBe('none');
			expect(document.body.style.pointerEvents).toBe('');
			expect(pointerEvents('top-level-link')).toBe('none');
			fire(get('positioner'), 'pointerenter');
			await settle(fixture);
			expect(get('list').style.pointerEvents).toBe('');
			fire(get('positioner'), 'pointerleave', { relatedTarget: get('trigger-2') });
			enter('trigger-2');
			await settle(fixture);
			expect(get('list').style.pointerEvents).toBe('none');
			expect(pointerEvents('top-level-link')).toBe('none');
			expect(get('trigger-2').getAttribute('aria-expanded')).toBe('true');
			expect(shown('popup-2')).toBe(true);
		});

		it('keeps top-level safePolygon pointer events active when switching directly to a different trigger [nav-24]', async () => {
			await open(fixture, 'trigger-1');
			enter('trigger-2');
			await settle(fixture);
			expect(get('list').style.pointerEvents).toBe('none');
			expect(document.body.style.pointerEvents).toBe('');
			expect(pointerEvents('trigger-1')).toBe('none');
			expect(pointerEvents('top-level-link')).toBe('none');
			expect(get('trigger-1').getAttribute('aria-expanded')).toBe('false');
			expect(get('trigger-2').getAttribute('aria-expanded')).toBe('true');
			expect(shown('popup-2')).toBe(true);
		});

		it('clears top-level safePolygon pointer events on trigger pointerdown [nav-25]', async () => {
			await open(fixture, 'trigger-1');
			expect(get('list').style.pointerEvents).toBe('none');
			fire(get('trigger-1'), 'pointerdown');
			expect(get('list').style.pointerEvents).toBe('');
		});

		it('blocks pointer events on sibling top-level triggers when opened through real hover [nav-27]', async () => {
			await userEvent.hover(get('trigger-1'));
			await settle(fixture, OPEN_WAIT);
			expect(get('list').style.pointerEvents).toBe('none');
			expect(pointerEvents('trigger-2')).toBe('none');
		});

		it('releases the pointer-events lock on the list when the open trigger unmounts [nav-129]', async () => {
			await userEvent.hover(get('trigger-1'));
			await settle(fixture, OPEN_WAIT);
			expect(shown('link-1')).toBe(true);
			expect(get('list').style.pointerEvents).toBe('none');
			fixture.componentInstance.value.set(null);
			fixture.componentInstance.shownA.set(false);
			await settle(fixture);
			expect(find('trigger-1')).toBeNull();
			expect(get('list').style.pointerEvents).toBe('');
		});

		it('releases the pointer-events lock when the pointer sweeps across a trigger without the menu opening [nav-130]', async () => {
			await userEvent.hover(get('trigger-1'));
			await userEvent.hover(get('after'));
			await settle(fixture, OPEN_WAIT);
			expect(get('list').style.pointerEvents).toBe('');
			expect(shown('link-1')).toBe(false);
		});
	});

	it('scopes safePolygon pointer events to the document for a custom list element [nav-26]', async () => {
		const fixture = TestBed.createComponent(CustomListHost);
		await settle(fixture);
		await open(fixture, 'trigger-1');
		expect(document.body.style.pointerEvents).toBe('none');
		expect(get('custom-list').style.pointerEvents).toBe('');
		fire(get('trigger-1'), 'pointerdown');
		expect(document.body.style.pointerEvents).toBe('');
		fire(get('trigger-2'), 'pointerenter');
		await settle(fixture);
		expect(get('trigger-2').getAttribute('aria-expanded')).toBe('true');
		expect(document.body.style.pointerEvents).toBe('none');
		fire(get('trigger-2'), 'pointerdown');
		expect(document.body.style.pointerEvents).toBe('');
		fixture.destroy();
	});

	it('restores the document when a body-scoped menu is destroyed while it blocks it [nav-26]', async () => {
		const fixture = TestBed.createComponent(CustomListHost);
		await settle(fixture);
		await open(fixture, 'trigger-1');
		expect(document.body.style.pointerEvents).toBe('none');
		fixture.destroy();
		expect(document.body.style.pointerEvents).toBe('');
	});

	it('lets a menu take over a shared scope and keeps the one that lost it from releasing it [nav-26]', async () => {
		const fixture = TestBed.createComponent(SharedScopeHost);
		await settle(fixture);
		await open(fixture, 'first-trigger');
		expect(document.body.style.pointerEvents).toBe('none');
		await open(fixture, 'second-trigger');
		expect(document.body.style.pointerEvents).toBe('none');
		expect(get('first-trigger').style.pointerEvents).toBe('');
		expect(get('second-trigger').style.pointerEvents).toBe('auto');
		fixture.componentInstance.shownFirst.set(false);
		await settle(fixture);
		expect(find('first-trigger')).toBeNull();
		expect(document.body.style.pointerEvents).toBe('none');
		fire(get('second-trigger'), 'pointerdown');
		expect(document.body.style.pointerEvents).toBe('');
		fixture.destroy();
	});

	describe('inline nested viewport', () => {
		let fixture: ComponentFixture<InlineHost>;

		async function start(direction: string, nestedDefault: unknown): Promise<void> {
			fixture = TestBed.createComponent(InlineHost);
			fixture.componentInstance.direction.set(direction);
			fixture.componentInstance.nestedDefault.set(nestedDefault);
			await settle(fixture);
			await open(fixture, 'trigger-1');
			fire(get('positioner'), 'pointerenter');
			await settle(fixture);
			expect(get('list').style.pointerEvents).toBe('');
		}

		beforeEach(async () => {
			await start('row', 'nested-item-1');
		});

		afterEach(() => {
			vi.useRealTimers();
			fixture.destroy();
		});

		function leaveTowardViewport(id: string): { x: number; y: number } {
			const trigger = get(id).getBoundingClientRect();
			const point = { x: trigger.right - 1, y: trigger.top + trigger.height / 2 };
			fire(get(id), 'pointerleave', { relatedTarget: get('nested-list'), clientX: point.x, clientY: point.y });
			return point;
		}

		it('scopes inline safePolygon pointer events to the submenu list while traversing to the viewport [nav-88]', async () => {
			enter('nested-trigger-1');
			await settle(fixture);
			expect(get('nested-list').style.pointerEvents).toBe('none');
			const exit = leaveTowardViewport('nested-trigger-1');
			expect(get('nested-list').style.pointerEvents).toBe('none');
			expect(document.body.style.pointerEvents).toBe('');
			moveTo(exit.x + 15, exit.y);
			await settle(fixture);
			expect(get('nested-trigger-1').getAttribute('aria-expanded')).toBe('true');
			expect(find('nested-popup-1')).not.toBeNull();
			expect(get('nested-list').style.pointerEvents).toBe('none');
			fire(get('inline-nested-viewport'), 'pointerenter');
			await settle(fixture);
			expect(get('nested-list').style.pointerEvents).toBe('');
		});

		it('keeps nested safePolygon pointer events scoped, with no engine branch for WebKit [nav-118]', async () => {
			enter('nested-trigger-1');
			await settle(fixture);
			expect(get('nested-list').style.pointerEvents).toBe('none');
			expect(get('list').style.pointerEvents).toBe('');
			expect(document.body.style.pointerEvents).toBe('');
		});

		it('clears inline safePolygon pointer events when the pointer leaves the traversal path [nav-90]', async () => {
			enter('nested-trigger-1');
			await settle(fixture);
			vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
			const exit = leaveTowardViewport('nested-trigger-1');
			expect(get('nested-list').style.pointerEvents).toBe('none');
			moveTo(exit.x - 60, exit.y + 200);
			await settle(fixture);
			expect(get('nested-list').style.pointerEvents).toBe('');
			expect(get('nested-trigger-1').getAttribute('aria-expanded')).toBe('true');
			expect(find('nested-popup-1')).not.toBeNull();
			vi.advanceTimersByTime(CLOSE_DELAY - 1);
			await settle(fixture);
			expect(get('nested-trigger-1').getAttribute('aria-expanded')).toBe('true');
			vi.advanceTimersByTime(1);
			await settle(fixture);
			expect(get('nested-trigger-1').getAttribute('aria-expanded')).toBe('false');
		});

		it('keeps inline safePolygon pointer events when returning to the original trigger before traversing again [nav-91]', async () => {
			enter('nested-trigger-1');
			const exit = leaveTowardViewport('nested-trigger-1');
			moveTo(exit.x + 15, exit.y);
			fire(get('inline-nested-viewport'), 'pointerenter');
			await settle(fixture);
			fire(get('inline-nested-viewport'), 'pointerleave', { relatedTarget: get('nested-trigger-2') });
			await open(fixture, 'nested-trigger-2');
			await open(fixture, 'nested-trigger-1');
			expect(get('nested-list').style.pointerEvents).toBe('none');
			const again = leaveTowardViewport('nested-trigger-1');
			moveTo(again.x + 15, again.y);
			await settle(fixture);
			expect(get('nested-list').style.pointerEvents).toBe('none');
			expect(get('nested-trigger-1').getAttribute('aria-expanded')).toBe('true');
			expect(get('nested-trigger-2').getAttribute('aria-expanded')).toBe('false');
			expect(find('nested-popup-1')).not.toBeNull();
			expect(find('nested-popup-2')).toBeNull();
		});

		it.each([
			['right', 'row'],
			['left', 'row-reverse'],
			['bottom', 'column'],
			['top', 'column-reverse'],
		] as const)(
			'keeps an inline submenu open while traversing toward a viewport on the %s [nav-89]',
			async (side, direction) => {
				fixture.destroy();
				await start(direction, null);
				await open(fixture, 'nested-trigger-1');
				expect(get('nested-list').style.pointerEvents).toBe('none');
				const trigger = get('nested-trigger-1').getBoundingClientRect();
				const exits = {
					right: { x: trigger.right, y: trigger.top + trigger.height / 2, dx: 10, dy: 0 },
					left: { x: trigger.left, y: trigger.top + trigger.height / 2, dx: -10, dy: 0 },
					bottom: { x: trigger.left + trigger.width / 2, y: trigger.bottom, dx: 0, dy: 10 },
					top: { x: trigger.left + trigger.width / 2, y: trigger.top, dx: 0, dy: -10 },
				};
				const exit = exits[side];
				fire(get('nested-trigger-1'), 'pointerleave', {
					relatedTarget: document.body,
					clientX: exit.x,
					clientY: exit.y,
				});
				moveTo(exit.x + exit.dx, exit.y + exit.dy);
				expect(get('nested-list').style.pointerEvents).toBe('none');
				await settle(fixture, 60);
				expect(get('nested-trigger-1').getAttribute('aria-expanded')).toBe('true');
				expect(find('nested-popup-1')).not.toBeNull();
			},
		);
	});
});
