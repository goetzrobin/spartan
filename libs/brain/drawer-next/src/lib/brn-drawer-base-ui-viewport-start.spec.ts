import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports, type BrnDrawerChangeDetails } from '../index';
import { need, settle } from './brn-drawer-testing.test';
import { firePointerAt, fireTouch, pointHitsAt, selectText } from './brn-drawer-viewport-testing.test';

const VIEWPORT = 'position: fixed; inset: 0';
const POPUP = 'position: fixed; top: 0; left: 0; width: 300px; height: 200px';
const SCROLL = 'overflow-y: auto; max-height: 40px';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span data-testid="outside-text">Outside selection</span>
		@if (shown()) {
			<div brnDrawer [open]="true" (openChangeDetails)="changes.push($event)" swipeDirection="down">
				<div brnDrawerViewport *brnDrawerPortal data-testid="viewport" style="${VIEWPORT}">
					<div brnDrawerBackdrop data-testid="backdrop"></div>
					<div brnDrawerPopup data-testid="popup" style="${POPUP}">
						<div brnDrawerContent data-testid="content">
							<span data-testid="text">Selectable</span>
							<div data-testid="target" (click)="clicks = clicks + 1">Action</div>
							<div data-testid="ignored" data-brn-swipe-ignore>Ignored</div>
						</div>
						<button type="button" data-testid="button">Action</button>
						<div data-testid="scroll" style="${SCROLL}">
							<svg width="20" height="20"><rect data-testid="rect" width="20" height="20" /></svg>
							<button type="button" data-testid="scroll-button">Action</button>
							<div style="height: 120px"></div>
						</div>
						<div data-testid="other-scroll" style="${SCROLL}">
							<div style="height: 120px"></div>
						</div>
					</div>
				</div>
			</div>
		}
	`,
})
class StartHost {
	public readonly shown = signal(true);
	public readonly changes: BrnDrawerChangeDetails[] = [];
	public clicks = 0;
}

async function render() {
	const fixture = TestBed.createComponent(StartHost);
	await settle(fixture);
	return fixture;
}

function textNode(id: string): Node {
	const node = need(id).firstChild;
	if (node === null) throw new Error(`The element "${id}" has no text node. The selection tests select its text.`);
	return node;
}

const restores: (() => void)[] = [];

function hit(element: Element): void {
	restores.push(pointHitsAt(() => element));
}

afterEach(() => {
	for (const restore of restores.splice(0)) restore();
	window.getSelection()?.removeAllRanges();
});

describe('BrnDrawerViewport starting a swipe, from Base UI DrawerViewport.test.tsx', () => {
	it('clears text selection on swipe start [drw-106]', async () => {
		await render();
		const selection = selectText(textNode('text'), 5);
		expect(selection.isCollapsed).toBe(false);
		hit(need('popup'));

		firePointerAt(need('viewport'), 'pointerdown', { x: 0, y: 0 });

		expect(selection.rangeCount).toBe(0);
	});

	it('preserves text selection outside the popup when a swipe starts [drw-107]', async () => {
		await render();
		const selection = selectText(textNode('outside-text'), 7);
		hit(need('popup'));

		firePointerAt(need('viewport'), 'pointerdown', { x: 0, y: 0 });

		expect(selection.rangeCount).toBe(1);
	});

	it('does not clear text selection on touch swipe start [drw-108]', async () => {
		await render();
		const selection = selectText(textNode('text'), 5);
		hit(need('popup'));

		fireTouch(need('viewport'), 'touchstart', [{ clientX: 0, clientY: 0 }]);

		expect(selection.rangeCount).toBe(1);
	});

	it('does not start a mouse drag swipe from an SVG inside scrollable content [drw-115]', async () => {
		const fixture = await render();
		const rect = need('rect');
		hit(rect);

		firePointerAt(rect, 'pointerdown', { x: 0, y: 0 });
		firePointerAt(need('viewport'), 'pointermove', { x: 0, y: 40 });
		await settle(fixture);

		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
	});

	it('uses the event target for non-keyboard touch scroll arbitration [drw-113]', async () => {
		const fixture = await render();
		const button = need('scroll-button');
		const otherScroll = need('other-scroll');
		need('scroll').scrollTop = 0;
		otherScroll.scrollTop = 40;
		expect(otherScroll.scrollTop).toBe(40);
		hit(otherScroll);

		fireTouch(button, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		fireTouch(button, 'touchmove', [{ clientX: 0, clientY: 40 }]);
		await settle(fixture);

		expect(need('backdrop')).toHaveAttribute('data-swiping', '');
	});

	it('scrolls instead of swiping when a touch drag starts on an SVG inside scrolled content [drw-114]', async () => {
		const fixture = await render();
		const rect = need('rect');
		need('scroll').scrollTop = 40;
		hit(rect);

		fireTouch(rect, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		const prevented = !fireTouch(rect, 'touchmove', [{ clientX: 0, clientY: 40 }]);
		await settle(fixture);

		expect(prevented).toBe(false);
		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
	});

	it('dismisses with a touch swipe down that starts on an SVG inside a top-edge scroll container [drw-116]', async () => {
		const fixture = await render();
		const rect = need('rect');
		need('scroll').scrollTop = 0;
		hit(rect);

		fireTouch(rect, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		fireTouch(rect, 'touchmove', [{ clientX: 0, clientY: 140 }]);
		await settle(fixture);
		expect(need('backdrop')).toHaveAttribute('data-swiping', '');
		fireTouch(rect, 'touchend', [{ clientX: 0, clientY: 140 }]);
		await settle(fixture);

		expect(fixture.componentInstance.changes.map((change) => [change.open, change.reason])).toEqual([[false, 'swipe']]);
	});

	it('allows clicks on non-interactive elements without data-base-ui-swipe-ignore [drw-117]', async () => {
		const fixture = await render();
		const target = need('target');
		hit(target);

		fireTouch(target, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		firePointerAt(target, 'pointerdown', { x: 0, y: 0, pointerType: 'touch' });
		fireTouch(target, 'touchend', [{ clientX: 0, clientY: 0 }]);
		target.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await settle(fixture);

		expect(fixture.componentInstance.clicks).toBe(1);
		expect(fixture.componentInstance.changes).toEqual([]);
		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
	});

	it('does not start touch swipes from elements with data-base-ui-swipe-ignore [drw-118]', async () => {
		const fixture = await render();
		const target = need('ignored');
		hit(target);

		fireTouch(target, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		fireTouch(target, 'touchmove', [{ clientX: 0, clientY: 40 }]);
		fireTouch(target, 'touchend', [{ clientX: 0, clientY: 40 }]);
		await settle(fixture);

		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
		expect(fixture.componentInstance.changes).toEqual([]);
	});

	it('does not start non-touch swipes from Drawer.Content [drw-126]', async () => {
		const fixture = await render();
		const target = need('target');
		hit(target);

		firePointerAt(target, 'pointerdown', { x: 0, y: 0 });
		firePointerAt(target, 'pointermove', { x: 0, y: 40 });
		await settle(fixture);

		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
	});

	it('toggles data-swiping on the backdrop while swiping [drw-165]', async () => {
		const fixture = await render();
		const viewport = need('viewport');
		hit(need('popup'));

		firePointerAt(viewport, 'pointerdown', { x: 0, y: 0 });
		firePointerAt(viewport, 'pointermove', { x: 0, y: 8 });
		await settle(fixture);
		expect(need('backdrop')).toHaveAttribute('data-swiping', '');

		firePointerAt(viewport, 'pointerup', { x: 0, y: 8 });
		await settle(fixture);
		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
	});

	it('cancels pointer drags and ignores compatibility touch pointer cancellation [drw-166]', async () => {
		const fixture = await render();
		const viewport = need('viewport');
		const backdrop = need('backdrop');
		hit(need('popup'));

		firePointerAt(viewport, 'pointerdown', { x: 0, y: 0 });
		firePointerAt(viewport, 'pointermove', { x: 0, y: 20 });
		await settle(fixture);
		expect(backdrop).toHaveAttribute('data-swiping', '');

		firePointerAt(viewport, 'pointercancel', { x: 0, y: 20 });
		await settle(fixture);
		expect(backdrop).not.toHaveAttribute('data-swiping');

		firePointerAt(viewport, 'pointerdown', { x: 0, y: 0, pointerId: 2, pointerType: 'touch' });
		firePointerAt(viewport, 'pointercancel', { x: 0, y: 0, pointerId: 2, pointerType: 'touch' });
		await settle(fixture);
		expect(backdrop).not.toHaveAttribute('data-swiping');
	});

	it('ignores touchstart when there is no active touch [drw-167]', async () => {
		const fixture = await render();
		fireTouch(need('viewport'), 'touchstart', []);
		await settle(fixture);
		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
	});
});
