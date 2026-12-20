import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { brnTouch, brnTouchEvent } from '@spartan-ng/brain/testing';
import { page, userEvent } from 'vitest/browser';
import { BrnContextMenuImports } from '../index';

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

function contextMenuAt(target: Element, x: number, y: number): MouseEvent {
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
	return event;
}

function touchStart(target: Element, x: number, y: number): void {
	const touch = brnTouch({ identifier: 0, target, clientX: x, clientY: y });
	target.dispatchEvent(brnTouchEvent('touchstart', { touches: [touch], bubbles: true, cancelable: true }));
}

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnContextMenu pointerInitialFocus="sideways">
			<div brnContextMenuTrigger>Area</div>
		</div>
	`,
})
class InvalidPointerFocusHost {}

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="elsewhere">Elsewhere</button>
		<div brnContextMenu [finalFocus]="finalFocus()" [modal]="modal()" [pointerInitialFocus]="pointerFocus()">
			<div brnContextMenuTrigger tabindex="0" data-testid="area" style="height: 60px">Right-click me</div>
			<div brnContextMenuTrigger tabindex="0" data-testid="other-area" style="height: 60px">Other area</div>
			<div brnContextMenuTrigger data-testid="plain-area" style="height: 60px">Not focusable</div>
			<div brnContextMenuTrigger data-testid="toolbar" style="height: 60px">
				<button data-testid="bold">Bold</button>
			</div>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="background: white">
				<button brnMenuItem data-testid="cut">Cut</button>
				<button brnMenuItem data-testid="copy">Copy</button>
			</div>
		</div>
	`,
})
class Host {
	public readonly finalFocus = signal<boolean>(true);
	public readonly modal = signal(true);
	public readonly pointerFocus = signal<'menu' | 'first-item'>('menu');
}

describe('BrnContextMenu focus', () => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openWithKeyboard(): Promise<void> {
		get('area').focus();
		await userEvent.keyboard('{ContextMenu}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('cut'));
	}

	async function openWithMouse(id: string): Promise<void> {
		await userEvent.click(get(id), { button: 'right' });
		await settle(fixture);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
	}

	it('marks the first item highlighted, the focus ring, when opened with the keyboard [ngctx-11]', async () => {
		await openWithKeyboard();
		expect(get('cut').hasAttribute('data-highlighted')).toBe(true);
	});

	it('marks no item highlighted when opened with a right click [ngctx-12]', async () => {
		await openWithMouse('area');
		expect(get('menu').contains(document.activeElement)).toBe(true);
		expect(document.querySelector('[data-highlighted]')).toBeNull();
	});

	it('focuses and highlights the first item on a right click when pointerInitialFocus is first-item [ngctx-41]', async () => {
		fixture.componentInstance.pointerFocus.set('first-item');
		await settle(fixture);
		await openWithMouse('area');
		expect(document.activeElement).toBe(get('cut'));
		expect(get('cut').hasAttribute('data-highlighted')).toBe(true);
		expect(get('copy').hasAttribute('data-highlighted')).toBe(false);
	});

	it('focuses and highlights the first item after a long press when pointerInitialFocus is first-item', async () => {
		fixture.componentInstance.pointerFocus.set('first-item');
		await settle(fixture);
		touchStart(get('area'), 50, 30);
		await settle(fixture, 600);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		expect(document.activeElement).toBe(get('cut'));
		expect(get('cut').hasAttribute('data-highlighted')).toBe(true);
	});

	it('throws a fix-it error for a pointerInitialFocus that is not menu or first-item', () => {
		expect(() => {
			TestBed.createComponent(InvalidPointerFocusHost).detectChanges();
		}).toThrow('BrnContextMenu: pointerInitialFocus must be one of menu, first-item, got "sideways".');
	});

	it('gives focus back to the focusable area it was right-clicked on [ngctx-15]', async () => {
		await openWithMouse('area');
		await userEvent.click(get('copy'));
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(document.activeElement).toBe(get('area'));
	});

	it('leaves focus on the control an outside click lands on [ngctx-16]', async () => {
		fixture.componentInstance.modal.set(false);
		await settle(fixture);
		await openWithKeyboard();
		await userEvent.click(get('elsewhere'));
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(document.activeElement).toBe(get('elsewhere'));
	});

	it('moves no focus after a mouse close when nothing was focused before [ngctx-17]', async () => {
		await openWithMouse('plain-area');
		await userEvent.click(get('copy'));
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(document.activeElement).toBe(document.body);
	});

	function rightClickThroughBackdrop(id: string): void {
		const backdrop = document.querySelector('[data-brn-popover-backdrop]');
		if (backdrop === null) throw new Error('no backdrop over the page');
		const box = get(id).getBoundingClientRect();
		contextMenuAt(backdrop, box.left + 20, box.top + box.height / 2);
	}

	it('returns focus to the area a second right-click opened it from [ngctx-18]', async () => {
		await openWithMouse('area');
		rightClickThroughBackdrop('other-area');
		await settle(fixture);
		expect(get('menu').contains(document.activeElement)).toBe(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(document.activeElement).toBe(get('other-area'));
	});

	it('returns no focus to the first area after a right-click on one that cannot take focus [ngctx-19]', async () => {
		await openWithMouse('area');
		rightClickThroughBackdrop('plain-area');
		await settle(fixture);
		expect(get('menu').contains(document.activeElement)).toBe(true);
		await userEvent.click(get('copy'));
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(document.activeElement).toBe(document.body);
	});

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

	it('returns focus to the area a second real right-click opened it from [ngctx-18]', async () => {
		await openWithMouse('area');
		await realRightClickThroughBackdrop('other-area');
		await settle(fixture);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		expect(get('menu').contains(document.activeElement)).toBe(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(document.activeElement).toBe(get('other-area'));
	});

	it('returns no focus to the first area after a real right-click on one that cannot take focus [ngctx-19]', async () => {
		await openWithMouse('area');
		await realRightClickThroughBackdrop('plain-area');
		await settle(fixture);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		expect(get('menu').contains(document.activeElement)).toBe(true);
		await userEvent.click(get('copy'));
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(document.activeElement).toBe(document.body);
	});

	it('keeps focus on the first item after a second real right-click when pointerInitialFocus is first-item', async () => {
		fixture.componentInstance.pointerFocus.set('first-item');
		await settle(fixture);
		await openWithMouse('area');
		expect(document.activeElement).toBe(get('cut'));
		await realRightClickThroughBackdrop('other-area');
		await settle(fixture);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		expect(document.activeElement).toBe(get('cut'));
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('other-area'));
	});

	it('returns focus to the area a long press opened it from [ngctx-21]', async () => {
		get('elsewhere').focus();
		touchStart(get('area'), 50, 30);
		await settle(fixture, 600);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(document.activeElement).toBe(get('area'));
	});

	it('leaves focus alone when finalFocus is false [ngctx-22]', async () => {
		fixture.componentInstance.finalFocus.set(false);
		await settle(fixture);
		await openWithKeyboard();
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(document.activeElement).toBe(document.body);
	});

	it('does not give focus to an area that cannot take focus on close [ngctx-61]', async () => {
		contextMenuAt(get('plain-area'), 20, 150);
		await settle(fixture);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(document.activeElement).not.toBe(get('plain-area'));
	});
});
