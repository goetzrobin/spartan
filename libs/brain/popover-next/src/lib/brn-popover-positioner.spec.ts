import { ChangeDetectionStrategy, Component, Directive, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BRN_POPOVER_SURFACE, BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Directive({
	selector: '[brnTestSurface]',
	providers: [{ provide: BRN_POPOVER_SURFACE, useValue: { backdropClass: 'surface-backdrop' } }],
})
class TestSurface {}

@Component({
	imports: [BrnPopoverImports, TestSurface],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div id="custom-container"></div>
		<div style="padding: 120px 200px">
			<div brnPopover [keepMounted]="keepMounted()">
				<button brnPopoverTrigger id="trigger" style="display: block; width: 80px; height: 30px">Open</button>
				<div
					brnPopoverContent
					*brnPopoverPortal="let ctx; container: container()"
					class="positioned-popup"
					data-testid="content"
					style="width: 160px; height: 60px; position: relative"
				>
					@if (showInner()) {
						<span data-testid="inner">Inner</span>
					}
					<span brnPopoverArrow data-testid="arrow" style="width: 10px; height: 10px; display: block"></span>
					<div brnPopover brnTestSurface>
						<button brnPopoverTrigger data-testid="open-dialog">Dialog</button>
						<div brnPopoverContent *brnPopoverPortal data-testid="dialog" style="position: fixed; top: 0; left: 0">
							<button brnPopoverClose>Close</button>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class PositionerHost {
	public readonly keepMounted = signal(false);
	public readonly showInner = signal(true);
	public readonly container = signal<HTMLElement | null>(null);
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 120px 200px">
			<div brnPopover>
				<button brnPopoverTrigger id="inline-trigger" style="display: block; width: 80px; height: 30px">Open</button>
				<span
					brnPopoverContent
					*brnPopoverPortal="let ctx; container: container"
					data-testid="inline"
					style="display: inline-flex; height: 16px; font-size: 12px; line-height: 16px"
				>
					Short
				</span>
			</div>
		</div>
	`,
})
class InlinePopupHost {
	public readonly container = document.body.appendChild(document.createElement('div'));

	constructor() {
		this.container.style.lineHeight = '40px';
		this.container.style.fontSize = '24px';
	}
}

const q = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const positioner = () => q('content')?.parentElement ?? null;

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 4; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
}

async function press(fixture: ComponentFixture<unknown>, element: HTMLElement | null): Promise<void> {
	element?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover positioner (%s)', (_mode, providers) => {
	const style = document.createElement('style');
	beforeAll(() => {
		style.textContent =
			'.positioned-popup { transition: opacity 200ms !important; } .positioned-popup[data-ending-style] { opacity: 0; }';
		document.head.append(style);
	});
	afterAll(() => {
		style.remove();
	});
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function create(setup: (host: PositionerHost) => void = () => undefined) {
		const fixture = TestBed.createComponent(PositionerHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		await press(fixture, document.getElementById('trigger'));
		return fixture;
	}

	it('wraps the content in a positioner the portal created, placed in <body>', async () => {
		const fixture = await create();
		const element = positioner();
		expect(element?.hasAttribute('data-brn-popover-positioner')).toBe(true);
		expect(element?.parentElement).toBe(document.body);
		expect(element?.getAttribute('role')).toBe('presentation');
		expect(element?.style.position).toBe('fixed');
		expect([element?.style.left, element?.style.top]).toEqual(['0px', '0px']);
		expect(element?.style.transform).toMatch(/^translate\(/);
		expect(element?.dataset['side']).toBe('bottom');
		expect(element?.hasAttribute('data-open')).toBe(true);
		expect(element?.style.getPropertyValue('--transform-origin')).not.toBe('');
		expect(element?.style.getPropertyValue('--available-height')).not.toBe('');
		expect(element?.style.getPropertyValue('--anchor-width')).toBe('80px');
		const content = q('content');
		expect(content?.style.position).toBe('relative');
		expect(content?.style.left).toBe('');
		expect(content?.dataset['side']).toBe('bottom');
		expect(content?.dataset['align']).toBe('center');
		expect(content?.hasAttribute('data-open')).toBe(true);
		const popup = content?.getBoundingClientRect();
		const anchor = document.getElementById('trigger')?.getBoundingClientRect();
		expect(Math.abs((popup?.top ?? 0) - (anchor?.bottom ?? 0))).toBeLessThan(2);
		expect(Math.abs((popup?.left ?? 0) + 80 - ((anchor?.left ?? 0) + 40))).toBeLessThan(2);
		const arrow = q('arrow')?.getBoundingClientRect();
		expect(Math.abs((arrow?.left ?? 0) + 5 - ((anchor?.left ?? 0) + 40))).toBeLessThan(2);
		expect(document.activeElement === content || content?.contains(document.activeElement)).toBe(true);
		fixture.componentInstance.showInner.set(false);
		await settle(fixture);
		expect(q('inner')).toBeNull();
		fixture.destroy();
	});

	it('removes positioner and content together after the content exit animation', async () => {
		const fixture = await create();
		const element = positioner();
		await press(fixture, document.getElementById('trigger'));
		expect(q('content')?.hasAttribute('data-ending-style')).toBe(true);
		expect(element?.isConnected).toBe(true);
		expect(element?.style.pointerEvents).toBe('none');
		await new Promise((resolve) => setTimeout(resolve, 350));
		await settle(fixture);
		expect(q('content')).toBeNull();
		expect(element?.isConnected).toBe(false);
		expect(document.querySelector('[data-brn-popover-positioner]')).toBeNull();
		fixture.destroy();
	});

	it('keepMounted hides the positioner, keeps the same elements and repositions on reopen', async () => {
		const fixture = await create((host) => host.keepMounted.set(true));
		const element = positioner();
		const content = q('content');
		await press(fixture, document.getElementById('trigger'));
		await new Promise((resolve) => setTimeout(resolve, 350));
		await settle(fixture);
		expect(element?.isConnected).toBe(true);
		expect(element?.hidden).toBe(true);
		expect(element === null ? null : getComputedStyle(element).display).toBe('none');
		expect(content?.hidden).toBe(false);
		expect(element?.hasAttribute('data-closed')).toBe(true);
		await press(fixture, document.getElementById('trigger'));
		expect(positioner()).toBe(element);
		expect(q('content')).toBe(content);
		expect(element?.hidden).toBe(false);
		expect(element === null ? null : getComputedStyle(element).display).toBe('grid');
		expect(element?.style.transform).toMatch(/^translate\(/);
		fixture.destroy();
	});

	it('a modal surface opened inside the popover inherits its container and has no positioner', async () => {
		const fixture = await create((host) => host.container.set(document.getElementById('custom-container')));
		expect(positioner()?.parentElement?.id).toBe('custom-container');
		await press(fixture, q('open-dialog'));
		const dialog = q('dialog');
		expect(dialog?.parentElement?.id).toBe('custom-container');
		expect(dialog?.parentElement?.hasAttribute('data-brn-popover-positioner')).toBe(false);
		fixture.destroy();
	});

	it('counts a press on the positioner around the popup as inside', async () => {
		const fixture = await create();
		const element = positioner();
		if (element === null) throw new Error('no positioner');
		element.style.padding = '20px';
		element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
		element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await settle(fixture);
		expect(q('content')?.hasAttribute('data-open')).toBe(true);
		fixture.destroy();
	});

	it('lays an inline-level popup out as a block, so no line box makes the positioner taller than it', async () => {
		const fixture = TestBed.createComponent(InlinePopupHost);
		await settle(fixture);
		await press(fixture, document.getElementById('inline-trigger'));
		const popup = q('inline');
		const element = popup?.parentElement ?? null;
		if (popup === null || element === null) throw new Error('no popup');
		expect(getComputedStyle(popup).display).toBe('flex');
		expect(element.getBoundingClientRect().height).toBe(popup.getBoundingClientRect().height);
		expect(popup.getBoundingClientRect().top).toBe(element.getBoundingClientRect().top);
		const anchor = document.getElementById('inline-trigger')?.getBoundingClientRect();
		expect(Math.abs(popup.getBoundingClientRect().top - (anchor?.bottom ?? 0))).toBeLessThan(1);
		const container = fixture.componentInstance.container;
		fixture.destroy();
		container.remove();
	});
});
