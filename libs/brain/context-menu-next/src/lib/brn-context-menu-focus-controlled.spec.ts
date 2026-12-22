import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { brnTouch, brnTouchEvent } from '@spartan-ng/brain/testing';
import { page, userEvent } from 'vitest/browser';
import { BrnContextMenuImports } from '../index';
import { BRN_OUTSIDE_PRESS_GUARD_MS } from './model/brn-context-menu-guard';
import { BRN_LONG_PRESS_MS } from './model/brn-long-press';

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) =>
			requestAnimationFrame(() => {
				resolve();
			}),
		);
	}
}

function touchStart(target: Element, x: number, y: number): void {
	const touch = brnTouch({ identifier: 0, target, clientX: x, clientY: y });
	target.dispatchEvent(brnTouchEvent('touchstart', { touches: [touch], bubbles: true, cancelable: true }));
}

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="elsewhere">Elsewhere</button>
		<div brnContextMenu [open]="open()" (openChange)="open.set($event)">
			<div brnContextMenuTrigger tabindex="0" data-testid="area" style="height: 60px">Right-click me</div>
			<div brnContextMenuTrigger tabindex="0" data-testid="other-area" style="height: 60px">Other area</div>
			<div brnContextMenuTrigger data-testid="plain-area" style="height: 60px">Not focusable</div>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="background: white">
				<button brnMenuItem data-testid="cut">Cut</button>
				<button brnMenuItem data-testid="copy">Copy</button>
			</div>
		</div>
	`,
})
class ControlledHost {
	public readonly open = signal(false);
}

describe('BrnContextMenu focus when the open state is controlled', () => {
	let fixture: ComponentFixture<ControlledHost>;

	beforeEach(async () => {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(ControlledHost);
		await settle(fixture);
	});

	afterEach(() => {
		vi.useRealTimers();
		fixture.destroy();
	});

	function fakeDelays(): void {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
	}

	async function realRightClickThroughBackdrop(id: string): Promise<void> {
		const backdrop = document.querySelector('[data-brn-popover-backdrop]');
		if (backdrop === null) throw new Error('no backdrop over the page');
		const area = get(id).getBoundingClientRect();
		const box = backdrop.getBoundingClientRect();
		await userEvent.click(backdrop, {
			button: 'right',
			position: { x: area.left + 20 - box.left, y: area.top + area.height / 2 - box.top },
		});
	}

	it('holds back an outside press for 500 ms after the parent opens the menu [ctx-32]', async () => {
		fakeDelays();
		fixture.componentInstance.open.set(true);
		await settle(fixture);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		const backdrop = document.querySelector<HTMLElement>('[data-brn-popover-backdrop]');
		if (backdrop === null) throw new Error('no backdrop over the page');
		await userEvent.click(backdrop, { position: { x: 600, y: 500 } });
		await settle(fixture);
		expect(fixture.componentInstance.open()).toBe(true);
		vi.advanceTimersByTime(BRN_OUTSIDE_PRESS_GUARD_MS - 1);
		await userEvent.click(backdrop, { position: { x: 600, y: 500 } });
		await settle(fixture);
		expect(fixture.componentInstance.open()).toBe(true);
		vi.advanceTimersByTime(1);
		await userEvent.click(backdrop, { position: { x: 600, y: 500 } });
		await settle(fixture);
		expect(fixture.componentInstance.open()).toBe(false);
		expect(find('menu')).toBeNull();
	});

	it('returns focus to the area a long press opened it from [ngctx-21]', async () => {
		get('elsewhere').focus();
		fakeDelays();
		touchStart(get('area'), 50, 30);
		vi.advanceTimersByTime(BRN_LONG_PRESS_MS);
		await settle(fixture);
		expect(fixture.componentInstance.open()).toBe(true);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(document.activeElement).toBe(get('area'));
	});

	it('returns focus to the area a second real right-click opened it from [ngctx-18]', async () => {
		await userEvent.click(get('area'), { button: 'right' });
		await settle(fixture);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		await realRightClickThroughBackdrop('other-area');
		await settle(fixture);
		expect(get('menu').contains(document.activeElement)).toBe(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(document.activeElement).toBe(get('other-area'));
	});

	it('returns no focus to the first area after a real right-click on one that cannot take focus [ngctx-19]', async () => {
		await userEvent.click(get('area'), { button: 'right' });
		await settle(fixture);
		await realRightClickThroughBackdrop('plain-area');
		await settle(fixture);
		expect(get('menu').contains(document.activeElement)).toBe(true);
		await userEvent.click(get('copy'));
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(document.activeElement).toBe(document.body);
	});
});
