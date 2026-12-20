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

function center(element: Element): { x: number; y: number } {
	const box = element.getBoundingClientRect();
	return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function touch(type: string, target: Element, points: readonly { x: number; y: number }[]): void {
	const touches = points.map((point, identifier) =>
		brnTouch({ identifier, target, clientX: point.x, clientY: point.y }),
	);
	target.dispatchEvent(brnTouchEvent(type, { touches, bubbles: true, cancelable: true }));
}

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnContextMenu (openChange)="changes.push($event)">
			<div brnContextMenuTrigger data-testid="area" style="height: 200px">Right-click me</div>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="background: white">
				<div brnMenuItem data-testid="first">First</div>
				<div brnMenuItem disabled data-testid="disabled">Disabled</div>
				<div brnMenuItem data-testid="third">Third</div>
				<div brnMenuCheckboxItem [(checked)]="wrap" data-testid="wrap">
					<span brnMenuCheckboxItemIndicator data-testid="wrap-indicator">✓</span>
					Wrap
				</div>
				<div brnMenuCheckboxItem disabled [(checked)]="locked" data-testid="locked">Locked</div>
				<div brnMenuRadioGroup [(value)]="theme" data-testid="themes">
					<div brnMenuRadioItem value="light" data-testid="light">
						<span brnMenuRadioItemIndicator data-testid="light-indicator">•</span>
						Light
					</div>
					<div brnMenuRadioItem value="dark" data-testid="dark">
						<span brnMenuRadioItemIndicator data-testid="dark-indicator">•</span>
						Dark
					</div>
					<div brnMenuRadioItem value="system" disabled data-testid="system">System</div>
				</div>
			</div>
		</div>
	`,
})
class ItemsHost {
	public readonly wrap = signal(false);
	public readonly locked = signal(false);
	public readonly theme = signal('light');
	public readonly changes: boolean[] = [];
}

describe('BrnContextMenu items', () => {
	let fixture: ComponentFixture<ItemsHost>;
	let host: ItemsHost;

	beforeEach(async () => {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(ItemsHost);
		host = fixture.componentInstance;
		await settle(fixture);
		contextMenuAt(get('area'), 40, 40);
		await settle(fixture);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('gives radio items their role and checked state inside a group [ngctx-35, ngctx-36]', () => {
		expect(get('themes').getAttribute('role')).toBe('group');
		expect(get('light').getAttribute('role')).toBe('menuitemradio');
		expect(get('light').getAttribute('aria-checked')).toBe('true');
		expect(get('dark').getAttribute('role')).toBe('menuitemradio');
		expect(get('dark').getAttribute('aria-checked')).toBe('false');
	});

	it('shows the checkbox indicator with data-checked once checked [ngctx-53]', async () => {
		expect(get('wrap-indicator').hasAttribute('data-checked')).toBe(false);
		await userEvent.click(get('wrap'));
		await settle(fixture);
		expect(host.wrap()).toBe(true);
		expect(get('wrap-indicator').hasAttribute('data-checked')).toBe(true);
	});

	it('selects a radio item on a click, stays open and moves the indicator [ngctx-54, ngctx-55, ngctx-56]', async () => {
		expect(get('light-indicator').hasAttribute('data-checked')).toBe(true);
		await userEvent.click(get('dark'));
		await settle(fixture);
		expect(host.theme()).toBe('dark');
		expect(get('dark').getAttribute('aria-checked')).toBe('true');
		expect(get('dark').hasAttribute('data-checked')).toBe(true);
		expect(get('light').getAttribute('aria-checked')).toBe('false');
		expect(get('dark-indicator').hasAttribute('data-checked')).toBe(true);
		expect(get('light-indicator').hasAttribute('data-checked')).toBe(false);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		expect(host.changes).toEqual([true]);
	});

	it('marks a disabled item with data-disabled [ngctx-57]', () => {
		expect(get('disabled').hasAttribute('data-disabled')).toBe(true);
		expect(get('disabled').getAttribute('aria-disabled')).toBe('true');
		expect(get('first').hasAttribute('data-disabled')).toBe(false);
	});

	it('does not toggle a disabled checkbox item [ngctx-58]', async () => {
		await userEvent.click(get('locked'), { force: true });
		await settle(fixture);
		expect(host.locked()).toBe(false);
		expect(get('locked').getAttribute('aria-checked')).toBe('false');
	});

	it('does not select a disabled radio item [ngctx-59]', async () => {
		await userEvent.click(get('system'), { force: true });
		await settle(fixture);
		expect(host.theme()).toBe('light');
		expect(get('system').getAttribute('aria-checked')).toBe('false');
	});
});

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<div brnContextMenu (openChange)="changes.push($event)">
				<div brnContextMenuTrigger data-testid="area" style="height: 200px">Surface</div>
				<div brnMenuPopup *brnMenuPortal data-testid="menu" style="background: white">
					<div brnMenuItem data-testid="item">Item 1</div>
					<ng-container brnSubmenu>
						<div brnSubmenuTrigger data-testid="more">More</div>
						<div brnMenuPopup *brnMenuPortal data-testid="more-menu" style="background: white">
							<div brnMenuItem data-testid="nested">Nested item</div>
						</div>
					</ng-container>
				</div>
			</div>
		</div>
	`,
})
class DirectionHost {
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
	public readonly changes: boolean[] = [];
}

describe.each([
	{ direction: 'ltr', openKey: 'ArrowRight', closeKey: 'ArrowLeft' },
	{ direction: 'rtl', openKey: 'ArrowLeft', closeKey: 'ArrowRight' },
] as const)('BrnContextMenu horizontal arrow keys ($direction)', ({ direction, openKey, closeKey }) => {
	let fixture: ComponentFixture<DirectionHost>;

	beforeEach(async () => {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(DirectionHost);
		fixture.componentInstance.dir.set(direction);
		await settle(fixture);
		contextMenuAt(get('area'), 400, 20);
		await settle(fixture);
		expect(get('menu').contains(document.activeElement)).toBe(true);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it(`stays open when pressing ${closeKey} on a top-level item [ctx-9]`, async () => {
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('item'));
		await userEvent.keyboard(`{${closeKey}}`);
		await settle(fixture);
		expect(fixture.componentInstance.changes).toEqual([true]);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		expect(document.activeElement).toBe(get('item'));
	});

	it(`closes only the submenu when pressing ${closeKey} inside it [ctx-10]`, async () => {
		await userEvent.keyboard('{End}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('more'));
		await userEvent.keyboard(`{${openKey}}`);
		await settle(fixture);
		expect(document.activeElement).toBe(get('nested'));
		await userEvent.keyboard(`{${closeKey}}`);
		await settle(fixture);
		expect(find('more-menu')).toBeNull();
		expect(document.activeElement).toBe(get('more'));
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		expect(fixture.componentInstance.changes).toEqual([true]);
	});
});

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnContextMenu>
			<div
				brnContextMenuTrigger
				[disabled]="disabled()"
				data-testid="area"
				style="position: fixed; left: 0; right: 0; bottom: 0; height: 50px"
			>
				Surface
			</div>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="width: 150px; height: 200px">
				<div brnMenuItem>Item</div>
			</div>
		</div>
	`,
})
class SurfaceHost {
	public readonly disabled = signal(false);
}

describe('BrnContextMenu surface', () => {
	let fixture: ComponentFixture<SurfaceHost>;

	beforeEach(async () => {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(SurfaceHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('marks the area while the menu is open [ctx-15, ngctx-38]', async () => {
		expect(get('area').hasAttribute('data-popup-open')).toBe(false);
		contextMenuAt(get('area'), 100, 680);
		await settle(fixture);
		expect(get('area').hasAttribute('data-popup-open')).toBe(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(get('area').hasAttribute('data-popup-open')).toBe(false);
	});

	it('flips above the point when there is no space below it [ctx-11]', async () => {
		contextMenuAt(get('area'), 100, 680);
		await settle(fixture);
		const menu = get('menu');
		expect(menu.getAttribute('data-side')).toBe('top');
		expect(menu.getBoundingClientRect().top).toBeLessThan(680 - 150);
	});

	it('stays open on the mouseup of the right click [ngctx-27]', async () => {
		contextMenuAt(get('area'), 100, 680);
		await settle(fixture);
		document.body.dispatchEvent(new MouseEvent('mouseup', { button: 2, bubbles: true }));
		document.body.dispatchEvent(new PointerEvent('pointerup', { button: 2, pointerType: 'mouse', bubbles: true }));
		await settle(fixture);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
	});

	it('does not open on a long press when disabled [ctx-33]', async () => {
		fixture.componentInstance.disabled.set(true);
		await settle(fixture);
		const point = center(get('area'));
		touch('touchstart', get('area'), [point]);
		await settle(fixture, 700);
		touch('touchend', get('area'), []);
		await settle(fixture);
		expect(find('menu')).toBeNull();
	});
});

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnContextMenu>
			<div brnContextMenuTrigger data-testid="outer-area" style="height: 300px">
				outer
				<div brnContextMenu>
					<div brnContextMenuTrigger data-testid="inner-area" style="height: 100px">inner</div>
					<div brnMenuPopup *brnMenuPortal data-testid="inner-menu" style="background: white">
						<div brnMenuItem>Inner item</div>
					</div>
				</div>
			</div>
			<div brnMenuPopup *brnMenuPortal data-testid="outer-menu" style="background: white">
				<div brnMenuItem>Outer item</div>
			</div>
		</div>
	`,
})
class NestedHost {}

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnContextMenuTrigger>Surface</div>
	`,
})
class OrphanTriggerHost {}

describe('BrnContextMenu roots', () => {
	it('throws when the area is placed outside a context menu [ctx-13]', () => {
		expect(() => TestBed.createComponent(OrphanTriggerHost)).toThrow(/BrnMenuStore/);
	});

	it('opens only the innermost context menu and the outer one on its own area [ctx-34]', async () => {
		await page.viewport(1000, 700);
		const fixture = TestBed.createComponent(NestedHost);
		await settle(fixture);

		contextMenuAt(get('inner-area'), 50, 50);
		await settle(fixture);
		expect(find('inner-menu')).not.toBeNull();
		expect(find('outer-menu')).toBeNull();

		await userEvent.click(document.body, { position: { x: 900, y: 650 } });
		await settle(fixture);
		expect(find('inner-menu')).toBeNull();

		contextMenuAt(get('outer-area'), 50, 250);
		await settle(fixture);
		expect(find('outer-menu')).not.toBeNull();
		expect(find('inner-menu')).toBeNull();
		fixture.destroy();
	});
});
