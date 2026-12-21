import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { page, userEvent } from 'vitest/browser';
import { BrnContextMenuImports } from '../index';

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnContextMenu
			[alignOffset]="alignOffset()"
			(openChange)="changes.push($event)"
			(openChangeDetails)="reasons.push($event.reason)"
		>
			@if (showArea()) {
				<div
					brnContextMenuTrigger
					data-testid="area"
					style="position: absolute; left: 100px; top: 100px; width: 300px; height: 200px; background: #eee"
				></div>
			}
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="background: white">
				<div brnMenuItem data-testid="cut" (click)="clicks.push('cut')">Cut</div>
				<div brnMenuItem data-testid="copy" (click)="clicks.push('copy')">Copy</div>
				<ng-container
					brnSubmenu
					(openChange)="submenuChanges.push($event)"
					(openChangeDetails)="submenuReasons.push($event.reason)"
				>
					<div brnSubmenuTrigger data-testid="more">More</div>
					<div brnMenuPopup *brnMenuPortal data-testid="more-menu" style="background: white; padding: 4px">
						<div brnMenuItem data-testid="deep" (click)="clicks.push('deep')">Deep</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class Host {
	public readonly alignOffset = signal(2);
	public readonly showArea = signal(true);
	public readonly changes: boolean[] = [];
	public readonly submenuChanges: boolean[] = [];
	public readonly reasons: string[] = [];
	public readonly submenuReasons: string[] = [];
	public readonly clicks: string[] = [];
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

function center(element: Element): { x: number; y: number } {
	const box = element.getBoundingClientRect();
	return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function under(x: number, y: number): Element {
	const element = document.elementFromPoint(x, y);
	if (element === null) throw new Error(`nothing under ${x}, ${y}`);
	return element;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function platform(name: string): void {
	Object.defineProperty(navigator, 'userAgentData', { configurable: true, value: { platform: name } });
}

function mouseUp(target: Element, x: number, y: number, button = 2): void {
	target.dispatchEvent(
		new MouseEvent('mouseup', { clientX: x, clientY: y, button, bubbles: true, cancelable: true, view: window }),
	);
}

describe('BrnContextMenu release of the right click', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	async function settle(ms = 0): Promise<void> {
		if (ms > 0) await wait(ms);
		for (let pass = 0; pass < 3; pass++) {
			fixture.detectChanges();
			await fixture.whenStable();
			await new Promise<void>((resolve) => {
				requestAnimationFrame(() => {
					resolve();
				});
			});
		}
	}

	async function rightClick(x: number, y: number): Promise<void> {
		get('area').dispatchEvent(
			new PointerEvent('contextmenu', {
				clientX: x,
				clientY: y,
				button: 2,
				buttons: 2,
				pointerType: 'mouse',
				pointerId: 1,
				bubbles: true,
				cancelable: true,
			}),
		);
		await settle();
	}

	beforeEach(async () => {
		await page.viewport(1000, 700);
		platform('macOS');
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle();
	});

	afterEach(() => {
		fixture.destroy();
		Reflect.deleteProperty(navigator, 'userAgentData');
	});

	describe('over an item', () => {
		it('selects the item it is released over and closes the open submenus with the menu', async () => {
			await rightClick(200, 150);
			await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowRight}');
			await settle();
			expect(get('more-menu').hasAttribute('data-open')).toBe(true);

			const deep = center(get('deep'));
			mouseUp(get('deep'), deep.x, deep.y);
			await settle(30);
			expect(host.clicks).toEqual(['deep']);
			expect(find('more-menu')).toBeNull();
			expect(find('menu')).toBeNull();
			expect(host.submenuChanges).toEqual([true, false]);
			expect(host.changes).toEqual([true, false]);
		});

		it('closes nested submenus when releasing the context menu pointer over an item [ctx-1]', async () => {
			await rightClick(200, 150);
			await userEvent.hover(get('more'));
			await settle(150);
			expect(get('more-menu').hasAttribute('data-open')).toBe(true);

			const deep = center(get('deep'));
			mouseUp(get('deep'), deep.x, deep.y);
			await settle(30);
			expect(host.clicks).toEqual(['deep']);
			expect(find('more-menu')).toBeNull();
			expect(find('menu')).toBeNull();
			expect(host.submenuChanges).toEqual([true, false]);
			expect(host.submenuReasons.at(-1)).toBe('item-press');
			expect(host.changes).toEqual([true, false]);
			expect(host.reasons.at(-1)).toBe('item-press');
		});

		it('does not open a submenu trigger it is released over [ctx-2]', async () => {
			await rightClick(200, 150);
			const more = center(get('more'));
			mouseUp(get('more'), more.x, more.y);
			await settle(30);
			expect(find('more-menu')).toBeNull();
			expect(host.submenuChanges).toEqual([]);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
		});

		async function releaseAtOrigin(offset: number): Promise<void> {
			host.alignOffset.set(offset);
			await settle();
			await rightClick(200, 150);
			const target = under(200, 150);
			expect(get('cut').contains(target)).toBe(true);
			mouseUp(target, 200, 150);
			await settle(30);
			expect(host.clicks).toEqual([]);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			expect(host.changes).toEqual([true]);
		}

		it('ignores the release at the point it opened at when the menu spawns under the cursor [ctx-3]', async () => {
			await releaseAtOrigin(0);
		});

		it('ignores the release at the point it opened at under a negative alignOffset [ctx-4]', async () => {
			await releaseAtOrigin(-5);
		});

		it('selects the item once the release has left the point it opened at [ctx-5]', async () => {
			host.alignOffset.set(0);
			await settle();
			await rightClick(200, 150);
			const target = under(204, 154);
			expect(get('cut').contains(target)).toBe(true);
			mouseUp(target, 204, 154);
			await settle(30);
			expect(host.clicks).toEqual(['cut']);
			expect(find('menu')).toBeNull();
			expect(host.changes).toEqual([true, false]);
		});

		it('ignores the release on platforms other than macOS, where it ends the right click [ctx-12]', async () => {
			fixture.destroy();
			platform('Linux');
			fixture = TestBed.createComponent(Host);
			host = fixture.componentInstance;
			host.alignOffset.set(0);
			await settle();
			await rightClick(200, 150);
			const target = under(212, 154);
			expect(get('cut').contains(target)).toBe(true);
			mouseUp(target, 212, 154);
			await settle(30);
			expect(host.clicks).toEqual([]);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			expect(host.changes).toEqual([true]);
		});
	});

	describe('outside the menu', () => {
		it('closes on a second right click held for 500ms and released outside, after the first release was used up', async () => {
			await rightClick(200, 150);
			mouseUp(document.body, 600, 500);
			await settle();
			await rightClick(210, 160);
			await settle(520);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			mouseUp(document.body, 600, 500);
			await settle(30);
			expect(find('menu')).toBeNull();
			expect(host.reasons.at(-1)).toBe('cancel-open');
		});

		it('stays open on a quick second right click released outside, though the first one was held for 500ms', async () => {
			await rightClick(200, 150);
			await settle(520);
			await rightClick(210, 160);
			mouseUp(document.body, 600, 500);
			await settle(30);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			expect(host.changes).toEqual([true]);
		});

		it('stays open when the right click is released outside before 500ms [ctx-17]', async () => {
			await rightClick(200, 150);
			mouseUp(document.body, 600, 500);
			await settle(560);
			mouseUp(document.body, 600, 500);
			await settle();
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			expect(host.changes).toEqual([true]);
		});

		it('closes when the right click is held for 500ms and released outside [ctx-18]', async () => {
			await rightClick(200, 150);
			await settle(520);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			mouseUp(document.body, 600, 500);
			await settle(30);
			expect(find('menu')).toBeNull();
			expect(host.changes).toEqual([true, false]);
			expect(host.reasons.at(-1)).toBe('cancel-open');
		});

		it('stays open when the held right click is released inside the menu [ctx-19]', async () => {
			await rightClick(200, 150);
			await settle(520);
			const box = get('menu').getBoundingClientRect();
			mouseUp(get('menu'), box.left + 1, box.top + 1);
			await settle(30);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			expect(host.changes).toEqual([true]);
		});

		it('keeps the menu open when the held right click is released in an open submenu [ctx-20]', async () => {
			await rightClick(200, 150);
			await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowRight}');
			await settle(520);
			expect(get('more-menu').hasAttribute('data-open')).toBe(true);
			const box = get('more-menu').getBoundingClientRect();
			mouseUp(get('more-menu'), box.left + 1, box.top + 1);
			await settle(30);
			expect(get('more-menu').hasAttribute('data-open')).toBe(true);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			expect(host.changes).toEqual([true]);
		});

		it('stops waiting for the release when the area is removed [ctx-21]', async () => {
			await rightClick(200, 150);
			host.showArea.set(false);
			await settle(520);
			expect(find('area')).toBeNull();
			mouseUp(document.body, 600, 500);
			await settle(30);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			expect(host.changes).toEqual([true]);
		});
	});
});
