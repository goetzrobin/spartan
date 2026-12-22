import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { brnTouch, brnTouchEvent } from '@spartan-ng/brain/testing';
import { page, userEvent } from 'vitest/browser';
import { BrnContextMenuImports } from '../index';

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div brnContextMenu [modal]="modal()" (openChange)="changes.push($event)">
			<div
				brnContextMenuTrigger
				tabindex="0"
				data-testid="area"
				[disabled]="disabled()"
				style="position: absolute; left: 100px; top: 100px; width: 300px; height: 200px; background: #eee"
			>
				<button data-testid="inner" style="margin: 80px">Inner</button>
			</div>
			<div brnMenuPopup *brnMenuPortal aria-label="Actions" data-testid="menu" style="background: white">
				<div brnMenuItem data-testid="cut" (click)="clicks.push('cut')">Cut</div>
				<div brnMenuItem data-testid="copy">Copy</div>
				<div brnMenuCheckboxItem data-testid="wrap">Wrap</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="more">More</div>
					<div brnMenuPopup *brnMenuPortal data-testid="more-menu">
						<div brnMenuItem data-testid="deep" (click)="clicks.push('deep')">Deep</div>
					</div>
				</ng-container>
			</div>
		</div>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class Host {
	public readonly modal = signal(true);
	public readonly disabled = signal(false);
	public readonly changes: boolean[] = [];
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

function focused(): string | null {
	return document.activeElement?.getAttribute('data-testid') ?? null;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function touch(type: string, target: Element, points: readonly { x: number; y: number }[]): void {
	const touches = points.map((point, identifier) =>
		brnTouch({ identifier, target, clientX: point.x, clientY: point.y }),
	);
	target.dispatchEvent(brnTouchEvent(type, { touches, bubbles: true, cancelable: true }));
}

describe('BrnContextMenu', () => {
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

	async function rightClick(x: number, y: number, target = get('area')): Promise<MouseEvent> {
		const event = new PointerEvent('contextmenu', {
			clientX: x,
			clientY: y,
			button: 2,
			buttons: 2,
			pointerType: 'mouse',
			pointerId: 1,
			bubbles: true,
			cancelable: true,
		});
		target.dispatchEvent(event);
		await settle(fixture);
		return event;
	}

	it('opens at the pointer on a right click and blocks the native menu [ctx-14, ngctx-4, ngctx-6, ngctx-23, ngctx-24]', async () => {
		const event = await rightClick(200, 150);
		expect(event.defaultPrevented).toBe(true);
		const menu = get('menu').getBoundingClientRect();
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		expect(Math.abs(menu.left - 202)).toBeLessThanOrEqual(1);
		expect(Math.abs(menu.top - 145)).toBeLessThanOrEqual(1);
		expect(host.changes).toEqual([true]);
		expect(get('area').hasAttribute('data-popup-open')).toBe(true);
	});

	it('opens with a real right click', async () => {
		await userEvent.click(get('area'), { button: 'right', position: { x: 20, y: 30 } });
		await settle(fixture);
		const menu = get('menu').getBoundingClientRect();
		expect(Math.abs(menu.left - 122)).toBeLessThanOrEqual(1);
		expect(Math.abs(menu.top - 125)).toBeLessThanOrEqual(1);
	});

	it('is a menu without a trigger name, focused itself, with nothing highlighted [ngctx-3, ngctx-32]', async () => {
		await rightClick(200, 150);
		const menu = get('menu');
		expect(menu.getAttribute('role')).toBe('menu');
		expect(menu.hasAttribute('aria-labelledby')).toBe(false);
		expect(menu.getAttribute('aria-label')).toBe('Actions');
		expect(focused()).toBe('menu');
		expect(document.querySelector('[data-highlighted]')).toBeNull();
	});

	it('moves to the new point on a second right click, on the area or on the backdrop over it [ngctx-60]', async () => {
		await rightClick(200, 150);
		await rightClick(260, 220);
		let menu = get('menu').getBoundingClientRect();
		expect(Math.abs(menu.left - 262)).toBeLessThanOrEqual(1);
		expect(Math.abs(menu.top - 215)).toBeLessThanOrEqual(1);

		const backdrop = document.querySelector('[data-brn-popover-backdrop]');
		expect(backdrop).not.toBeNull();
		const onBackdrop = await rightClick(140, 130, backdrop as HTMLElement);
		expect(onBackdrop.defaultPrevented).toBe(true);
		menu = get('menu').getBoundingClientRect();
		expect(Math.abs(menu.left - 142)).toBeLessThanOrEqual(1);
		expect(host.changes).toEqual([true]);
	});

	it('blocks the native menu on the backdrop outside the area and stays where it is [ctx-24]', async () => {
		await rightClick(200, 150);
		const backdrop = document.querySelector('[data-brn-popover-backdrop]') as HTMLElement;
		const event = await rightClick(700, 500, backdrop);
		expect(event.defaultPrevented).toBe(true);
		expect(Math.abs(get('menu').getBoundingClientRect().left - 202)).toBeLessThanOrEqual(1);
	});

	it('does not open when disabled, and leaves the native menu alone [ctx-6, ctx-22, ctx-23, ngctx-28]', async () => {
		host.disabled.set(true);
		await settle(fixture);
		const event = await rightClick(200, 150);
		expect(event.defaultPrevented).toBe(false);
		expect(find('menu')).toBeNull();
	});

	it.each(['{Shift>}{F10}{/Shift}', '{ContextMenu}'])(
		'opens with %s below the focused element and highlights the first item',
		async (keys) => {
			get('area').focus();
			await userEvent.keyboard(keys);
			await settle(fixture);
			expect(get('menu').hasAttribute('data-open')).toBe(true);
			expect(focused()).toBe('cut');
			const menu = get('menu').getBoundingClientRect();
			const area = get('area').getBoundingClientRect();
			expect(Math.abs(menu.left - (area.left + 2))).toBeLessThanOrEqual(1);
			expect(Math.abs(menu.top - (area.bottom - 5))).toBeLessThanOrEqual(1);
		},
	);

	it('opens after a long press on a touch screen [ctx-27]', async () => {
		touch('touchstart', get('area'), [{ x: 180, y: 160 }]);
		await settle(fixture, 300);
		expect(find('menu')).toBeNull();
		await settle(fixture, 300);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		const menu = get('menu').getBoundingClientRect();
		expect(Math.abs(menu.left - 182)).toBeLessThanOrEqual(1);
		expect(Math.abs(menu.top - 165)).toBeLessThanOrEqual(1);
	});

	it('keeps a long press pending through a small move and drops it after a large one [ctx-28, ctx-29]', async () => {
		touch('touchstart', get('area'), [{ x: 180, y: 160 }]);
		touch('touchmove', get('area'), [{ x: 186, y: 164 }]);
		await settle(fixture, 560);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);

		touch('touchstart', get('area'), [{ x: 180, y: 160 }]);
		touch('touchmove', get('area'), [{ x: 200, y: 160 }]);
		await settle(fixture, 560);
		expect(find('menu')).toBeNull();
	});

	it('drops a long press when the touch ends or a second finger joins [ctx-30, ctx-31]', async () => {
		touch('touchstart', get('area'), [{ x: 180, y: 160 }]);
		touch('touchend', get('area'), []);
		await settle(fixture, 560);
		expect(find('menu')).toBeNull();

		touch('touchstart', get('area'), [{ x: 180, y: 160 }]);
		touch('touchmove', get('area'), [
			{ x: 180, y: 160 },
			{ x: 220, y: 160 },
		]);
		await settle(fixture, 560);
		expect(find('menu')).toBeNull();
	});

	it('delays outside-press dismissal after opening from a long press [ctx-32]', async () => {
		touch('touchstart', get('area'), [{ x: 180, y: 160 }]);
		await settle(fixture, 560);
		touch('touchend', get('area'), []);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		const backdrop = document.querySelector<HTMLElement>('[data-brn-popover-backdrop]');
		if (backdrop === null) throw new Error('no backdrop over the page');
		await userEvent.click(backdrop, { position: { x: 600, y: 500 } });
		await settle(fixture);
		expect(get('menu').hasAttribute('data-open')).toBe(true);

		await settle(fixture, 500);
		await userEvent.click(backdrop, { position: { x: 600, y: 500 } });
		await settle(fixture);
		expect(find('menu')).toBeNull();
	});

	it('closes on Escape and returns focus to the area it was opened from [ctx-16, ngctx-9, ngctx-13, ngctx-25]', async () => {
		get('area').focus();
		await rightClick(200, 150);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(focused()).toBe('area');
		expect(host.changes).toEqual([true, false]);
	});

	it('returns focus to the control inside the area that was focused [ngctx-20]', async () => {
		get('inner').focus();
		await rightClick(200, 150, get('inner'));
		await userEvent.keyboard('{ArrowDown}{Enter}');
		await settle(fixture);
		expect(host.clicks).toEqual(['cut']);
		expect(find('menu')).toBeNull();
		expect(focused()).toBe('inner');
	});

	it.each(['{Tab}', '{Shift>}{Tab}{/Shift}'])(
		'closes on %s and returns focus to the area [ctx-7, ctx-8]',
		async (keys) => {
			get('area').focus();
			await rightClick(200, 150);
			await userEvent.keyboard(keys);
			await settle(fixture);
			expect(find('menu')).toBeNull();
			expect(focused()).toBe('area');
		},
	);

	it('closes on a press outside and on a left click on the area [ngctx-10, ngctx-26, ngctx-30]', async () => {
		host.modal.set(false);
		await settle(fixture);
		await rightClick(200, 150);
		await userEvent.click(get('after'));
		await settle(fixture);
		expect(find('menu')).toBeNull();

		await rightClick(200, 150);
		await userEvent.click(get('area'), { position: { x: 280, y: 180 } });
		await settle(fixture);
		expect(find('menu')).toBeNull();
	});

	it('covers the page with a backdrop by default and closes on a click on it', async () => {
		await rightClick(200, 150);
		const backdrop = document.querySelector('[data-brn-popover-backdrop]') as HTMLElement;
		expect(backdrop).not.toBeNull();
		await userEvent.click(backdrop, { position: { x: 600, y: 500 } });
		await settle(fixture);
		expect(find('menu')).toBeNull();
	});

	it('gives its items the menu roles and states [ngctx-5, ngctx-33, ngctx-34, ngctx-39, ngctx-40]', async () => {
		await rightClick(200, 150);
		expect(get('cut').getAttribute('role')).toBe('menuitem');
		expect(get('wrap').getAttribute('role')).toBe('menuitemcheckbox');
		expect(get('wrap').getAttribute('aria-checked')).toBe('false');
		expect(get('more').getAttribute('aria-haspopup')).toBe('menu');
		expect(get('more').getAttribute('aria-expanded')).toBe('false');
		get('more').focus();
		await userEvent.keyboard('{ArrowRight}');
		await settle(fixture);
		expect(get('more').getAttribute('aria-expanded')).toBe('true');
	});

	it('moves through the items with the arrow keys, Home and End, and wraps [ngctx-42, ngctx-43, ngctx-44, ngctx-47, ngctx-48]', async () => {
		await rightClick(200, 150);
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await settle(fixture);
		expect(focused()).toBe('copy');
		await userEvent.keyboard('{ArrowUp}');
		await settle(fixture);
		expect(focused()).toBe('cut');
		await userEvent.keyboard('{End}');
		await settle(fixture);
		expect(focused()).toBe('more');
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(focused()).toBe('cut');
		await userEvent.keyboard('{ArrowDown}{Home}');
		await settle(fixture);
		expect(focused()).toBe('cut');
	});

	it('activates the highlighted item with Enter, closes and returns focus to the area [ngctx-14, ngctx-46]', async () => {
		get('area').focus();
		await rightClick(200, 150);
		await userEvent.keyboard('{ArrowDown}{Enter}');
		await settle(fixture, 30);
		expect(host.clicks).toEqual(['cut']);
		expect(find('menu')).toBeNull();
		expect(focused()).toBe('area');
	});

	it('toggles a checkbox item on a click and stays open [ngctx-51, ngctx-52]', async () => {
		await rightClick(200, 150);
		await userEvent.click(get('wrap'));
		await settle(fixture);
		expect(get('wrap').getAttribute('aria-checked')).toBe('true');
		expect(get('menu').hasAttribute('data-open')).toBe(true);
	});

	it('keeps the menu behaviour: arrow keys, checkbox items and submenus [ngctx-31, ngctx-49, ngctx-50]', async () => {
		await rightClick(200, 150);
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
		await settle(fixture);
		expect(focused()).toBe('wrap');
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(get('wrap').getAttribute('aria-checked')).toBe('true');
		expect(get('menu').hasAttribute('data-open')).toBe(true);

		await userEvent.keyboard('{ArrowDown}{ArrowRight}');
		await settle(fixture);
		expect(focused()).toBe('deep');
		await userEvent.keyboard('{ArrowLeft}');
		await settle(fixture);
		expect(focused()).toBe('more');
		expect(get('menu').hasAttribute('data-open')).toBe(true);

		await userEvent.keyboard('{ArrowRight}');
		await settle(fixture);
		await userEvent.keyboard('{Enter}');
		await settle(fixture, 30);
		expect(host.clicks).toEqual(['deep']);
		expect(find('more-menu')).toBeNull();
		expect(find('menu')).toBeNull();
	});
});
